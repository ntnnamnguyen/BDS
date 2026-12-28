import { getVerifiedMilestonesWithoutEvidence } from "@/features/projects/legal-dossier";
import {
  isHttpUrl,
  isValidLegalDocumentUrl,
  type ProjectSummary,
} from "@/features/projects/schemas";

export interface ProjectCompletenessIssue {
  field: string;
  label: string;
}

function hasText(value: string | null | undefined, minimum = 1): boolean {
  return typeof value === "string" && value.trim().length >= minimum;
}

function hasDate(value: string | null | undefined): boolean {
  return Boolean(value && !Number.isNaN(new Date(value).getTime()));
}

export interface ProjectCompletenessOptions {
  /**
   * Defaults to `true` (strict published/SEO completeness requiring `publishedAt` and `updatedAt`).
   * Set to `false` when evaluating publish readiness for a `DRAFT`/`ARCHIVED` dossier before
   * `resolvePublicationTransition` stamps `publishedAt`.
   */
  requireSystemTimestamps?: boolean;
}

export function getProjectCompletenessIssues(
  project: ProjectSummary,
  options: ProjectCompletenessOptions = {},
): ProjectCompletenessIssue[] {
  const { requireSystemTimestamps = true } = options;
  const issues: ProjectCompletenessIssue[] = [];
  const ensureField = (condition: boolean, field: string, label: string) => {
    if (!condition) issues.push({ field, label });
  };

  ensureField(hasText(project.name, 2), "name", "Tên dự án");
  ensureField(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug),
    "slug",
    "Slug hợp lệ",
  );
  ensureField(hasText(project.description, 80), "description", "Mô tả nguyên bản");
  ensureField(hasText(project.location), "location", "Địa điểm");
  ensureField(hasText(project.priceRange), "priceRange", "Khoảng/trạng thái giá");
  ensureField(hasDate(project.priceAsOf), "priceAsOf", "Thời điểm cập nhật giá");
  ensureField(hasText(project.legalStatus), "legalStatus", "Tình trạng pháp lý");
  ensureField(
    isHttpUrl(project.legalSourceUrl),
    "legalSourceUrl",
    "Nguồn pháp lý HTTP(S)",
  );
  ensureField(
    hasDate(project.legalCheckedAt),
    "legalCheckedAt",
    "Ngày kiểm tra pháp lý",
  );
  const missingEvidenceMilestones = getVerifiedMilestonesWithoutEvidence(
    project.legalDossier,
  );
  ensureField(
    missingEvidenceMilestones.length === 0,
    "legalDossier",
    missingEvidenceMilestones.length > 0
      ? `Mốc pháp lý đã xác minh thiếu bằng chứng (${missingEvidenceMilestones.map((item) => item.label).join(", ")})`
      : "Bằng chứng mốc pháp lý",
  );
  ensureField(
    hasText(project.yieldAssumptions, 20),
    "yieldAssumptions",
    "Giả định/giới hạn lợi suất",
  );
  ensureField(
    isValidLegalDocumentUrl(project.thumbnailUrl),
    "thumbnailUrl",
    "Ảnh đại diện hợp lệ",
  );
  ensureField(
    project.imageRightsConfirmed === true,
    "imageRightsConfirmed",
    "Xác nhận quyền sử dụng ảnh",
  );
  ensureField(
    Boolean(project.analysis?.cons.some((item) => item.trim().length > 0)),
    "analysis.cons",
    "Ghi chú rủi ro",
  );
  ensureField(hasText(project.analystName), "analystName", "Người phân tích");
  ensureField(hasText(project.reviewerName), "reviewerName", "Người kiểm duyệt");
  ensureField(
    hasText(project.commercialDisclosure, 20),
    "commercialDisclosure",
    "Công bố quan hệ thương mại",
  );
  if (requireSystemTimestamps) {
    ensureField(hasDate(project.publishedAt), "publishedAt", "Ngày xuất bản");
    ensureField(hasDate(project.updatedAt), "updatedAt", "Ngày cập nhật");
  }

  return issues;
}

export function getProjectPublishReadinessIssues(
  project: ProjectSummary,
): ProjectCompletenessIssue[] {
  return getProjectCompletenessIssues(project, {
    requireSystemTimestamps: false,
  });
}

export function isProjectComplete(
  project: ProjectSummary,
  options?: ProjectCompletenessOptions,
): boolean {
  return getProjectCompletenessIssues(project, options).length === 0;
}

export function isProjectReadyToPublish(project: ProjectSummary): boolean {
  return getProjectPublishReadinessIssues(project).length === 0;
}
