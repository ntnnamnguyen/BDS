import {
  EXPORT_BRAND,
  EXPORT_PALETTE,
  EXPORT_RADIUS,
} from "@/lib/export/brand-contract";

export interface SummaryCardRow {
  label: string;
  value: string;
  note?: string;
  tone?: "neutral" | "safe" | "warn" | "risk";
}

export interface AnalysisSummaryCardPayload {
  kind: "analysis";
  title: string;
  subtitle?: string;
  badge?: string;
  highlightLabel?: string;
  highlightValue?: string;
  highlightSubtext?: string;
  rows: readonly SummaryCardRow[];
  warning?: string;
  footerNote?: string;
  generatedAt?: string;
}

export interface CompareSummaryCardProject {
  name: string;
  priceLabel: string;
  legalLabel: string;
  cashflowLabel?: string;
  cautionLabel: string;
}

export interface CompareSummaryCardPayload {
  kind: "compare";
  title: string;
  subtitle?: string;
  badge?: string;
  projects: readonly CompareSummaryCardProject[];
  warning?: string;
  footerNote?: string;
  generatedAt?: string;
}

export interface QuoteSummaryCardScheduleRow {
  label: string;
  timingLabel: string;
  buyerLabel: string;
  bankLabel: string;
  kpbtLabel: string;
  totalLabel: string;
}

export interface QuoteSummaryCardPayload {
  kind: "quote";
  title: string;
  subtitle?: string;
  badge?: string;
  customerName?: string;
  unitMeta?: string;
  schemeName: string;
  effectivePriceLabel: string;
  discountSummary?: string;
  equityLabel: string;
  kpbtLabel: string;
  isKpbtEstimated?: boolean;
  pvCostLabel?: string;
  loanSummary?: string;
  scheduleMode: "installments" | "yearly";
  scheduleHeading: string;
  scheduleRows: readonly QuoteSummaryCardScheduleRow[];
  warning?: string;
  footerNote?: string;
  generatedAt?: string;
}

export type SummaryCardPayload =
  | AnalysisSummaryCardPayload
  | CompareSummaryCardPayload
  | QuoteSummaryCardPayload;

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
export const PAD_X = 64;
export const CONTENT_WIDTH = CARD_WIDTH - PAD_X * 2;

export const FONT_HEADING = '"Newsreader", Georgia, "Times New Roman", serif';
export const FONT_SANS =
  '"Hanken Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
export const FONT_MONO =
  '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

type Tone = NonNullable<SummaryCardRow["tone"]>;

export interface ToneStyle {
  bg: string;
  valueColor: string;
  bar: string;
  border: string;
}

export const TONE_STYLES: Record<Tone, ToneStyle> = {
  safe: {
    bg: EXPORT_PALETTE.safeBg,
    valueColor: EXPORT_PALETTE.safeText,
    bar: EXPORT_PALETTE.safeText,
    border: EXPORT_PALETTE.safeBorder,
  },
  warn: {
    bg: EXPORT_PALETTE.warnBg,
    valueColor: EXPORT_PALETTE.warnText,
    bar: EXPORT_PALETTE.warnText,
    border: EXPORT_PALETTE.warnBorder,
  },
  risk: {
    bg: EXPORT_PALETTE.riskBg,
    valueColor: EXPORT_PALETTE.riskText,
    bar: EXPORT_PALETTE.riskText,
    border: EXPORT_PALETTE.riskBorder,
  },
  neutral: {
    bg: EXPORT_PALETTE.card,
    valueColor: EXPORT_PALETTE.ink,
    bar: EXPORT_PALETTE.pine,
    border: EXPORT_PALETTE.border,
  },
};

export function formatVietnameseDate(date = new Date()): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

