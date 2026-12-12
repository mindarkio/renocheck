/**
 * PR-BC report trust UI copy + official URLs (Aaron review).
 * UI-only constants — not written to RiskReport; no REPORT_VERSION bump.
 */

/** Shown inside「報告範圍及限制」. Explains public-response placeholders; not stored on the report. */
export const THIRD_PARTY_REDACTION_NOTICE_ZH =
  "為保障私隱，報告引述嘅網上內容入面第三者嘅姓名、電話、地址等，已用 [姓名]、[電話]、[地址] 等代替。公司名稱同官方登記資料照原樣顯示。";

/** Verified HTTP 200 on 2026-10-18 (RenoCheck smoke). See docs/bd-register/sources.md */
export const CR_ESERVICES_URL = "https://www.e-services.cr.gov.hk/";
export const ICRIS_HOME_URL = CR_ESERVICES_URL;

export const ORO_INFO_HOME_URL =
  "https://www.oro.gov.hk/cht/our_services/electronic_services/compulsory.html";

export const IRD_BR_ENQUIRY_URL =
  "https://btp.etax.ird.gov.hk/fe/pw/brn?language=ZH_HK";
export const GOV_HK_BR_ENQUIRY_URL = IRD_BR_ENQUIRY_URL;

export const BD_MWC_REGISTER_SEARCH_URL =
  "https://www.bd.gov.hk/tc/resources/online-tools/registers-search/registrationsearch.html";

export const BD_MINOR_WORKS_OFFICIAL_URL =
  "https://www.bd.gov.hk/tc/building-works/minor-works/minor-works-items/who-can-carry-out-minor-works/index.html";

export const BD_EXEMPTED_WORKS_URL =
  "https://www.bd.gov.hk/tc/building-works/minor-works/designated-exempted-works/index.html";

export const JUDICIARY_DAILY_CAUSE_LIST_URL =
  "https://e-services.judiciary.hk/dcl/index.jsp?lang=tc";

export const REPORT_TRUST_FORBIDDEN_ZH = [
  "高風險",
  "小心",
  "騙子",
  "黑店",
  "黑名單",
  "違法",
  "犯法",
  "觸犯法例",
  "違規",
  "詐騙",
  "欺詐",
  "呃錢",
  "走佬",
  "不可信",
  "唔可信",
  "無風險",
  "零風險",
  "安全",
  "保證",
  "可靠",
  "推薦",
  "放心",
  "有問題",
] as const;

/** 只准以下整句否定用法出現；測試會先扣走呢啲句子先至檢查禁用詞 */
export const REPORT_TRUST_NEGATED_ALLOWLIST_ZH = [
  "唔代表對方有問題",
  "唔代表查詢對象一定有問題",
  "並不構成品質保證或聘用建議",
  "非對承辦商的推薦",
] as const;

export const CONTRACT_CHECKLIST_HEADING_ZH = "簽約前可參考提問";
/** @deprecated No longer a section heading. Questions sit under SIGNING_PREP_HEADING_ZH. */
export const CONTRACT_CHECKLIST_HEADING_WITH_ACTIONABLE_ZH = "通用簽約提問";

export const SIGNING_PREP_HEADING_ZH = "簽約前準備";
export const SELF_VERIFY_HEADING_ZH = "自行再查";

export const DEFAULT_CONTRACT_CHECKLIST_ZH: readonly string[] = [
  "訂金佔總價幾多？俾錢之前有冇睇過正式合約同圖則？",
  "每期付款係咪同實際完成嘅工序掛鈎？有冇保留尾期款項，等執漏或者保養期完咗先俾？",
  "保養期幾耐、包邊啲項目？手工同物料係咪分開計保養？",
  "對方有冇工程全保、第三者責任保險同僱員補償保險（勞保）？可唔可以出示保單？由邊方負責買？",
  "物料品牌、型號同單價有冇寫清楚？如果要改用代替品，係咪要事先書面同意？",
  "如果延誤或者做唔完，合約有冇寫明終止、退款或者交俾第三方接手嘅安排？",
];

