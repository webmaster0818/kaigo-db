// sitemap に載せるページのしきい値（立て直し 2「sitemap を中身の厚いページに絞る」・2026-11-30 okina 承認 A）。
//
// 施設が少ない法人ページ・市区町村ページを sitemap から外すだけ。ページは消さない・noindex を付けない・
// canonical も変えない（robots はこれまでどおり index）。元に戻すときは両方を 1 にする（＝施設1件以上すべて）。
// 件数は corporation.facility_count / area.facility_count（agg 'corporationSlugCounts'・'sitemapAreaCounts' に入れた値）。

/** /hojin/sitemap.xml に載せる法人の最低事業所数 */
export const SITEMAP_CORP_MIN_FACILITIES = 1;

/** /sitemap.xml に載せる市区町村ページ（/area/{都道府県}/{市区町村}/）の最低施設数 */
export const SITEMAP_CITY_MIN_FACILITIES = 1;
