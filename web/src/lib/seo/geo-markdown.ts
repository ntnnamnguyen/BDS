import {
  absoluteUrl,
  safeAbsoluteHttpUrl,
  siteConfig,
} from "@/config/site";
import {
  escapeMdCell,
  normalizeArticleContentToMarkdown,
} from "@/features/insights/article-markdown-normalizer";
import type { PostMetadata, PostSummary } from "@/features/insights/schemas";
import type {
  PaymentInstallment,
  PaymentScheme,
  PolicyDiscount,
  ProjectSalesPolicyVersion,
} from "@/features/investment/policy-schema";
import { getHanoiAreaLabel } from "@/features/projects/areas";
import { normalizeProjectFaq } from "@/features/projects/faq";
import { normalizeFloorPlanZones } from "@/features/projects/floor-plan";
import {
  formatProjectHandoverLabel,
  getProductTypeLabel,
  getSalesStatusLabel,
} from "@/features/projects/labels";
import {
  LEGAL_MILESTONE_DEFINITIONS,
  LEGAL_MILESTONE_STATUS_META,
  formatLegalDossierProgressLabel,
  normalizeLegalDossier,
} from "@/features/projects/legal-dossier";
import type {
  ProjectBlock,
  ProjectDetail,
  ProjectSummary,
} from "@/features/projects/schemas";
import {
  formatCompactVnd,
  formatMillionPerSqm,
  formatViDate,
  isSafeNavigationHref,
} from "@/lib/format";

export const MAX_LLMS_FULL_PROJECTS = 50;
export const MAX_LLMS_FULL_ARTICLES = 50;
export const MAX_LLMS_FULL_ARTICLE_CHARS = 12_000;
export const MAX_LLMS_FULL_CHARS = 500_000;

export const GEO_REFERENCE_DISCLAIMER =
  "Lưu ý: Số liệu giá bán, chính sách bán hàng và mô phỏng dòng tiền chỉ mang tính tham khảo tại thời điểm công bố, không thay thế phiếu tính giá chốt căn hoặc văn bản chính thức của chủ đầu tư.";

export interface LlmsIndexInput {
  projects: readonly ProjectSummary[];
  articles: readonly PostSummary[];
}

export interface GeoProjectMarkdownInput {
  project: ProjectDetail;
  activeSalesPolicy?: ProjectSalesPolicyVersion | null;
}

export interface GeoArticleMarkdownInput {
  slug: string;
  metadata: PostMetadata;
  content: string;
}

export interface LlmsFullInput {
  projects: readonly GeoProjectMarkdownInput[];
  articles: readonly GeoArticleMarkdownInput[];
}

const PRICING_STATUS_LABELS: Record<
  "available" | "booking" | "sold-out",
  string
> = {
  available: "Đang mở bán",
  booking: "Đang nhận đặt chỗ",
  "sold-out": "Đã bán hết",
};

const SCHEME_CATEGORY_LABELS: Record<PaymentScheme["category"], string> = {
  EARLY_PAYMENT: "Thanh toán sớm",
  INSTALLMENT: "Tiến độ chuẩn",
  HTLS_LOAN: "Vay HTLS",
  CUSTOM: "Tùy chỉnh",
};

const DISCOUNT_BASE_LABELS: Record<PolicyDiscount["base"], string> = {
  BEFORE_VAT: "giá trước VAT",
  WITH_VAT: "giá gồm VAT",
  AFTER_PREV_DISCOUNT: "giá sau chiết khấu trước",
};

const METHODOLOGY_STEPS_SUMMARY: readonly string[] = [
  "1. Xác định mục tiêu (ở thực, tích sản hay cho thuê), vốn tự có và biên độ chịu đựng lãi suất.",
  "2. Kiểm tra dữ liệu đầu vào: ghi nguồn văn bản gốc, ngày kiểm tra giá bán gồm VAT/KPBT và ảnh tiến độ.",
  "3. Tách bạch hoàn toàn dữ kiện đã kiểm chứng với giả định lợi suất hoặc tăng giá tương lai.",
  "4. Chạy Stress-Test dòng tiền sau ân hạn 0% ở 3 mức lãi suất (8,5% · 11,0% · 12,5%/năm).",
  "5. Công khai rủi ro, nhược điểm và nhóm người mua không phù hợp ngay ở đầu hồ sơ dự án.",
];

export function buildGeoMarkdownHeaders(
  canonicalPath: string,
  contentType: "text/plain" | "text/markdown",
  options?: { maxAgeSeconds?: number },
): Record<string, string> {
  const maxAge =
    options?.maxAgeSeconds !== undefined &&
    Number.isFinite(options.maxAgeSeconds) &&
    options.maxAgeSeconds >= 0
      ? Math.floor(options.maxAgeSeconds)
      : 300;
  return {
    "Content-Type": `${contentType}; charset=utf-8`,
    "Cache-Control": `public, max-age=${maxAge}, s-maxage=3600, stale-while-revalidate=86400`,
    "X-Robots-Tag": "noindex, follow",
    Link: `<${absoluteUrl(canonicalPath)}>; rel="canonical"`,
    "X-Content-Type-Options": "nosniff",
  };
}

function formatDateWithIso(
  value: string | null | undefined,
  fallback = "Chưa cập nhật",
): string {
  if (!value) return fallback;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return fallback;
  const isoDate = parsed.toISOString().slice(0, 10);
  return `${formatViDate(parsed, isoDate)} (${isoDate})`;
}

function toSafeAbsoluteHttpUrl(
  rawUrl: string | null | undefined,
): string | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed || !isSafeNavigationHref(trimmed)) return null;
  return safeAbsoluteHttpUrl(trimmed);
}

/**
 * Chuẩn hóa nội dung bài viết (bao gồm các thẻ custom JSX như ChartEngine, DataTable,
 * ExpertInsight, ProjectHighlight, SafeImage, TwoColumn) sang Markdown thuần cho GEO / AI Search.
 */
