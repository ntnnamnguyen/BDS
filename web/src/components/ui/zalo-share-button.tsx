"use client";

import {
  ShareButton,
  type ShareButtonProps,
} from "@/components/ui/share-button";

export interface ZaloShareButtonProps {
  label?: string;
  /** @deprecated Handled internally by `ShareButton`. */
  copiedLabel?: string;
  /** Optional relative path (e.g. `/analysis?...`) or absolute URL. Defaults to `window.location.href`. */
  path?: string;
  /** Optional intro line prepended before the URL when copying a summary. */
  messagePrefix?: string;
  /** Optional custom payload builder receiving the resolved absolute URL. */
  buildText?: (absoluteUrl: string) => string;
  toastMessage?: string;
  /** @deprecated Handled internally by `ShareButton`. */
  icon?: "link" | "message";
  variant?: "outline" | "pine" | "subtle";
  size?: "sm" | "md";
  className?: string;
  disabled?: boolean;
}

/**
 * @deprecated Use `ShareButton` from `@/components/ui/share-button` directly.
 * Thin compatibility wrapper forwarding to `ShareButton` with neutral copy.
 */
export function ZaloShareButton({
  label = "Chia sẻ",
  path,
  messagePrefix,
  buildText,
  toastMessage = "Đã sao chép liên kết.",
  variant = "outline",
  size = "md",
  className,
  disabled = false,
}: ZaloShareButtonProps) {
  const mappedVariant: ShareButtonProps["variant"] =
    variant === "pine" ? "primary" : variant;
  const buildSummaryText =
    buildText ??
    (messagePrefix
      ? (absoluteUrl: string) => `${messagePrefix}\n${absoluteUrl}`
      : undefined);

  return (
    <ShareButton
      label={label}
      path={path}
      buildSummaryText={buildSummaryText}
      copyLinkToast={toastMessage}
      variant={mappedVariant}
      size={size}
      className={className}
      disabled={disabled}
    />
  );
}