export const NEXT_STEPS_HEADING_ZH = "下一步";
export const NEXT_STEPS_INTRO_ZH =
  "以下係簽約前常見嘅核實步驟，唔係本次查證結果。";

export type NextStepItem = {
  text: string;
  link?: { href: string; label: string };
};

export const NEXT_STEPS_MINOR_WORKS_LINK_LABEL_ZH = "屋宇署「誰可進行小型工程？」";

export const NEXT_STEPS_ITEMS: readonly NextStepItem[] = [
  {
    text:
      "要對方出示有效嘅商業登記證，核對合約上嘅商號名稱同商業登記號碼係咪一致",
  },
  { text: "合約要寫明工程範圍、物料規格、完工日期、保養期同執漏安排" },
  { text: "按工程進度分期付款，避免一次過俾大額訂金" },
  {
    text:
      "如果涉及小型工程（例如拆改單位間隔牆、開鑿樓板洞口），確認對方係屋宇署註冊承建商，並且已經就相關級別同類型註冊",
    link: {
      href: BD_MINOR_WORKS_OFFICIAL_URL,
      label: NEXT_STEPS_MINOR_WORKS_LINK_LABEL_ZH,
    },
  },
  { text: "保留報價單、合約、收據同對話紀錄" },
];

export const NEXT_STEPS_ITEMS_ZH: readonly string[] = NEXT_STEPS_ITEMS.map(
  (i) => i.text,
);

export const REPORT_SCOPE_LIMITS_HEADING_ZH = "報告範圍及限制";

export const REPORT_SCOPE_LIMITS_BULLETS_ZH: readonly string[] = [
  "獨資或合夥經營、個人師傅：如果冇公司名稱，或者對唔到公開名冊，報告可能只得好少資料；就算判詞或者其他來源寫住「獨資經營」，都唔等於已經核實對方身份。",
  "審訊案件表見上面『自行再查』。",
  "冇公開判詞嘅糾紛：私下協商、律師信，以及大部分小額錢債申索（一般唔會發布判詞），未必會出現喺本報告已匯入嘅司法機構判詞或者公開討論摘要入面。",
  "本報告唔涵蓋消費者委員會投訴紀錄。",
  "公司內部紀錄、私人訊息同已刪除嘅帖文，唔喺網上搜尋同本系統摘錄範圍內。",
  "工程質素同造工水準：公開討論摘要未必反映現場實際情況，亦唔構成工程驗收或者專業監理意見。",
  "非裝修業務：同名商號喺其他業務嘅評論，未必同今次裝修委聘有關。",
  "海外公司，或者只喺內地營運嘅公司：香港公開名冊同本地網上搜尋未必覆蓋到。",
];

export const REPORT_SCOPE_LIMITS_CLOSING_ZH =
  "以上限制唔代表查詢對象一定有問題，只係說明本報告嘅資料範圍。";

export const DAILY_CAUSE_LIST_SELF_SERVICE_HEADING_ZH =
  "想睇吓有冇小額錢債審裁處或者其他法院嘅聆訊排期？";

export const DAILY_CAUSE_LIST_SELF_SERVICE_BODY_ZH: readonly string[] = [
  "可以喺司法機構官方「審訊案件表」自行查閱（報告頂部「一鍵查證」有連結）。",
  "審訊案件表一般喺審訊日對上一個工作天下午6:30刊出，只列出當日同下一個工作天嘅聆訊，唔包括判決或者案件結果。",
  "有聆訊排期只代表有聆訊安排，唔代表任何一方有錯、勝訴或者敗訴。",
  "報告頂部「司法機構審訊案件表（官方）」掣會將公司名稱交俾司法機構網站搜尋；本站唔會讀取或者保存搜尋結果。你亦可以揀法院之後自行用瀏覽器搜尋（例如 Ctrl+F 或 ⌘+F）對照。",
];

export const DAILY_CAUSE_LIST_LINK_LABEL_ZH = "司法機構審訊案件表（官方）";

