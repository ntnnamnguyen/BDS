import { EXPORT_PALETTE, EXPORT_RADIUS } from "@/lib/export/brand-contract";
import {
  CONTENT_WIDTH,
  FONT_HEADING,
  FONT_MONO,
  FONT_SANS,
  PAD_X,
  drawRoundedRect,
  resolveContentBottomLimit,
  truncateTextToWidth,
  wrapTextLines,
  type CompareSummaryCardPayload,
  type CompareSummaryCardProject,
} from "@/lib/share/summary-card-primitives";

function drawCompareProjectCard(
  ctx: CanvasRenderingContext2D,
  project: CompareSummaryCardProject,
  index: number,
  y: number,
  cardHeight: number,
  projectCount: number,
) {
  drawRoundedRect(
    ctx,
    PAD_X,
    y,
    CONTENT_WIDTH,
    cardHeight,
    EXPORT_RADIUS.radiusCard,
  );
  ctx.fillStyle = EXPORT_PALETTE.card;
  ctx.fill();
  ctx.strokeStyle = EXPORT_PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const headerH = 58;
  drawRoundedRect(
    ctx,
    PAD_X,
    y,
    CONTENT_WIDTH,
    headerH,
    EXPORT_RADIUS.radiusCard,
  );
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

export function drawCompareBody(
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
