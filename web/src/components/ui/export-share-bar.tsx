"use client";

import type { ReactNode } from "react";
import { FileDown, LoaderCircle } from "lucide-react";

import {
  ActionBar,
  type ActionBarMobileLayout,
} from "@/components/ui/layout-primitives";
import { LuxuryButton } from "@/components/ui/luxury-button";
import {
  ShareButton,
  type ShareButtonProps,
} from "@/components/ui/share-button";
import { SummaryImageButton } from "@/components/ui/summary-image-button";
import type { SummaryCardPayload } from "@/lib/share/summary-card";
import { cn } from "@/lib/utils";

export interface ExportShareBarPdfConfig {
  onClick: () => Promise<void> | void;
  loading?: boolean;
  label?: string;
  disabled?: boolean;
}

export interface ExportShareBarImageConfig {
  buildPayload: () => SummaryCardPayload;
  fileName: string;
  label?: string;
  disabled?: boolean;
}

export type ExportShareBarShareConfig = Omit<
  ShareButtonProps,
  "size" | "variant"
> & {
  variant?: ShareButtonProps["variant"];
};

export interface ExportShareBarProps {
  pdfAction?: ReactNode;
  pdf?: ExportShareBarPdfConfig;
  image?: ExportShareBarImageConfig;
  share?: ExportShareBarShareConfig;
  heading?: string;
  bordered?: boolean;
  size?: "sm" | "md";
  mobileLayout?: ActionBarMobileLayout;
  className?: string;
}

const ACTION_BUTTON_CLASS_NAME =
  "min-w-0 max-w-full overflow-hidden [&>span]:min-w-0 [&>span]:truncate";

export function ExportShareBar({
  pdfAction,
  pdf,
  image,
  share,
  heading,
  bordered = false,
  size = "sm",
  mobileLayout,
  className,
}: ExportShareBarProps) {
  const hasPdf = Boolean(pdfAction || pdf);
  const actionCount =
    Number(hasPdf) + Number(Boolean(image)) + Number(Boolean(share));

  if (actionCount === 0) {
    return null;
  }

  const resolvedMobileLayout = mobileLayout ?? "grid-2";
  const resolvedShareVariant =
    share?.variant ?? (actionCount === 3 ? "subtle" : "outline");

  const renderedPdf = pdfAction ? (
    pdfAction
  ) : pdf ? (
    <LuxuryButton
      type="button"
      variant="primary"
      size={size}
      disabled={pdf.disabled || pdf.loading}
      onClick={() => void pdf.onClick()}
      className={ACTION_BUTTON_CLASS_NAME}
    >
      {pdf.loading ? (
        <>
          <LoaderCircle
            className="h-3.5 w-3.5 shrink-0 animate-spin"
            aria-hidden="true"
          />
          <span>Đang xuất...</span>
        </>
      ) : (
        <>
          <FileDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{pdf.label ?? "Tải PDF"}</span>
        </>
      )}
    </LuxuryButton>
  ) : null;

  const actionBar = (
    <ActionBar
      mobileLayout={resolvedMobileLayout}
      fullWidthFirst={actionCount === 3}
    >
      {renderedPdf}
      {image ? (
        <SummaryImageButton
          buildPayload={image.buildPayload}
          fileName={image.fileName}
          label={image.label ?? "Lưu ảnh"}
          variant="outline"
          size={size}
          disabled={image.disabled}
          className={ACTION_BUTTON_CLASS_NAME}
        />
      ) : null}
      {share ? (
        <ShareButton
          {...share}
          variant={resolvedShareVariant}
          size={size}
          className={cn(ACTION_BUTTON_CLASS_NAME, share.className)}
        />
      ) : null}
    </ActionBar>
  );

  return (
    <div
      className={cn(
        "@container/share min-w-0",
        bordered && "border-t border-tlc-border pt-4",
        className,
      )}
    >
      {heading ? (
        <div className="flex min-w-0 flex-col gap-2.5 @[44rem]/share:flex-row @[44rem]/share:items-center @[44rem]/share:justify-between @[44rem]/share:gap-4">
          <span className="font-sans text-xs font-medium text-tlc-muted">
            {heading}
          </span>
          {actionBar}
        </div>
      ) : (
        actionBar
      )}
    </div>
  );
}
