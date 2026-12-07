#!/usr/bin/env python3
"""都道府県ページ（/area/<県>/）の冒頭の要約に使う集計を、data/kaigo.sqlite から作る。

出力: lib/prefSummary.generated.json（コミットする）。ページはこの JSON を読むだけなので D1 の読み取りは増えない。
集計: 掲載件数・市区町村数・件数上位3市区町村・種別ごとの件数・種別ごとの定員の幅（1〜1000 の値だけ＝lib/capacity.ts と同じ）・運営法人数・件数の多い法人。
対象: TARGETS の県だけ（2026-12-07 立て直し3：ほかの県ページと重ならない文字が少ない富山・福井・鳥取の3県から始める）。
使い方: python3 scripts/gen-pref-summary.py
"""
import json, sqlite3, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DB = ROOT / "data/kaigo.sqlite"
OUT = ROOT / "lib/prefSummary.generated.json"
TARGETS = ["toyama", "fukui", "tottori"]
MAX_CAP = 1000  # lib/capacity.ts MAX_PLAUSIBLE_CAPACITY

# 表示名（短い呼び方）。並び順は件数の多い順にするので、ここは名前だけ
SHORT = {
    "認知症対応型共同生活介護（グループホーム）": "グループホーム",
    "介護老人福祉施設（特別養護老人ホーム）": "特別養護老人ホーム",
    "介護老人保健施設": "介護老人保健施設",
    "有料老人ホーム（特定施設入居者生活介護）": "有料老人ホーム（特定施設）",
}


def main():
    con = sqlite3.connect(DB)
    q = lambda sql, *a: con.execute(sql, a).fetchall()
    acquired = q("select value from meta where key='acquired_on'")
    out = {"acquired_on": acquired[0][0] if acquired else None, "prefs": {}}
    base = "from facility where pref_slug=? and is_residential=1"
    for slug in TARGETS:
        total = q(f"select count(*) {base}", slug)[0][0]
        cities = q(f"select count(distinct city_slug) {base}", slug)[0][0]
        top = [{"city": c, "count": n} for c, n in q(
            f"select city, count(*) n {base} group by city order by n desc, city limit 3", slug)]
        types = []
        for st, n in q(f"select service_type, count(*) n {base} group by service_type order by n desc", slug):
            cap = q(f"select count(*), min(capacity), max(capacity) {base} and service_type=? "
                    f"and capacity > 0 and capacity <= {MAX_CAP}", slug, st)[0]
            types.append({"type": SHORT.get(st, st), "count": n,
                          "cap_n": cap[0], "cap_min": cap[1], "cap_max": cap[2]})
        cap_n = sum(t["cap_n"] for t in types)
        # 法人は法人番号で数える（表記ゆれは import で番号ごとに揃え済み）。番号の無い行は数えない
        #（番号の無い行をまとめて数えると、その先頭の法人名が「最多の法人」に見えてしまう＝2026-12-07 の要約案で起きた）
        hasno = "and corporate_number is not null and corporate_number<>''"
        corp_n = q(f"select count(distinct corporate_number) {base} {hasno}", slug)[0][0]
        no_corp_no = total - q(f"select count(*) {base} {hasno}", slug)[0][0]
        corps = [{"name": c, "count": n} for c, n in q(
            f"select max(corporation_name), count(*) n {base} {hasno} "
            f"group by corporate_number order by n desc, max(corporation_name) limit 2", slug)]
        out["prefs"][slug] = {"total": total, "cities": cities, "top_cities": top, "types": types,
                              "cap_n": cap_n, "corp_n": corp_n, "no_corp_no": no_corp_no, "top_corps": corps}
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