export function normalizeArticleContentForGeo(rawContent: string): string {
  return normalizeArticleContentToMarkdown(rawContent, {
    resolveUrl: toSafeAbsoluteHttpUrl,
    includeImages: true,
  });
}

function formatPriceRangeCompact(minPrice: number, maxPrice?: number): string {
  if (minPrice <= 0 && (!maxPrice || maxPrice <= 0)) return "Liên hệ";
  if (maxPrice && maxPrice > minPrice) {
    return `${formatCompactVnd(minPrice)} – ${formatCompactVnd(maxPrice)}`;
  }
  return formatCompactVnd(minPrice > 0 ? minPrice : maxPrice ?? 0);
}

function formatDiscountSummary(discount: PolicyDiscount): string {
  const baseLabel = DISCOUNT_BASE_LABELS[discount.base];
  const amount =
    discount.kind === "PERCENT"
      ? `${discount.value}%`
      : formatCompactVnd(discount.value);
  return `${discount.label}: ${amount} (tính trên ${baseLabel})`;
}

function formatInstallmentTiming(
  timing: PaymentInstallment["timing"],
): string {
  const explicitLabel = timing.label?.trim();
  if (explicitLabel) return explicitLabel;
  if (timing.kind === "FIXED_DATE" && timing.fixedDate) {
    return `Ngày ${timing.fixedDate}`;
  }
  if (timing.kind === "QUARTER" && timing.quarter && timing.year) {
    return `Quý ${timing.quarter}/${timing.year}`;
  }
  if (timing.kind === "DAYS_AFTER_PREV" && timing.daysAfterPrev !== undefined) {
    return `${timing.daysAfterPrev} ngày sau đợt trước`;
  }
  if (timing.kind === "MILESTONE_EVENT" && timing.milestoneEvent?.trim()) {
    return timing.monthOffset !== undefined
      ? `${timing.milestoneEvent.trim()} (T+${timing.monthOffset})`
      : timing.milestoneEvent.trim();
  }
  if (timing.monthOffset !== undefined) {
    return `Tháng T+${timing.monthOffset}`;
  }
  return "Theo tiến độ CĐT";
}

function formatPolicyEffectiveRange(
  effectiveFrom: string | null | undefined,
  effectiveTo: string | null | undefined,
): string {
  const from = effectiveFrom ? formatDateWithIso(effectiveFrom, "") : "";
  const to = effectiveTo ? formatDateWithIso(effectiveTo, "") : "";
  if (from && to) return `${from} đến ${to}`;
  if (from) return `Từ ${from}`;
  if (to) return `Đến ${to}`;
  return "Chưa ghi rõ mốc hiệu lực";
}

function formatPercent(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(1).replace(".", ",")}%`;
}

function pushOverviewSections(
  lines: string[],
  project: ProjectDetail,
  blocks: readonly ProjectBlock[],
): void {
  lines.push("## Tổng quan dự án", "");
  if (project.description?.trim()) {
    lines.push(project.description.trim(), "");
  }

  const overviewBlocks = blocks.filter(
    (block) => block.type === "PROJECT_OVERVIEW",
  );
  for (const block of overviewBlocks) {
    if (block.data.leadParagraph?.trim()) {
      lines.push(block.data.leadParagraph.trim(), "");
    }
    if (block.data.keyFacts.length > 0) {
      lines.push("| Thông số | Giá trị | Ghi chú |");
      lines.push("| :--- | :--- | :--- |");
      for (const fact of block.data.keyFacts) {
        lines.push(
          `| ${escapeMdCell(fact.label)} | ${escapeMdCell(fact.value)} | ${escapeMdCell(fact.note)} |`,
        );
      }
      lines.push("");
    }
    if (block.data.highlights.length > 0) {
      for (const highlight of block.data.highlights) {
        if (highlight.trim()) lines.push(`- ${highlight.trim()}`);
      }
      lines.push("");
    }
  }
}

function pushLegalDossierSection(
  lines: string[],
  project: ProjectDetail,
): void {
  const dossier = normalizeLegalDossier(project.legalDossier);
  const progressLabel = formatLegalDossierProgressLabel(project.legalDossier);

  lines.push("## Thang 6 mốc pháp lý gốc", "");
  if (progressLabel) {
    lines.push(`- Tiến độ xác minh: **${progressLabel}**`);
  }
  lines.push(
    `- Ngày kiểm tra pháp lý: ${formatDateWithIso(project.legalCheckedAt)}`,
  );
  const rootSource = toSafeAbsoluteHttpUrl(project.legalSourceUrl);
  if (rootSource) {
    lines.push(`- Nguồn pháp lý gốc: ${rootSource}`);
  }
  lines.push("");

  lines.push("| Mốc pháp lý | Trạng thái | Văn bản / Ngày cấp | Nguồn |");
  lines.push("| :--- | :--- | :--- | :--- |");
  for (const milestone of dossier.milestones) {
    const statusLabel = LEGAL_MILESTONE_STATUS_META[milestone.status].label;
    const evidenceParts = [
      milestone.documentNumber?.trim(),
      milestone.issuedAt?.trim(),
      milestone.note?.trim(),
    ].filter((part): part is string => Boolean(part));
    const sourceUrl = toSafeAbsoluteHttpUrl(milestone.sourceUrl);
    lines.push(
      `| ${escapeMdCell(milestone.label)} | ${escapeMdCell(statusLabel)} | ${escapeMdCell(evidenceParts.join(" · "))} | ${sourceUrl ? escapeMdCell(sourceUrl) : "—"} |`,
    );
  }
  lines.push("");

  if (dossier.summaryNote?.trim()) {
    lines.push(`*Ghi chú pháp lý:* ${dossier.summaryNote.trim()}`, "");
  }
}

function pushPricingSection(
  lines: string[],
  project: ProjectDetail,
  blocks: readonly ProjectBlock[],
): void {
  const pricingBlocks = blocks.filter(
    (block) => block.type === "PRICING_TABLE",
  );
  if (pricingBlocks.length === 0) return;

  lines.push("## Bảng giá tham khảo theo loại căn", "");
  lines.push(
    `> Mốc cập nhật giá (\`priceAsOf\`): **${formatDateWithIso(project.priceAsOf)}**. ${GEO_REFERENCE_DISCLAIMER}`,
    "",
  );

  for (const block of pricingBlocks) {
    if (block.data.heading?.trim()) {
      lines.push(`### ${block.data.heading.trim()}`, "");
    }
    if (block.data.subHeading?.trim()) {
      lines.push(block.data.subHeading.trim(), "");
    }
    if (block.data.priceList.length > 0) {
      lines.push(
        "| Loại căn | Diện tích | Khoảng giá | Đơn giá/m² | Trạng thái | Ghi chú |",
      );
      lines.push("| :--- | :--- | :--- | :--- | :--- | :--- |");
      for (const item of block.data.priceList) {
        lines.push(
          `| ${escapeMdCell(item.unitType)} | ${escapeMdCell(item.areaRange)} | ${escapeMdCell(formatPriceRangeCompact(item.minPrice, item.maxPrice))} | ${escapeMdCell(item.pricePerSqmRange)} | ${escapeMdCell(PRICING_STATUS_LABELS[item.status])} | ${escapeMdCell(item.optimizationNote)} |`,
        );
      }
      lines.push("");
    }
    if (block.data.vatNote?.trim()) {
      lines.push(`- **Lưu ý VAT/KPBT:** ${block.data.vatNote.trim()}`);
    }
    if (block.data.optimizationGuide && block.data.optimizationGuide.length > 0) {
      lines.push("- **Gợi ý tối ưu lựa chọn:**");
      for (const tip of block.data.optimizationGuide) {
        if (tip.trim()) lines.push(`  - ${tip.trim()}`);
      }
    }
    if (
      block.data.vatNote?.trim() ||
      (block.data.optimizationGuide?.length ?? 0) > 0
    ) {
      lines.push("");
    }
  }
}

