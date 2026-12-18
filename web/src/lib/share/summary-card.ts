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

export type SummaryCardPayload =
  | AnalysisSummaryCardPayload
  | CompareSummaryCardPayload;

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

const PALETTE = {
  bg: "#F8F7F4",
  pine: "#1F3A32",
  pineMuted: "#2D5146",
  bronze: "#8C6239",
  ink: "#142621",
  body: "#4A5954",
  muted: "#6E7974",
  border: "#DDD8CE",
  surface: "#FFFFFF",
  subtle: "#EFECE6",
  onPine: "#FFFFFF",
  onPineSoft: "#DCE4E0",
  safeBg: "#EDF6F1",
  safeText: "#1E5B3E",
  safeBar: "#25704D",
  warnBg: "#FDF6E7",
  warnText: "#8C5410",
  warnBar: "#B8751A",
  riskBg: "#FCEEEB",
  riskText: "#9E2A2B",
  riskBar: "#B83232",
} as const;

const FONT_HEADING =
  '"Newsreader", Georgia, "Times New Roman", serif';
const FONT_SANS =
  '"Hanken Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const FONT_MONO =
  '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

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
      const remaining = current ? `${current} ${words.slice(i).join(" ")}` : words.slice(i).join(" ");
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

function getToneStyle(tone: SummaryCardRow["tone"] = "neutral") {
  if (tone === "safe") {
    return {
      bg: PALETTE.safeBg,
      valueColor: PALETTE.safeText,
      bar: PALETTE.safeBar,
      border: "#C3DEC9",
    };
  }
  if (tone === "warn") {
    return {
      bg: PALETTE.warnBg,
      valueColor: PALETTE.warnText,
      bar: PALETTE.warnBar,
      border: "#E9D2A6",
    };
  }
  if (tone === "risk") {
    return {
      bg: PALETTE.riskBg,
      valueColor: PALETTE.riskText,
      bar: PALETTE.riskBar,
      border: "#E9C0BB",
    };
  }
  return {
    bg: PALETTE.surface,
    valueColor: PALETTE.ink,
    bar: PALETTE.pine,
    border: PALETTE.border,
  };
}

