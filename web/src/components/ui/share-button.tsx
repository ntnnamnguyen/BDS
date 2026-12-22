"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Check, FileText, Link2, Share2 } from "lucide-react";
import { toast } from "sonner";

import {
  LuxuryButton,
  type LuxuryButtonSize,
  type LuxuryButtonVariant,
} from "@/components/ui/luxury-button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  copyTextWithFallback,
  executeNativeShare,
  formatDisplayUrl,
  isInAppBrowser,
  resolveShareUrl,
  shouldUseNativeMobileShare,
} from "@/lib/export/share-client";
import { cn } from "@/lib/utils";

export interface ShareButtonProps {
  display?: "button" | "icon";
  label?: string;
  title?: string;
  path?: string;
  buildSummaryText?: (absoluteUrl: string) => string;
  copyLinkToast?: string;
  copySummaryToast?: string;
  variant?: Extract<LuxuryButtonVariant, "outline" | "primary" | "subtle" | "ghost">;
  size?: Extract<LuxuryButtonSize, "sm" | "md">;
  align?: "start" | "center" | "end";
  className?: string;
  disabled?: boolean;
}

type CopiedTarget = "link" | "summary" | null;

const POPOVER_ACTION_CLASS_NAME =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-left font-sans text-xs font-medium text-tlc-ink transition-colors hover:bg-tlc-surface hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine/40";

export function ShareButton({
  display = "button",
  label = "Chia sẻ",
  title,
  path,
  buildSummaryText,
  copyLinkToast = "Đã sao chép liên kết.",
  copySummaryToast = "Đã sao chép nội dung tóm tắt kèm liên kết.",
  variant = "outline",
  size = "sm",
  align = "end",
  className,
  disabled = false,
}: ShareButtonProps) {
  const [open, setOpen] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState<CopiedTarget>(null);
  const [resolvedUrl, setResolvedUrl] = useState("");
  const [canDesktopNativeShare, setCanDesktopNativeShare] = useState(false);

  const resetCopiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closePopoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetCopiedTimerRef.current) {
        clearTimeout(resetCopiedTimerRef.current);
      }
      if (closePopoverTimerRef.current) {
        clearTimeout(closePopoverTimerRef.current);
      }
    };
  }, []);

  const syncShareContext = () => {
    const absoluteUrl = resolveShareUrl(path);
    setResolvedUrl(absoluteUrl);
    setCanDesktopNativeShare(
      typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        !isInAppBrowser(),
    );
    return absoluteUrl;
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (disabled) return;
    if (nextOpen) {
      syncShareContext();
    }
    setOpen(nextOpen);
  };

  const handleTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!shouldUseNativeMobileShare()) return;

    event.preventDefault();
    const absoluteUrl = syncShareContext();
    const summaryText = buildSummaryText
      ? buildSummaryText(absoluteUrl)
      : undefined;

    void executeNativeShare({
      title,
      text: summaryText,
      url: absoluteUrl,
    }).then((result) => {
      if (result.status === "error") {
        setOpen(true);
      }
    });
  };

  const scheduleCopiedFeedback = (target: Exclude<CopiedTarget, null>) => {
    setCopiedTarget(target);
    if (resetCopiedTimerRef.current) {
      clearTimeout(resetCopiedTimerRef.current);
    }
    if (closePopoverTimerRef.current) {
      clearTimeout(closePopoverTimerRef.current);
    }
    resetCopiedTimerRef.current = setTimeout(() => {
      setCopiedTarget(null);
    }, 1800);
    closePopoverTimerRef.current = setTimeout(() => {
      setOpen(false);
    }, 450);
  };

  const handleCopyLink = async () => {
    const absoluteUrl = resolvedUrl || syncShareContext();
    const ok = await copyTextWithFallback(absoluteUrl);
    if (ok) {
      toast.success(copyLinkToast);
      scheduleCopiedFeedback("link");
    } else {
      toast.error(
        "Không thể tự động sao chép liên kết. Vui lòng sao chép trực tiếp từ thanh địa chỉ.",
      );
    }
  };

  const handleCopySummary = async () => {
    if (!buildSummaryText) return;
    const absoluteUrl = resolvedUrl || syncShareContext();
    const payload = buildSummaryText(absoluteUrl);
    const ok = await copyTextWithFallback(payload);
    if (ok) {
      toast.success(copySummaryToast);
      scheduleCopiedFeedback("summary");
    } else {
      toast.error(
        "Không thể tự động sao chép nội dung. Vui lòng thử lại sau.",
      );
    }
  };

  const handleDesktopNativeShare = async () => {
    const absoluteUrl = resolvedUrl || syncShareContext();
    const summaryText = buildSummaryText
      ? buildSummaryText(absoluteUrl)
      : undefined;
    const result = await executeNativeShare({
      title,
      text: summaryText,
      url: absoluteUrl,
    });
    if (result.status === "shared") {
      setOpen(false);
    }
  };

  const triggerButton =
    display === "icon" ? (
      <LuxuryButton
        type="button"
        variant={variant}
        size={size}
        disabled={disabled}
        aria-label={label}
        onClick={handleTriggerClick}
        className={cn("h-9 w-9 shrink-0 p-0", className)}
      >
        <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </LuxuryButton>
    ) : (
      <LuxuryButton
        type="button"
        variant={variant}
        size={size}
        disabled={disabled}
        onClick={handleTriggerClick}
        className={className}
      >
        <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </LuxuryButton>
    );

  const previewUrl = formatDisplayUrl(resolvedUrl || resolveShareUrl(path));
  const LinkIcon = copiedTarget === "link" ? Check : Link2;
  const SummaryIcon = copiedTarget === "summary" ? Check : FileText;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      {display === "icon" ? (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent sideOffset={6}>{label}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ) : (
        <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
      )}

      <PopoverContent align={align} sideOffset={6} className="w-[280px] p-2">
        <div
          className="mb-1.5 truncate border-b border-tlc-border px-2.5 pb-2 pt-1 text-xs text-tlc-muted"
          title={resolvedUrl || undefined}
        >
          {previewUrl}
        </div>

        <div className="flex flex-col gap-0.5">
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className={POPOVER_ACTION_CLASS_NAME}
          >
            <LinkIcon
              className={cn(
                "h-3.5 w-3.5 shrink-0",
                copiedTarget === "link" ? "text-tlc-pine" : "text-tlc-muted",
              )}
              aria-hidden="true"
            />
            <span>Sao chép liên kết</span>
          </button>

          {buildSummaryText ? (
            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className={POPOVER_ACTION_CLASS_NAME}
            >
              <SummaryIcon
                className={cn(
                  "h-3.5 w-3.5 shrink-0",
                  copiedTarget === "summary"
                    ? "text-tlc-pine"
                    : "text-tlc-muted",
                )}
                aria-hidden="true"
              />
              <span>Sao chép tóm tắt kèm link</span>
            </button>
          ) : null}
        </div>

        {canDesktopNativeShare ? (
          <div className="mt-1.5 border-t border-tlc-border pt-1.5">
            <button
              type="button"
              onClick={() => void handleDesktopNativeShare()}
              className={POPOVER_ACTION_CLASS_NAME}
            >
              <Share2
                className="h-3.5 w-3.5 shrink-0 text-tlc-muted"
                aria-hidden="true"
              />
              <span>Chia sẻ qua thiết bị...</span>
            </button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