export const DAILY_CAUSE_LIST_FORM_NOTE_ZH =
  "撳掣會喺司法機構網站用公司名稱搜尋今日（香港時間）嘅審訊案件表；星期日、公眾假期或者今日未有案件表就會搵唔到，搵唔到亦唔代表冇案件。其他日子請喺司法機構網站揀日期再搜尋。唔包括判決或者案件結果。";

/** Visible one-liner beside the cause-list control. The long note stays in an info tip. */
export const DAILY_CAUSE_LIST_VISIBLE_NOTE_ZH =
  "只查今日（香港時間）案件表；搵唔到唔代表冇案件。";

/** Sentence that appears only in DAILY_CAUSE_LIST_HERO_NOTE_ZH; kept in the info tip. */
export const DAILY_CAUSE_LIST_NO_PUBLIC_JUDGMENT_ZH =
  "小額錢債審裁處案件一般冇公開判詞。";

export const DAILY_CAUSE_LIST_HERO_NOTE_ZH =
  "審訊案件表請喺司法機構網站自行查閱；小額錢債審裁處案件一般冇公開判詞。";

/** Looked up, zero matched judgments, and legalRegistryAsOf is present. */
export function legalEventsNoneFoundZh(asOfHkt: string): string {
  return `本站已匯入嘅判詞庫未有對應紀錄（截至 ${asOfHkt}）。冇判詞唔代表冇糾紛，見『自行再查』。`;
}

/** This report did not compare the judgment library. */
export const LEGAL_EVENTS_NOT_COMPARED_ZH =
  "今次報告未有對照本站判詞庫，冇顯示判詞唔代表冇紀錄。可以用下面『自行再查』嘅官方網站自行查閱。";

export const NON_LIMITED_NOTICE_HEADING_ZH = "非有限公司提示";

export const NON_LIMITED_CONTRACTOR_NOTICE_ZH =
  "根據你輸入或者名冊顯示嘅名稱，對方未必係有限公司（名稱冇「有限公司」或「Limited」）。如果對方係獨資或合夥經營，東主或合夥人一般要對業務債務負無限責任。簽約前請核對商業登記證上嘅商號名稱、號碼同東主／合夥人資料同合約一致，並以書面寫明付款、保養同終止安排。";

export const UNVERIFIED_COMPANY_REGISTRATION_ALERT_HEADING_ZH =
  "公司註冊處同屋宇署名冊都未有對應紀錄";

export const UNVERIFIED_COMPANY_REGISTRATION_ALERT_BODY_PARAGRAPHS_ZH: readonly string[] =
  [
    "今次喺公司註冊處存續本地公司開放數據同屋宇署註冊小型工程承建商名冊，都搵唔到同呢個名稱對應嘅紀錄。",
    "搵唔到紀錄唔代表對方有問題，可能係名稱寫法唔同，或者用咗另一個登記名稱。建議要對方出示商業登記證同公司註冊證明書核對。",
  ];

/** C.2c note：MWC miss + CR matched */
export const MWC_MISS_NOTE_HEADING_ZH =
  "屋宇署小型工程承建商名冊未有對應紀錄";

export const MWC_MISS_EXEMPT_ENGINEERING_PARAGRAPH_ZH =
  "一般室內裝修（小型工程除外），例如油漆、室內批灰、貼牆紙，或者維修、更換衞生設備，屬《建築物條例》訂明嘅豁免工程，一般唔需要由註冊承建商進行；但部分室內工程，例如拆改單位間隔牆、開鑿樓板洞口、加厚樓板，可能屬小型工程，要由合資格嘅屋宇署註冊承建商進行。詳情以屋宇署官方說明為準。";

export const MWC_MISS_NOTE_BODY_PARAGRAPHS_ZH: readonly string[] = [
  "未有對應紀錄唔代表對方有問題：可能係名稱寫法唔同、用咗另一個登記名稱，或者今次工程本身唔需要註冊承建商。",
  "公司註冊處有呢間公司嘅紀錄，但屋宇署註冊小型工程承建商名冊未有對應紀錄。",
  MWC_MISS_EXEMPT_ENGINEERING_PARAGRAPH_ZH,
];

