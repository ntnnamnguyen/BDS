"use client";

import type { ReactNode } from "react";

import { ExportShareBar } from "@/components/ui/export-share-bar";
import type { ActionBarMobileLayout } from "@/components/ui/layout-primitives";
import type { ZaloShareButtonProps } from "@/components/ui/zalo-share-button";

export interface ScenarioShareBarProps {
  sharePath: string;
  zaloText: string | ((absoluteUrl: string) => string);
  copyLabel?: string;
  /** @deprecated Handled internally by `ExportShareBar` / `ShareButton`. */
  zaloLabel?: string;
  copyToastMessage?: string;
  zaloToastMessage?: string;
  copyVariant?: ZaloShareButtonProps["variant"];
  /** @deprecated Handled internally by `ExportShareBar` / `ShareButton`. */
  zaloVariant?: ZaloShareButtonProps["variant"];
  size?: ZaloShareButtonProps["size"];
  mobileLayout?: ActionBarMobileLayout;
  /** @deprecated Handled automatically by `ExportShareBar`. */
  fullWidthFirst?: boolean;
  leadingAction?: ReactNode;
  heading?: string;
  bordered?: boolean;
  className?: string;
}

/**
 * @deprecated Use `ExportShareBar` from `@/components/ui/export-share-bar` directly.
 * Thin compatibility wrapper forwarding to `ExportShareBar` with neutral copy.
 */
export function ScenarioShareBar({
  sharePath,
  zaloText,
  copyLabel = "Chia sẻ",
  copyToastMessage = "Đã sao chép liên kết.",
  zaloToastMessage = "Đã sao chép nội dung tóm tắt kèm liên kết.",
  copyVariant = "outline",
  size = "sm",
  mobileLayout = "grid-2",
  leadingAction,
  heading,
  bordered = false,
  className,
}: ScenarioShareBarProps) {
  const buildSummaryText =
    typeof zaloText === "function"
      ? zaloText
      : (absoluteUrl: string) => `${zaloText}\n${absoluteUrl}`;

  return (
    <ExportShareBar
      pdfAction={leadingAction}
      share={{
        label: copyLabel,
        path: sharePath,
        buildSummaryText,
        copyLinkToast: copyToastMessage,
        copySummaryToast: zaloToastMessage,
        variant: copyVariant === "pine" ? "primary" : copyVariant,
      }}
      heading={heading}
      bordered={bordered}
      size={size}
      mobileLayout={mobileLayout}
      className={className}
    />
  );
}
