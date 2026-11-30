import type { MetadataRoute } from "next";
import { queries } from "@/lib/db";
import { abs, seg } from "@/lib/site";
import { SITEMAP_CORP_MIN_FACILITIES } from "@/lib/sitemapPolicy";

// /hojin/sitemap.xml: 法人ページのうち事業所 SITEMAP_CORP_MIN_FACILITIES 件以上（lib/sitemapPolicy.ts）。
// 法人ページ自体は事業所1件以上ですべて index のまま（listRobots）。sitemap に載せるかだけを絞る。
// 5万URLを超えたら generateSitemaps で分割すること。
// 読む D1 行: agg 'corporationSlugCounts' の1行（cachedAgg で6時間キャッシュ・当たれば0行）。
export const dynamic = "force-dynamic";

const MAX_URLS = 50000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await queries.allCorporationSlugs(SITEMAP_CORP_MIN_FACILITIES);
  return slugs.slice(0, MAX_URLS).map((s) => ({ url: abs(`/hojin/${seg(s)}/`), priority: 0.4 }));
}
