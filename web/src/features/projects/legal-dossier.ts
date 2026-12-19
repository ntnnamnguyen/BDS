import {
  hasLegalMilestoneEvidence,
  isValidLegalDocumentUrl,
  LEGAL_MILESTONE_KEYS,
  type LegalDossier,
  type LegalMilestone,
  type LegalMilestoneKey,
  type LegalMilestoneStatus,
} from "@/features/projects/schemas";

export interface LegalMilestoneDefinition {
  key: LegalMilestoneKey;
  order: number;
  label: string;
  shortLabel: string;
  guidance: string;
}

export const LEGAL_MILESTONE_DEFINITIONS: readonly LegalMilestoneDefinition[] =
  [
    {
      key: "INVESTMENT_POLICY",
      order: 1,
      label: "Chấp thuận chủ trương đầu tư",
      shortLabel: "Chủ trương đầu tư",
      guidance: "Quyết định chấp thuận chủ trương đầu tư / nhà đầu tư từ UBND hoặc cơ quan có thẩm quyền.",
    },
    {
      key: "MASTER_PLAN_1_500",
      order: 2,
      label: "Phê duyệt quy hoạch chi tiết 1/500",
      shortLabel: "Quy hoạch 1/500",
      guidance: "Quyết định phê duyệt quy hoạch chi tiết tỷ lệ 1/500 hoặc tổng mặt bằng dự án.",
    },
    {
      key: "LAND_ALLOCATION_TAX",
      order: 3,
      label: "Giao đất / Chuyển mục đích & Hoàn thành nghĩa vụ tài chính",
      shortLabel: "Giao đất & Thuế đất",
      guidance: "Quyết định giao đất/cho thuê đất và xác nhận hoàn thành nghĩa vụ tài chính tiền sử dụng đất.",
    },
    {
      key: "CONSTRUCTION_PERMIT",
      order: 4,
      label: "Giấy phép xây dựng",
      shortLabel: "Giấy phép xây dựng",
      guidance: "Giấy phép xây dựng phần ngầm/thân hoặc văn bản miễn giấy phép theo quy định.",
    },
    {
      key: "FUTURE_HOME_ELIGIBILITY",
      order: 5,
      label: "Văn bản đủ điều kiện bán nhà ở hình thành trong tương lai / Bảo lãnh ngân hàng",
      shortLabel: "Đủ điều kiện bán & Bảo lãnh",
      guidance: "Thông báo của Sở Xây dựng về đủ điều kiện bán nhà ở hình thành trong tương lai và thư bảo lãnh ngân hàng.",
    },
    {
      key: "HANDOVER_AND_TITLE",
      order: 6,
      label: "Nghiệm thu đưa vào sử dụng & Tiến độ cấp Sổ hồng",
      shortLabel: "Nghiệm thu & Sổ hồng",
      guidance: "Văn bản chấp thuận kết quả nghiệm thu hoàn thành công trình và tiến độ cấp Giấy chứng nhận (Sổ hồng).",
    },
  ] as const;

export const LEGAL_MILESTONE_STATUS_META: Record<
  LegalMilestoneStatus,
  {
    label: string;
    badgeClass: string;
    adminBadgeClass: string;
  }
