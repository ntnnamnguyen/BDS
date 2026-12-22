"use client";

const IN_APP_BROWSER_UA_REGEX =
  /Zalo|FBAN|FBAV|FB_IAB|Instagram|TikTok|BytedanceWebview|Messenger|Line\//i;

export type NativeShareResult =
  | { status: "shared" }
  | { status: "aborted" }
  | { status: "error"; error?: unknown };

export interface NativeSharePayload {
  title?: string;
  text?: string;
  url: string;
}

function isAbortError(error: unknown): boolean {
  if (error instanceof DOMException && error.name === "AbortError") {
    return true;
  }
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

/**
 * Detects embedded in-app WebViews where Web Share API or file downloads
 * are restricted or unreliable.
 */
export function isInAppBrowser(userAgent?: string): boolean {
  const ua =
    userAgent ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  if (!ua) return false;
  return IN_APP_BROWSER_UA_REGEX.test(ua);
}

/**
 * Returns true only on coarse-pointer mobile devices supporting native
 * Web Share outside embedded in-app browsers.
 */
export function shouldUseNativeMobileShare(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(pointer: coarse)")?.matches === true &&
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    !isInAppBrowser()
  );
}

/**
 * Checks whether the current browser can share a PNG/image file natively
 * outside embedded in-app browsers.
 */
export function canShareImageFile(file: File): boolean {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function" ||
    isInAppBrowser()
  ) {
    return false;
  }
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/**
 * Resolves a relative path or omitted value into an absolute URL on the client.
 */
export function resolveShareUrl(path?: string): string {
  if (typeof window === "undefined") return path ?? "";
  if (!path) return window.location.href;
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${window.location.origin}${normalizedPath}`;
}

/**
 * Formats an absolute URL for compact single-line preview by removing the
 * protocol prefix and any trailing slash.
 */
export function formatDisplayUrl(url: string): string {
  return url.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

function stripTrailingUrl(text: string, url: string): string {
  const trimmedText = text.trim();
  const trimmedUrl = url.trim();
  if (!trimmedUrl) return trimmedText;
  if (trimmedText === trimmedUrl) return "";
  if (trimmedText.endsWith(trimmedUrl)) {
    return trimmedText.slice(0, trimmedText.length - trimmedUrl.length).trim();
  }
  return trimmedText;
}

/**
 * Invokes the native Web Share sheet while avoiding duplicated trailing URLs
 * and silently distinguishing user cancellation from errors.
 */
export async function executeNativeShare(
  payload: NativeSharePayload,
): Promise<NativeShareResult> {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    return { status: "error", error: new Error("Web Share API is unavailable.") };
  }

  const shareData: ShareData = { url: payload.url };
  if (payload.title) {
    shareData.title = payload.title;
  }
  if (payload.text) {
    const cleanedText = stripTrailingUrl(payload.text, payload.url);
    if (cleanedText) {
      shareData.text = cleanedText;
    }
  }

  try {
    await navigator.share(shareData);
    return { status: "shared" };
  } catch (error) {
    if (isAbortError(error)) {
      return { status: "aborted" };
    }
    return { status: "error", error };
  }
}

/**
 * Copies text via the async Clipboard API with a hidden readonly textarea
 * fallback for restricted browser contexts.
 */
export async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy when Clipboard API is blocked.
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
