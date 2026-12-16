// 都道府県ページ（/area/<県>/）に載せる、その県だけの公的な公表値（国・県のページで確認した値を手で写したもの・D1 は読まない）。
// 2026-12-15 tomomi-2 点検 C7「そのページだけの文字が少ない」県ページから順に足す（12/15 岩手・栃木・奈良・島根・香川・大分／12/16 滋賀・石川・山口・佐賀・愛媛・山梨）。
// 値を更新するときは出典ページを開き直し、確認日（CHECKED）も変える。推測・計算による値は入れない。

const CHECKED_DEFAULT = "2026年12月15日";
const CHECKED: Record<string, string> = {
  shiga: "2026年12月16日", ishikawa: "2026年12月16日", yamaguchi: "2026年12月16日",
  saga: "2026年12月16日", ehime: "2026年12月16日", yamanashi: "2026年12月16日",
};
export const checkedOn = (slug: string) => CHECKED[slug] ?? CHECKED_DEFAULT;

const MHLW_URL = "https://www.mhlw.go.jp/topics/kaigo/osirase/jigyo/m26/2609.html";
const MHLW_NAME = "厚生労働省「介護保険事業状況報告（暫定）令和8年9月分」都道府県別 第1表・第2－1表";

type Fact = { text: string; source: { name: string; url: string } };

// 介護保険事業状況報告（暫定）令和8年9月末現在：第1号被保険者数（当月末現在）・うち85歳以上・要介護（要支援）認定者数（総数・第2号被保険者を含む）
const MHLW: Record<string, [number, number, number]> = {
  iwate: [402740, 83642, 82598],
  tochigi: [575459, 98960, 101942],
  nara: [421678, 83113, 91407],
  shimane: [222372, 49177, 47334],
  kagawa: [298242, 59721, 63386],
  oita: [371533, 76833, 74108],
  shiga: [383427, 70501, 76193],
  ishikawa: [333872, 62961, 65461],
  yamaguchi: [447991, 93436, 89584],
  saga: [250359, 48675, 46561],
  ehime: [435193, 89687, 96250],
  yamanashi: [254820, 51138, 43788],
};

