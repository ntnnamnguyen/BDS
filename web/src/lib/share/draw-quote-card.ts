import { EXPORT_PALETTE, EXPORT_RADIUS } from "@/lib/export/brand-contract";
import {
  CARD_WIDTH,
  CONTENT_WIDTH,
  FONT_MONO,
  FONT_SANS,
  PAD_X,
  drawAnalysisHighlight,
  drawRoundedRect,
  resolveContentBottomLimit,
  truncateTextToWidth,
  type QuoteSummaryCardPayload,
} from "@/lib/share/summary-card-primitives";

export function drawQuoteBody(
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
