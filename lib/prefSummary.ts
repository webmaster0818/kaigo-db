// 都道府県ページ冒頭の要約文（scripts/gen-pref-summary.py が data/kaigo.sqlite から作った集計を文にするだけ・D1 は読まない）
import DATA from "@/lib/prefSummary.generated.json";

type T = { type: string; count: number; cap_n: number; cap_min: number | null; cap_max: number | null };
type P = {
  total: number; cities: number; top_cities: { city: string; count: number }[]; types: T[];
  cap_n: number; corp_n: number; no_corp_no: number; top_corps: { name: string; count: number }[];
};

const n = (x: number) => x.toLocaleString();

function ymdJa(s: string | null): string {
  const m = s?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[1]}年${Number(m[2])}月${Number(m[3])}日` : "";
}

export function prefSummary(slug: string, prefName: string): string[] | null {
  const p = (DATA.prefs as Record<string, P>)[slug];
  if (!p) return null;
  const [c1, ...rest] = p.top_cities;
  const s1 =
    `${prefName}の掲載は${n(p.total)}件（${p.cities}市区町村）です。` +
    (c1 ? `最も多いのは${c1.city}の${n(c1.count)}件で、${rest.map((c) => `${c.city}${n(c.count)}件`).join("・")}が続きます。` : "") +
    `種別は${p.types.map((t) => `${t.type}${n(t.count)}件`).join("・")}です。`;
  const caps = p.types.filter((t) => t.cap_n >= 1 && t.cap_min != null && t.cap_max != null);
  const s2 = caps.length
    ? `定員の記載がある${n(p.cap_n)}件で見ると、定員は${caps.map((t) => `${t.type}（${t.cap_n}件）が${t.cap_min === t.cap_max ? `${t.cap_min}人` : `${t.cap_min}〜${t.cap_max}人`}`).join("、")}です。`
    : "";
  const [k1, k2] = p.top_corps;
  const s3 =
    `運営法人は${n(p.corp_n)}法人です（法人番号のある施設で数えています）。` +
    (k1 ? `運営する施設が最も多い法人は${k1.name}（${k1.count}件）` + (k2 ? `、次が${k2.name}（${k2.count}件）です。` : "です。") : "");
  const src = `厚生労働省 介護サービス情報公表システムの公表データ（${ymdJa(DATA.acquired_on)}取得）から集計しています。`;
  return [s1, [s2, s3].filter(Boolean).join(""), src];
}
