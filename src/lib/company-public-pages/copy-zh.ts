/** Calm factual copy for public company pages. No 「高風險」/「小心」. */

export const COMPANY_PAGE_NO_RECORD_DISCLAIMER_ZH =
  "冇紀錄唔代表一定可靠。本頁只整理公開官方紀錄摘要，唔係信貸報告、評分、推薦或法律意見。";

export const COMPANY_PAGE_SOURCES_HEADING_ZH = "資料來源說明";

export const COMPANY_PAGE_SOURCES_INTRO_ZH =
  "以下說明本站對照嘅三類官方公開資料分別代表咩。有紀錄只代表名冊或判詞庫入面搵到對應項目；冇紀錄亦可能只係名稱寫法唔同。";

export const COMPANY_PAGE_SOURCE_MWC_ZH =
  "屋宇署小型工程承建商（MWC）名冊：對照有冇喺名冊登記，以及登記號碼。名冊唔涵蓋所有裝修工程，亦唔等於質素保證。";

export const COMPANY_PAGE_SOURCE_CR_ZH =
  "公司註冊處公開資料：對照商業登記／公司名稱、公司類型同註冊日期等公開欄位。唔包括董事詳細資料或內部財務。";

export const COMPANY_PAGE_SOURCE_LEGAL_ZH =
  "本站已匯入嘅公開判詞紀錄：列出對應案件參考同來源。判詞內容要返去官方網站核實；有判詞唔等於任何一方一定有錯。";

export const COMPANY_PAGE_LAST_VERIFIED_LABEL_ZH = "資料截至";

export const COMPANY_PAGE_CORRECTION_HEADING_ZH = "更正或下架";

export function companyPageCorrectionBodyZh(email: string): string {
  return `如果本頁資料有誤、或者你希望更正或下架，請電郵 ${email}，並註明公司名稱同本頁網址。`;
}

export const COMPANY_PAGE_RECHECK_CTA_ZH = "重新查核呢間公司";

export const COMPANY_PAGE_QUOTE_CTA_ZH = "上載報價單自行核對";

export const COMPANY_PAGE_GUIDES_HEADING_ZH = "相關指南";

export const COMPANY_PAGE_OFFICIAL_HEADING_ZH = "官方紀錄摘要";

export const COMPANY_PAGE_MWC_LABEL_ZH = "屋宇署小型工程承建商名冊";

export const COMPANY_PAGE_CR_LABEL_ZH = "公司註冊處";

export const COMPANY_PAGE_LEGAL_LABEL_ZH = "公開判詞紀錄";

export const COMPANY_PAGE_MWC_MATCHED_ZH = "名冊上有對應登記";

export const COMPANY_PAGE_MWC_NOT_MATCHED_ZH = "今次未對中名冊登記";

export const COMPANY_PAGE_CR_MATCHED_ZH = "公開資料有對應公司";

export const COMPANY_PAGE_CR_NOT_MATCHED_ZH = "今次未對中公司註冊處公開資料";

export const COMPANY_PAGE_LEGAL_NONE_ZH = "本站判詞庫未有對應紀錄";

export const COMPANY_PAGE_FORBIDDEN_PHRASES_ZH = [
  "高風險",
  "小心",
  "騙子",
  "黑店",
  "黑名單",
] as const;