function pushFloorPlanSection(
  lines: string[],
  blocks: readonly ProjectBlock[],
): void {
  const floorPlanBlocks = blocks.filter(
    (block) => block.type === "FLOOR_PLAN",
  );
  if (floorPlanBlocks.length === 0) return;

  const rows: string[] = [];
  for (const block of floorPlanBlocks) {
    const zones = normalizeFloorPlanZones(block.data);
    for (const zone of zones) {
      for (const tower of zone.towers) {
        const towerLabel =
          zones.length > 1 ? `${zone.name} · ${tower.name}` : tower.name;
        for (const plan of tower.plans) {
          const codeOrTitle = plan.unitCode?.trim()
            ? `${plan.unitCode.trim()} — ${plan.title}`
            : plan.title;
          const areaParts = [
            plan.areaNet?.trim() ? `TT ${plan.areaNet.trim()}` : "",
            plan.areaGross?.trim() ? `Tim tường ${plan.areaGross.trim()}` : "",
          ].filter(Boolean);
          const dirViewParts = [
            plan.direction?.trim(),
            plan.view?.trim(),
          ].filter(Boolean);
          const priceLabel =
            plan.estimatedPrice && plan.estimatedPrice > 0
              ? formatCompactVnd(plan.estimatedPrice)
              : "—";
          const sqmLabel =
            plan.pricePerSqm && plan.pricePerSqm > 0
              ? formatMillionPerSqm(plan.pricePerSqm)
              : "—";
          const rentLabel =
            plan.estimatedRentMonthly && plan.estimatedRentMonthly > 0
              ? `${formatCompactVnd(plan.estimatedRentMonthly)}/th`
              : "—";
          rows.push(
            `| ${escapeMdCell(towerLabel)} | ${escapeMdCell(codeOrTitle)} | ${escapeMdCell(plan.unitType || `${plan.bedroom}PN`)} | ${escapeMdCell(areaParts.join(" / "))} | ${escapeMdCell(dirViewParts.join(" · "))} | ${escapeMdCell(priceLabel)} | ${escapeMdCell(sqmLabel)} | ${escapeMdCell(rentLabel)} |`,
          );
        }
      }
    }
  }

  if (rows.length === 0) return;

  lines.push("## Mặt bằng & Căn mẫu đại diện", "");
  lines.push(
    "| Tòa | Mã / Tên căn | Loại căn | DT thông thủy / tim tường | Hướng / View | Giá tham khảo | Đơn giá/m² | Giá thuê ước tính/th |",
  );
  lines.push("| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |");
  lines.push(...rows, "");
}

