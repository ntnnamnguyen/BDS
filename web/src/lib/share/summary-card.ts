"use client";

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

const IN_APP_BROWSER_UA_REGEX =
  /Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|TikTok|BytedanceWebview|Line\//i;

export function isInAppBrowser(userAgent?: string): boolean {
  const ua =
    userAgent ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  if (!ua) return false;
  return IN_APP_BROWSER_UA_REGEX.test(ua);
}

const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1350;
const PAD_X = 64;
const CONTENT_WIDTH = CARD_WIDTH - PAD_X * 2;

const FONT_HEADING = '"Newsreader", Georgia, "Times New Roman", serif';
const FONT_SANS =
  '"Hanken Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const FONT_MONO =
  '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

type Tone = NonNullable<SummaryCardRow["tone"]>;

interface ToneStyle {
  bg: string;
  valueColor: string;
  bar: string;
  border: string;
}

const TONE_STYLES: Record<Tone, ToneStyle> = {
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

function formatVietnameseDate(date = new Date()): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function drawRoundedRect(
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

function truncateTextToWidth(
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

function wrapTextLines(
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

function resolveContentBottomLimit(warning?: string): number {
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

function drawHeaderBanner(ctx: CanvasRenderingContext2D, badge?: string) {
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

function drawHeaderAndTitle(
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

  drawRoundedRect(ctx, PAD_X, boxY, CONTENT_WIDTH, boxHeight, EXPORT_RADIUS.radiusCard);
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

function drawWarningAndFooter(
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

function drawAnalysisHighlight(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: string,
  subtext: string | undefined,
  y: number,
): number {
  const heroHeight = subtext ? 154 : 124;
  drawRoundedRect(ctx, PAD_X, y, CONTENT_WIDTH, heroHeight, EXPORT_RADIUS.radiusCard);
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

function drawAnalysisRow(
  ctx: CanvasRenderingContext2D,
  row: SummaryCardRow,
  y: number,
  rowHeight: number,
) {
  const style = TONE_STYLES[row.tone ?? "neutral"];
  drawRoundedRect(ctx, PAD_X, y, CONTENT_WIDTH, rowHeight, EXPORT_RADIUS.radiusCard);
  ctx.fillStyle = style.bg;
  ctx.fill();
  ctx.strokeStyle = style.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawRoundedRect(ctx, PAD_X, y, 7, rowHeight, EXPORT_RADIUS.radiusSharp);
  ctx.fillStyle = style.bar;
  ctx.fill();

  const hasNote = Boolean(row.note && rowHeight >= 76);
  const labelY = hasNote ? y + 18 : y + Math.round((rowHeight - 24) / 2);

  ctx.fillStyle = EXPORT_PALETTE.body;
  ctx.font = `600 22px ${FONT_SANS}`;
  ctx.fillText(
    truncateTextToWidth(ctx, row.label, CONTENT_WIDTH * 0.54),
    PAD_X + 26,
    labelY,
  );

  ctx.textAlign = "right";
  ctx.fillStyle = style.valueColor;
  ctx.font = `700 26px ${FONT_MONO}`;
  ctx.fillText(
    truncateTextToWidth(ctx, row.value, CONTENT_WIDTH * 0.42),
    CARD_WIDTH - PAD_X - 24,
    labelY - 2,
  );
  ctx.textAlign = "left";

  if (hasNote && row.note) {
    ctx.fillStyle = EXPORT_PALETTE.muted;
    ctx.font = `500 18px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, row.note, CONTENT_WIDTH - 52),
      PAD_X + 26,
      y + rowHeight - 32,
    );
  }
}

function drawAnalysisBody(
  ctx: CanvasRenderingContext2D,
  payload: AnalysisSummaryCardPayload,
  startY: number,
) {
  let y = startY;
  if (payload.highlightLabel && payload.highlightValue) {
    y = drawAnalysisHighlight(
      ctx,
      payload.highlightLabel,
      payload.highlightValue,
      payload.highlightSubtext,
      y,
    );
  }

  const rows = payload.rows.slice(0, 6);
  const availableHeight = Math.max(
    200,
    resolveContentBottomLimit(payload.warning) - y,
  );
  const rowGap = 14;
  const computedRowHeight =
    rows.length > 0
      ? Math.min(
          104,
          Math.floor((availableHeight - rowGap * (rows.length - 1)) / rows.length),
        )
      : 84;

  for (const row of rows) {
    drawAnalysisRow(ctx, row, y, computedRowHeight);
    y += computedRowHeight + rowGap;
  }
}

function drawCompareProjectCard(
  ctx: CanvasRenderingContext2D,
  project: CompareSummaryCardProject,
  index: number,
  y: number,
  cardHeight: number,
  projectCount: number,
) {
  drawRoundedRect(ctx, PAD_X, y, CONTENT_WIDTH, cardHeight, EXPORT_RADIUS.radiusCard);
  ctx.fillStyle = EXPORT_PALETTE.card;
  ctx.fill();
  ctx.strokeStyle = EXPORT_PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const headerH = 58;
  drawRoundedRect(ctx, PAD_X, y, CONTENT_WIDTH, headerH, EXPORT_RADIUS.radiusCard);
  ctx.fillStyle = EXPORT_PALETTE.surface;
  ctx.fill();
  ctx.fillRect(
    PAD_X,
    y + headerH - EXPORT_RADIUS.radiusCard,
    CONTENT_WIDTH,
    EXPORT_RADIUS.radiusCard,
  );

  drawRoundedRect(ctx, PAD_X + 20, y + 13, 36, 32, EXPORT_RADIUS.radiusCard);
  ctx.fillStyle = EXPORT_PALETTE.pine;
  ctx.fill();
  ctx.fillStyle = EXPORT_PALETTE.onPine;
  ctx.font = `700 18px ${FONT_MONO}`;
  ctx.textAlign = "center";
  ctx.fillText(String(index + 1), PAD_X + 38, y + 19);
  ctx.textAlign = "left";

  ctx.fillStyle = EXPORT_PALETTE.ink;
  ctx.font = `700 25px ${FONT_HEADING}`;
  ctx.fillText(
    truncateTextToWidth(ctx, project.name, CONTENT_WIDTH - 92),
    PAD_X + 70,
    y + 15,
  );

  const bodyY = y + headerH + 18;
  const halfW = (CONTENT_WIDTH - 56) / 2;

  ctx.fillStyle = EXPORT_PALETTE.bronzeText;
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText("GIÁ THỰC TẾ", PAD_X + 24, bodyY);

  ctx.fillStyle = EXPORT_PALETTE.ink;
  ctx.font = `700 22px ${FONT_MONO}`;
  ctx.fillText(
    truncateTextToWidth(ctx, project.priceLabel, halfW - 12),
    PAD_X + 24,
    bodyY + 24,
  );

  ctx.fillStyle = EXPORT_PALETTE.bronzeText;
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText("HỒ SƠ PHÁP LÝ", PAD_X + 24 + halfW + 12, bodyY);

  ctx.fillStyle = EXPORT_PALETTE.pine;
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText(
    truncateTextToWidth(ctx, project.legalLabel, halfW - 12),
    PAD_X + 24 + halfW + 12,
    bodyY + 24,
  );

  const hasCashflowLine = Boolean(project.cashflowLabel?.trim());
  const isCompactCashflowCard = hasCashflowLine && projectCount >= 3;

  if (hasCashflowLine && project.cashflowLabel) {
    ctx.fillStyle = EXPORT_PALETTE.pine;
    ctx.font = `600 ${isCompactCashflowCard ? 16 : 17}px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, project.cashflowLabel.trim(), CONTENT_WIDTH - 48),
      PAD_X + 24,
      bodyY + (isCompactCashflowCard ? 52 : 56),
    );
  }

  const cautionY = hasCashflowLine
    ? bodyY + (isCompactCashflowCard ? 85 : 92)
    : bodyY + 68;
  ctx.fillStyle = EXPORT_PALETTE.border;
  ctx.fillRect(PAD_X + 24, cautionY - 8, CONTENT_WIDTH - 48, 1);

  ctx.fillStyle = EXPORT_PALETTE.riskText;
  ctx.font = `700 ${isCompactCashflowCard ? 14 : 15}px ${FONT_SANS}`;
  ctx.fillText("ĐIỂM CẦN LƯU Ý", PAD_X + 24, cautionY + 1);

  ctx.fillStyle = EXPORT_PALETTE.body;
  ctx.font = `500 ${isCompactCashflowCard ? 18 : 19}px ${FONT_SANS}`;
  const maxCautionLines = hasCashflowLine
    ? projectCount >= 3 || cardHeight < 265
      ? 1
      : 2
    : cardHeight >= 235
      ? 2
      : 1;
  let cy = cautionY + (isCompactCashflowCard ? 21 : 25);
  for (const line of wrapTextLines(
    ctx,
    project.cautionLabel,
    CONTENT_WIDTH - 48,
    maxCautionLines,
  )) {
    ctx.fillText(line, PAD_X + 24, cy);
    cy += isCompactCashflowCard ? 23 : 26;
  }
}

function drawCompareBody(
  ctx: CanvasRenderingContext2D,
  payload: CompareSummaryCardPayload,
  startY: number,
) {
  const projects = payload.projects.slice(0, 3);
  const availableHeight = Math.max(
    300,
    resolveContentBottomLimit(payload.warning) - startY,
  );
  const cardGap = 18;
  const cardHeight =
    projects.length > 0
      ? Math.min(
          274,
          Math.floor(
            (availableHeight - cardGap * (projects.length - 1)) /
              projects.length,
          ),
        )
      : 220;

  let y = startY;
  projects.forEach((project, idx) => {
    drawCompareProjectCard(ctx, project, idx, y, cardHeight, projects.length);
    y += cardHeight + cardGap;
  });
}

function drawQuoteBody(
  ctx: CanvasRenderingContext2D,
  payload: QuoteSummaryCardPayload,
  startY: number,
) {
  let y = startY;
  const bottomLimit = resolveContentBottomLimit(payload.warning);

  // Meta strip: customer + unit + scheme
  const metaParts = [
    payload.customerName ? `Kính gửi: ${payload.customerName}` : "",
    payload.unitMeta ?? "",
    payload.schemeName,
  ].filter(Boolean);
  if (metaParts.length > 0) {
    ctx.fillStyle = EXPORT_PALETTE.bronzeText;
    ctx.font = `600 18px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, metaParts.join(" · "), CONTENT_WIDTH),
      PAD_X,
      y,
    );
    y += 32;
  }

  // Hero highlight: effective price
  y = drawAnalysisHighlight(
    ctx,
    "Giá thực trả HĐMB (sau chiết khấu)",
    payload.effectivePriceLabel,
    payload.discountSummary,
    y,
  );

  // 3-column KPI strip: Equity / KPBT / PV_cost
  const cardGap = 14;
  const kpiWidth = Math.floor((CONTENT_WIDTH - cardGap * 2) / 3);
  const kpiHeight = 96;
  const kpis: Array<{ label: string; value: string; note?: string }> = [
    { label: "VỐN TỰ CÓ", value: payload.equityLabel },
    {
      label: payload.isKpbtEstimated ? "KPBT (TẠM TÍNH)" : "2% KPBT",
      value: payload.kpbtLabel,
    },
    {
      label: "CHI PHÍ QUY ĐỔI",
      value: payload.pvCostLabel || "—",
    },
  ];
  kpis.forEach((item, index) => {
    const x = PAD_X + index * (kpiWidth + cardGap);
    drawRoundedRect(ctx, x, y, kpiWidth, kpiHeight, EXPORT_RADIUS.radiusCard);
    ctx.fillStyle = EXPORT_PALETTE.card;
    ctx.fill();
    ctx.strokeStyle = EXPORT_PALETTE.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = EXPORT_PALETTE.muted;
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, item.label, kpiWidth - 28),
      x + 16,
      y + 18,
    );

    ctx.fillStyle = index === 0 ? EXPORT_PALETTE.pine : EXPORT_PALETTE.ink;
    ctx.font = `700 22px ${FONT_MONO}`;
    ctx.fillText(
      truncateTextToWidth(ctx, item.value, kpiWidth - 28),
      x + 16,
      y + 48,
    );
  });
  y += kpiHeight + 18;

  if (payload.loanSummary) {
    drawRoundedRect(ctx, PAD_X, y, CONTENT_WIDTH, 48, EXPORT_RADIUS.radiusCard);
    ctx.fillStyle = EXPORT_PALETTE.surface;
    ctx.fill();
    ctx.fillStyle = EXPORT_PALETTE.pine;
    ctx.font = `600 17px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, payload.loanSummary, CONTENT_WIDTH - 32),
      PAD_X + 16,
      y + 15,
    );
    y += 62;
  }

  // Compact schedule table (max 6 rows)
  ctx.fillStyle = EXPORT_PALETTE.pine;
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText(payload.scheduleHeading.toUpperCase(), PAD_X, y);
  y += 28;

  const colLabelW = 248;
  const colBuyerW = 185;
  const colBankW = 185;
  const colKpbtW = 145;
  const colBuyerX = PAD_X + colLabelW + colBuyerW;
  const colBankX = colBuyerX + colBankW;
  const colKpbtX = colBankX + colKpbtW;
  const colTotalX = CARD_WIDTH - PAD_X - 18;
  const colTotalMaxW = Math.max(120, colTotalX - colKpbtX - 16);

  const headerH = 38;
  ctx.fillStyle = EXPORT_PALETTE.pine;
  ctx.fillRect(PAD_X, y, CONTENT_WIDTH, headerH);
  ctx.fillStyle = EXPORT_PALETTE.onPine;
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText("MỐC / ĐỢT", PAD_X + 16, y + 11);
  ctx.textAlign = "right";
  ctx.fillText("KHÁCH ĐÓNG", colBuyerX, y + 11);
  ctx.fillText("NH GIẢI NGÂN", colBankX, y + 11);
  ctx.fillText("KPBT", colKpbtX, y + 11);
  ctx.fillText("TỔNG ĐỢT", colTotalX, y + 11);
  ctx.textAlign = "left";
  y += headerH;

  const rows = payload.scheduleRows.slice(0, 6);
  const availH = Math.max(120, bottomLimit - y);
  const rowH =
    rows.length > 0 ? Math.min(62, Math.floor(availH / rows.length)) : 52;
  const compactRow = rowH < 48;

  rows.forEach((row, index) => {
    ctx.fillStyle = index % 2 === 0 ? EXPORT_PALETTE.card : EXPORT_PALETTE.surface;
    ctx.fillRect(PAD_X, y, CONTENT_WIDTH, rowH);
    ctx.fillStyle = EXPORT_PALETTE.border;
    ctx.fillRect(PAD_X, y + rowH - 1, CONTENT_WIDTH, 1);

    const textY = compactRow
      ? y + Math.max(5, Math.floor((rowH - 30) / 2))
      : y + Math.max(10, Math.floor((rowH - 36) / 2));
    ctx.fillStyle = EXPORT_PALETTE.ink;
    ctx.font = compactRow ? `600 15px ${FONT_SANS}` : `600 16px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, row.label, colLabelW - 24),
      PAD_X + 16,
      textY,
    );

    ctx.fillStyle = EXPORT_PALETTE.muted;
    ctx.font = compactRow ? `400 12px ${FONT_SANS}` : `400 13px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, row.timingLabel, colLabelW - 24),
      PAD_X + 16,
      textY + (compactRow ? 17 : 20),
    );

    const numY = y + Math.floor((rowH - 16) / 2);
    ctx.textAlign = "right";
    ctx.font = `600 15px ${FONT_MONO}`;
    ctx.fillStyle = EXPORT_PALETTE.ink;
    ctx.fillText(
      truncateTextToWidth(ctx, row.buyerLabel, colBuyerW - 14),
      colBuyerX,
      numY,
    );
    ctx.fillStyle = EXPORT_PALETTE.pine;
    ctx.fillText(
      truncateTextToWidth(ctx, row.bankLabel, colBankW - 14),
      colBankX,
      numY,
    );
    ctx.fillStyle = EXPORT_PALETTE.bronzeText;
    ctx.fillText(
      truncateTextToWidth(ctx, row.kpbtLabel, colKpbtW - 14),
      colKpbtX,
      numY,
    );
    ctx.fillStyle = EXPORT_PALETTE.ink;
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.fillText(
      truncateTextToWidth(ctx, row.totalLabel, colTotalMaxW),
      colTotalX,
      numY,
    );
    ctx.textAlign = "left";
    y += rowH;
  });
}

export async function renderSummaryCardPng(
  payload: SummaryCardPayload,
): Promise<Blob> {
  if (typeof document === "undefined") {
    throw new Error("HTML5 Canvas chỉ khả dụng trên trình duyệt.");
  }

  if (document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    } catch {
      // Proceed with fallback system fonts if font readiness fails.
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Không thể khởi tạo ngữ cảnh vẽ ảnh Canvas 2D.");
  }

  ctx.fillStyle = EXPORT_PALETTE.canvas;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  const bodyStartY = drawHeaderAndTitle(
    ctx,
    payload.title,
    payload.subtitle,
    payload.badge,
  );

  if (payload.kind === "analysis") {
    drawAnalysisBody(ctx, payload, bodyStartY);
  } else if (payload.kind === "quote") {
    drawQuoteBody(ctx, payload, bodyStartY);
  } else {
    drawCompareBody(ctx, payload, bodyStartY);
  }

  drawWarningAndFooter(
    ctx,
    payload.warning,
    payload.footerNote,
    payload.generatedAt,
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Không thể xuất ảnh PNG từ Canvas."));
          return;
        }
        resolve(blob);
      },
      "image/png",
      1,
    );
  });
}
