"use client";

import type { ReactNode } from "react";

import {
  ActionBar,
  type ActionBarMobileLayout,
} from "@/components/ui/layout-primitives";
import {
  ZaloShareButton,
  type ZaloShareButtonProps,
} from "@/components/ui/zalo-share-button";

export interface ScenarioShareBarProps {
  sharePath: string;
  zaloText: string | ((absoluteUrl: string) => string);
  copyLabel?: string;
  zaloLabel?: string;
  copyToastMessage?: string;
  zaloToastMessage?: string;
  copyVariant?: ZaloShareButtonProps["variant"];
  zaloVariant?: ZaloShareButtonProps["variant"];
  size?: ZaloShareButtonProps["size"];
  mobileLayout?: ActionBarMobileLayout;
  fullWidthFirst?: boolean;
  leadingAction?: ReactNode;
  className?: string;
}

/**
 * Reusable Link + Zalo share action bar shared across `/analysis` calculators
 * and project-level `FinancialLabBlock`.
 */
export function ScenarioShareBar({
  sharePath,
  zaloText,
  copyLabel = "Copy link gửi Zalo",
  zaloLabel = "Copy kèm lời nhắn Zalo",
  copyToastMessage = "Đã copy link kịch bản để gửi Zalo.",
  zaloToastMessage = "Đã copy lời nhắn tóm tắt kèm link gửi Zalo.",
  copyVariant = "subtle",
  zaloVariant = "outline",
  size = "sm",
  mobileLayout = "grid-2",
  fullWidthFirst = false,
  leadingAction,
  className,
}: ScenarioShareBarProps) {
  const zaloPayloadProps =
    typeof zaloText === "function"
      ? { buildText: zaloText }
      : { messagePrefix: zaloText };

  return (
    <ActionBar
      mobileLayout={mobileLayout}
      fullWidthFirst={fullWidthFirst}
      className={className}
    >
      {leadingAction}
      <ZaloShareButton
        label={copyLabel}
        path={sharePath}
        toastMessage={copyToastMessage}
        variant={copyVariant}
        size={size}
      />
      <ZaloShareButton
        label={zaloLabel}
        path={sharePath}
        {...zaloPayloadProps}
        toastMessage={zaloToastMessage}
        icon="message"
        variant={zaloVariant}
        size={size}
      />
    </ActionBar>
  );
}
