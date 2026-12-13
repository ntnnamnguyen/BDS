"use client";

import type { DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";

export const PDF_FONT_FAMILY = "PlusJakartaSans";

let registeredOrigin: string | null = null;

/**
 * Registers static Vietnamese-capable Plus Jakarta Sans TTF weights (400, 600, 700)
 * using full HTTP(S) URLs so `@react-pdf/font` always fetches via browser `fetch()`
 * instead of falling back to Node-only `fontkit.open()`, and avoids Variable Font
 * Thin-100 rendering bugs in `pdfkit`.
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
      family: PDF_FONT_FAMILY,
      fonts: [
        {
          src: `${origin}/fonts/PlusJakartaSans-Regular.ttf`,
          fontWeight: 400,
          fontStyle: "normal",
        },
        {
          src: `${origin}/fonts/PlusJakartaSans-SemiBold.ttf`,
          fontWeight: 600,
          fontStyle: "normal",
        },
        {
          src: `${origin}/fonts/PlusJakartaSans-Bold.ttf`,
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

  try {
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = fileName;
    anchor.rel = "noopener";
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 8000);
  }
}
