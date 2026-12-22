import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const root = process.cwd();

async function readText(relPath) {
  return readFile(path.join(root, relPath), "utf8");
}

function getTtfTableTags(buffer) {
  const numTables = buffer.readUInt16BE(4);
  const tags = new Set();
  for (let i = 0; i < numTables; i += 1) {
    const offset = 12 + i * 16;
    if (offset + 4 <= buffer.length) {
      tags.add(buffer.subarray(offset, offset + 4).toString("ascii"));
    }
  }
  return tags;
}

test("1) brand-contract.ts is the SSOT for OG, summary card, PdfDocumentShell, and all 4 PDF templates", async () => {
  const brandConsumers = [
    "src/lib/seo/social-image.tsx",
    "src/lib/share/summary-card.ts",
    "src/lib/pdf/PdfDocumentShell.tsx",
    "src/features/insights/mdx/components/ArticleReportPdf.tsx",
    "src/features/projects/components/ComparisonReportPdf.tsx",
    "src/features/quotes/components/QuoteSheetPdf.tsx",
    "src/features/investment/components/InvestmentReport.tsx",
  ];

  for (const relPath of brandConsumers) {
    const source = await readText(relPath);
    assert.ok(
      source.includes('from "@/lib/export/brand-contract"'),
      `${relPath} must import from @/lib/export/brand-contract`,
    );
  }

  const socialImageSrc = await readText("src/lib/seo/social-image.tsx");
  assert.ok(
    !/borderRadius\s*:\s*(?:999|10)\b/.test(socialImageSrc),
    "social-image.tsx must not contain borderRadius: 999 or borderRadius: 10",
  );
  assert.ok(
    !socialImageSrc.includes("node:fs") && !socialImageSrc.includes('"fs"'),
    "social-image.tsx must not import node:fs (workerd safety)",
  );
});

test("2) download-pdf.ts registers Editorial v4 static TTF fonts without Variable Fonts or fvar tables", async () => {
  const downloadPdfSrc = await readText("src/lib/pdf/download-pdf.ts");

  assert.ok(
    downloadPdfSrc.includes('PDF_FONT_HEADING = "Newsreader"'),
    "download-pdf.ts must define PDF_FONT_HEADING = 'Newsreader'",
  );
  assert.ok(
    downloadPdfSrc.includes('PDF_FONT_BODY = "HankenGrotesk"'),
    "download-pdf.ts must define PDF_FONT_BODY = 'HankenGrotesk'",
  );
  assert.ok(
    downloadPdfSrc.includes('PDF_FONT_MONO = "IBMPlexMono"'),
    "download-pdf.ts must define PDF_FONT_MONO = 'IBMPlexMono'",
  );
  assert.ok(
    downloadPdfSrc.includes("PDF_FONT_FAMILY = PDF_FONT_BODY"),
    "download-pdf.ts must preserve PDF_FONT_FAMILY = PDF_FONT_BODY alias",
  );
  assert.ok(
    !/VariableFont/i.test(downloadPdfSrc),
    "download-pdf.ts must not reference VariableFont TTF files",
  );

  const fontRefs = [...downloadPdfSrc.matchAll(/\/fonts\/([A-Za-z0-9._-]+\.ttf)/g)].map(
    (match) => match[1],
  );
  const uniqueFonts = Array.from(new Set(fontRefs));
  assert.ok(
    uniqueFonts.length >= 6,
    `Expected at least 6 referenced static TTF files, found ${uniqueFonts.length}`,
  );

  for (const fontFile of uniqueFonts) {
    assert.ok(
      !/VariableFont/i.test(fontFile),
      `Referenced font ${fontFile} must not be a VariableFont`,
    );
    const fontPath = path.join(root, "public/fonts", fontFile);
    const buffer = await readFile(fontPath);
    assert.ok(buffer.length > 1000, `Font file ${fontFile} is unexpectedly small`);
    const tables = getTtfTableTags(buffer);
    assert.ok(
      !tables.has("fvar"),
      `Font file ${fontFile} must be static (found fvar variation table)`,
    );
  }
});

test("3) All 4 PDF templates use PdfDocumentShell and all 3 PDF buttons avoid PDFDownloadLink and hanoi-estate-", async () => {
  const templates = [
    "src/features/insights/mdx/components/ArticleReportPdf.tsx",
    "src/features/projects/components/ComparisonReportPdf.tsx",
    "src/features/quotes/components/QuoteSheetPdf.tsx",
    "src/features/investment/components/InvestmentReport.tsx",
  ];
  for (const relPath of templates) {
    const source = await readText(relPath);
    assert.ok(
      source.includes("PdfDocumentShell"),
      `${relPath} must wrap its output in PdfDocumentShell`,
    );
  }

  const comparisonPdfSrc = await readText(
    "src/features/projects/components/ComparisonReportPdf.tsx",
  );
  assert.ok(
    comparisonPdfSrc.includes('orientation="landscape"'),
    "ComparisonReportPdf.tsx must pass orientation='landscape' to PdfDocumentShell",
  );

  const pdfButtons = [
    "src/features/projects/components/ComparisonPdfButton.tsx",
    "src/features/insights/mdx/components/DownloadPdfButton.tsx",
    "src/features/investment/components/LazyReportDownloadButton.tsx",
  ];
  for (const relPath of pdfButtons) {
    const source = await readText(relPath);
    assert.ok(
      !source.includes("PDFDownloadLink"),
      `${relPath} must not use PDFDownloadLink`,
    );
    assert.ok(
      source.includes("buildExportFileName"),
      `${relPath} must use buildExportFileName`,
    );
    assert.ok(
      !source.includes("hanoi-estate-"),
      `${relPath} must not use legacy hanoi-estate- filename prefix`,
    );
  }
});