export const MWC_MISS_NOTE_CR_SIMILAR_ZH =
  "公司註冊處有名稱相近嘅公司紀錄，請核對完整名稱同公司編號。";

/** PR #13 fallback when CR inconclusive + MWC miss */
export const MWC_MISS_FALLBACK_BODY_PARAGRAPHS_ZH: readonly string[] = [
  "未有對應紀錄唔代表對方有問題：可能係名稱寫法唔同、用咗另一個登記名稱，或者今次工程本身唔需要註冊承建商。",
  "今次只對照咗本站匯入嘅屋宇署註冊小型工程承建商名冊，冇對照公司註冊處或者稅務局商業登記署嘅即時紀錄。",
  MWC_MISS_EXEMPT_ENGINEERING_PARAGRAPH_ZH,
];

export const MWC_MISS_FALLBACK_CR_INCONCLUSIVE_ZH =
  "今次查過公司註冊處存續本地公司開放數據，但未能確定對應嘅公司紀錄；屋宇署註冊小型工程承建商名冊亦未有對應紀錄。";

export function mwcMissFallbackBodyParagraphsZh(
  lookupStatus?: string,
): readonly string[] {
  if (lookupStatus === "ok") {
    return [
      MWC_MISS_FALLBACK_BODY_PARAGRAPHS_ZH[0],
      MWC_MISS_FALLBACK_CR_INCONCLUSIVE_ZH,
      MWC_MISS_EXEMPT_ENGINEERING_PARAGRAPH_ZH,
    ];
  }
  return MWC_MISS_FALLBACK_BODY_PARAGRAPHS_ZH;
}

export function mwcMissNoteBodyParagraphsZh(
  matchTier?: "A" | "B" | "C",
): readonly string[] {
  if (matchTier === "C") {
    return [
      MWC_MISS_NOTE_BODY_PARAGRAPHS_ZH[0],
      MWC_MISS_NOTE_CR_SIMILAR_ZH,
      MWC_MISS_EXEMPT_ENGINEERING_PARAGRAPH_ZH,
    ];
  }
  return MWC_MISS_NOTE_BODY_PARAGRAPHS_ZH;
}

/** @deprecated use alert/note headings */
export const UNVERIFIED_COMPANY_REGISTRATION_HEADING_ZH =
  MWC_MISS_NOTE_HEADING_ZH;

export const UNVERIFIED_COMPANY_REGISTRATION_BODY_PARAGRAPHS_ZH =
  MWC_MISS_NOTE_BODY_PARAGRAPHS_ZH;

export const CR_DATA_ATTRIBUTION_ZH =
  "資料來源：香港特別行政區政府公司註冊處，經 DATA.GOV.HK 提供";

export const CR_LOOKUP_DEGRADED_ZH =
  "公司註冊處開放數據暫時未能查詢；請稍後再試或自行查閱公司註冊處電子服務。";

/** Shown inside the CR card when this run did not return registry data. */
export const CR_LOOKUP_UNAVAILABLE_HEADING_ZH = "公司註冊處資料今次未齊";

/**
 * Company-name report with no MWC row (v0.9.19). Draft for Aaron.
 * The risk band stays; this block is the register fact, not a second grade.
 */
export const OFF_REGISTER_BODY_ZH =
  "今次用你輸入嘅名稱，對唔到屋宇署註冊小型工程承建商名冊上的一間公司。可能係店名或品牌同登記全名唔同，又或者對方唔喺呢份名冊。未有對應紀錄唔代表對方有問題。";

export const OFF_REGISTER_NOT_A_GRADE_ZH =
  "上面嘅風險參考分檔只講今次公開討論摘要，同名冊有冇登記係兩件事。";

export const OFF_REGISTER_CR_MATCHED_LEAD_ZH =
  "公司註冊處有對應嘅公司紀錄，詳情喺下面「公司身份（公司註冊處）」。";

export const OFF_REGISTER_CR_CANDIDATES_LEAD_ZH =
  "公司註冊處有名稱相近、未經核實嘅公司，列喺下面「公司身份（公司註冊處）」。請對完整名稱同商業登記號碼。";

