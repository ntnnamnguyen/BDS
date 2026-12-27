import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  extractArticlePdfBlocks,
  normalizeArticleContentToMarkdown,
} from "@/features/insights/article-markdown-normalizer";
import { computeSafeAreaDomain } from "@/features/insights/mdx/components/RechartsRenderer";

const root = process.cwd();

function readText(relPath: string): string {
  return fs.readFileSync(path.join(root, relPath), "utf8");
}

test("1. computeSafeAreaDomain clamps non-negative data to >= 0 and handles small, large, negative, flat, and empty series", () => {
  // Small non-negative yield values (must NOT drop negative or expand by +/- 10)
  const smallDomain = computeSafeAreaDomain(
    [
      { year: "2024", val: 4.2 },
      { year: "2025", val: 4.5 },
      { year: "2026", val: 4.8 },
    ],
    "val",
  );
  assert.ok(Array.isArray(smallDomain) && typeof smallDomain[0] === "number" && typeof smallDomain[1] === "number");
  assert.ok(smallDomain[0] >= 0, `Expected lower bound >= 0, got ${smallDomain[0]}`);
  assert.ok(smallDomain[0] > 3 && smallDomain[0] <= 4.2, `Expected tight lower bound near 4.2, got ${smallDomain[0]}`);
  assert.ok(smallDomain[1] >= 4.8 && smallDomain[1] < 6, `Expected tight upper bound near 4.8, got ${smallDomain[1]}`);

  // Tiny sub-1 span rounds to 2 decimals
  const tinyDomain = computeSafeAreaDomain(
    [
      { x: "A", val: 0.1 },
      { x: "B", val: 0.6 },
    ],
    "val",
  );
  assert.ok(typeof tinyDomain[0] === "number" && typeof tinyDomain[1] === "number");
  assert.ok(tinyDomain[0] >= 0);
  assert.ok(tinyDomain[0] <= 0.1);
  assert.ok(tinyDomain[1] >= 0.6 && tinyDomain[1] < 1);

  // Large apartment prices (million/m2)
  const midPriceDomain = computeSafeAreaDomain(
    [
      { year: "2023", price: 85 },
      { year: "2026", price: 165 },
    ],
    "price",
  );
  assert.ok(typeof midPriceDomain[0] === "number" && typeof midPriceDomain[1] === "number");
  assert.ok(midPriceDomain[0] >= 0 && midPriceDomain[0] <= 85);
  assert.ok(midPriceDomain[1] >= 165 && midPriceDomain[1] <= 185);
  assert.ok(Number.isInteger(midPriceDomain[0]) && Number.isInteger(midPriceDomain[1]));

  // Very large VND prices
  const billionDomain = computeSafeAreaDomain(
    [
      { label: "Min", price: 8_500_000_000 },
      { label: "Max", price: 12_500_000_000 },
    ],
    "price",
  );
  assert.ok(typeof billionDomain[0] === "number" && typeof billionDomain[1] === "number");
  assert.ok(billionDomain[0] >= 0 && billionDomain[0] <= 8_500_000_000);
  assert.ok(billionDomain[1] >= 12_500_000_000 && billionDomain[1] <= 14_000_000_000);

  // Negative cashflow allows negative lower bound
  const negativeDomain = computeSafeAreaDomain(
    [
      { month: "T1", cashflow: -35 },
      { month: "T6", cashflow: -10 },
      { month: "T12", cashflow: 20 },
    ],
    "cashflow",
  );
  assert.ok(typeof negativeDomain[0] === "number" && typeof negativeDomain[1] === "number");
  assert.ok(negativeDomain[0] < -35, `Expected negative lower bound < -35, got ${negativeDomain[0]}`);
  assert.ok(negativeDomain[1] > 20, `Expected upper bound > 20, got ${negativeDomain[1]}`);

  // Equal values (non-zero & zero)
  const flatPositive = computeSafeAreaDomain(
    [
      { year: "2025", val: 4.5 },
      { year: "2026", val: 4.5 },
    ],
    "val",
  );
  assert.ok(typeof flatPositive[0] === "number" && typeof flatPositive[1] === "number");
  assert.ok(flatPositive[0] >= 0 && flatPositive[0] < 4.5);
  assert.ok(flatPositive[1] > 4.5);

  const flatZero = computeSafeAreaDomain(
    [
      { year: "2025", val: 0 },
      { year: "2026", val: 0 },
    ],
    "val",
  );
  assert.deepEqual(flatZero, [0, 1]);

  // Empty / non-numeric series fallback
  assert.deepEqual(computeSafeAreaDomain([], "val"), ["auto", "auto"]);
  assert.deepEqual(
    computeSafeAreaDomain(
      [
        { year: "2025", val: null },
        { year: "2026", val: "N/A" },
        { year: "2027", val: Number.NaN },
      ],
      "val",
    ),
    ["auto", "auto"],
  );
});

