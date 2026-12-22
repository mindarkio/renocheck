/**
 * Homeowner guides (/guides/*). Every fact here must trace to an official source in `sources`.
 * Last fact-check: 2026-10-16. Guides added 2026-10-23 were checked the same day.
 * how-to-read-renovation-quotation copy revised 2026-11-06 (Aaron-approved SEO).
 * The company-name / BR / quote-date bullet follows the /quote checklist; the estimate-versus-quote section restates the Consumer Council article.
 */

export type GuideSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export type GuideSource = { label: string; url: string };

/** Visible Q&A. FAQPage JSON-LD must reuse these strings unchanged. */
export type GuideFaq = { question: string; answer: string };

export type Guide = {
  slug: string;
  title: string;
  /** Short card tag. */
  category: string;
  /** Meta description (≈ 80–120 字). */
  description: string;
  /** Answer-first lead paragraph (AEO). */
  answer: string;
  sections: GuideSection[];
  /** Optional. Omitted guides do not emit FAQPage JSON-LD. */
  faqs?: GuideFaq[];
  sources: GuideSource[];
  datePublished: string;
  dateModified: string;
};

export function guideFaqJsonLd(guide: Guide): Record<string, unknown> | null {
  if (!guide.faqs?.length) return null;
  return {
    "@type": "FAQPage",
    inLanguage: "zh-HK",
    mainEntity: guide.faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

const BD_REGISTER_SEARCH: GuideSource = {
  label: "屋宇署：註冊專業人士及承建商名冊搜尋",
  url: "https://www.bd.gov.hk/tc/resources/online-tools/registers-search/registrationsearch.html",
};
const BD_WHO_CAN: GuideSource = {
  label: "屋宇署：誰可進行小型工程？",
  url: "https://www.bd.gov.hk/tc/building-works/minor-works/minor-works-items/who-can-carry-out-minor-works/index.html",
};
const BD_MW_ITEMS: GuideSource = {
  label: "屋宇署：小型工程項目",
  url: "https://www.bd.gov.hk/tc/building-works/minor-works/minor-works-items/index.html",
};
const BD_MW_TYPES: GuideSource = {
  label: "屋宇署：小型工程類型",
  url: "https://www.bd.gov.hk/tc/building-works/minor-works/minor-works-items/types-of-minor-works/index.html",
};
const BD_MW_PROCEDURES: GuideSource = {
  label: "屋宇署：小型工程程序",
  url: "https://www.bd.gov.hk/tc/building-works/minor-works/procedures/index.html",
};
const BD_OWNER_PAMPHLET: GuideSource = {
  label: "屋宇署：小型工程監管制度——樓宇業主／業主立案法團須知（PDF）",
  url: "https://www.bd.gov.hk/doc/tc/resources/pamphlets-and-videos/MWCS_owner_c.pdf",
};
const BD_EXEMPTED_BRACKET: GuideSource = {
  label: "屋宇署：指定豁免工程——用於承托空調機或照明裝置的支架",
  url: "https://www.bd.gov.hk/tc/building-works/minor-works/designated-exempted-works/index_mwcs_works_13.html",
};
const CC_COMPLAINTS: GuideSource = {
  label: "消費者委員會：投訴及服務",
  url: "https://www.consumer.org.hk/tc/complaints-and-services",
};
const CC_RENO_PRESS: GuideSource = {
  label: "消費者委員會：裝修工程質素不符要求釀糾紛 訂立詳細合約定期跟進免爭拗",
  url: "https://www.consumer.org.hk/tc/press-release/530-renovation-complaint",
};
const CC_QUOTATION: GuideSource = {
  label: "消費者委員會：裝修報價單要詳細 12大範疇逐一教你睇",
  url: "https://www.consumer.org.hk/tc/article/529-Renovation/529_renovation_reminders",
};
const SCT: GuideSource = {
  label: "司法機構：小額錢債審裁處",
  url: "https://www.judiciary.hk/zh/court_services_facilities/sc.html",
};
const JURISDICTION_2018: GuideSource = {
  label: "政府新聞公報（2018-07-06）：區域法院及小額錢債審裁處司法管轄權提高",
  url: "https://www.info.gov.hk/gia/general/201807/06/P2018070500771.htm",
};
const BRN_ENQUIRY: GuideSource = {
  label: "稅務局：查詢商業登記號碼（商業登記署）",
  url: "https://btp.etax.ird.gov.hk/fe/pw/brn?language=ZH_HK",
};
const CR_ESEARCH: GuideSource = {
  label: "公司註冊處：電子服務網站——電子查冊",
  url: "https://www.cr.gov.hk/tc/electronic/e-servicesportal/e-search.htm",
};
const IRD_STAMP: GuideSource = {
  label: "稅務局：印花稅",
  url: "https://www.ird.gov.hk/chi/tax/sdu.htm",
};
const IRD_SOIPN01: GuideSource = {
  label: "稅務局：印花稅署釋義及執行指引第1號（修訂本）不動產買賣協議加蓋印花",
  url: "https://www.ird.gov.hk/chi/pdf/soipn01.pdf",
};
const LD_EC_FAQ: GuideSource = {
  label: "勞工處：《僱員補償條例》常見問題（強制投購保險）",
  url: "https://www.labour.gov.hk/tc/faq/cap282a_whole.htm",
};
const LD_EC_GUIDE: GuideSource = {
  label: "勞工處：僱員補償條例簡介（PDF）",
  url: "https://www.labour.gov.hk/tc/public/pdf/ecd/pco360.pdf",
};

const PUBLISHED = "2026-10-16";
const PUBLISHED_SEO = "2026-10-23";
/** Approved SEO copy revision for how-to-read-renovation-quotation. */
const QUOTATION_GUIDE_MODIFIED = "2026-11-06";

export const GUIDES: Guide[] = [
  {
    slug: "check-renovation-contractor-licence",
    title: "點樣查裝修公司有冇牌？屋宇署承建商名冊查法",
    category: "查牌照",
    description:
      "教你用屋宇署名冊搜尋，查裝修公司係咪註冊小型工程承建商（RMWC）或註冊一般建築承建商（RGBC），睇清登記級別、類型、有效期同紀律處分紀錄。",
    answer:
      "香港冇一個叫「裝修牌」嘅統一牌照；如果工程屬《建築物條例》下嘅小型工程或建築工程，就要由屋宇署名冊上相應級別嘅註冊承建商進行。你可以喺屋宇署「註冊專業人士及承建商名冊搜尋」免費輸入公司名稱，核對登記號碼、登記級別／類型同有效期。",
    sections: [
      {
        heading: "邊啲工程要搵註冊承建商？",
        paragraphs: [
          "屋宇署將小型工程分為第 I、II、III 級，現時共有 187 個小型工程項目。進行小型工程的承建商，必須註冊了相應的級別、類型或項目。純室內裝飾未必屬建築工程，但涉及窗戶、外牆支架、招牌、排水等項目時，就要先確認是否屬小型工程。",
        ],
      },
      {
        heading: "名冊入面有咩可以查？",
        bullets: [
          "註冊小型工程承建商（公司）RMWC(CO)：公司名稱、登記號碼、屆滿日期、獲授權簽署人姓名及已註冊的級別／類型。",
          "註冊小型工程承建商（個人）RMWC(Ind)：只可進行第 III 級工程，名冊列出已註冊的第 III 級項目。",
          "註冊一般建築承建商（RGBC）：可進行第 I 至 III 級小型工程，亦可承接須屋宇署批准的建築工程。",
          "紀律處分：名冊會標示過去一段期間曾被譴責、罰款、除名或禁止進行某些工程的人士或承建商。",
        ],
      },
      {
        heading: "查冊步驟",
        bullets: [
          "打開屋宇署名冊搜尋頁，選擇「小型工程承建商」或「一般建築承建商」。",
          "輸入公司名稱（中文或英文），或按需要篩選級別及項目。",
          "核對報價單／合約上的公司名稱同登記號碼是否與名冊一致，並留意屆滿日期。",
          "確認對方登記的級別／類型涵蓋你要做的工程，例如窗戶或支架屬哪一級。",
        ],
      },
      {
        heading: "有牌唔等於冇風險",
        paragraphs: [
          "名冊只證明登記狀態，不反映工程質素、財務狀況或過往糾紛。委聘前亦可以用 Renocheck 查閱公開網上討論摘要作風險參考，再自行核實。",
        ],
      },
    ],
    sources: [BD_REGISTER_SEARCH, BD_WHO_CAN, BD_MW_ITEMS, BD_OWNER_PAMPHLET],
    datePublished: PUBLISHED,
    dateModified: PUBLISHED,
  },
  {
    slug: "minor-works-class-1-2-3",
    title: "小型工程第 I、II、III 級係咩？業主要知嘅程序",
    category: "小型工程",
    description:
      "屋宇署小型工程監管制度簡明解說：三個級別分別由邊類專業人士／承建商負責、開工前 7 日通知、完工後 14 日內提交證明書，同埋指定豁免工程。",
    answer:
      "小型工程按規模、複雜程度同風險分為第 I、II、III 級（第 I 級最複雜）。第 I 級要委任訂明建築專業人士（如認可人士）及訂明註冊承建商；第 II、III 級要委任相應級別嘅訂明註冊承建商。第 I、II 級須喺開工前最少 7 日通知屋宇署；三個級別都要喺完工後 14 日內提交完工證明書。",
    sections: [
      {
        heading: "三個級別由邊個做？",
        bullets: [
          "第 I 級：訂明建築專業人士（認可人士，需要時另加註冊結構／岩土工程師）設計及監督，並由 RGBC 或已註冊第 I 級的 RMWC（公司）施工。",
          "第 II 級：RGBC 或已註冊第 II 級的 RMWC（公司）。",
          "第 III 級：RGBC、已註冊第 III 級的 RMWC（公司），或已註冊相關項目的 RMWC（個人）。",
        ],
      },
      {
        heading: "程序同時限",
        bullets: [
          "第 I、II 級：開工前最少 7 日提交開工通知、訂明圖則及相片；毋須屋宇署事先批准。",
          "第 III 級：毋須開工通知，但承建商須於完工後 14 日內提交通知及完工證明書，連同施工前後相片。",
          "所有級別：完工後 14 日內提交完工證明書。",
        ],
        paragraphs: [
          "業主或其代理人（例如設計公司）須委任訂明人士進行小型工程。你可以要求承建商提供提交屋宇署的文件副本留底。",
        ],
      },
      {
        heading: "指定豁免工程",
        paragraphs: [
          "部分細小工程（例如符合尺寸及位置條件的冷氣機支架、晾衣架）屬「指定豁免工程」，毋須委任註冊承建商或通知屋宇署。條件以屋宇署網頁為準，唔確定就先查清楚。",
        ],
      },
    ],
    sources: [BD_MW_ITEMS, BD_MW_TYPES, BD_WHO_CAN, BD_MW_PROCEDURES, BD_EXEMPTED_BRACKET],
    datePublished: PUBLISHED,
    dateModified: PUBLISHED,
  },
  {
    slug: "renovation-abandoned-what-to-do",
    title: "裝修爛尾點算？業主追討步驟（消委會、小額錢債審裁處）",
    category: "糾紛追討",
    description:
      "裝修公司收錢唔做、工程爛尾或質素有問題時可以點做：整理證據、書面要求、向消委會投訴調停，以及 $75,000 或以下申索可到小額錢債審裁處。",
    answer:
      "裝修爛尾時，先整理合約、付款紀錄同相片，書面要求對方限期完成或退款；私人消費糾紛可以向消費者委員會投訴（熱線 2929 2222），由消委會擔任調停人。如要追討金錢而金額不超過 $75,000，可以入稟小額錢債審裁處，審裁處不准律師代表；金額較大就要考慮區域法院等途徑並諮詢律師。",
    sections: [
      {
        heading: "第一步：保存證據",
        bullets: [
          "合約、報價單、設計圖及任何書面改動。",
          "付款收據、轉賬紀錄。",
          "工程進度相片、WhatsApp／電郵往來。",
          "未完成或有問題項目的清單（執漏清單）。",
        ],
      },
      {
        heading: "第二步：書面交涉",
        paragraphs: [
          "以書面列明未完成項目、合約條款及合理限期。消委會提醒，工程改動及額外收費都應書面確認，執漏同尾數安排亦應寫入合約。",
        ],
      },
      {
        heading: "第三步：向消委會投訴",
        paragraphs: [
          "消委會以調停人身份處理消費者投訴，協助商戶與投訴人解決糾紛；可經網上表格或熱線 2929 2222（星期一至五 09:00–17:30）投訴。以公司名義購買或用於業務的服務，可能超出消委會範疇。",
        ],
      },
      {
        heading: "第四步：小額錢債審裁處",
        bullets: [
          "處理不超過 $75,000 的金錢申索（2018 年 12 月 3 日起由 $50,000 提高）。",
          "程序較非正式，不准由律師代表。",
          "申索超過 $75,000 不可拆細；可放棄超出部分以在審裁處申索。",
          "更大金額屬區域法院等法院範圍（區域法院一般民事上限為 $300 萬），建議諮詢律師。",
        ],
      },
    ],
    sources: [CC_COMPLAINTS, CC_RENO_PRESS, SCT, JURISDICTION_2018],
    datePublished: PUBLISHED,
    dateModified: PUBLISHED,
  },
  {
    slug: "renovation-contract-checklist",
    title: "裝修合約要寫咩？簽約前清單",
    category: "合約",
    description:
      "根據消委會建議整理的裝修合約清單：工程範圍、用料、連工包料定代買、工期、分階段付款、改動書面確認、執漏與尾數、保養條款。",
    answer:
      "裝修合約要清楚寫明每項工程同價錢、用料（連工包料、代買定客人提供）、工期、分階段付款安排、改動要書面確認、執漏清單同尾數安排，以及保養範圍同條款。消委會建議不論工程大小，都應簽署合約先動工。",
    sections: [
      {
        heading: "必寫項目",
        bullets: [
          "工程範圍：逐項列出工程及價錢，附設計圖。",
          "用料：註明「連工包料」、「代買」或「材料由客人提供」，指定品牌型號就寫入合約。",
          "工期：開工及完工日期，延誤安排。",
          "付款：按工程進度分階段付款，每期付款前核對進度及費用。",
          "改動：任何工程改動或額外收費須書面確認並補充入合約。",
          "執漏與尾數：工程尾聲擬訂執漏清單，尾數按清單完成情況支付。",
          "保養：保養期、範圍及由誰承擔維修費用（訂造傢俬亦要留意）。",
        ],
      },
      {
        heading: "可參考嘅範本",
        paragraphs: [
          "消委會文章提到，香港測量師學會印製的維修及裝修工程標準合同，以及香港樓宇檢驗學會等制訂的《香港裝修指引》，可作參考藍本。",
        ],
      },
      {
        heading: "涉及小型工程時",
        paragraphs: [
          "如工程包括窗戶、外牆支架等小型工程項目，合約應寫明由哪一位註冊承建商負責，並要求提供提交屋宇署的文件副本。",
        ],
      },
    ],
    sources: [CC_RENO_PRESS, CC_QUOTATION, BD_WHO_CAN],
    datePublished: PUBLISHED,
    dateModified: PUBLISHED,
  },
  {
    slug: "questions-before-hiring-contractor",
    title: "揀裝修公司前要問嘅 10 條問題",
    category: "揀公司",
    description:
      "委聘裝修公司前必問 10 條：商業登記、屋宇署註冊、報價計法、連工包料、付款期數、改動收費、執漏尾數、保養、分判同工期。",
    answer:
      "揀裝修公司前，至少要問清楚佢嘅商業登記同屋宇署註冊、報價係咪列明數量同單價、係咪連工包料、點樣分期付款、改動點收費、執漏同尾數點安排、保養幾耐，以及邊個實際施工同工期。答案最好全部寫入報價單或合約。",
    sections: [
      {
        heading: "10 條問題",
        bullets: [
          "1. 公司嘅商業登記號碼係咩？（可用稅務局／公司註冊處工具核對）",
          "2. 工程涉及小型工程嗎？貴公司喺屋宇署名冊註冊咗咩級別／類型？",
          "3. 報價有冇列明每項數量、單價、分項合計同總數？",
          "4. 係「連工包料」、「代買」定材料由我提供？",
          "5. 報價係「包生仔」定「實量實度」？",
          "6. 點樣分期付款？每期對應咩進度？",
          "7. 後加或改動工程點收費？會唔會書面確認？",
          "8. 執漏清單同尾數點安排？",
          "9. 保養期幾耐？包括咩？",
          "10. 實際由邊個施工？開工同完工日期係幾時？",
        ],
      },
      {
        heading: "點解要問",
        paragraphs: [
          "消委會指，裝修投訴多涉及工程中後階段嘅質素同用料爭議；事前講清楚並寫入合約，可以減少爭拗。",
        ],
      },
    ],
    sources: [CC_QUOTATION, CC_RENO_PRESS, BD_REGISTER_SEARCH, BRN_ENQUIRY],
    datePublished: PUBLISHED,
    dateModified: PUBLISHED,
  },
  {
    slug: "business-registration-number-search",
    title: "商業登記號碼點查？商業登記同公司註冊有咩分別",
    category: "查商業登記",
    description:
      "教你用稅務局商業登記號碼查詢同公司註冊處電子查冊核對裝修公司身份；講解商業登記署與公司註冊處的分別，以及 2023 年起的商業登記號碼統一識別。",
    answer:
      "商業登記由稅務局商業登記署負責，涵蓋所有營業業務；有限公司則另外喺公司註冊處註冊。你可以喺稅務局「商業登記號碼查詢」（商業登記署）輸入完整業務名稱同所在地區（香港、九龍或新界）查商業登記號碼；有限公司亦可喺公司註冊處電子服務網站查冊。自 2023 年 12 月 27 日起，商業登記號碼取代公司註冊編號，成為識別公司嘅主要號碼。",
    sections: [
      {
        heading: "兩個登記有咩分別？",
        bullets: [
          "商業登記署（稅務局）：所有在港經營業務均須商業登記，包括獨資及合夥。",
          "公司註冊處：有限公司等法團的註冊資料，例如公司名稱、狀態及已登記文件。",
        ],
      },
      {
        heading: "點樣查？",
        bullets: [
          "稅務局商業登記號碼查詢（商業登記署）：輸入完整中文或英文業務名稱及地區。",
          "公司註冊處電子查冊：可用公司名稱或商業登記號碼搜尋，亦有舊公司註冊編號與商業登記號碼對照功能。",
          "Renocheck：首頁可直接輸入商業登記號碼，查閱公開資料風險參考。",
        ],
      },
      {
        heading: "核對要點",
        paragraphs: [
          "報價單、合約、收據上的公司名稱應一致。名稱或號碼對唔上，就要先問清楚實際簽約方係邊個。",
        ],
      },
    ],
    sources: [BRN_ENQUIRY, CR_ESEARCH],
    datePublished: PUBLISHED,
    dateModified: PUBLISHED,
  },
  {
    slug: "how-to-read-renovation-quotation",
    title: "裝修報價單點睇？要列明數量、單價同隱藏收費",
    category: "報價",
    description:
      "香港裝修報價單點睇指南：數量、單價、分項合計、連工包料、包生仔定實量實度、後加工程同隱藏條款；對完可用報價自查清單逐項核對。",
    answer:
      "裝修報價單要列明每個項目嘅數量、單價、分項合計同總數，並註明係咪連工包料；只得分項合計嘅只係估價。亦要留意報價係「包生仔」定「實量實度」、後加工程點收費、有冇隱藏收費或免責條款，並貨比三家。",
    sections: [
      {
        heading: "報價單要有",
        bullets: [
          "每項數量、單價、分項合計及總數。",
          "人工及用料是否包括；「包料」指定供應物料定指定價錢範圍。",
          "每個項目的計算方式。",
          "後加工程項目如何收費。",
          "有否罰款或免責條款、需另外收費的項目。",
          "公司全名、商業登記、報價日期／有效期。",
        ],
      },
      {
        heading: "「包生仔」定「實量實度」",
        paragraphs: [
          "消委會文章引述香港測量師學會提醒，要分清報價屬「包生仔」還是「實量實度」，並留意數量，否則容易超支。較大型或複雜的工程，可考慮聘請建築測量師等顧問。",
        ],
      },
      {
        heading: "比較報價",
        paragraphs: [
          "先確立工程目標、範圍同預算，再向幾間公司索取同一範圍嘅報價比較。揀定之後，可以查吓該公司嘅屋宇署註冊同公開討論作參考。",
          "同一範圍點樣比較三份報價，見 [裝修報價要幾耐](/guides/renovation-quote-timing-compare-three)。對完可以用 [報價自查清單](/guides/renovation-quotation-checklist) 逐項核對。",
        ],
      },
      {
        heading: "報價單同估價差在邊",
        paragraphs: [
          "香港樓宇檢驗學會指出，如果只提供分項合計、冇數量同單價，這只是估算，價錢有待商榷。",
          "寫明數量、單價同分項合計的，先至係可以逐項對的報價單。",
        ],
      },
    ],
    faqs: [
      {
        question: "裝修報價單一定要有咩？",
        answer:
          "裝修報價單要列明每項數量、單價、分項合計同總數，並註明係咪連工包料，以及公司全名、商業登記、報價日期／有效期。可以開報價自查清單逐項核對。",
      },
      {
        question: "點樣先唔好中隱藏收費？",
        answer:
          "睇清楚有冇另外收費、罰款或免責條款，後加工程點計，以及係「包生仔」定「實量實度」。寫得含糊或者冇提及的項目，用報價自查清單逐項核對再問對方。",
      },
      {
        question: "對完報價可以點做？",
        answer:
          "同一範圍可以再比較其他報價的數量、單價同包唔包料。未寫齊的項目，用報價自查清單逐項核對，再請對方出更新報價。",
      },
    ],
    sources: [CC_QUOTATION, CC_RENO_PRESS],
    datePublished: PUBLISHED,
    dateModified: QUOTATION_GUIDE_MODIFIED,
  },
  {
    slug: "renovation-contract-clauses-hong-kong",
    title: "裝修合約範本同條款注意事項（香港）",
    category: "合約",
    description:
      "香港裝修合約要逐項核對，不是下載即用的法律範本。簽約前睇清工程範圍、按進度付款、改動書面確認、工期同延誤、保養期、保險同終止安排。",
    answer:
      "下文係簽約前可以逐項核對的要點，不是一份可以下載簽署的合約範本，亦不構成法律意見。消委會提醒，工程前要有詳細、清晰和準確的報價，並將執漏、尾數同保養寫入合約。消委會文章提到，香港測量師學會印製的維修及裝修工程標準合同，以及香港樓宇檢驗學會等制訂的《香港裝修指引》，可作參考，但要以你同承辦商實際簽的書面為準。",
    sections: [
      {
        heading: "工程範圍",
        paragraphs: [
          "消委會指，合約要訂明各項工程同價錢，並註明「連工包料」、「代買」定「材料由客人提供」。有指定品牌、型號或圖則，就寫入合約。只得一個總價、冇逐項說明的，之後很難對回做咗咩。",
        ],
      },
      {
        heading: "付款同進度",
        paragraphs: [
          "消委會建議按工程進度分階段付款，每一期付費前先同對方檢視進度同核對費用。訂金佔總價幾多，該文章冇訂官方百分比。你要睇合約寫明未開工之前付幾多、每一期對應完成邊一項，以及尾數係咪等到執漏清單完成先付。",
        ],
      },
      {
        heading: "改動同後加工程",
        paragraphs: [
          "消委會指，施工期間如果有工程改動、額外費用，或者因為物料等原因做唔到原先協議，都要書面確認，並補充入合約。口頭講「之後再計」很容易爭拗。後加或改動工程（variation order）點計價、會唔會拉長工期，最好喺簽約時已經寫低。",
        ],
      },
      {
        heading: "工期同延誤",
        paragraphs: [
          "消委會文章提到要編排施工期同完工時間，並確立工期。合約應寫開工日期、預計完工日期，以及延誤點處理。如果改動會拉長工期，消委會指應事先商議費用同時間，再以書面記錄。",
        ],
      },
      {
        heading: "保養期",
        paragraphs: [
          "消委會提醒，執漏、尾數同日後保養的範圍同條款，都要寫入合約，包括有冇保養期、保養範圍，以及訂造傢俬日後維修由邊個負責同承擔費用。上述文章冇指定一個統一保養月數，所以以合約寫明的為準，唔好只靠口頭一句。",
        ],
      },
      {
        heading: "保險",
        paragraphs: [
          "消委會文章把保險、工期同合約條款列為報價要留意的事項。簽約前問清楚：有冇僱員補償保險、保單涵蓋地盤上邊啲人（包括次承判商的工人）、有冇其他工程相關保險，以及邊一方負責。勞工處說明，根據《僱員補償條例》第40條，僱主必須投購僱員補償保險，否則不得僱用僱員從事任何工作，不論合約期或工作時數長短、全職或兼職。勞工處的《僱員補償條例簡介》亦指出，工程的總承判商同次承判商應以書面釐清邊一方的保單涵蓋邊啲僱員。你可以要求出示保單。業主同工人如果唔係僱傭關係，本文不判斷邊個先係僱主。",
        ],
      },
      {
        heading: "做唔完或想停工",
        paragraphs: [
          "合約如果完全冇寫工程停咗、嚴重延誤，或者做唔完點處理，簽約前要問清楚：未完成項目、已付款項、物料同場地點樣交還，並以書面補充入合約。消委會文章冇提供一條標準終止條款，本文亦不提供可以照抄的終止範本。",
        ],
      },
      {
        heading: "印花稅",
        paragraphs: [
          "稅務局就物業徵收的印花稅，適用於物業買賣協議、樓契同租約等文書。一份只訂明裝修工程範圍同價錢、並不買賣或轉讓物業、亦不是租約的合約，並不屬於該等物業文書。如果同一份文件同時涉及物業轉讓、提名或租住，就要按該份文書向稅務局查核。本文不判斷你手上那一份使唔使印花。",
        ],
      },
      {
        heading: "簽之前可以再對一次",
        paragraphs: [
          "報價未簽成合約之前，可以先睇 [報價內容指南](/guides/renovation-quotation-checklist)。較短的簽約清單見 [裝修合約要寫咩](/guides/renovation-contract-checklist)。想查公司的公開討論，去 [Renocheck 搜尋](/)。",
        ],
      },
    ],
    faqs: [
      {
        question: "呢篇係咪一份可以下載簽署的裝修合約範本？",
        answer:
          "不是。呢篇只係簽約前的核對清單，不提供合約範本，亦不構成法律意見。條款以你同承辦商書面寫低的為準。",
      },
      {
        question: "住宅裝修工程合約使唔使印花稅？",
        answer:
          "稅務局列出的物業印花稅文書，係物業買賣協議、樓契同租約等。只訂明裝修工程同價錢、唔涉及物業轉讓或租住的合約，唔屬於呢幾類；如果同一份文件涉及物業轉讓、提名或租住，就要向稅務局查核。本文不判斷個別文件。",
      },
    ],
    sources: [
      CC_RENO_PRESS,
      CC_QUOTATION,
      IRD_STAMP,
      IRD_SOIPN01,
      LD_EC_FAQ,
      LD_EC_GUIDE,
    ],
    datePublished: PUBLISHED_SEO,
    dateModified: PUBLISHED_SEO,
  },
  {
    slug: "renovation-quote-timing-compare-three",
    title: "裝修報價要幾耐？點樣比較 3 份報價",
    category: "報價",
    description:
      "裝修報價冇官方交件時限。呢篇說明點解有快有慢，以及點樣用同一工程範圍比較三份報價的數量、單價同包唔包料，對完可以再睇一次報價內容指南。",
    answer:
      "香港冇官方時限，規定裝修公司要幾耐內交出報價。範圍有冇講清楚、使唔使上門度尺、圖則齊唔齊，都會影響時間。一般只給概數的初步報價會快啲，要列明數量同單價的詳細報價會耐啲。本文冇官方或統計數字可以引用，所以唔寫具體日數；可以直接問對方預計幾時交，遲咗亦唔代表呢份報價唔值得再睇。",
    sections: [
      {
        heading: "點解有快有慢",
        bullets: [
          "只係一個房間換磚，同全屋連傢俬，所需時間唔同。",
          "未上門度尺、未有圖則，對方多數只能給概數。",
          "消委會引述香港測量師學會：正式報價前宜先確立工程目標、範圍同預算。",
          "本文冇官方或統計的報價時間數字，以上只係影響快慢的因素。",
        ],
      },
      {
        heading: "三份要同一範圍",
        paragraphs: [
          "消委會文章引述學會意見，建議貨比三家。比較之前，三間公司要收到同一份範圍說明：拆邊度、做邊幾個空間、包唔包訂造傢俬、水電改動到咩程度。範圍唔同的總價，比較唔到。",
        ],
      },
      {
        heading: "逐項先比較",
        bullets: [
          "每項數量、單價、分項合計同總數。只得合計的，香港樓宇檢驗學會指只是估算。",
          "係咪連工包料、代買，定材料由你提供。",
          "「包生仔」定「實量實度」。",
          "後加工程點收費，有冇另外收費或免責條款。",
          "工期同點樣分期付款。",
          "唔好只睇最平的總價。",
        ],
      },
      {
        heading: "對完可以點做",
        paragraphs: [
          "同一範圍的項目，可以睇 [報價內容指南](/guides/renovation-quotation-checklist)。想知報價單應列咩，見 [裝修報價點睇](/guides/how-to-read-renovation-quotation)。揀定公司之後，可以喺 [Renocheck 搜尋](/) 查公開討論同名冊對照的風險參考。",
        ],
      },
    ],
    faqs: [
      {
        question: "裝修報價要幾耐先有？",
        answer:
          "香港冇官方時限，亦冇官方統計數字。範圍越清楚、資料越齊，越快有報價；要上門度尺同列明數量單價的詳細報價，通常比初步概數耐。可以直接問對方預計幾時交，並請佢書面列明。",
      },
      {
        question: "三份報價點樣先比較到？",
        answer:
          "先鎖定同一工程範圍，再對數量、單價、分項合計、總數、係咪連工包料，以及「包生仔」定「實量實度」。只比較總價，容易漏咗冇寫的項目。",
      },
    ],
    sources: [CC_QUOTATION, CC_RENO_PRESS],
    datePublished: PUBLISHED_SEO,
    dateModified: PUBLISHED_SEO,
  },
  {
    slug: "renovation-warning-signs-without-blacklist",
    title: "點樣分辨裝修黑店（唔靠黑名單）",
    category: "核實",
    description:
      "想分辨坊間講的裝修黑店，唔好靠黑名單網站。用屋宇署承建商名冊、書面報價、商業登記同分階段付款核對，本文不點名任何公司。",
    answer:
      "搜尋「裝修黑店」或「裝修公司黑名單」的人，多數想知道點樣核實一間承辦商。本文不會指向任何黑名單網站，亦不會點名或定性任何公司。你可以做的，係查屋宇署註冊、對書面報價，同埋睇付款係咪跟進度。",
    sections: [
      {
        heading: "唔好靠一份名單",
        paragraphs: [
          "網上流傳的名單會過時，亦未必對得上你要查的公司。本文不會提供或連結任何黑名單網站，亦不會話某一間公司係黑店。你可以核對的，係登記、書面報價同付款安排。",
        ],
      },
      {
        heading: "簽約前可以核對的情況",
        bullets: [
          "未有寫明公司全名的報價，就追住你付訂金。",
          "報價只有總價或分項合計，冇數量同單價。",
          "工程可能屬小型工程，但對方講唔到屋宇署登記級別，或者名稱同名冊對唔上。",
          "改動同額外收費只肯口頭答應，不肯寫低。",
          "要求一次過付清，或者完全冇寫執漏同尾數。",
        ],
      },
      {
        heading: "屋宇署名冊",
        paragraphs: [
          "如果工程屬小型工程或須由註冊承建商進行的建築工程，可以喺屋宇署「註冊專業人士及承建商名冊搜尋」免費核對公司名稱、登記號碼、級別或類型、屆滿日期。名冊會標示過去一段期間曾被譴責、罰款、除名或禁止進行某些工程的人士或承建商。名冊只證明登記狀態，不反映工程質素。步驟見 [點樣查裝修公司有冇牌](/guides/check-renovation-contractor-licence)。",
        ],
      },
      {
        heading: "書面報價同訂金",
        paragraphs: [
          "消委會建議按工程進度分階段付款，每一期之前核對進度同費用；訂金百分比該文章冇訂官方數字。未開工前付幾多、每一期完成咩先付、尾數留唔留到執漏，都要寫在報價或合約。你可以睇 [報價內容指南](/guides/renovation-quotation-checklist)。比較幾份報價的方法見 [裝修報價要幾耐](/guides/renovation-quote-timing-compare-three)。",
        ],
      },
      {
        heading: "商業登記同公開討論",
        paragraphs: [
          "報價單、合約同收據上的公司名稱應一致。商業登記號碼可以用稅務局的查詢頁核對，見 [商業登記號碼點查](/guides/business-registration-number-search)。想睇公開網上討論摘要，去 [Renocheck 搜尋](/)；嗰度係風險參考，不是黑名單，亦不會話一間公司係黑店。",
        ],
      },
    ],
    faqs: [
      {
        question: "可唔可以靠黑名單判斷裝修公司？",
        answer:
          "本文不會指向任何黑名單網站，亦不會點名或定性任何公司。屋宇署提供的是註冊承建商名冊，顯示登記狀態同紀律處分，不是一份黑名單。",
      },
      {
        question: "訂金應該俾幾多？",
        answer:
          "消委會文章建議按工程進度分階段付款，冇訂一個官方訂金百分比。要睇合約寫明未開工前付幾多、每一期對應完成邊一項，以及尾數係咪留到執漏。",
      },
    ],
    sources: [
      BD_REGISTER_SEARCH,
      BD_WHO_CAN,
      BD_OWNER_PAMPHLET,
      CC_QUOTATION,
      CC_RENO_PRESS,
      BRN_ENQUIRY,
    ],
    datePublished: PUBLISHED_SEO,
    dateModified: PUBLISHED_SEO,
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}

/**
 * Related guides: same category first, then other categories.
 * Within each group, newest `dateModified` first; same-day ties use later entries.
 * Excludes `slug`. At most `limit` (default 3).
 */
export function relatedGuides(
  slug: string,
  limit = 3,
  guides: readonly Guide[] = GUIDES,
): Guide[] {
  const indexed = guides.map((guide, index) => ({ guide, index }));
  const current = indexed.find(({ guide }) => guide.slug === slug);
  const byNewest = (
    a: { guide: Guide; index: number },
    b: { guide: Guide; index: number },
  ) => {
    // ISO YYYY-MM-DD strings: plain comparison is chronological and locale-free.
    if (a.guide.dateModified !== b.guide.dateModified) {
      return a.guide.dateModified < b.guide.dateModified ? 1 : -1;
    }
    return b.index - a.index;
  };
  const others = indexed.filter(({ guide }) => guide.slug !== slug);
  const same = current
    ? others
        .filter(({ guide }) => guide.category === current.guide.category)
        .sort(byNewest)
    : [];
  const rest = others
    .filter(({ guide }) => !current || guide.category !== current.guide.category)
    .sort(byNewest);
  return [...same, ...rest].slice(0, limit).map(({ guide }) => guide);
}
