import { EXPORT_PALETTE, EXPORT_RADIUS } from "@/lib/export/brand-contract";
import {
  CARD_WIDTH,
  CONTENT_WIDTH,
  FONT_MONO,
  FONT_SANS,
  PAD_X,
  TONE_STYLES,
  drawAnalysisHighlight,
  drawRoundedRect,
  resolveContentBottomLimit,
  truncateTextToWidth,
  type AnalysisSummaryCardPayload,
  type SummaryCardRow,
} from "@/lib/share/summary-card-primitives";

function drawAnalysisRow(
  ctx: CanvasRenderingContext2D,
  row: SummaryCardRow,
  y: number,
  rowHeight: number,
) {
  const style = TONE_STYLES[row.tone ?? "neutral"];
  drawRoundedRect(
    ctx,
    PAD_X,
    y,
    CONTENT_WIDTH,
    rowHeight,
    EXPORT_RADIUS.radiusCard,
  );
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

export function drawAnalysisBody(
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
