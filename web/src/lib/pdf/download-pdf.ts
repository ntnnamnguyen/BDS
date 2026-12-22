"use client";

import type { DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import { toast } from "sonner";

import { isInAppBrowser } from "@/lib/share/summary-card";

export const PDF_FONT_HEADING = "Newsreader";
export const PDF_FONT_BODY = "HankenGrotesk";
export const PDF_FONT_MONO = "IBMPlexMono";
export const PDF_FONT_FAMILY = PDF_FONT_BODY;

let registeredOrigin: string | null = null;

/**
 * Registers static Vietnamese-capable Editorial v4 TTF font families
 * (`Newsreader`, `HankenGrotesk`, `IBMPlexMono`) using full HTTP(S) URLs so
 * `@react-pdf/font` always fetches via browser `fetch()` instead of Node-only
 * `fontkit.open()`, and strictly avoids Variable Font Thin-100 bugs in `pdfkit`.
 */
export async function downloadReactPdfDocument(
  buildDocument: () => Promise<ReactElement> | ReactElement,
  fileName: string,
): Promise<void> {
  if (typeof window === "undefined") return;

  const { Font, pdf } = await import("@react-pdf/renderer");
  const origin = window.location.origin;

  if (registeredOrigin !== origin) {
    Font.register({
      family: PDF_FONT_HEADING,
      fonts: [
        {
          src: `${origin}/fonts/Newsreader-Regular.ttf`,
          fontWeight: 400,
          fontStyle: "normal",
        },
        {
          src: `${origin}/fonts/Newsreader-Medium.ttf`,
          fontWeight: 500,
          fontStyle: "normal",
        },
        {
          src: `${origin}/fonts/Newsreader-SemiBold.ttf`,
          fontWeight: 600,
          fontStyle: "normal",
        },
        {
          src: `${origin}/fonts/Newsreader-Bold.ttf`,
          fontWeight: 700,
          fontStyle: "normal",
        },
      ],
    });
    Font.register({
      family: PDF_FONT_BODY,
      fonts: [
        {
          src: `${origin}/fonts/HankenGrotesk-Regular.ttf`,
          fontWeight: 400,
          fontStyle: "normal",
        },
        {
          src: `${origin}/fonts/HankenGrotesk-Medium.ttf`,
          fontWeight: 500,
          fontStyle: "normal",
        },
        {
          src: `${origin}/fonts/HankenGrotesk-SemiBold.ttf`,
          fontWeight: 600,
          fontStyle: "normal",
        },
        {
          src: `${origin}/fonts/HankenGrotesk-Bold.ttf`,
          fontWeight: 700,
          fontStyle: "normal",
        },
      ],
    });
    Font.register({
      family: PDF_FONT_MONO,
      fonts: [
        {
          src: `${origin}/fonts/IBMPlexMono-Regular.ttf`,
          fontWeight: 400,
          fontStyle: "normal",
        },
        {
          src: `${origin}/fonts/IBMPlexMono-Medium.ttf`,
          fontWeight: 500,
          fontStyle: "normal",
        },
        {
          src: `${origin}/fonts/IBMPlexMono-SemiBold.ttf`,
          fontWeight: 600,
          fontStyle: "normal",
        },
        {
          src: `${origin}/fonts/IBMPlexMono-Bold.ttf`,
          fontWeight: 700,
          fontStyle: "normal",
        },
      ],
    });
    Font.registerHyphenationCallback((word) => [word]);
    registeredOrigin = origin;
  }

  const element = await buildDocument();
  const blob = await pdf(element as ReactElement<DocumentProps>).toBlob();
  const objectUrl = URL.createObjectURL(blob);

  const inAppBrowser = isInAppBrowser();

  try {
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = fileName;
    anchor.rel = "noopener";
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } catch (error) {
    if (inAppBrowser) {
      toast.info(
        "Trình duyệt trong ứng dụng có thể chặn tải PDF. Hãy bấm nút 'Lưu ảnh' hoặc mở bằng Safari/Chrome.",
      );
      return;
    }
    throw error;
  } finally {
    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 8000);
  }

  if (inAppBrowser) {
    toast.info(
      "Trình duyệt trong ứng dụng có thể chặn tải PDF. Hãy bấm nút 'Lưu ảnh' hoặc mở bằng Safari/Chrome.",
    );
  }
}
