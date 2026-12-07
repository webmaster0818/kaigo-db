#!/usr/bin/env bash
# かいごDB のデプロイ手順をまとめたもの。
#
# 前提: Cloudflare の認証が通っていること。どちらかでよい。
#   - `npx wrangler login`（ブラウザで対話ログイン）
#   - もしくは環境変数 CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID
#
# 使い方:
#   scripts/deploy.sh init     D1を作る（最初の1回だけ）
#   scripts/deploy.sh load     31,441施設ぶんのデータを本番D1へ投入（最初の1回だけ／データ更新時）
#   scripts/deploy.sh agg      全体集計(agg テーブル)だけを本番D1で作り直す（load の最後でも流れる）
#   scripts/deploy.sh ship     ビルドしてWorkerをデプロイ（毎回これ）
#   scripts/deploy.sh verify   本番URLを叩いて反映を確認
set -euo pipefail
cd "$(dirname "$0")/.."

DB_NAME="kaigo-db"
SITE="https://kaigo-database.com"

case "${1:-}" in
  init)
    # 出力される database_id を wrangler.jsonc の PLACEHOLDER_RUN_WRANGLER_D1_CREATE と差し替える
    npx wrangler d1 create "$DB_NAME"
    echo
    echo "▲ 上に出た database_id を wrangler.jsonc に貼ってください。"
    ;;

  load)
    if grep -q PLACEHOLDER wrangler.jsonc; then
      echo "wrangler.jsonc の database_id がまだ PLACEHOLDER です。先に init を実行してIDを貼ってください。" >&2
      exit 1
    fi
    # data/d1/*.sql は import.ts が吐いた分割済みSQL。番号順に流す必要がある
    # （schema → facility → corporation → place → area/meta の順に採番済み）。
    shopt -s nullglob
    files=(data/d1/*.sql)
    if [ ${#files[@]} -eq 0 ]; then
      echo "data/d1/*.sql がありません。先に \`npm run import\` を実行してください。" >&2
      exit 1
    fi
    for f in "${files[@]}"; do
      echo "== $f"
      npx wrangler d1 execute "$DB_NAME" --remote --yes --file "$f"
    done
    echo
    echo "== 件数の確認"
    npx wrangler d1 execute "$DB_NAME" --remote --yes \
      --command "select 'facility' t, count(*) n from facility
                 union all select 'corporation', count(*) from corporation
                 union all select 'place', count(*) from place
                 union all select 'area', count(*) from area;"
    echo
    echo "▲ worker.ts は描画済み HTML をデプロイのバージョンごとに最大7日キャッシュします。データを入れ直したら ship も実行してください。"
    ;;

  agg)
    # scripts/agg.sql: siteStats・種別件数・都道府県別内訳・sitemap の id 一覧などを数えて agg に入れる。
    # 1回で数十万行を読むので、load 直後（data/d1 の最後のファイル）と、集計の形を変えたときだけ流す。
    npx wrangler d1 execute "$DB_NAME" --remote --yes --file scripts/agg.sql
    npx wrangler d1 execute "$DB_NAME" --remote --yes \
      --command "select key, length(value) as bytes from agg order by key;"
    echo
    echo "▲ worker.ts は描画済み HTML をデプロイのバージョンごとに最大7日キャッシュします。データを入れ直したら ship も実行してください。"
    ;;

  ship)
    # トップの住所候補（静的な索引 public/addr/）と、エリアタブの主な市区町村を data/kaigo.sqlite から作る。
    # 入力のたびに D1 を読まないための仕組み。data/kaigo.sqlite が無ければここで止まる
    npx tsx scripts/gen-addr-index.ts
    python3 scripts/gen-pref-summary.py >/dev/null
    npx opennextjs-cloudflare build
    # 施設・法人ページの直接描画（lib/direct.ts）が使う CSS・アイコンの <link> をこのビルドから取り出す
    node scripts/gen-direct-shell.mjs
    npx wrangler deploy
    ;;

  verify)
    # Cloudflareのエッジキャッシュで古い内容が返ることがあるのでキャッシュバスターを付ける
    for p in / /type/ /area/ /hojin/ /data/ /ranking/; do
      code=$(curl -s -o /dev/null -w "%{http_code}" "${SITE}${p}?cb=$RANDOM")
      echo "$code  ${SITE}${p}"
    done
    echo
    echo "== 掲載件数がページに出ているか（0件ならD1が空）"
    curl -s "${SITE}/?cb=$RANDOM" | grep -o '掲載施設数[^<]*' | head -1 || echo "(取得できず)"
    ;;

  *)
    sed -n '2,21p' "$0"
    exit 1
    ;;
esac