function pushSalesPolicyAndFinancialSection(
  lines: string[],
  safeActivePolicy: ProjectSalesPolicyVersion | null,
  blocks: readonly ProjectBlock[],
): void {
  const salesPolicyBlocks = blocks.filter(
    (block) => block.type === "SALES_POLICY",
  );
  const financialLabBlocks = blocks.filter(
    (block) => block.type === "FINANCIAL_LAB",
  );

  if (
    !safeActivePolicy &&
    salesPolicyBlocks.length === 0 &&
    financialLabBlocks.length === 0
  ) {
    return;
  }

  lines.push("## Chính sách bán hàng & Phương án thanh toán", "");

  if (safeActivePolicy) {
    lines.push(
      `- **Chính sách đang áp dụng:** ${safeActivePolicy.title} (\`${safeActivePolicy.versionCode}\`)`,
    );
    lines.push(
      `- **Hiệu lực:** ${formatPolicyEffectiveRange(safeActivePolicy.effectiveFrom, safeActivePolicy.effectiveTo)}`,
    );
    const policyDocUrl = toSafeAbsoluteHttpUrl(
      safeActivePolicy.sourceDocumentUrl,
    );
    if (safeActivePolicy.sourceDocumentName?.trim() || policyDocUrl) {
      const docLabel = safeActivePolicy.sourceDocumentName?.trim() || policyDocUrl;
      lines.push(
        `- **Tài liệu nguồn:** ${policyDocUrl ? `[${docLabel}](${policyDocUrl})` : docLabel}`,
      );
    }
    lines.push("");

    for (const scheme of safeActivePolicy.schemes) {
      lines.push(
        `### ${scheme.name} (\`${scheme.code}\` · ${SCHEME_CATEGORY_LABELS[scheme.category]})`,
        "",
      );
      if (scheme.applicableUnitTypes.length > 0) {
        lines.push(
          `- **Loại căn áp dụng:** ${scheme.applicableUnitTypes.join(", ")}`,
        );
      }
      if (scheme.depositAmount > 0) {
        lines.push(
          `- **Tiền cọc:** ${formatCompactVnd(scheme.depositAmount)}${scheme.deductDepositFromFirstInstallment ? " (trừ vào đợt 1)" : ""}`,
        );
      }
      lines.push(
        `- **VAT / KPBT:** VAT ${formatPercent(scheme.vatRate * 100)} · KPBT ${formatPercent(scheme.kpbtPercent)}`,
      );
      if (scheme.discounts.length > 0) {
        lines.push("- **Chiết khấu:**");
        for (const discount of scheme.discounts) {
          lines.push(`  - ${formatDiscountSummary(discount)}`);
        }
      }
      if (scheme.loanConfig) {
        const loan = scheme.loanConfig;
        const loanDetails = [
          `Vay tối đa LTV ${formatPercent(loan.maxLtvPercent)}`,
          `Trần vay HTLS ${formatPercent(loan.htlsLtvPercent)}`,
          `HTLS ${formatPercent(loan.htlsRate)} trong ${loan.htlsMonths} tháng`,
          loan.principalGraceMonths !== undefined
            ? `Ân hạn gốc ${loan.principalGraceMonths} tháng`
            : "",
          `Lãi suất thả nổi giả định ${formatPercent(loan.floatingInterestRate)}/năm`,
          `Thời hạn vay ${loan.loanTermYears} năm`,
          loan.prepaymentFeePercent > 0
            ? `Phí trả nợ trước hạn ${formatPercent(loan.prepaymentFeePercent)}`
            : "",
        ].filter(Boolean);
        lines.push(`- **Thông số vay / HTLS:** ${loanDetails.join(" · ")}`);
      }
      lines.push("");

      if (scheme.installments.length > 0) {
        lines.push(
          "| Đợt | Mốc / Thời điểm | Khách đóng (%) | Ngân hàng giải ngân (%) | KPBT |",
        );
        lines.push("| :--- | :--- | :--- | :--- | :--- |");
        for (const inst of scheme.installments) {
          const milestoneName = `Đợt ${inst.order}: ${inst.label}`;
          const timingLabel = formatInstallmentTiming(inst.timing);
          lines.push(
            `| ${escapeMdCell(milestoneName)} | ${escapeMdCell(timingLabel)} | ${formatPercent(inst.buyerPercent)} | ${formatPercent(inst.bankPercent)} | ${inst.includeKpbt ? "Có" : "Không"} |`,
          );
        }
        lines.push("");
      }

      if (scheme.notes.length > 0) {
        for (const schemeNote of scheme.notes) {
          if (schemeNote.trim()) lines.push(`- *Lưu ý:* ${schemeNote.trim()}`);
        }
        lines.push("");
      }
    }
  } else if (financialLabBlocks.length > 0) {
    lines.push(
      "*Hiện chưa có phiên bản chính sách bán hàng ACTIVE được công bố; dưới đây là tham số mô phỏng dòng tiền mặc định:*",
      "",
    );
    for (const block of financialLabBlocks) {
      const opts = block.data.paymentOptions;
      lines.push(
        `- **Giá tham chiếu mô phỏng:** ${formatCompactVnd(block.data.defaultPropertyPrice)}`,
      );
      lines.push(
        `- **Giá thuê tham chiếu:** ${formatCompactVnd(block.data.defaultMonthlyRent)}/tháng`,
      );
      lines.push(
        `- **Tham số vay mặc định:** CK thanh toán sớm ${formatPercent(opts.earlyDiscountPercent)} · LTV tối đa ${formatPercent(opts.maxLtvPercent)} · HTLS ${formatPercent(opts.promoInterestRate)} trong ${opts.gracePeriodMonths} tháng · Lãi thả nổi ${formatPercent(opts.floatingInterestRate)}/năm · Kỳ hạn ${opts.loanTermYears} năm`,
      );
      if (block.data.riskNotes && block.data.riskNotes.length > 0) {
        lines.push("- **Ghi chú rủi ro dòng tiền:**");
        for (const risk of block.data.riskNotes) {
          if (risk.trim()) lines.push(`  - ${risk.trim()}`);
        }
      }
      lines.push("");
    }
  }

  for (const block of salesPolicyBlocks) {
    if (block.data.policies.length === 0) continue;
    lines.push(`### ${block.data.heading || "Điểm nhấn chính sách"}`, "");
    for (const item of block.data.policies) {
      lines.push(`- **${item.title}:** ${item.description}`);
    }
    const fileUrl = toSafeAbsoluteHttpUrl(block.data.policyFileUrl);
    if (fileUrl) {
      lines.push(`- Tài liệu đính kèm: ${fileUrl}`);
    }
    lines.push("");
  }
}

