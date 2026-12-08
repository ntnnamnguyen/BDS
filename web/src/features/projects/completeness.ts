import type { ProjectSummary } from "@/features/projects/schemas";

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

function isHttpUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function getProjectCompletenessIssues(
  project: ProjectSummary,
): ProjectCompletenessIssue[] {
  const issues: ProjectCompletenessIssue[] = [];
  const require = (condition: boolean, field: string, label: string) => {
    if (!condition) issues.push({ field, label });
  };

  require(hasText(project.name, 2), "name", "Tên dự án");
  require(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug),
    "slug",
    "Slug hợp lệ",
  );
  require(hasText(project.description, 80), "description", "Mô tả nguyên bản");
  require(hasText(project.location), "location", "Địa điểm");
  require(hasText(project.priceRange), "priceRange", "Khoảng/trạng thái giá");
  require(hasDate(project.priceAsOf), "priceAsOf", "Thời điểm cập nhật giá");
  require(hasText(project.legalStatus), "legalStatus", "Tình trạng pháp lý");
  require(
    isHttpUrl(project.legalSourceUrl),
    "legalSourceUrl",
    "Nguồn pháp lý HTTP(S)",
  );
  require(
    hasDate(project.legalCheckedAt),
    "legalCheckedAt",
    "Ngày kiểm tra pháp lý",
  );
  require(
    hasText(project.yieldAssumptions, 20),
    "yieldAssumptions",
    "Giả định/giới hạn lợi suất",
  );
  require(isHttpUrl(project.thumbnailUrl), "thumbnailUrl", "Ảnh đại diện hợp lệ");
  require(
    project.imageRightsConfirmed === true,
    "imageRightsConfirmed",
    "Xác nhận quyền sử dụng ảnh",
  );
  require(
    Boolean(project.analysis?.cons.some((item) => item.trim().length > 0)),
    "analysis.cons",
    "Ghi chú rủi ro",
  );
  require(hasText(project.analystName), "analystName", "Người phân tích");
  require(hasText(project.reviewerName), "reviewerName", "Người kiểm duyệt");
  require(
    hasText(project.commercialDisclosure, 20),
    "commercialDisclosure",
    "Công bố quan hệ thương mại",
  );
  require(hasDate(project.publishedAt), "publishedAt", "Ngày xuất bản");
  require(hasDate(project.updatedAt), "updatedAt", "Ngày cập nhật");

  return issues;
}

export function isProjectComplete(project: ProjectSummary): boolean {
  return getProjectCompletenessIssues(project).length === 0;
}