export function truncateTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed.trimEnd()}…`;
}

export function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return [];
  const words = normalized.split(" ");
  const lines: string[] = [];
  let current = "";

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i] ?? "";
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }

    if (lines.length === maxLines - 1) {
      const remaining = current
        ? `${current} ${words.slice(i).join(" ")}`
        : words.slice(i).join(" ");
      lines.push(truncateTextToWidth(ctx, remaining, maxWidth));
      return lines;
    }

    if (current) {
      lines.push(current);
      current = word;
    } else {
      lines.push(truncateTextToWidth(ctx, word, maxWidth));
      current = "";
    }
  }

  if (current) {
    lines.push(
      lines.length === maxLines - 1
        ? truncateTextToWidth(ctx, current, maxWidth)
        : current,
    );
  }
  return lines.slice(0, maxLines);
}

export function resolveContentBottomLimit(warning?: string): number {
  return warning ? CARD_HEIGHT - 248 : CARD_HEIGHT - 122;
}

function drawBrandMark3B(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
) {
  const s = size / 100;
  const drawRect = (rx: number, ry: number, rw: number, rh: number) => {
    ctx.fillRect(x + rx * s, y + ry * s, rw * s, rh * s);
  };

  ctx.fillStyle = EXPORT_PALETTE.onPine;
  drawRect(2, 89.5, 96, 6.5);
  drawRect(9, 4, 6.5, 86);
  drawRect(9, 4, 52.5, 6.5);
  drawRect(55, 4, 6.5, 86);
  drawRect(15.5, 27.5, 39.5, 4.5);
  drawRect(15.5, 48.5, 39.5, 4.5);
  drawRect(15.5, 69.5, 39.5, 4.5);
  drawRect(32.5, 74, 5.5, 15.5);
  drawRect(61.5, 27.5, 29.5, 6.5);
  drawRect(84.5, 27.5, 6.5, 62.5);
  drawRect(61.5, 48.5, 23, 4.5);
  drawRect(61.5, 69.5, 23, 4.5);

  ctx.fillStyle = "#D4AE76";
  drawRect(20, 36, 30.5, 8.5);
}

export function drawHeaderBanner(ctx: CanvasRenderingContext2D, badge?: string) {
  ctx.fillStyle = EXPORT_PALETTE.pine;
  ctx.fillRect(0, 0, CARD_WIDTH, 168);

  ctx.fillStyle = EXPORT_PALETTE.bronze;
  ctx.fillRect(0, 168, CARD_WIDTH, 6);

  drawBrandMark3B(ctx, PAD_X, 52, 62);

  const brandTextX = PAD_X + 78;
  const maxBrandTextWidth = badge ? CONTENT_WIDTH - 430 : CONTENT_WIDTH - 78;

  ctx.fillStyle = EXPORT_PALETTE.onPine;
  ctx.font = `700 28px ${FONT_SANS}`;
  ctx.textBaseline = "top";
  ctx.fillText(
    truncateTextToWidth(ctx, EXPORT_BRAND.name.toUpperCase(), maxBrandTextWidth),
    brandTextX,
    46,
  );

  ctx.fillStyle = EXPORT_PALETTE.onPineSoft;
  ctx.font = `500 17px ${FONT_SANS}`;
  ctx.fillText(
    truncateTextToWidth(
      ctx,
      EXPORT_BRAND.tagline.toUpperCase(),
      badge ? CONTENT_WIDTH - 78 : maxBrandTextWidth,
    ),
    brandTextX,
    88,
  );

  if (!badge) return;

  ctx.font = `700 17px ${FONT_SANS}`;
  const label = badge.toUpperCase();
  const pillW = Math.min(340, ctx.measureText(label).width + 36);
  const pillH = 42;
  const pillX = CARD_WIDTH - PAD_X - pillW;
  const pillY = 48;

  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, EXPORT_RADIUS.radiusCard);
  ctx.fillStyle = EXPORT_PALETTE.pineMuted;
  ctx.fill();
  ctx.strokeStyle = EXPORT_PALETTE.bronze;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = EXPORT_PALETTE.onPine;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    truncateTextToWidth(ctx, label, pillW - 24),
    pillX + pillW / 2,
    pillY + pillH / 2 + 1,
  );
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
}

export function drawHeaderAndTitle(
  ctx: CanvasRenderingContext2D,
  title: string,
  subtitle: string | undefined,
  badge: string | undefined,
): number {
  drawHeaderBanner(ctx, badge);

  let cursorY = 208;
  ctx.fillStyle = EXPORT_PALETTE.ink;
  ctx.font = `700 42px ${FONT_HEADING}`;
  for (const line of wrapTextLines(ctx, title, CONTENT_WIDTH, 2)) {
    ctx.fillText(line, PAD_X, cursorY);
    cursorY += 52;
  }

  if (subtitle) {
    cursorY += 6;
    ctx.fillStyle = EXPORT_PALETTE.body;
    ctx.font = `400 22px ${FONT_SANS}`;
    for (const line of wrapTextLines(ctx, subtitle, CONTENT_WIDTH, 2)) {
      ctx.fillText(line, PAD_X, cursorY);
      cursorY += 32;
    }
  }

  cursorY += 14;
  ctx.fillStyle = EXPORT_PALETTE.bronze;
  ctx.fillRect(PAD_X, cursorY, 72, 4);
  return cursorY + 26;
}

function drawWarningBox(
  ctx: CanvasRenderingContext2D,
  warning: string,
  footerTop: number,
) {
  const boxHeight = 114;
  const boxY = footerTop - boxHeight - 24;

  drawRoundedRect(
    ctx,
    PAD_X,
    boxY,
    CONTENT_WIDTH,
    boxHeight,
    EXPORT_RADIUS.radiusCard,
  );
  ctx.fillStyle = EXPORT_PALETTE.warnBg;
  ctx.fill();
  ctx.strokeStyle = EXPORT_PALETTE.warnBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawRoundedRect(ctx, PAD_X, boxY, 7, boxHeight, EXPORT_RADIUS.radiusSharp);
  ctx.fillStyle = EXPORT_PALETTE.bronze;
  ctx.fill();

  ctx.fillStyle = EXPORT_PALETTE.warnText;
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText("LƯU Ý RỦI RO & KHUYẾN NGHỊ", PAD_X + 26, boxY + 18);

  ctx.fillStyle = EXPORT_PALETTE.ink;
  ctx.font = `500 19px ${FONT_SANS}`;
  let wy = boxY + 46;
  for (const line of wrapTextLines(ctx, warning, CONTENT_WIDTH - 48, 2)) {
    ctx.fillText(line, PAD_X + 26, wy);
    wy += 28;
  }
}

export function drawWarningAndFooter(
  ctx: CanvasRenderingContext2D,
  warning: string | undefined,
  footerNote: string | undefined,
  generatedAt: string | undefined,
) {
  const footerTop = CARD_HEIGHT - 96;

  if (warning) {
    drawWarningBox(ctx, warning, footerTop);
  }

  ctx.fillStyle = EXPORT_PALETTE.border;
  ctx.fillRect(PAD_X, footerTop, CONTENT_WIDTH, 1.5);
  ctx.fillStyle = EXPORT_PALETTE.bronze;
  ctx.fillRect(PAD_X, footerTop, 96, 3);

  ctx.fillStyle = EXPORT_PALETTE.pine;
  ctx.font = `700 19px ${FONT_SANS}`;
  ctx.fillText(
    footerNote || EXPORT_BRAND.footerLine,
    PAD_X,
    footerTop + 26,
  );

  ctx.fillStyle = EXPORT_PALETTE.muted;
  ctx.font = `500 17px ${FONT_SANS}`;
  ctx.fillText(EXPORT_BRAND.disclaimerShort, PAD_X, footerTop + 56);

  const dateText = `Lập ngày ${generatedAt || formatVietnameseDate()}`;
  ctx.textAlign = "right";
  ctx.fillStyle = EXPORT_PALETTE.body;
  ctx.font = `600 18px ${FONT_MONO}`;
  ctx.fillText(dateText, CARD_WIDTH - PAD_X, footerTop + 26);
  ctx.textAlign = "left";
}

export function drawAnalysisHighlight(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: string,
  subtext: string | undefined,
  y: number,
): number {
  const heroHeight = subtext ? 154 : 124;
  drawRoundedRect(
    ctx,
    PAD_X,
    y,
    CONTENT_WIDTH,
    heroHeight,
    EXPORT_RADIUS.radiusCard,
  );
  ctx.fillStyle = EXPORT_PALETTE.pine;
  ctx.fill();

  ctx.fillStyle = EXPORT_PALETTE.onPineSoft;
  ctx.font = `700 17px ${FONT_SANS}`;
  ctx.fillText(label.toUpperCase(), PAD_X + 28, y + 22);

  ctx.fillStyle = EXPORT_PALETTE.onPine;
  ctx.font = `700 40px ${FONT_MONO}`;
  ctx.fillText(
    truncateTextToWidth(ctx, value, CONTENT_WIDTH - 56),
    PAD_X + 28,
    y + 52,
  );

  if (subtext) {
    ctx.fillStyle = EXPORT_PALETTE.onPineSoft;
    ctx.font = `500 19px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, subtext, CONTENT_WIDTH - 56),
      PAD_X + 28,
      y + 108,
    );
  }

  return y + heroHeight + 20;
}