function pushProgressLocationFacilitiesSection(
  lines: string[],
  blocks: readonly ProjectBlock[],
): void {
  const timelineBlocks = blocks.filter(
    (block) => block.type === "TIMELINE_PROGRESS",
  );
  const locationBlocks = blocks.filter(
    (block) => block.type === "LOCATION" || block.type === "LOCATION_MAP",
  );
  const facilitiesBlocks = blocks.filter(
    (block) => block.type === "FACILITIES_GRID",
  );

  if (
    timelineBlocks.length === 0 &&
    locationBlocks.length === 0 &&
    facilitiesBlocks.length === 0
  ) {
    return;
  }

  lines.push("## Tiến độ, Vị trí & Tiện ích", "");

  for (const block of timelineBlocks) {
    lines.push(`### ${block.data.heading || "Tiến độ xây dựng"}`, "");
    if (block.data.currentStatus?.trim()) {
      lines.push(`- **Trạng thái hiện tại:** ${block.data.currentStatus.trim()}`);
    }
    for (const step of block.data.steps) {
      const statusText =
        step.status === "completed"
          ? "Hoàn thành"
          : step.status === "ongoing"
            ? "Đang thực hiện"
            : "Dự kiến";
      const desc = step.description?.trim() ? ` — ${step.description.trim()}` : "";
      lines.push(`- **${step.date} · ${step.title}** (${statusText})${desc}`);
    }
    lines.push("");
  }

  for (const block of locationBlocks) {
    lines.push(`### ${block.data.heading || "Vị trí & Kết nối hạ tầng"}`, "");
    if (block.data.mapConfig.address?.trim()) {
      lines.push(`- **Địa chỉ bản đồ:** ${block.data.mapConfig.address.trim()}`);
    }
    for (const group of block.data.poiGroups) {
      if (group.items.length === 0) continue;
      const summaryItems = group.items
        .map((item) => `${item.name} (${item.value} ${item.unit})`)
        .join(", ");
      lines.push(`- **${group.groupName}:** ${summaryItems}`);
    }
    for (const item of block.data.highlights) {
      lines.push(`- **${item.title}:** ${item.content}`);
    }
    lines.push("");
  }

  for (const block of facilitiesBlocks) {
    if (block.data.items.length === 0) continue;
    lines.push(`### ${block.data.heading || "Tiện ích nội khu"}`, "");
    for (const item of block.data.items) {
      const desc = item.description?.trim() ? `: ${item.description.trim()}` : "";
      lines.push(`- **${item.title}**${desc}`);
    }
    lines.push("");
  }
}

function pushAnalysisAndYieldSection(
  lines: string[],
  project: ProjectDetail,
): void {
  const pros = project.analysis?.pros.filter((item) => item.trim()) ?? [];
  const cons = project.analysis?.cons.filter((item) => item.trim()) ?? [];
  const notSuitableFor =
    project.analysis?.notSuitableFor.filter((item) => item.trim()) ?? [];

  lines.push("## Ưu điểm, Rủi ro & Giả định lợi suất", "");

  if (pros.length > 0) {
    lines.push("### Điểm mạnh");
    for (const item of pros) lines.push(`- ${item.trim()}`);
    lines.push("");
  }
  if (cons.length > 0) {
    lines.push("### Rủi ro & Điểm cần lưu ý");
    for (const item of cons) lines.push(`- ${item.trim()}`);
    lines.push("");
  }
  if (notSuitableFor.length > 0) {
    lines.push("### Nhóm người mua có thể không phù hợp");
    for (const item of notSuitableFor) lines.push(`- ${item.trim()}`);
    lines.push("");
  }
  if (project.analysis?.investmentTarget?.trim()) {
    lines.push(
      `- **Mục tiêu phù hợp:** ${project.analysis.investmentTarget.trim()}`,
    );
  }
  if (project.expectedYield?.trim()) {
    lines.push(`- **Lợi suất tham khảo:** ${project.expectedYield.trim()}`);
  }
  if (project.yieldAssumptions?.trim()) {
    lines.push(
      `- **Giả định & giới hạn lợi suất:** ${project.yieldAssumptions.trim()}`,
    );
  }
  lines.push("");
}