export const OFF_REGISTER_CR_NOT_FOUND_LEAD_ZH =
  "公司註冊處存續本地公司開放數據亦搵唔到同呢個名稱完全對應嘅紀錄。";

export const OFF_REGISTER_CR_AMBIGUOUS_LEAD_ZH =
  "公司註冊處有多過一間名稱相近的公司，今次未能確定係邊一間。請睇下面「公司身份」，或者用商業登記號碼再查。";

export const OFF_REGISTER_CR_UNAVAILABLE_LEAD_ZH =
  "今次公司註冊處資料暫時攞唔到，呢一部分未齊。呢個唔係「查過但冇公司」。請稍後再查，或者自己去公司註冊處電子服務核對。";

export const OFF_REGISTER_CR_NOT_RUN_LEAD_ZH =
  "今次未有公司註冊處對照結果，所以唔可以話公司註冊處有定冇呢間公司。";

export const OFF_REGISTER_QUOTE_HREF = "/quote";

export const OFF_REGISTER_QUOTE_CTA_ZH = "用報價單或合約上的公司全名再查";

export const OFF_REGISTER_QUOTE_WHY_ZH =
  "報價單或合約上嘅法定名稱，通常比店名或品牌更容易對到屋宇署名冊。你可以去報價單頁面上載 PDF，或者用上面嘅全名再搜一次。";

export const OFF_REGISTER_CHIP_ZH = "屋宇署名冊未有對應";

export const CR_STATUS_CHIP_MATCHED_ZH = "公司註冊處有紀錄";
export const CR_STATUS_CHIP_CANDIDATES_ZH = "公司註冊處有相近名稱";
export const CR_STATUS_CHIP_NOT_FOUND_ZH = "公司註冊處未有對應";
export const CR_STATUS_CHIP_UNCONFIRMED_ZH = "公司註冊處未能確定";
export const CR_STATUS_CHIP_UNAVAILABLE_ZH = "公司註冊處今次未齊";

export function crHintIncorporationUnderOneYearZh(incorporationDateIso: string): string {
  return `公司註冊處紀錄顯示成立日期為 ${incorporationDateIso}（查詢時成立未滿一年）。`;
}

export const UNVERIFIED_COMPANY_REGISTRATION_EXEMPTED_LINK_LABEL_ZH =
  "屋宇署「指定豁免工程」";

export const UNVERIFIED_COMPANY_REGISTRATION_SEE_NEXT_STEPS_ZH =
  "你可以參考「簽約前準備」清單。";

export const SIGNING_PREP_PATH = "/checklist";
export const REPORT_LIMITS_PATH = "/limitations";

export const REPORT_NEXT_SUGGESTION_HEADING_ZH = "下一步建議";
export const REPORT_SIGNING_PREP_CTA_ZH =
  "準備簽約？查看《簽約前核對清單》→";
export const REPORT_LIMITS_CTA_ZH = "了解報告範圍及限制（8 項）";

export const LEGAL_EVENT_SOURCE_LINK_LABEL_ZH = "司法機構判詞（官方）";

export const CR_IDENTITY_CARD_HEADING_ZH = "公司身份（公司註冊處）";
export const CR_IDENTITY_SOURCE_LABEL_ZH = "公司註冊處開放數據";
export const CR_IDENTITY_FIELD_LABELS_ZH = {
  brNo: "商業登記號碼",
  nameZh: "中文名稱",
  nameEn: "英文名稱",
  companyType: "公司類別",
  incorporationDate: "成立日期",
  registeredOfficeAddress: "註冊辦事處地址",
} as const;

const CR_PRIVATE_LIMITED_BY_SHARES_EN = "Private company limited by shares";

/** Registry English company type, with the HK Chinese label when we know it. */
export function formatCrCompanyTypeZh(companyType: string): string {
  const trimmed = companyType.trim();
  if (trimmed.toLowerCase() === CR_PRIVATE_LIMITED_BY_SHARES_EN.toLowerCase()) {
    return `私人股份有限公司（${CR_PRIVATE_LIMITED_BY_SHARES_EN}）`;
  }
  return trimmed;
}
export const CR_IDENTITY_AMBIGUOUS_ZH =
  "公司註冊處開放數據有多於一間名稱相近的公司，本報告未能確定是哪一間，故不顯示公司資料。請以商業登記號碼再次查詢。";