const PLAN: Record<string, Fact[]> = {
  iwate: [{
    text: "岩手県の高齢者福祉・介護保険の計画は「いわていきいきプラン（2024～2026）」です。県高齢者福祉計画・県介護保険事業支援計画・県認知症施策推進計画の3つを一体として策定したもので、計画期間は令和6年度〜令和8年度です。",
    source: { name: "岩手県「いわていきいきプラン（2024～2026）」", url: "https://www.pref.iwate.jp/kurashikankyou/fukushi/koureisha/torikumi/1073252.html" },
  }],
  tochigi: [{
    text: "栃木県は令和6（2024）年3月に栃木県高齢者支援計画「はつらつプラン21（九期計画）」を策定しています。老人福祉法に基づく老人福祉計画で、介護保険法に基づく介護保険事業支援計画にも位置づけられ、計画期間は令和6（2024）年度から令和8（2026）年度までの3か年です。",
    source: { name: "栃木県「栃木県高齢者支援計画「はつらつプラン21（九期計画）」」", url: "https://www.pref.tochigi.lg.jp/e03/kouhou/keikaku.html" },
  }],
  nara: [{
    text: "奈良県の計画は「奈良県高齢者福祉計画・第9期介護保険事業支援計画・認知症施策推進計画」で、第9期の計画期間は令和6年度から令和8年度までです。",
    source: { name: "奈良県「介護保険料」", url: "https://www.pref.nara.lg.jp/n066/20145.html" },
  }, {
    text: "令和9年度から令和11年度の3年間を計画期間とする第10期計画は、令和8年度に「奈良県高齢者福祉計画及び奈良県介護保険事業支援計画策定委員会」で策定が進められています。",
    source: { name: "奈良県「高齢者施策に関する計画」", url: "https://www.pref.nara.lg.jp/n066/14366.html" },
  }],
  shimane: [{
    text: "島根県の計画は「第９期島根県老人福祉計画・介護保険事業支援計画」で、計画期間は令和6（2024）年度〜令和8（2026）年度です。",
    source: { name: "島根県「島根県高齢者福祉計画・介護保険事業支援計画」", url: "https://www.pref.shimane.lg.jp/medical/fukushi/kourei/kourei_sien/kaigo_hoken/kaigokeikaku.html" },
  }],
  kagawa: [{
    text: "香川県は、老人福祉計画と介護保険事業支援計画を「高齢者保健福祉計画」として一体的に作成しています。現在の「第9期香川県高齢者保健福祉計画」の計画期間は令和6年度〜令和8年度です。",
    source: { name: "香川県「香川県高齢者保健福祉計画」", url: "https://www.pref.kagawa.lg.jp/choju/choju/keikaku/kfvn.html" },
  }],
  oita: [{
    text: "大分県の計画は「おおいた高齢者いきいきプラン（大分県高齢者福祉計画・介護保険事業支援計画）＜第９期＞」で、計画期間は令和6年度〜令和8年度です。県によると、65歳以上の人口割合（高齢化率）は令和4（2022）年10月1日現在で33.9％（全国平均29.0％）です。",
    source: { name: "大分県「おおいた高齢者いきいきプラン＜第９期＞」", url: "https://www.pref.oita.jp/site/ikiikipuran/ikiiki9.html" },
  }],
  shiga: [{
    text: "滋賀県の計画は「レイカディア滋賀 高齢者福祉プラン」（令和6年3月策定）で、計画期間は令和6年度から8年度です。県は、保健・医療・福祉が一体となって地域での暮らしを支える「医療福祉」の推進を中心に、「地域包括ケアシステム」の構築に取り組んでいます。",
    source: { name: "滋賀県「レイカディア滋賀 高齢者福祉プラン」（令和6年3月策定）", url: "https://www.pref.shiga.lg.jp/ed00/4541.html" },
  }],
  ishikawa: [{
    text: "石川県の計画は「石川県長寿社会プラン2024」です。老人福祉計画・介護保険事業支援計画・都道府県認知症施策推進計画を一体的に策定したもので、計画期間は2024（令和6）年度から2026（令和8）年度までの3年間です。同プランによると、令和5年10月1日現在の県の高齢化率（総人口に占める65歳以上人口の割合）は30.7％です。",
    source: { name: "石川県「石川県長寿社会プラン２０２４」（PDF）", url: "https://www.pref.ishikawa.lg.jp/ansin/plan/documents/ikkatu.pdf" },
  }],
  yamaguchi: [{
    text: "山口県の計画は「第八次やまぐち高齢者プラン（令和6年度～令和8年度）」で、3年間の県の高齢者保健福祉推進の基本となる計画です。次の「第九次やまぐち高齢者プラン」は、令和8年11月20日の山口県高齢者保健福祉推進会議で素案が会議資料になっています。",
    source: { name: "山口県「第八次やまぐち高齢者プラン（令和6年度～令和8年度）」", url: "https://www.pref.yamaguchi.lg.jp/soshiki/49/249347.html" },
  }],
  saga: [{
    text: "佐賀県の計画は「第9期さがゴールドプラン21」（佐賀県高齢者保健福祉計画・佐賀県介護保険事業支援計画）で、計画期間は2024年度から2026年度の3か年です。「さがゴールドプラン21」は平成12年に策定され、3年ごとに見直されています。",
    source: { name: "佐賀県「第9期さがゴールドプラン21」", url: "https://www.pref.saga.lg.jp/kiji00361016/index.html" },
  }],
  ehime: [{
    text: "愛媛県は令和6年3月に「愛媛県高齢者保健福祉計画及び介護保険事業支援計画」を策定しています。計画期間は令和6年度から8年度までの3年間で、政策目標は「高齢者一人ひとりの愛顔（えがお）が輝き、心豊かに安心して暮らせる共生社会づくり」です。",
    source: { name: "愛媛県「愛媛県高齢者保健福祉計画及び介護保険事業支援計画」", url: "https://www.pref.ehime.jp/page/11526.html" },
  }],
  yamanashi: [{
    text: "山梨県は令和6年3月に「健康長寿やまなしプラン（令和6年度～令和8年度）」を策定しています。老人福祉計画と介護保険事業支援計画を一体のものとした計画です。同プランによると、令和5年4月1日現在の県の高齢者人口は253,347人、高齢化率は31.3％です。",
    source: { name: "山梨県「健康長寿やまなしプラン（令和6年度～令和8年度）」第1章・第2章（PDF）", url: "https://www.pref.yamanashi.jp/documents/63925/1_1.pdf" },
  }],
};

const n = (x: number) => x.toLocaleString();

export function prefFacts(slug: string, prefName: string): Fact[] | null {
  const m = MHLW[slug];
  const plan = PLAN[slug];
  if (!m || !plan) return null;
  const [p1, p85, nintei] = m;
  return [
    {
      text: `${prefName}の介護保険の第1号被保険者（65歳以上）は${n(p1)}人（うち85歳以上${n(p85)}人）、要介護（要支援）認定者は${n(nintei)}人（40〜64歳の第2号被保険者を含む）です（令和8年9月末現在・暫定値）。`,
      source: { name: MHLW_NAME, url: MHLW_URL },
    },
    ...plan,
  ];
}
