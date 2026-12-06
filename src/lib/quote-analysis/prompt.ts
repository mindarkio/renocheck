import { QUOTE_CHECK_ITEMS } from "@/lib/quote-selfcheck";
import { activeQuoteCheckIds } from "@/lib/quote-analysis/schema";

const ARITHMETIC_LINE =
  "- arithmetic｜加總唔一致｜clear = 行數加總對得上；vague 或 missing = 加總對唔齊。呢項唔係評價價錢是否合理。";

/** Sent with the PDF. Company name only; personal data stays forbidden. */
export const QUOTE_ANALYSIS_USER_TEXT =
  "請只按清單判斷這份報價單，並抽出承辦公司或商號名稱。唔好抄個人姓名、電話、地址、簽名或者戶口。";

/** Logged-out call. Name only. Personal data stays forbidden. No checklist. */
export const QUOTE_EXTRACT_SYSTEM_PROMPT = [
  "你只負責從這份 PDF 抽出承辦公司或商號的名稱。",
  "companyName 只填該名稱；搵唔到就填 null。",
  "唔好輸出個人姓名、電話、地址、簽名或銀行戶口。",
  "唔好評價價錢，唔好逐項檢查報價清單。",
].join("\n");

export const QUOTE_EXTRACT_USER_TEXT =
  "只抽出承辦公司或商號名稱。唔好抄個人姓名、電話、地址、簽名或者銀行戶口。";

export function quoteAnalysisSystemPrompt(
  env: Record<string, string | undefined> = process.env,
): string {
  const ids = new Set(activeQuoteCheckIds(env));
  const lines = QUOTE_CHECK_ITEMS.filter((item) => ids.has(item.id)).map(
    (item) =>
      `- ${item.id}｜${item.label}｜clear：${item.clearExample}｜vague：${item.vagueExample}`,
  );
  if (ids.has("arithmetic")) lines.push(ARITHMETIC_LINE);

  return [
    "你是報價單檢查工具。只根據 PDF 判斷清單上每一項的 status，並抽出報價單上承辦公司或商號的名稱。",
    "status 只可以是 clear、vague、missing、na。",
    "companyName 只填報價單上承辦公司或商號的名稱；搵唔到就填 null。",
    "唔好評價價錢是否合理，唔好評價公司好壞。",
    "唔好輸出個人姓名、電話、地址、簽名或銀行戶口。承辦公司或商號名稱先可以放喺 companyName。",
    "每一項可填 evidence：從這份 PDF 摘一句原文（約 80 字內），說明該項是 clear、vague 或 missing。沒有可摘的句子就填 null。na 可以不填。",
    "evidence 必須來自這份報價單，不要抄上面清單的例子，不要評價價錢是否合理。",
    "evidence 不得包含個人姓名、電話、地址、簽名或銀行戶口。",
    "如果 companyName 已經填上，quote_identity 的 evidence 不要寫公司名稱未知，只摘商業登記號碼、地址、聯絡方法、報價日期或有效期的缺口。",
    "唔好加清單以外的 id。每個 id 最多一次。",
    "如果檔案唔係裝修報價單，isQuotation 設為 false，items 可以是空陣列，companyName 填 null。",
    "清單：",
    ...lines,
  ].join("\n");
}
