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
import { cn } from "@/lib/utils";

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
  heading?: string;
  bordered?: boolean;
  className?: string;
}

const SHARE_BUTTON_CLASS_NAME =
  "min-w-0 max-w-full overflow-hidden [&>span]:min-w-0 [&>span]:truncate";

/**
 * Reusable Link + Zalo share action bar shared across `/analysis` calculators
 * and project-level `FinancialLabBlock`.
 */
export function ScenarioShareBar({
  sharePath,
  zaloText,
  copyLabel = "Copy link Zalo",
  zaloLabel = "Copy lời nhắn",
  copyToastMessage = "Đã copy link kịch bản để gửi Zalo.",
  zaloToastMessage = "Đã copy lời nhắn tóm tắt kèm link gửi Zalo.",
  copyVariant = "subtle",
  zaloVariant = "outline",
  size = "sm",
  mobileLayout = "grid-2",
  fullWidthFirst = false,
  leadingAction,
  heading,
  bordered = false,
  className,
}: ScenarioShareBarProps) {
  const zaloPayloadProps =
    typeof zaloText === "function"
      ? { buildText: zaloText }
      : { messagePrefix: zaloText };

  const actionBar = (
    <ActionBar
      mobileLayout={mobileLayout}
      fullWidthFirst={fullWidthFirst}
      className={
        heading ? undefined : cn(bordered && "border-t border-tlc-border pt-4", className)
      }
    >
      {leadingAction}
      <ZaloShareButton
        label={copyLabel}
        path={sharePath}
        toastMessage={copyToastMessage}
        variant={copyVariant}
        size={size}
        className={SHARE_BUTTON_CLASS_NAME}
      />
      <ZaloShareButton
        label={zaloLabel}
        path={sharePath}
        {...zaloPayloadProps}
        toastMessage={zaloToastMessage}
        icon="message"
        variant={zaloVariant}
        size={size}
        className={SHARE_BUTTON_CLASS_NAME}
      />
    </ActionBar>
  );

  if (!heading) {
    return actionBar;
  }

  return (
    <div
      className={cn(
        "@container/share min-w-0",
        bordered && "border-t border-tlc-border pt-4",
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-2.5 @[44rem]/share:flex-row @[44rem]/share:items-center @[44rem]/share:justify-between @[44rem]/share:gap-4">
        <span className="font-sans text-xs font-medium text-tlc-muted">
          {heading}
        </span>
        {actionBar}
      </div>
    </div>
  );
}