function drawHeaderAndTitle(
  ctx: CanvasRenderingContext2D,
  title: string,
  subtitle: string | undefined,
  badge: string | undefined,
): number {
  const contentWidth = CARD_WIDTH - PAD_X * 2;

  // Deep Pine header banner
  ctx.fillStyle = PALETTE.pine;
  ctx.fillRect(0, 0, CARD_WIDTH, 168);

  // Bronze accent divider beneath header
  ctx.fillStyle = PALETTE.bronze;
  ctx.fillRect(0, 168, CARD_WIDTH, 6);

  // Brand title
  ctx.fillStyle = PALETTE.onPine;
  ctx.font = `700 28px ${FONT_SANS}`;
  ctx.textBaseline = "top";
  ctx.fillText("THẾ NAM ADVISORY", PAD_X, 44);

  ctx.fillStyle = PALETTE.onPineSoft;
  ctx.font = `500 18px ${FONT_SANS}`;
  ctx.fillText("THẨM ĐỊNH PHÁP LÝ · DÒNG TIỀN BẤT ĐỘNG SẢN HÀ NỘI", PAD_X, 86);

  // Optional badge pill on top right
  if (badge) {
    ctx.font = `700 17px ${FONT_SANS}`;
    const label = badge.toUpperCase();
    const textWidth = ctx.measureText(label).width;
    const pillW = Math.min(340, textWidth + 36);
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

  // Main title block
  let cursorY = 208;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `700 42px ${FONT_HEADING}`;
  const titleLines = wrapTextLines(ctx, title, contentWidth, 2);
  for (const line of titleLines) {
    ctx.fillText(line, PAD_X, cursorY);
    cursorY += 52;
  }

  if (subtitle) {
    cursorY += 6;
    ctx.fillStyle = PALETTE.body;
    ctx.font = `400 22px ${FONT_SANS}`;
    const subLines = wrapTextLines(ctx, subtitle, contentWidth, 2);
    for (const line of subLines) {
      ctx.fillText(line, PAD_X, cursorY);
      cursorY += 32;
    }
  }

  // Short bronze accent line under title block
  cursorY += 14;
  ctx.fillStyle = PALETTE.bronze;
  ctx.fillRect(PAD_X, cursorY, 72, 4);
  return cursorY + 26;
}

function drawWarningAndFooter(
  ctx: CanvasRenderingContext2D,
  warning: string | undefined,
  footerNote: string | undefined,
  generatedAt: string | undefined,
) {
  const contentWidth = CARD_WIDTH - PAD_X * 2;
  const footerTop = CARD_HEIGHT - 96;

  if (warning) {
    const boxHeight = 114;
    const boxY = footerTop - boxHeight - 24;

    drawRoundedRect(ctx, PAD_X, boxY, contentWidth, boxHeight, 12);
    ctx.fillStyle = PALETTE.warnBg;
    ctx.fill();
    ctx.strokeStyle = "#E7D0A4";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Left bronze indicator bar
    drawRoundedRect(ctx, PAD_X, boxY, 7, boxHeight, 4);
    ctx.fillStyle = PALETTE.bronze;
    ctx.fill();

    ctx.fillStyle = PALETTE.warnText;
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillText("LƯU Ý RỦI RO & KHUYẾN NGHỊ", PAD_X + 26, boxY + 18);

    ctx.fillStyle = PALETTE.ink;
    ctx.font = `500 19px ${FONT_SANS}`;
    const warningLines = wrapTextLines(ctx, warning, contentWidth - 48, 2);
    let wy = boxY + 46;
    for (const line of warningLines) {
      ctx.fillText(line, PAD_X + 26, wy);
      wy += 28;
    }
  }

  // Footer rule
  ctx.fillStyle = PALETTE.border;
  ctx.fillRect(PAD_X, footerTop, contentWidth, 1.5);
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

function drawAnalysisBody(
  ctx: CanvasRenderingContext2D,
  payload: AnalysisSummaryCardPayload,
  startY: number,
) {
  const contentWidth = CARD_WIDTH - PAD_X * 2;
  let y = startY;

  if (payload.highlightLabel && payload.highlightValue) {
    const heroHeight = payload.highlightSubtext ? 154 : 124;
    drawRoundedRect(ctx, PAD_X, y, contentWidth, heroHeight, 14);
    ctx.fillStyle = PALETTE.pine;
    ctx.fill();

    ctx.fillStyle = PALETTE.onPineSoft;
    ctx.font = `700 17px ${FONT_SANS}`;
    ctx.fillText(
      payload.highlightLabel.toUpperCase(),
      PAD_X + 28,
      y + 22,
    );

    ctx.fillStyle = PALETTE.onPine;
    ctx.font = `700 40px ${FONT_MONO}`;
    ctx.fillText(
      truncateTextToWidth(ctx, payload.highlightValue, contentWidth - 56),
      PAD_X + 28,
      y + 52,
    );

    if (payload.highlightSubtext) {
      ctx.fillStyle = PALETTE.onPineSoft;
      ctx.font = `500 19px ${FONT_SANS}`;
      ctx.fillText(
        truncateTextToWidth(ctx, payload.highlightSubtext, contentWidth - 56),
        PAD_X + 28,
        y + 108,
      );
    }

    y += heroHeight + 20;
  }

  const rows = payload.rows.slice(0, 6);
  const bottomLimit = payload.warning ? CARD_HEIGHT - 248 : CARD_HEIGHT - 122;
  const availableHeight = Math.max(200, bottomLimit - y);
  const rowGap = 14;
  const computedRowHeight =
    rows.length > 0
      ? Math.min(
          104,
          Math.floor((availableHeight - rowGap * (rows.length - 1)) / rows.length),
        )
      : 84;

  for (const row of rows) {
    const style = getToneStyle(row.tone);
    drawRoundedRect(ctx, PAD_X, y, contentWidth, computedRowHeight, 12);
    ctx.fillStyle = style.bg;
    ctx.fill();
    ctx.strokeStyle = style.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Tone accent bar on left
    drawRoundedRect(ctx, PAD_X, y, 7, computedRowHeight, 4);
    ctx.fillStyle = style.bar;
    ctx.fill();

    const hasNote = Boolean(row.note && computedRowHeight >= 76);
    const labelY = hasNote ? y + 18 : y + Math.round((computedRowHeight - 24) / 2);

    ctx.fillStyle = PALETTE.body;
    ctx.font = `600 22px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, row.label, contentWidth * 0.54),
      PAD_X + 26,
      labelY,
    );

    ctx.textAlign = "right";
    ctx.fillStyle = style.valueColor;
    ctx.font = `700 26px ${FONT_MONO}`;
    ctx.fillText(
      truncateTextToWidth(ctx, row.value, contentWidth * 0.42),
      CARD_WIDTH - PAD_X - 24,
      labelY - 2,
    );
    ctx.textAlign = "left";

    if (hasNote && row.note) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `500 18px ${FONT_SANS}`;
      ctx.fillText(
        truncateTextToWidth(ctx, row.note, contentWidth - 52),
        PAD_X + 26,
        y + computedRowHeight - 32,
      );
    }

    y += computedRowHeight + rowGap;
  }
}

function drawCompareBody(
  ctx: CanvasRenderingContext2D,
  payload: CompareSummaryCardPayload,
  startY: number,
) {
  const contentWidth = CARD_WIDTH - PAD_X * 2;
  const projects = payload.projects.slice(0, 3);
  const bottomLimit = payload.warning ? CARD_HEIGHT - 248 : CARD_HEIGHT - 122;
  const availableHeight = Math.max(300, bottomLimit - startY);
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
    drawRoundedRect(ctx, PAD_X, y, contentWidth, cardHeight, 14);
    ctx.fillStyle = PALETTE.surface;
    ctx.fill();
    ctx.strokeStyle = PALETTE.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Top mini header inside card
    const headerH = 58;
    drawRoundedRect(ctx, PAD_X, y, contentWidth, headerH, 14);
    ctx.fillStyle = PALETTE.subtle;
    ctx.fill();
    ctx.fillStyle = PALETTE.subtle;
    ctx.fillRect(PAD_X, y + headerH - 14, contentWidth, 14);

    // Number pill
    drawRoundedRect(ctx, PAD_X + 20, y + 13, 36, 32, 8);
    ctx.fillStyle = PALETTE.pine;
    ctx.fill();
    ctx.fillStyle = PALETTE.onPine;
    ctx.font = `700 18px ${FONT_MONO}`;
    ctx.textAlign = "center";
    ctx.fillText(String(idx + 1), PAD_X + 38, y + 19);
    ctx.textAlign = "left";

    // Project name
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 25px ${FONT_HEADING}`;
    ctx.fillText(
      truncateTextToWidth(ctx, project.name, contentWidth - 92),
      PAD_X + 70,
      y + 15,
    );

    // Metrics rows inside card: Giá thực tế & Pháp lý side by side, Lưu ý below
    const bodyY = y + headerH + 18;
    const halfW = (contentWidth - 56) / 2;

    ctx.fillStyle = PALETTE.bronze;
    ctx.font = `700 15px ${FONT_SANS}`;
    ctx.fillText("GIÁ THỰC TẾ", PAD_X + 24, bodyY);

    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 22px ${FONT_MONO}`;
    ctx.fillText(
      truncateTextToWidth(ctx, project.priceLabel, halfW - 12),
      PAD_X + 24,
      bodyY + 24,
    );

    ctx.fillStyle = PALETTE.bronze;
    ctx.font = `700 15px ${FONT_SANS}`;
    ctx.fillText("HỒ SƠ PHÁP LÝ", PAD_X + 24 + halfW + 12, bodyY);

    ctx.fillStyle = PALETTE.pine;
    ctx.font = `700 22px ${FONT_SANS}`;
    ctx.fillText(
      truncateTextToWidth(ctx, project.legalLabel, halfW - 12),
      PAD_X + 24 + halfW + 12,
      bodyY + 24,
    );

    // Caution row
    const cautionY = bodyY + 68;
    ctx.fillStyle = PALETTE.border;
    ctx.fillRect(PAD_X + 24, cautionY - 10, contentWidth - 48, 1);

    ctx.fillStyle = PALETTE.riskText;
    ctx.font = `700 15px ${FONT_SANS}`;
    ctx.fillText("ĐIỂM CẦN LƯU Ý", PAD_X + 24, cautionY + 2);

    ctx.fillStyle = PALETTE.body;
    ctx.font = `500 19px ${FONT_SANS}`;
    const maxCautionLines = cardHeight >= 235 ? 2 : 1;
    const cautionLines = wrapTextLines(
      ctx,
      project.cautionLabel,
      contentWidth - 48,
      maxCautionLines,
    );
    let cy = cautionY + 26;
    for (const line of cautionLines) {
      ctx.fillText(line, PAD_X + 24, cy);
      cy += 26;
    }

    y += cardHeight + cardGap;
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

  // Cream editorial canvas background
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
