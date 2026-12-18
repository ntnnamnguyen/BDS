"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link2, MessageSquareShare } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

export async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy if Clipboard API is blocked.
    }
  }

  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);

  try {
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

export interface ZaloShareButtonProps {
  label?: string;
  copiedLabel?: string;
  /** Optional relative path (e.g. `/analysis?...`) or absolute URL. Defaults to `window.location.href`. */
  path?: string;
  /** Optional intro line prepended before the URL when copying for Zalo. */
  messagePrefix?: string;
  /** Optional custom payload builder receiving the resolved absolute URL. */
  buildText?: (absoluteUrl: string) => string;
  toastMessage?: string;
  icon?: "link" | "message";
  variant?: "outline" | "pine" | "subtle";
  size?: "sm" | "md";
  className?: string;
  disabled?: boolean;
}

function resolveShareUrl(path?: string): string {
  if (typeof window === "undefined") return path ?? "";
  if (!path) return window.location.href;
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${window.location.origin}${normalizedPath}`;
}

export function ZaloShareButton({
  label = "Copy link gửi Zalo",
  copiedLabel = "Đã copy",
  path,
  messagePrefix,
  buildText,
  toastMessage = "Đã copy link gửi Zalo.",
  icon = "link",
  variant = "outline",
  size = "md",
  className,
  disabled = false,
}: ZaloShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (disabled) return;
    const absoluteUrl = resolveShareUrl(path);
    const payload = buildText
      ? buildText(absoluteUrl)
      : messagePrefix
        ? `${messagePrefix}\n${absoluteUrl}`
        : absoluteUrl;

    const ok = await copyTextWithFallback(payload);
    if (ok) {
      setCopied(true);
      toast.success(toastMessage);
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 2200);
    } else {
      toast.error(
        "Không thể tự động copy. Anh/chị vui lòng copy trực tiếp đường dẫn trên trình duyệt.",
      );
    }
  };

  const variantClass =
    variant === "pine"
      ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on hover:bg-tlc-pine-hover"
      : variant === "subtle"
        ? "border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine hover:bg-tlc-pine hover:text-tlc-pine-on"
        : "border-tlc-border bg-tlc-elevated text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine";

  const sizeClass = size === "sm" ? "h-9 px-3 text-xs" : "h-10 px-3.5 text-xs";

  const IconComponent = copied
    ? Check
    : icon === "message"
      ? MessageSquareShare
      : Link2;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => void handleCopy()}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-[6px] border font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine disabled:pointer-events-none disabled:opacity-50",
        variantClass,
        sizeClass,
        className,
      )}
    >
      <IconComponent className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