test("2. normalizeArticleContentToMarkdown handles custom tags, entities, includeImages, URL safety, and stays client-safe", () => {
  const sample = [
    "## Bối cảnh thị trường",
    "",
    `<ChartEngine type="area" title="Giá bán &amp; xu hướng" xKey="year" yKey="price" unit="Tr/m²" data='[{&quot;year&quot;:&quot;2024&quot;,&quot;price&quot;:110},{&quot;year&quot;:&quot;2026&quot;,&quot;price&quot;:155}]' />`,
    "",
    `<DataTable title="Bảng so sánh" description="Dữ liệu Quý 4/2026" columns='[{"key":"name","header":"Dự án"},{"key":"rank","header":"Hạng","align":"center"},{"key":"price","header":"Giá","align":"right"}]' data='[{"name":"Starlake &#39;K8&#39;","rank":"A","price":155}]' />`,
    "",
    `<ExpertInsight name="Nguyễn Thế Nam">\n  Ưu tiên hồ sơ đã có văn bản đủ điều kiện bán.\n</ExpertInsight>`,
    "",
    `<ProjectHighlight items='[{"label":"Pháp lý","value":"GPXD & 1/500"}]' />`,
    "",
    `<TwoColumn><div><h3>Điểm mạnh</h3><ul><li>Hạ tầng hoàn chỉnh</li></ul></div><!-- split --><SafeImage src="/api/media/anh-1.webp" alt="Ảnh thực tế" caption="Mặt bằng tầng" /></TwoColumn>`,
    "",
    `<ImageGallery images='["/api/media/gal-1.webp",{"src":"javascript:alert(1)","alt":"Unsafe"},{"src":"//evil.example/a.webp","alt":"ProtocolRelative"},{"src":"https://media.hosochungcu.com/ok.webp","alt":"An toàn","caption":"Chú thích"}]' />`,
    "",
    `<ContactCta title="Tư vấn" />`,
    `<div className="print:break-after-page" />`,
  ].join("\n");

  const withImages = normalizeArticleContentToMarkdown(sample, {
    includeImages: true,
    resolveUrl: (raw) =>
      raw?.startsWith("/") ? `https://hosochungcu.com${raw}` : (raw ?? null),
  });
  assert.ok(withImages.includes("**Biểu đồ: Giá bán & xu hướng** *(Đơn vị: Tr/m²)*"));
  assert.ok(withImages.includes("| 2026 | 155 Tr/m² |"));
  assert.ok(withImages.includes("**Bảng so sánh**"));
  assert.ok(withImages.includes("| :--- | :---: | ---: |"));
  assert.ok(withImages.includes("| Starlake 'K8' | A | 155 |"));
  assert.ok(withImages.includes("> **Nhận định (Nguyễn Thế Nam):**"));
  assert.ok(withImages.includes("- **Pháp lý:** GPXD & 1/500"));
  assert.ok(withImages.includes("### Điểm mạnh"));
  assert.ok(withImages.includes("- Hạ tầng hoàn chỉnh"));
  assert.ok(withImages.includes("![Ảnh thực tế](https://hosochungcu.com/api/media/anh-1.webp)"));
  assert.ok(withImages.includes("![An toàn](https://media.hosochungcu.com/ok.webp) — Chú thích"));
  assert.ok(!withImages.includes("javascript:"));
  assert.ok(!withImages.includes("evil.example"));
  assert.ok(!withImages.includes("<ContactCta"));
  assert.ok(!withImages.includes("print:break-after-page"));

  const withoutImages = normalizeArticleContentToMarkdown(sample, {
    includeImages: false,
  });
  assert.ok(!withoutImages.includes("![Ảnh thực tế]"));
  assert.ok(!withoutImages.includes("![Hình ảnh 1]"));
  assert.ok(!withoutImages.includes("![An toàn]"));
  assert.ok(!withoutImages.includes("/api/media/anh-1.webp"));
  assert.ok(withoutImages.includes("**Biểu đồ: Giá bán & xu hướng**"));

  // Client-safe & workerd-safe import check
  const normalizerSrc = readText("src/features/insights/article-markdown-normalizer.ts");
  assert.ok(!/from\s+["']node:fs["']|require\(["']node:fs["']\)/.test(normalizerSrc), "normalizer must not import node:fs");
  assert.ok(!/from\s+["']react["']|require\(["']react["']\)/.test(normalizerSrc), "normalizer must not import react");
  assert.ok(!/from\s+["']@\/config\/site["']/.test(normalizerSrc), "normalizer must not import @/config/site");
  assert.ok(!/from\s+["']@\/features\/projects/.test(normalizerSrc), "normalizer must not import @/features/projects");
});

test("3. extractArticlePdfBlocks extracts h2, h3, p, quote, bullet (ordered & nested), and tables from GFM, DataTable, and ChartEngine", () => {
  const sample = [
    "## Tổng quan **thị trường**",
    "",
    "### Diễn biến *giá bán*",
    "",
    "Đoạn văn có **chữ đậm**, *in nghiêng*, `code`, và [bảng so sánh](/projects/compare).",
    "",
    "![Ảnh standalone](/api/media/cover.webp)",
    "",
    "- Ý chính 1",
    "  - Ý phụ 1.1",
    "1. Bước một",
    "2. Bước hai",
    "",
    "> **Nhận định:** Kiểm tra `GPXD` trước khi [đặt cọc](https://example.com).",
    "",
    "| Dự án | Hạng | Giá (Tr/m²) |",
    "| :--- | :---: | ---: |",
    "| Heritage West Lake | A+ | **165** |",
    "",
    `<DataTable title="Top thanh khoản" columns='[{"key":"name","header":"Dự án"},{"key":"growth","header":"Tăng trưởng","align":"right"}]' data='[{"name":"Starlake H9","growth":"+15%"}]' />`,
    "",
    `<ChartEngine type="area" title="Tăng trưởng giá bán" xKey="year" yKey="price" unit="Tr/m²" data='[{"year":"2023","price":85},{"year":"2024","price":110}]' />`,
    "",
    `<SafeImage src="/api/media/inline.webp" alt="Không xuất PDF" />`,
    `<ImageGallery images='["/api/media/g1.webp"]' />`,
  ].join("\n");

  const blocks = extractArticlePdfBlocks(sample);

  assert.ok(blocks.some((b) => b.kind === "h2" && b.text === "Tổng quan thị trường"));
  assert.ok(blocks.some((b) => b.kind === "h3" && b.text === "Diễn biến giá bán"));
  assert.ok(
    blocks.some(
      (b) =>
        b.kind === "p" &&
        b.text === "Đoạn văn có chữ đậm, in nghiêng, code, và bảng so sánh.",
    ),
  );
  assert.ok(blocks.some((b) => b.kind === "bullet" && b.text === "Ý chính 1"));
  assert.ok(blocks.some((b) => b.kind === "bullet" && b.text === "Ý phụ 1.1"));
  assert.ok(blocks.some((b) => b.kind === "bullet" && b.text === "Bước một"));
  assert.ok(blocks.some((b) => b.kind === "bullet" && b.text === "Bước hai"));
  assert.ok(
    blocks.some(
      (b) =>
        b.kind === "quote" &&
        b.text === "Nhận định: Kiểm tra GPXD trước khi đặt cọc.",
    ),
  );

  // Images must never appear in PDF blocks
  const joinedText = JSON.stringify(blocks);
  assert.ok(!joinedText.includes("/api/media/"));
  assert.ok(!joinedText.includes("Ảnh standalone"));

  const tables = blocks.filter(
    (b): b is Extract<(typeof blocks)[number], { kind: "table" }> =>
      b.kind === "table",
  );
  assert.equal(tables.length, 3, `Expected 3 tables (GFM + DataTable + ChartEngine), got ${tables.length}`);

  assert.deepEqual(tables[0], {
    kind: "table",
    headers: ["Dự án", "Hạng", "Giá (Tr/m²)"],
    aligns: ["left", "center", "right"],
    rows: [["Heritage West Lake", "A+", "165"]],
  });
  assert.deepEqual(tables[1], {
    kind: "table",
    headers: ["Dự án", "Tăng trưởng"],
    aligns: ["left", "right"],
    rows: [["Starlake H9", "+15%"]],
  });
  assert.deepEqual(tables[2], {
    kind: "table",
    headers: ["Năm", "Giá trị (Tr/m²)"],
    aligns: ["left", "right"],
    rows: [
      ["2023", "85 Tr/m²"],
      ["2024", "110 Tr/m²"],
    ],
  });
});

test("4. Static contract: markdown-blocks.tsx preserves DataTableShell and aligns GFM columns with tabular-nums", () => {
  const src = readText("src/features/insights/components/markdown-blocks.tsx");
  assert.ok(src.includes('from "@/components/ui/data-table-shell"'));
  assert.ok(src.includes("<DataTableShell"));
  assert.ok(src.includes("cell.align ?? table.align[cIdx]"));
  assert.ok(src.includes("text-right"));
  assert.ok(src.includes("text-center"));
  assert.ok(src.includes("tabular-nums"));
  assert.ok(src.includes("hover:bg-tlc-surface/60"));
  assert.ok(!src.includes("text-white"));
  assert.ok(!src.includes("bg-white"));
  assert.ok(!src.includes("rounded-full"));
});

test("5. Static contract: ChartEngine.tsx uses semantic <figure> and <dl className=\"sr-only\"> without raw table tags", () => {
  const src = readText("src/features/insights/mdx/components/ChartEngine.tsx");
  assert.ok(src.includes("<figure"));
  assert.ok(src.includes("</figure>"));
  assert.ok(src.includes('<p className="sr-only">'));
  assert.ok(src.includes('<dl className="sr-only">'));
  assert.ok(src.includes("<dt>"));
  assert.ok(src.includes("<dd>"));
  assert.ok(!/<table\b|<Table(\s|>)/.test(src), "ChartEngine.tsx must not contain <table> or <Table>");
});

test("6. Static contract: ArticleReportPdf.tsx uses extractArticlePdfBlocks, EXPORT_PALETTE, row-level wrap={false}, and no /cdn-cgi/image", () => {
  const src = readText("src/features/insights/mdx/components/ArticleReportPdf.tsx");
  assert.ok(src.includes("extractArticlePdfBlocks"));
  assert.ok(!src.includes("extractReadableBlocks"));
  assert.ok(src.includes("EXPORT_PALETTE"));
  assert.ok(src.includes("EXPORT_RADIUS"));
  assert.ok(src.includes("PdfDocumentShell"));
  assert.ok(src.includes('block.kind === "table"'));
  assert.ok(src.includes("styles.tableHeaderRow} wrap={false}"));
  assert.ok(/style=\{styles\.tableWrap\}/.test(src), "tableWrap must NOT set wrap={false} so long tables paginate across A4 pages");
  assert.ok(!/style=\{styles\.tableWrap\}[^>]*wrap=\{false\}/.test(src));
  assert.ok(/tableRow[\s\S]{0,120}wrap=\{false\}|wrap=\{false\}[\s\S]{0,120}styles\.tableRow/.test(src));
  assert.ok(!src.includes("/cdn-cgi/image"));
  assert.ok(!/#[0-9A-Fa-f]{3,6}\b/.test(src), "ArticleReportPdf.tsx must not hardcode hex colors");
});
