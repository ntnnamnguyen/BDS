"use client";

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

const IN_APP_BROWSER_UA_REGEX = /Zalo|FBAN|FBAV|FB_IAB|Messenger|Line\//i;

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

// Thế Nam Advisory — Gallery Pine & Bronze Summary Card Palette
const PALETTE = {
  bg: "#F5F3EE",
  pine: "#183930",
  pineMuted: "#234E42",
  bronze: "#8E6338",
  bronzeText: "#6B4723",
  ink: "#161817",
  body: "#4F4C46",
  muted: "#66625B",
  border: "#DED9CE",
  surface: "#FFFFFF",
  subtle: "#ECE9E2",
  onPine: "#FFFFFF",
  onPineSoft: "#DDE6E2",
  safeBg: "#EEF7F2",
  safeText: "#1D6E42",
  safeBar: "#1D6E42",
  warnBg: "#FCF6EC",
  warnText: "#A15C18",
  warnBar: "#A15C18",
  riskBg: "#FDF0F2",
  riskText: "#A62639",
  riskBar: "#A62639",
} as const;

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
    bg: PALETTE.safeBg,
    valueColor: PALETTE.safeText,
    bar: PALETTE.safeBar,
    border: "#C3DFD0",
  },
  warn: {
    bg: PALETTE.warnBg,
    valueColor: PALETTE.warnText,
    bar: PALETTE.warnBar,
    border: "#E8D4B2",
  },
  risk: {
    bg: PALETTE.riskBg,
    valueColor: PALETTE.riskText,
    bar: PALETTE.riskBar,
    border: "#F5C7CE",
  },
  neutral: {
    bg: PALETTE.surface,
    valueColor: PALETTE.ink,
    bar: PALETTE.pine,
    border: PALETTE.border,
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

function drawHeaderBanner(ctx: CanvasRenderingContext2D, badge?: string) {
  ctx.fillStyle = PALETTE.pine;
  ctx.fillRect(0, 0, CARD_WIDTH, 168);

  ctx.fillStyle = PALETTE.bronze;
  ctx.fillRect(0, 168, CARD_WIDTH, 6);

  ctx.fillStyle = PALETTE.onPine;
  ctx.font = `700 28px ${FONT_SANS}`;
  ctx.textBaseline = "top";
  ctx.fillText("THẾ NAM ADVISORY", PAD_X, 44);

  ctx.fillStyle = PALETTE.onPineSoft;
  ctx.font = `500 18px ${FONT_SANS}`;
  ctx.fillText("THẨM ĐỊNH PHÁP LÝ · DÒNG TIỀN BẤT ĐỘNG SẢN HÀ NỘI", PAD_X, 86);

  if (!badge) return;

  ctx.font = `700 17px ${FONT_SANS}`;
  const label = badge.toUpperCase();
  const pillW = Math.min(340, ctx.measureText(label).width + 36);
  const pillH = 42;
  const pillX = CARD_WIDTH - PAD_X - pillW;
  const pillY = 48;

  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 999);
  ctx.fillStyle = PALETTE.pineMuted;
  ctx.fill();
  ctx.strokeStyle = PALETTE.bronze;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = PALETTE.onPine;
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
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `700 42px ${FONT_HEADING}`;
  for (const line of wrapTextLines(ctx, title, CONTENT_WIDTH, 2)) {
    ctx.fillText(line, PAD_X, cursorY);
    cursorY += 52;
  }

  if (subtitle) {
    cursorY += 6;
    ctx.fillStyle = PALETTE.body;
    ctx.font = `400 22px ${FONT_SANS}`;
    for (const line of wrapTextLines(ctx, subtitle, CONTENT_WIDTH, 2)) {
      ctx.fillText(line, PAD_X, cursorY);
      cursorY += 32;
    }
  }

  cursorY += 14;
  ctx.fillStyle = PALETTE.bronze;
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

  drawRoundedRect(ctx, PAD_X, boxY, CONTENT_WIDTH, boxHeight, 12);
  ctx.fillStyle = PALETTE.warnBg;
  ctx.fill();
  ctx.strokeStyle = "#E8D4B2";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawRoundedRect(ctx, PAD_X, boxY, 7, boxHeight, 4);
  ctx.fillStyle = PALETTE.bronze;
  ctx.fill();

  ctx.fillStyle = PALETTE.warnText;
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText("LƯU Ý RỦI RO & KHUYẾN NGHỊ", PAD_X + 26, boxY + 18);

  ctx.fillStyle = PALETTE.ink;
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

  ctx.fillStyle = PALETTE.border;
  ctx.fillRect(PAD_X, footerTop, CONTENT_WIDTH, 1.5);
  ctx.fillStyle = PALETTE.bronze;
  ctx.fillRect(PAD_X, footerTop, 96, 3);

  ctx.fillStyle = PALETTE.pine;
  ctx.font = `700 19px ${FONT_SANS}`;
  ctx.fillText(
    footerNote || "Thế Nam Advisory · hanoiestate.vn",
    PAD_X,
    footerTop + 26,
  );

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `500 17px ${FONT_SANS}`;
  ctx.fillText(
    "Tài liệu tóm tắt tham khảo để gia đình trao đổi — không phải cam kết lợi nhuận.",
    PAD_X,
    footerTop + 56,
  );

  const dateText = `Lập ngày ${generatedAt || formatVietnameseDate()}`;
  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.body;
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
  drawRoundedRect(ctx, PAD_X, y, CONTENT_WIDTH, heroHeight, 14);
  ctx.fillStyle = PALETTE.pine;
  ctx.fill();

  ctx.fillStyle = PALETTE.onPineSoft;
  ctx.font = `700 17px ${FONT_SANS}`;
  ctx.fillText(label.toUpperCase(), PAD_X + 28, y + 22);

  ctx.fillStyle = PALETTE.onPine;
  ctx.font = `700 40px ${FONT_MONO}`;
  ctx.fillText(
    truncateTextToWidth(ctx, value, CONTENT_WIDTH - 56),
    PAD_X + 28,
    y + 52,
  );

  if (subtext) {
    ctx.fillStyle = PALETTE.onPineSoft;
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
  drawRoundedRect(ctx, PAD_X, y, CONTENT_WIDTH, rowHeight, 12);
  ctx.fillStyle = style.bg;
  ctx.fill();
  ctx.strokeStyle = style.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawRoundedRect(ctx, PAD_X, y, 7, rowHeight, 4);
  ctx.fillStyle = style.bar;
  ctx.fill();

  const hasNote = Boolean(row.note && rowHeight >= 76);
  const labelY = hasNote ? y + 18 : y + Math.round((rowHeight - 24) / 2);

  ctx.fillStyle = PALETTE.body;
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
    ctx.fillStyle = PALETTE.muted;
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
) {
  drawRoundedRect(ctx, PAD_X, y, CONTENT_WIDTH, cardHeight, 14);
  ctx.fillStyle = PALETTE.surface;
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const headerH = 58;
  drawRoundedRect(ctx, PAD_X, y, CONTENT_WIDTH, headerH, 14);
  ctx.fillStyle = PALETTE.subtle;
  ctx.fill();
  ctx.fillRect(PAD_X, y + headerH - 14, CONTENT_WIDTH, 14);

  drawRoundedRect(ctx, PAD_X + 20, y + 13, 36, 32, 8);
  ctx.fillStyle = PALETTE.pine;
  ctx.fill();
  ctx.fillStyle = PALETTE.onPine;
  ctx.font = `700 18px ${FONT_MONO}`;
  ctx.textAlign = "center";
  ctx.fillText(String(index + 1), PAD_X + 38, y + 19);
  ctx.textAlign = "left";

  ctx.fillStyle = PALETTE.ink;
  ctx.font = `700 25px ${FONT_HEADING}`;
  ctx.fillText(
    truncateTextToWidth(ctx, project.name, CONTENT_WIDTH - 92),
    PAD_X + 70,
    y + 15,
  );

  const bodyY = y + headerH + 18;
  const halfW = (CONTENT_WIDTH - 56) / 2;

  ctx.fillStyle = PALETTE.bronzeText;
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText("GIÁ THỰC TẾ", PAD_X + 24, bodyY);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = `700 22px ${FONT_MONO}`;
  ctx.fillText(
    truncateTextToWidth(ctx, project.priceLabel, halfW - 12),
    PAD_X + 24,
    bodyY + 24,
  );

  ctx.fillStyle = PALETTE.bronzeText;
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText("HỒ SƠ PHÁP LÝ", PAD_X + 24 + halfW + 12, bodyY);

  ctx.fillStyle = PALETTE.pine;
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText(
    truncateTextToWidth(ctx, project.legalLabel, halfW - 12),
    PAD_X + 24 + halfW + 12,
    bodyY + 24,
  );

  const cautionY = bodyY + 68;
  ctx.fillStyle = PALETTE.border;
  ctx.fillRect(PAD_X + 24, cautionY - 10, CONTENT_WIDTH - 48, 1);

  ctx.fillStyle = PALETTE.riskText;
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText("ĐIỂM CẦN LƯU Ý", PAD_X + 24, cautionY + 2);

  ctx.fillStyle = PALETTE.body;
  ctx.font = `500 19px ${FONT_SANS}`;
  const maxCautionLines = cardHeight >= 235 ? 2 : 1;
  let cy = cautionY + 26;
  for (const line of wrapTextLines(
    ctx,
    project.cautionLabel,
    CONTENT_WIDTH - 48,
    maxCautionLines,
  )) {
    ctx.fillText(line, PAD_X + 24, cy);
    cy += 26;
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
    drawCompareProjectCard(ctx, project, idx, y, cardHeight);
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
    ctx.fillStyle = PALETTE.bronzeText;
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
    drawRoundedRect(ctx, x, y, kpiWidth, kpiHeight, 4);
    ctx.fillStyle = PALETTE.surface;
    ctx.fill();
    ctx.strokeStyle = PALETTE.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, item.label, kpiWidth - 28),
      x + 16,
      y + 18,
    );

    ctx.fillStyle = index === 0 ? PALETTE.pine : PALETTE.ink;
    ctx.font = `700 22px ${FONT_MONO}`;
    ctx.fillText(
      truncateTextToWidth(ctx, item.value, kpiWidth - 28),
      x + 16,
      y + 48,
    );
  });
  y += kpiHeight + 18;

  if (payload.loanSummary) {
    drawRoundedRect(ctx, PAD_X, y, CONTENT_WIDTH, 48, 4);
    ctx.fillStyle = PALETTE.subtle;
    ctx.fill();
    ctx.fillStyle = PALETTE.pine;
    ctx.font = `600 17px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, payload.loanSummary, CONTENT_WIDTH - 32),
      PAD_X + 16,
      y + 15,
    );
    y += 62;
  }

  // Compact schedule table (max 6 rows)
  ctx.fillStyle = PALETTE.pine;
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
  ctx.fillStyle = PALETTE.pine;
  ctx.fillRect(PAD_X, y, CONTENT_WIDTH, headerH);
  ctx.fillStyle = PALETTE.onPine;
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
    ctx.fillStyle = index % 2 === 0 ? PALETTE.surface : PALETTE.subtle;
    ctx.fillRect(PAD_X, y, CONTENT_WIDTH, rowH);
    ctx.fillStyle = PALETTE.border;
    ctx.fillRect(PAD_X, y + rowH - 1, CONTENT_WIDTH, 1);

    const textY = compactRow
      ? y + Math.max(5, Math.floor((rowH - 30) / 2))
      : y + Math.max(10, Math.floor((rowH - 36) / 2));
    ctx.fillStyle = PALETTE.ink;
    ctx.font = compactRow ? `600 15px ${FONT_SANS}` : `600 16px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, row.label, colLabelW - 24),
      PAD_X + 16,
      textY,
    );

    ctx.fillStyle = PALETTE.muted;
    ctx.font = compactRow ? `400 12px ${FONT_SANS}` : `400 13px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, row.timingLabel, colLabelW - 24),
      PAD_X + 16,
      textY + (compactRow ? 17 : 20),
    );

    const numY = y + Math.floor((rowH - 16) / 2);
    ctx.textAlign = "right";
    ctx.font = `600 15px ${FONT_MONO}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(
      truncateTextToWidth(ctx, row.buyerLabel, colBuyerW - 14),
      colBuyerX,
      numY,
    );
    ctx.fillStyle = PALETTE.pine;
    ctx.fillText(
      truncateTextToWidth(ctx, row.bankLabel, colBankW - 14),
      colBankX,
      numY,
    );
    ctx.fillStyle = PALETTE.bronzeText;
    ctx.fillText(
      truncateTextToWidth(ctx, row.kpbtLabel, colKpbtW - 14),
      colKpbtX,
      numY,
    );
    ctx.fillStyle = PALETTE.ink;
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

  ctx.fillStyle = PALETTE.bg;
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
