import type { MetadataRoute } from "next";
import { queries } from "@/lib/db";
import { abs, seg } from "@/lib/site";
import { RANKING_AXES } from "@/lib/ranking";
import { SITEMAP_CITY_MIN_FACILITIES } from "@/lib/sitemapPolicy";

// D1から都度生成する（ビルド時にデータが無くても壊れない）
export const dynamic = "force-dynamic";

// noindex のページは載せない。sitemapの上限(5万URL)に収まるよう施設は上限を掛ける。
// 法人ページは /hojin/sitemap.xml に分けた（2026-10-16）。両方を /sitemap_index.xml から辿れる。
// 市区町村ページは施設 SITEMAP_CITY_MIN_FACILITIES 件以上だけ載せる（lib/sitemapPolicy.ts・ページは index のまま）。
// 都道府県ページ（/area/{都道府県}/）は市区町村の絞りに関係なく全47件を載せる。
// 読む D1 行: agg の4 key（siteStats・typeCounts・sitemapAreaCounts・indexableFacilityIds）を各1行。
// いずれも cachedAgg で6時間キャッシュされるので、当たれば0行。
const FACILITY_LIMIT = 45000;

// 一覧・TOP系のテンプレートを最後に書き換えた日（10/16 文言改稿）。
// /ranking/・/area/tokyo/ などが、D1を読めず noindex を返していた 9/30〜10/10 のクロール結果のまま残っているため、
// 変更日を示して再クロールを促す（施設・法人の個別ページには付けない）。
const LIST_LASTMOD = "2026-10-16";
// 県ページで本文を足した日（lib/prefFacts.ts・2026-12-15・12-16・12-17 C7）。載っていない県は LIST_LASTMOD のまま
const PREF_LASTMOD: Record<string, string> = {
  iwate: "2026-12-15", tochigi: "2026-12-15", nara: "2026-12-15", shimane: "2026-12-15", kagawa: "2026-12-15", oita: "2026-12-15",
  shiga: "2026-12-16", ishikawa: "2026-12-16", yamaguchi: "2026-12-16", saga: "2026-12-16", ehime: "2026-12-16", yamanashi: "2026-12-16",
  nagasaki: "2026-12-17", tokushima: "2026-12-17", miyazaki: "2026-12-17", akita: "2026-12-17", mie: "2026-12-17", kochi: "2026-12-17",
  toyama: "2026-12-07", fukui: "2026-12-07", tottori: "2026-12-07", // 冒頭の要約を足した日（dff33f4）
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [types, areas, facilities, total] = await Promise.all([
    queries.typeCounts(),
    queries.sitemapAreaSlugs(),
    queries.indexableFacilityIds(FACILITY_LIMIT),
    queries.totalCount(),
  ]);

  const prefSlugs = [...new Set(areas.map(([p]) => p).filter(Boolean))];
  const cityAreas = await queries.sitemapAreaSlugs(SITEMAP_CITY_MIN_FACILITIES); // cachedAgg のメモに当たる

  // 並べ替え一覧。絞り込み無しのURLだけを載せる
  // （?pref= / ?type= 付きは薄い組み合わせが noindex になるため sitemap には出さない）。
  // データ0件のときは全て noindex なので、まとめて載せない。
  const rankingEntries: MetadataRoute.Sitemap =
    total > 0
      ? [
          { url: abs("/ranking/"), lastModified: LIST_LASTMOD, priority: 0.6 },
          ...RANKING_AXES.filter((a) => a.inSitemap).map((a) => ({ url: abs(a.href), lastModified: LIST_LASTMOD, priority: 0.6 })),
        ]
      : [];

  const entries: MetadataRoute.Sitemap = [
    { url: abs("/"), lastModified: LIST_LASTMOD, priority: 1 },
    { url: abs("/area/"), lastModified: LIST_LASTMOD, priority: 0.8 },
    { url: abs("/type/"), lastModified: LIST_LASTMOD, priority: 0.8 },
    { url: abs("/hojin/"), lastModified: LIST_LASTMOD, priority: 0.6 },
    { url: abs("/data/"), lastModified: LIST_LASTMOD, priority: 0.5 },
    ...rankingEntries,
    ...prefSlugs.map((p) => ({ url: abs(`/area/${seg(p)}/`), lastModified: PREF_LASTMOD[p] ?? LIST_LASTMOD, priority: 0.7 })),
    ...cityAreas.map(([p, c]) => ({ url: abs(`/area/${seg(p)}/${seg(c)}/`), priority: 0.7 })),
    ...types.map((t) => ({ url: abs(`/type/${seg(t.service_type_slug)}/`), lastModified: LIST_LASTMOD, priority: 0.7 })),
    ...facilities.map((f) => ({ url: abs(`/facility/${seg(f.id)}/`), priority: 0.5 })),
  ];

  return entries;
}
