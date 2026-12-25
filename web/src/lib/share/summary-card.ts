"use client";

import { EXPORT_PALETTE } from "@/lib/export/brand-contract";
import { drawAnalysisBody } from "@/lib/share/draw-analysis-card";
import { drawCompareBody } from "@/lib/share/draw-compare-card";
import { drawQuoteBody } from "@/lib/share/draw-quote-card";
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  drawHeaderAndTitle,
  drawWarningAndFooter,
  type SummaryCardPayload,
} from "@/lib/share/summary-card-primitives";

export type {
  AnalysisSummaryCardPayload,
  CompareSummaryCardPayload,
  CompareSummaryCardProject,
  QuoteSummaryCardPayload,
  QuoteSummaryCardScheduleRow,
  SummaryCardPayload,
  SummaryCardRow,
} from "@/lib/share/summary-card-primitives";

export { isInAppBrowser } from "@/lib/export/share-client";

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
