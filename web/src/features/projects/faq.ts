export const MAX_PROJECT_FAQ_ITEMS = 8;
export const PROJECT_FAQ_QUESTION_MIN_CHARS = 5;
export const PROJECT_FAQ_QUESTION_MAX_CHARS = 240;
export const PROJECT_FAQ_ANSWER_MIN_CHARS = 10;
export const PROJECT_FAQ_ANSWER_MAX_CHARS = 1_500;

export interface ProjectFaqItem {
  question: string;
  answer: string;
}

/** Normalizes a FAQ question into a case-insensitive NFC deduplication key. */
export function normalizeProjectFaqKey(question: string): string {
  return question.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Cleans and deduplicates project FAQ entries for public rendering, SEO, GEO, and D1 writes.
 * Drops incomplete rows, deduplicates by case-insensitive NFC question, and caps at 8 items.
 */
export function normalizeProjectFaq(
  items: readonly Partial<ProjectFaqItem>[] | null | undefined,
): ProjectFaqItem[] {
  if (!Array.isArray(items)) return [];

  const seen = new Set<string>();
  const normalized: ProjectFaqItem[] = [];

  for (const item of items) {
    const question =
      typeof item?.question === "string"
        ? item.question.normalize("NFC").trim().replace(/\s+/g, " ")
        : "";
    const answer =
      typeof item?.answer === "string"
        ? item.answer.normalize("NFC").trim()
        : "";

    if (!question || !answer) continue;

    const key = normalizeProjectFaqKey(question);
    if (seen.has(key)) continue;

    seen.add(key);
    normalized.push({ question, answer });

    if (normalized.length >= MAX_PROJECT_FAQ_ITEMS) {
      break;
    }
  }

  return normalized;
}

/**
 * Strips only completely blank draft rows before submit so partial or too-short rows
 * reach Zod validation and return explicit Vietnamese error messages.
 */
export function cleanDraftFaqRowsForSubmit(
  items: readonly ProjectFaqItem[],
): ProjectFaqItem[] {
  const cleaned: ProjectFaqItem[] = [];

  for (const item of items) {
    const question = item.question.normalize("NFC").trim().replace(/\s+/g, " ");
    const answer = item.answer.normalize("NFC").trim();
    if (!question && !answer) continue;
    cleaned.push({ question, answer });
  }

  return cleaned;
}