> = {
  VERIFIED: {
    label: "Đã xác minh",
    badgeClass: "border-tlc-safe-border bg-tlc-safe-bg text-tlc-safe",
    adminBadgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  PENDING: {
    label: "Đang hoàn thiện",
    badgeClass: "border-tlc-warn-border bg-tlc-warn-bg text-tlc-warn",
    adminBadgeClass: "border-amber-200 bg-amber-50 text-amber-700",
  },
  UNAVAILABLE: {
    label: "Chưa công bố",
    badgeClass: "border-tlc-border bg-tlc-surface text-tlc-muted",
    adminBadgeClass: "border-slate-200 bg-slate-100 text-slate-600",
  },
  NOT_APPLICABLE: {
    label: "Không áp dụng",
    badgeClass: "border-tlc-border bg-tlc-canvas text-tlc-muted/80",
    adminBadgeClass: "border-slate-200 bg-white text-slate-400",
  },
};

export function createEmptyLegalDossier(): LegalDossier {
  return {
    milestones: LEGAL_MILESTONE_DEFINITIONS.map((def) => ({
      key: def.key,
      label: def.label,
      status: "UNAVAILABLE" as const,
    })),
  };
}

export function normalizeLegalDossier(
  dossier?: LegalDossier | null,
): LegalDossier {
  const byKey = new Map<LegalMilestoneKey, LegalMilestone>();
  for (const item of dossier?.milestones ?? []) {
    byKey.set(item.key, item);
  }

  const milestones: LegalMilestone[] = LEGAL_MILESTONE_KEYS.map((key) => {
    const def = LEGAL_MILESTONE_DEFINITIONS.find((d) => d.key === key)!;
    const existing = byKey.get(key);
    if (!existing) {
      return {
        key,
        label: def.label,
        status: "UNAVAILABLE",
      };
    }

    const cleanDoc = existing.documentNumber?.trim();
    const cleanIssuedAt = existing.issuedAt?.trim();
    const cleanSourceUrl = existing.sourceUrl?.trim();
    const cleanNote = existing.note?.trim();

    return {
      key,
      label: existing.label?.trim() || def.label,
      status: existing.status,
      ...(cleanDoc ? { documentNumber: cleanDoc } : {}),
      ...(cleanIssuedAt ? { issuedAt: cleanIssuedAt } : {}),
      ...(cleanSourceUrl ? { sourceUrl: cleanSourceUrl } : {}),
      ...(cleanNote ? { note: cleanNote } : {}),
    };
  });

  const cleanSummary = dossier?.summaryNote?.trim();
  return {
    milestones,
    ...(cleanSummary ? { summaryNote: cleanSummary } : {}),
  };
}

export function getVerifiedMilestonesWithoutEvidence(
  dossier: LegalDossier | null | undefined,
): LegalMilestone[] {
  if (!dossier) return [];
  return normalizeLegalDossier(dossier).milestones.filter(
    (milestone) =>
      milestone.status === "VERIFIED" && !hasLegalMilestoneEvidence(milestone),
  );
}

export interface LegalDossierSummary {
  totalCount: number;
  applicableCount: number;
  verifiedCount: number;
  pendingCount: number;
  unavailableCount: number;
  notApplicableCount: number;
  completionPercent: number;
}

export function summarizeLegalDossier(
  dossier: LegalDossier | null | undefined,
): LegalDossierSummary {
  const normalized = normalizeLegalDossier(dossier);
  let verifiedCount = 0;
  let pendingCount = 0;
  let unavailableCount = 0;
  let notApplicableCount = 0;

  for (const item of normalized.milestones) {
    if (item.status === "VERIFIED") verifiedCount += 1;
    else if (item.status === "PENDING") pendingCount += 1;
    else if (item.status === "NOT_APPLICABLE") notApplicableCount += 1;
    else unavailableCount += 1;
  }

  const applicableCount = Math.max(1, normalized.milestones.length - notApplicableCount);
  const completionPercent = Math.round((verifiedCount / applicableCount) * 100);

  return {
    totalCount: normalized.milestones.length,
    applicableCount,
    verifiedCount,
    pendingCount,
    unavailableCount,
    notApplicableCount,
    completionPercent,
  };
}

export function formatLegalDossierProgressLabel(
  dossier: LegalDossier | null | undefined,
): string | null {
  if (!dossier || dossier.milestones.length === 0) return null;
  const summary = summarizeLegalDossier(dossier);
  return `${summary.verifiedCount}/${summary.applicableCount} mốc pháp lý`;
}

export function resolveSafeLegalDocumentHref(
  sourceUrl: string | null | undefined,
): string | null {
  if (!isValidLegalDocumentUrl(sourceUrl)) return null;
  return sourceUrl!.trim();
}
