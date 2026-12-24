export type MediaAspectPresetKey =
  | "landscape-16-10"
  | "landscape-16-9"
  | "contain-any";

export interface MediaAspectPresetConfig {
  label: string;
  targetRatio: number | null;
  minSafeRatio: number | null;
  maxSafeRatio: number | null;
  guidance: string;
}

export const MEDIA_ASPECT_PRESETS: Record<
  MediaAspectPresetKey,
  MediaAspectPresetConfig
> = {
  "landscape-16-10": {
    label: "16:10 (hoặc 16:9 / 3:2)",
    targetRatio: 1.6,
    minSafeRatio: 1.32,
    maxSafeRatio: 1.92,
    guidance:
      "Khuyên dùng ảnh ngang sạch không chữ, tỷ lệ 16:10 hoặc 16:9 (tối thiểu 1600×1000).",
  },
  "landscape-16-9": {
    label: "16:9",
    targetRatio: 16 / 9,
    minSafeRatio: 1.45,
    maxSafeRatio: 2.1,
    guidance: "Khuyên dùng ảnh ngang tỷ lệ 16:9 (tối thiểu 1600×900).",
  },
  "contain-any": {
    label: "Nguyên tỷ lệ (không cắt mép)",
    targetRatio: null,
    minSafeRatio: null,
    maxSafeRatio: null,
    guidance:
      "Hiển thị trọn ảnh không cắt chữ — phù hợp sơ đồ quy hoạch, slide thông số hoặc bảng chính sách.",
  },
};

export interface ImageAspectEvaluation {
  status: "ok" | "mismatch" | "unknown";
  naturalRatio: number | null;
  estimatedCropPercent: number;
  message: string | null;
}

export function evaluateImageAspectMatch(
  width: number,
  height: number,
  preset: MediaAspectPresetKey,
): ImageAspectEvaluation {
  if (
    width <= 0 ||
    height <= 0 ||
    !Number.isFinite(width) ||
    !Number.isFinite(height)
  ) {
    return {
      status: "unknown",
      naturalRatio: null,
      estimatedCropPercent: 0,
      message: null,
    };
  }

  const naturalRatio = width / height;
  const presetConfig = MEDIA_ASPECT_PRESETS[preset];

  if (preset === "contain-any" || presetConfig.targetRatio === null) {
    return {
      status: "ok",
      naturalRatio,
      estimatedCropPercent: 0,
      message: null,
    };
  }

  const { targetRatio, minSafeRatio, maxSafeRatio } = presetConfig;
  const estimatedCropPercent = Math.round(
    (1 - Math.min(naturalRatio / targetRatio, targetRatio / naturalRatio)) *
      100,
  );

  const outsideSafeBounds =
    (minSafeRatio !== null && naturalRatio < minSafeRatio) ||
    (maxSafeRatio !== null && naturalRatio > maxSafeRatio);

  if (outsideSafeBounds || estimatedCropPercent > 20) {
    return {
      status: "mismatch",
      naturalRatio,
      estimatedCropPercent,
      message: `Ảnh ${width}×${height} (${naturalRatio.toFixed(2)}:1) lệch tỷ lệ khung ${presetConfig.label} — có thể bị cắt ~${estimatedCropPercent}% mép ảnh. Nên dùng ảnh ngang sạch hoặc chuyển sang chế độ Hiển thị nguyên ảnh.`,
    };
  }

  return {
    status: "ok",
    naturalRatio,
    estimatedCropPercent,
    message: null,
  };
}