test("4) share-client.ts guards navigator.share with coarse pointer and !isInAppBrowser and handles AbortError silently", async () => {
  const shareClientSrc = await readText("src/lib/export/share-client.ts");

  assert.ok(
    shareClientSrc.includes("(pointer: coarse)"),
    "share-client.ts must check (pointer: coarse) media query before native share",
  );
  assert.ok(
    shareClientSrc.includes("!isInAppBrowser()"),
    "share-client.ts must guard native share with !isInAppBrowser()",
  );
  assert.ok(
    shareClientSrc.includes("navigator.share"),
    "share-client.ts must invoke navigator.share",
  );
  assert.ok(
    shareClientSrc.includes("AbortError") &&
      shareClientSrc.includes('status: "aborted"'),
    "share-client.ts must catch AbortError and return { status: 'aborted' } silently",
  );

  const summaryImageBtnSrc = await readText(
    "src/components/ui/summary-image-button.tsx",
  );
  assert.ok(
    summaryImageBtnSrc.includes("shouldUseNativeMobileShare()"),
    "summary-image-button.tsx must gate auto file-share behind shouldUseNativeMobileShare() so Desktop downloads PNG directly",
  );
});

test("5) All 7 Public surfaces use ExportShareBar or ShareButton with zero Zalo copy in share UI", async () => {
  const surfaces = [
    {
      path: "src/features/quotes/components/QuoteExportActions.tsx",
      expected: "ExportShareBar",
      fullFileNoZalo: true,
    },
    {
      path: "src/features/investment/components/ForwardCalculatorPanel.tsx",
      expected: "ExportShareBar",
      fullFileNoZalo: false,
    },
    {
      path: "src/features/investment/components/ReverseBudgetPanel.tsx",
      expected: "ExportShareBar",
      fullFileNoZalo: false,
    },
    {
      path: "src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx",
      expected: "ExportShareBar",
      fullFileNoZalo: false,
    },
    {
      path: "src/features/projects/components/ProjectComparisonMatrix.tsx",
      expected: "ExportShareBar",
      fullFileNoZalo: true,
    },
    {
      path: "src/features/projects/components/detail/ProjectHeaderSection.tsx",
      expected: "ShareButton",
      fullFileNoZalo: true,
    },
    {
      path: "src/features/insights/components/PostLayout.tsx",
      expected: "ShareButton",
      fullFileNoZalo: true,
    },
  ];

  for (const surface of surfaces) {
    const source = await readText(surface.path);
    assert.ok(
      source.includes(surface.expected),
      `${surface.path} must use ${surface.expected}`,
    );

    if (surface.fullFileNoZalo) {
      assert.ok(
        !/zalo/i.test(source),
        `${surface.path} must not contain Zalo references in share/export UI`,
      );
    } else {
      const barMatch = source.match(/<ExportShareBar[\s\S]*?\/>/);
      assert.ok(barMatch, `${surface.path} missing <ExportShareBar ... /> block`);
      assert.ok(
        !/label:\s*"[^"]*zalo[^"]*"/i.test(barMatch[0]) &&
          !/heading="[^"]*zalo[^"]*"/i.test(barMatch[0]) &&
          !/Toast:\s*"[^"]*zalo[^"]*"/i.test(barMatch[0]),
        `${surface.path} ExportShareBar block must not contain Zalo labels/headings/toasts`,
      );
    }
  }

  const sharePrimitives = [
    "src/components/ui/share-button.tsx",
    "src/components/ui/export-share-bar.tsx",
    "src/components/ui/summary-image-button.tsx",
  ];
  for (const relPath of sharePrimitives) {
    const source = await readText(relPath);
    assert.ok(
      !/zalo/i.test(source),
      `${relPath} must not contain Zalo strings`,
    );
  }
});

test("6) Regression check: Lead advisory flows preserve Zalo options untouched", async () => {
  const leadFiles = [
    "src/features/leads/components/ContactChannelSelector.tsx",
    "src/features/leads/components/BudgetAlertCard.tsx",
    "src/components/layout/FooterCtaBanner.tsx",
  ];
  for (const relPath of leadFiles) {
    const source = await readText(relPath);
    assert.ok(
      /zalo/i.test(source),
      `${relPath} must preserve Zalo advisory copy in the Lead flow`,
    );
  }
});