export const CR_IDENTITY_NOT_FOUND_ZH =
  "公司註冊處開放數據（存續本地公司）找不到與此名稱完全對應的紀錄。";
export const CR_IDENTITY_INCONCLUSIVE_ZH =
  "公司註冊處開放數據有結果，但未能確定與此名稱屬同一公司，故不顯示公司資料。";

/** @deprecated Independent section removed. Links live on the identity card and「自行再查」. */
export const OFFICIAL_VERIFY_SECTION_HEADING_ZH = "官方來源";

export const COPY_COMPANY_NAME_BUTTON_ZH = "複製公司全名";
export const COPY_COMPANY_NAME_DONE_ZH = "已複製";
export const ICRIS_SELF_SERVICE_NOTE_ZH =
  "公司註冊處網上查冊要先填查冊人姓名同身份證號碼，本站唔會代填。上面公司身份卡已顯示開放數據。";
export const BR_ENQUIRY_SELF_SERVICE_NOTE_ZH =
  "免費，但每次要人手過圖片驗證碼。商業登記號碼已喺公司身份卡顯示（如有）。";
export const ORO_SELF_SERVICE_NOTE_ZH =
  "收費服務；要自行輸入公司名稱。本站唔會代你查冊。";

export const OFFICIAL_VERIFY_LINK_LABELS = {
  icris: "公司註冊處電子服務網站（公司查冊）",
  oro: "破產管理署：破產及強制性清盤紀錄查冊（收費）",
  brEnquiry: "稅務局：查詢商業登記號碼（商業登記署）",
  bdRegister: "屋宇署：搜尋註冊專業人士或承建商",
} as const;

export const OFFICIAL_VERIFY_LINK_NOTES = {
  bdRegister:
    "搜尋結果如有「%」標記，表示該人士或承建商喺最近三年（或者紀律委員會命令嘅期限內）曾經受紀律處分；本報告唔會自動查閱呢個標記。",
} as const;

export function crBrNoCompareNoteZh(brNo: string): string {
  return `公司註冊處開放數據顯示商業登記號碼為 ${brNo}，可與對方商業登記證核對。`;
}