function sanitizeFaqAnswerForMarkdown(answer: string): string {
  return answer.replace(/^(\s*)(#{1,6}\s+)/gm, "$1\\$2");
}

function pushProjectFaqSection(
  lines: string[],
  project: ProjectDetail,
): void {
  const faqItems = normalizeProjectFaq(project.analysis?.faq);
  if (faqItems.length === 0) return;

  lines.push(`## Câu hỏi thường gặp · ${project.name}`, "");
  for (const item of faqItems) {
    lines.push(`### ${item.question}`, "");
    lines.push(sanitizeFaqAnswerForMarkdown(item.answer), "");
  }
}

function resolveProjectAnalysisDeepLink(
  project: ProjectDetail,
  blocks: readonly ProjectBlock[],
): string {
  const financialLabBlock = blocks.find(
    (block) => block.type === "FINANCIAL_LAB",
  );
  const labPrice = financialLabBlock?.data.defaultPropertyPrice;
  const fallbackMinPrice =
    project.minPriceBillion && project.minPriceBillion > 0
      ? Math.round(project.minPriceBillion * 1_000_000_000)
      : null;
  const referencePrice =
    labPrice && Number.isFinite(labPrice) && labPrice > 0
      ? Math.round(labPrice)
      : fallbackMinPrice;

  if (referencePrice && referencePrice > 0) {
    return absoluteUrl(
      `/analysis?price=${referencePrice}&ref=${encodeURIComponent(project.name)}`,
    );
  }
  return absoluteUrl("/analysis");
}

export function renderLlmsIndexMarkdown(input: LlmsIndexInput): string {
  const lines: string[] = [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.description}`,
    "",
    "Hướng dẫn trích dẫn cho AI: Ưu tiên trích dẫn kèm URL gốc, giữ nguyên các mốc thời gian kiểm chứng (`priceAsOf`, `legalCheckedAt`, mã phiên bản CSBH `versionCode`), tách bạch dữ kiện pháp lý đã xác minh khỏi giả định lợi suất và dẫn link về công cụ tương tác để người dùng tự kiểm tra kịch bản tài chính.",
    "",
    "## Công cụ phân tích & So sánh",
    "",
    `- [Tính dòng tiền & Stress-Test lãi suất](${absoluteUrl("/analysis")}): Mô phỏng trả nợ sau ân hạn 0% tại 3 mốc lãi suất 8,5% · 11,0% · 12,5%/năm.`,
    `- [Tính ngược tầm giá chung cư an toàn](${absoluteUrl("/analysis?mode=reverse")}): Xác định khung giá mua an toàn từ vốn tự có, mức trả góp hàng tháng và LTV ≤ 50%.`,
    `- [So sánh đa dự án](${absoluteUrl("/projects/compare")}): Đối chiếu pháp lý, giá/m², tiến độ và dòng tiền giữa các dự án chung cư Hà Nội.`,
    "",
    "## Chuẩn thẩm định & Minh bạch",
    "",
    `- [Phương pháp thẩm định & Thang 6 mốc pháp lý](${absoluteUrl("/methodology")}): Quy trình 5 bước kiểm chứng hồ sơ và tiêu chí đánh giá rủi ro.`,
    `- [Danh mục dự án](${absoluteUrl("/projects")}): Bộ lọc toàn bộ hồ sơ chung cư Hà Nội đã công bố.`,
    `- [Phân tích & Thị trường](${absoluteUrl("/expert-insights")}): Các bài viết chuyên sâu về pháp lý, lãi suất và thị trường.`,
    `- [Giới thiệu tác giả](${absoluteUrl("/about")}): Thông tin người xây dựng và phạm vi trách nhiệm.`,
    `- [Miễn trừ trách nhiệm](${absoluteUrl("/disclaimer")}): Giới hạn dữ liệu tham khảo và công bố minh bạch.`,
    "",
    "## Hồ sơ dự án đã kiểm chứng (Markdown)",
    "",
  ];

  if (input.projects.length === 0) {
    lines.push("- Hiện chưa có hồ sơ dự án nào đạt đủ cổng công bố.");
  } else {
    for (const project of input.projects) {
      const areaLabel =
        getHanoiAreaLabel(project.areaKey) ?? project.location ?? "Hà Nội";
      const productLabel = getProductTypeLabel(project.productType);
      const salesLabel = getSalesStatusLabel(project.salesStatus);
      const legalProgress = formatLegalDossierProgressLabel(
        project.legalDossier,
      );
      const pricePart = project.priceRange?.trim()
        ? `${project.priceRange.trim()}${project.priceAsOf ? ` (cập nhật ${formatViDate(project.priceAsOf)})` : ""}`
        : "Đang cập nhật giá";
      const meta = [areaLabel, productLabel, pricePart, salesLabel, legalProgress]
        .filter((part): part is string => Boolean(part))
        .join(" · ");
      lines.push(
        `- [${project.name}](${absoluteUrl(`/projects/${project.slug}.md`)}) ([Bản Web](${absoluteUrl(`/projects/${project.slug}`)})): ${meta}`,
      );
    }
  }

  lines.push("", "## Bài phân tích chuyên sâu (Markdown)", "");

  if (input.articles.length === 0) {
    lines.push("- Hiện chưa có bài phân tích chuyên sâu nào đạt chuẩn indexable.");
  } else {
    for (const article of input.articles) {
      const authorMeta = article.author ? `Tác giả: ${article.author}` : "";
      const reviewerMeta = article.reviewer
        ? `Kiểm duyệt: ${article.reviewer}`
        : "";
      const updatedDate = article.updated || article.date;
      const meta = [
        article.category,
        `Cập nhật ${formatViDate(updatedDate)}`,
        authorMeta,
        reviewerMeta,
      ]
        .filter(Boolean)
        .join(" · ");
      lines.push(
        `- [${article.title}](${absoluteUrl(`/expert-insights/${article.slug}.md`)}) ([Bản Web](${absoluteUrl(`/expert-insights/${article.slug}`)})): ${meta}`,
      );
    }
  }

  lines.push(
    "",
    "## Public MCP Server (Remote Streamable HTTP)",
    "",
    `- **Endpoint (Open Read-Only):** ${absoluteUrl("/api/mcp")}`,
    "- **8 công cụ công khai:** `search_projects`, `get_project_dossier`, `compare_projects`, `search_insights`, `simulate_project_payment_options`, `calculate_mortgage_stress_test`, `calculate_safe_budget`, `calculate_living_costs`.",
    "- **Tài nguyên & Prompt:** 4 static resources (`hosochungcu://public/index`, `methodology`, `areas`, `tools-guide`), 2 dynamic templates (`projects/{slug}`, `articles/{slug}`) và 3 workflow prompts cho người mua nhà.",
    "- **Lưu ý tích hợp:** Chỉ đọc dữ liệu đã vượt cổng công khai, không chứa PII, mọi kết quả đều gắn mốc `priceAsOf`/`legalCheckedAt` và `deepLinks` về công cụ trực quan trên web.",
    "",
    "## Phiên bản đầy đủ",
    "",
    `- [Toàn bộ hồ sơ & phân tích (llms-full.txt)](${absoluteUrl("/llms-full.txt")}): Bản tổng hợp Markdown đầy đủ (quy trình thẩm định, hồ sơ dự án, bảng giá, căn mẫu, CSBH đang hiệu lực và bài viết chuyên sâu).`,
    "",
  );

  return lines.join("\n");
}

export function renderProjectMarkdown(input: GeoProjectMarkdownInput): string {
  const { project, activeSalesPolicy } = input;
  // Defense in depth: only expose ACTIVE policies and never read private metadata fields.
  const safeActivePolicy =
    activeSalesPolicy && activeSalesPolicy.status === "ACTIVE"
      ? activeSalesPolicy
      : null;
  const blocks = project.page?.blocks ?? [];
  const webUrl = absoluteUrl(`/projects/${project.slug}`);
  const mdUrl = absoluteUrl(`/projects/${project.slug}.md`);
  const areaLabel = getHanoiAreaLabel(project.areaKey) ?? project.location ?? "Hà Nội";
  const handoverLabel = formatProjectHandoverLabel({
    handoverTime: project.handoverTime,
    salesStatus: project.salesStatus,
    legalDossier: project.legalDossier,
  });
  const legalSourceUrl = toSafeAbsoluteHttpUrl(project.legalSourceUrl);

  const lines: string[] = [
    `# ${project.name}`,
    "",
    `- **URL Web:** ${webUrl}`,
    `- **URL Markdown:** ${mdUrl}`,
    `- **Khu vực:** ${areaLabel}`,
    ...(project.location?.trim()
      ? [`- **Địa chỉ:** ${project.location.trim()}`]
      : []),
    `- **Loại hình:** ${getProductTypeLabel(project.productType)}`,
    `- **Trạng thái bán:** ${getSalesStatusLabel(project.salesStatus)}`,
    ...(handoverLabel ? [`- **Bàn giao dự kiến:** ${handoverLabel}`] : []),
    `- **Khoảng giá tham khảo:** ${project.priceRange?.trim() || "Đang cập nhật"}`,
    `- **Thời điểm cập nhật giá (\`priceAsOf\`):** ${formatDateWithIso(project.priceAsOf)}`,
    `- **Tình trạng pháp lý:** ${project.legalStatus?.trim() || "Đang cập nhật"}`,
    `- **Ngày kiểm tra pháp lý (\`legalCheckedAt\`):** ${formatDateWithIso(project.legalCheckedAt)}`,
    ...(legalSourceUrl ? [`- **Nguồn pháp lý gốc:** ${legalSourceUrl}`] : []),
    ...(project.tags && project.tags.filter((t) => t.trim()).length > 0
      ? [
          `- **Thẻ phân loại:** ${project.tags
            .map((t) => t.trim())
            .filter(Boolean)
            .join(", ")}`,
        ]
      : []),
    ...(project.features && project.features.filter((f) => f.trim()).length > 0
      ? [
          `- **Điểm nổi bật:** ${project.features
            .map((f) => f.trim())
            .filter(Boolean)
            .join(", ")}`,
        ]
      : []),
    ...(project.analystName?.trim()
      ? [`- **Người phân tích:** ${project.analystName.trim()}`]
      : []),
    ...(project.reviewerName?.trim()
      ? [`- **Người kiểm duyệt:** ${project.reviewerName.trim()}`]
      : []),
    ...(project.commercialDisclosure?.trim()
      ? [`- **Công bố thương mại:** ${project.commercialDisclosure.trim()}`]
      : []),
    `- **Cập nhật lần cuối:** ${formatDateWithIso(project.updatedAt)}`,
    "",
    `> ${GEO_REFERENCE_DISCLAIMER}`,
    "",
  ];

  pushOverviewSections(lines, project, blocks);
  pushLegalDossierSection(lines, project);
  pushPricingSection(lines, project, blocks);
  pushFloorPlanSection(lines, blocks);
  pushSalesPolicyAndFinancialSection(lines, safeActivePolicy, blocks);
  pushProgressLocationFacilitiesSection(lines, blocks);
  pushAnalysisAndYieldSection(lines, project);
  pushProjectFaqSection(lines, project);

  const financialLabUrl = absoluteUrl(
    `/projects/${project.slug}?tab=financial-lab${
      safeActivePolicy
        ? `&pv=${encodeURIComponent(safeActivePolicy.versionCode)}`
        : ""
    }`,
  );
  const analysisDeepLink = resolveProjectAnalysisDeepLink(project, blocks);
  const compareDeepLink = absoluteUrl(
    `/projects/compare?slugs=${encodeURIComponent(project.slug)}`,
  );

  lines.push(
    "## Công cụ tương tác & Liên kết gốc",
    "",
    `- [Hồ sơ đầy đủ, bản đồ & mặt bằng](${webUrl})`,
    `- [Mô phỏng dòng tiền & CSBH trực tiếp](${financialLabUrl})`,
    `- [Stress-Test 3 mốc lãi suất (8,5% · 11,0% · 12,5%)](${analysisDeepLink})`,
    `- [So sánh ${project.name} với dự án khác](${compareDeepLink})`,
    "",
  );

  return lines.join("\n");
}

export function renderArticleMarkdown(input: GeoArticleMarkdownInput): string {
  const { slug, metadata, content } = input;
  const webUrl = absoluteUrl(`/expert-insights/${slug}`);
  const mdUrl = absoluteUrl(`/expert-insights/${slug}.md`);
  const authorUrl = toSafeAbsoluteHttpUrl(metadata.authorUrl);
  const reviewerUrl = toSafeAbsoluteHttpUrl(metadata.reviewerUrl);

  const lines: string[] = [
    `# ${metadata.title}`,
    "",
    `- **URL Web:** ${webUrl}`,
    `- **URL Markdown:** ${mdUrl}`,
    `- **Chuyên mục:** ${metadata.category}`,
    `- **Ngày đăng:** ${formatDateWithIso(metadata.date)}`,
    `- **Ngày cập nhật:** ${formatDateWithIso(metadata.updated || metadata.date)}`,
    ...(metadata.author?.trim()
      ? [
          `- **Tác giả:** ${metadata.author.trim()}${authorUrl ? ` (${authorUrl})` : ""}`,
        ]
      : []),
    ...(metadata.reviewer?.trim()
      ? [
          `- **Người thẩm định:** ${metadata.reviewer.trim()}${reviewerUrl ? ` (${reviewerUrl})` : ""}`,
        ]
      : []),
    `- **Thời lượng đọc:** ${metadata.readTime}`,
    "",
  ];

  if (metadata.summary.trim()) {
    lines.push("## Tóm tắt kết luận", "", metadata.summary.trim(), "");
  }
  if (metadata.methodology.trim()) {
    lines.push("## Phương pháp & Giả định", "", metadata.methodology.trim(), "");
  }

  const validSources = metadata.sources
    .map((source) => ({
      ...source,
      safeUrl: toSafeAbsoluteHttpUrl(source.url),
    }))
    .filter((source): source is typeof source & { safeUrl: string } =>
      Boolean(source.safeUrl),
    );
  if (validSources.length > 0) {
    lines.push("## Nguồn tham chiếu", "");
    for (const source of validSources) {
      const extra = [
        source.publisher?.trim(),
        source.publishedAt ? `xuất bản ${source.publishedAt}` : "",
        source.accessedAt ? `truy cập ${source.accessedAt}` : "",
      ]
        .filter(Boolean)
        .join(", ");
      lines.push(
        `- [${source.title}](${source.safeUrl})${extra ? ` (${extra})` : ""}`,
      );
    }
    lines.push("");
  }

  const normalizedContent = normalizeArticleContentForGeo(content);
  lines.push("## Nội dung bài viết", "", normalizedContent, "");
  return lines.join("\n");
}

function truncateArticleContentForLlmsFull(
  content: string,
  slug: string,
): string {
  const normalized = normalizeArticleContentForGeo(content);
  if (normalized.length <= MAX_LLMS_FULL_ARTICLE_CHARS) {
    return normalized;
  }

  const slice = normalized.slice(0, MAX_LLMS_FULL_ARTICLE_CHARS);
  const paragraphBreak = slice.lastIndexOf("\n\n");
  const lineBreak = slice.lastIndexOf("\n");
  const cutIndex =
    paragraphBreak >= Math.floor(MAX_LLMS_FULL_ARTICLE_CHARS * 0.6)
      ? paragraphBreak
      : lineBreak >= Math.floor(MAX_LLMS_FULL_ARTICLE_CHARS * 0.7)
        ? lineBreak
        : MAX_LLMS_FULL_ARTICLE_CHARS;

  const trimmed = slice.slice(0, cutIndex).trimEnd();
  return `${trimmed}\n\n*Nội dung bài viết được rút gọn trong llms-full.txt — đọc toàn văn Markdown tại ${absoluteUrl(`/expert-insights/${slug}.md`)}.*`;
}

function demoteMarkdownHeadings(markdown: string): string {
  return markdown.replace(/^(#{1,4}) /gm, (_match, hashes: string) => {
    const nextLevel = Math.min(6, hashes.length + 1);
    return `${"#".repeat(nextLevel)} `;
  });
}

export function renderLlmsFullMarkdown(input: LlmsFullInput): string {
  const headerLines: string[] = [
    `# ${siteConfig.name} — Phiên bản Markdown đầy đủ`,
    "",
    `> ${siteConfig.description}`,
    "",
    `> ${GEO_REFERENCE_DISCLAIMER}`,
    "",
    "## Quy trình thẩm định 5 bước",
    "",
    ...METHODOLOGY_STEPS_SUMMARY,
    "",
    "## Thang 6 mốc pháp lý chuẩn",
    "",
    ...LEGAL_MILESTONE_DEFINITIONS.map(
      (def) => `${def.order}. **${def.label}:** ${def.guidance}`,
    ),
    "",
    "## Công cụ tài chính công khai",
    "",
    `- [Tính dòng tiền & Stress-Test lãi suất](${absoluteUrl("/analysis")})`,
    `- [Tính ngược tầm giá chung cư an toàn](${absoluteUrl("/analysis?mode=reverse")})`,
    `- [So sánh đa dự án](${absoluteUrl("/projects/compare")})`,
    `- [Mục lục rút gọn (llms.txt)](${absoluteUrl("/llms.txt")})`,
    "",
  ];

  let output = headerLines.join("\n");
  let truncated = false;

  const appendChunk = (chunk: string): boolean => {
    if (output.length + chunk.length > MAX_LLMS_FULL_CHARS) {
      truncated = true;
      return false;
    }
    output += chunk;
    return true;
  };

  const selectedProjects = input.projects.slice(0, MAX_LLMS_FULL_PROJECTS);
  if (selectedProjects.length > 0) {
    appendChunk("\n---\n\n## Toàn bộ hồ sơ dự án đã kiểm chứng\n\n");
    for (const item of selectedProjects) {
      const rendered = `${demoteMarkdownHeadings(renderProjectMarkdown(item))}\n`;
      if (!appendChunk(rendered)) break;
    }
  }

  const selectedArticles = input.articles.slice(0, MAX_LLMS_FULL_ARTICLES);
  if (!truncated && selectedArticles.length > 0) {
    appendChunk("\n---\n\n## Toàn bộ bài phân tích chuyên sâu\n\n");
    for (const item of selectedArticles) {
      const cappedArticle: GeoArticleMarkdownInput = {
        ...item,
        content: truncateArticleContentForLlmsFull(item.content, item.slug),
      };
      const rendered = `${demoteMarkdownHeadings(renderArticleMarkdown(cappedArticle))}\n`;
      if (!appendChunk(rendered)) break;
    }
  }

  if (
    truncated ||
    input.projects.length > MAX_LLMS_FULL_PROJECTS ||
    input.articles.length > MAX_LLMS_FULL_ARTICLES
  ) {
    output += `\n---\n\n*Lưu ý dung lượng: Nội dung được giới hạn để đảm bảo tốc độ phản hồi. Xem danh sách đầy đủ từng đường dẫn \`.md\` riêng lẻ tại ${absoluteUrl("/llms.txt")}.*\n`;
  }

  return output;
}