/** All user-facing strings from this module (for compliance grep tests). */
export function collectReportTrustCopyStrings(): string[] {
  const parts: string[] = [
    CONTRACT_CHECKLIST_HEADING_ZH,
    CONTRACT_CHECKLIST_HEADING_WITH_ACTIONABLE_ZH,
    SIGNING_PREP_HEADING_ZH,
    SELF_VERIFY_HEADING_ZH,
    NEXT_STEPS_HEADING_ZH,
    NEXT_STEPS_INTRO_ZH,
    ...NEXT_STEPS_ITEMS_ZH,
    ...NEXT_STEPS_ITEMS.flatMap((i) =>
      i.link ? [i.link.label] : [],
    ),
    NEXT_STEPS_MINOR_WORKS_LINK_LABEL_ZH,
    REPORT_SCOPE_LIMITS_HEADING_ZH,
    ...REPORT_SCOPE_LIMITS_BULLETS_ZH,
    REPORT_SCOPE_LIMITS_CLOSING_ZH,
    DAILY_CAUSE_LIST_SELF_SERVICE_HEADING_ZH,
    ...DAILY_CAUSE_LIST_SELF_SERVICE_BODY_ZH,
    DAILY_CAUSE_LIST_LINK_LABEL_ZH,
    DAILY_CAUSE_LIST_FORM_NOTE_ZH,
    DAILY_CAUSE_LIST_VISIBLE_NOTE_ZH,
    DAILY_CAUSE_LIST_NO_PUBLIC_JUDGMENT_ZH,
    DAILY_CAUSE_LIST_HERO_NOTE_ZH,
    legalEventsNoneFoundZh("2026-10-18 01:47 (HKT)"),
    LEGAL_EVENTS_NOT_COMPARED_ZH,
    NON_LIMITED_NOTICE_HEADING_ZH,
    NON_LIMITED_CONTRACTOR_NOTICE_ZH,
    UNVERIFIED_COMPANY_REGISTRATION_ALERT_HEADING_ZH,
    ...UNVERIFIED_COMPANY_REGISTRATION_ALERT_BODY_PARAGRAPHS_ZH,
    MWC_MISS_NOTE_HEADING_ZH,
    ...MWC_MISS_NOTE_BODY_PARAGRAPHS_ZH,
    MWC_MISS_NOTE_CR_SIMILAR_ZH,
    ...MWC_MISS_FALLBACK_BODY_PARAGRAPHS_ZH,
    MWC_MISS_FALLBACK_CR_INCONCLUSIVE_ZH,
    CR_DATA_ATTRIBUTION_ZH,
    CR_IDENTITY_CARD_HEADING_ZH,
    CR_IDENTITY_SOURCE_LABEL_ZH,
    ...Object.values(CR_IDENTITY_FIELD_LABELS_ZH),
    formatCrCompanyTypeZh("Private company limited by shares"),
    CR_IDENTITY_AMBIGUOUS_ZH,
    CR_IDENTITY_NOT_FOUND_ZH,
    CR_IDENTITY_INCONCLUSIVE_ZH,
    crHintIncorporationUnderOneYearZh("2026-01-01"),
    CR_LOOKUP_DEGRADED_ZH,
    CR_LOOKUP_UNAVAILABLE_HEADING_ZH,
    OFF_REGISTER_BODY_ZH,
    OFF_REGISTER_NOT_A_GRADE_ZH,
    OFF_REGISTER_CR_MATCHED_LEAD_ZH,
    OFF_REGISTER_CR_CANDIDATES_LEAD_ZH,
    OFF_REGISTER_CR_NOT_FOUND_LEAD_ZH,
    OFF_REGISTER_CR_AMBIGUOUS_LEAD_ZH,
    OFF_REGISTER_CR_UNAVAILABLE_LEAD_ZH,
    OFF_REGISTER_CR_NOT_RUN_LEAD_ZH,
    OFF_REGISTER_QUOTE_CTA_ZH,
    OFF_REGISTER_QUOTE_WHY_ZH,
    OFF_REGISTER_CHIP_ZH,
    CR_STATUS_CHIP_MATCHED_ZH,
    CR_STATUS_CHIP_CANDIDATES_ZH,
    CR_STATUS_CHIP_NOT_FOUND_ZH,
    CR_STATUS_CHIP_UNCONFIRMED_ZH,
    CR_STATUS_CHIP_UNAVAILABLE_ZH,
    UNVERIFIED_COMPANY_REGISTRATION_EXEMPTED_LINK_LABEL_ZH,
    UNVERIFIED_COMPANY_REGISTRATION_SEE_NEXT_STEPS_ZH,
    REPORT_NEXT_SUGGESTION_HEADING_ZH,
    REPORT_SIGNING_PREP_CTA_ZH,
    REPORT_LIMITS_CTA_ZH,
    LEGAL_EVENT_SOURCE_LINK_LABEL_ZH,
    OFFICIAL_VERIFY_SECTION_HEADING_ZH,
    THIRD_PARTY_REDACTION_NOTICE_ZH,
    COPY_COMPANY_NAME_BUTTON_ZH,
    COPY_COMPANY_NAME_DONE_ZH,
    ICRIS_SELF_SERVICE_NOTE_ZH,
    BR_ENQUIRY_SELF_SERVICE_NOTE_ZH,
    ORO_SELF_SERVICE_NOTE_ZH,
    crBrNoCompareNoteZh("C0000000"),
    ...Object.values(OFFICIAL_VERIFY_LINK_LABELS),
    ...Object.values(OFFICIAL_VERIFY_LINK_NOTES),
    ...DEFAULT_CONTRACT_CHECKLIST_ZH,
  ];
  return parts;
}
