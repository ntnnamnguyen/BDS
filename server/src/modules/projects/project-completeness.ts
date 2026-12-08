export interface ProjectCompletenessInput {
  name?: string | null;
  slug?: string | null;
  description?: string | null;
  location?: string | null;
  priceRange?: string | null;
  priceAsOf?: string | Date | null;
  legalStatus?: string | null;
  legalSourceUrl?: string | null;
  legalCheckedAt?: string | Date | null;
  expectedYield?: string | null;
  yieldAssumptions?: string | null;
  thumbnailUrl?: string | null;
  imageRightsConfirmed?: boolean | null;
  analysis?: unknown;
  analystName?: string | null;
  reviewerName?: string | null;
  commercialDisclosure?: string | null;
}

export interface ProjectCompletenessIssue {
  field: string;
  message: string;
}

function hasText(value: string | null | undefined, minimum = 1): boolean {
  return typeof value === 'string' && value.trim().length >= minimum;
}

function hasDate(value: string | Date | null | undefined): boolean {
  if (!value) return false;
  const date = value instanceof Date ? value : new Date(value);
  return !Number.isNaN(date.getTime());
}

function isHttpUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function hasRiskNotes(analysis: unknown): boolean {
  if (!analysis || typeof analysis !== 'object' || !('cons' in analysis)) {
    return false;
  }

  const cons = (analysis as { cons?: unknown }).cons;
  return (
    Array.isArray(cons) &&
    cons.some((item) => typeof item === 'string' && item.trim().length > 0)
  );
}

export function getProjectCompletenessIssues(
  project: ProjectCompletenessInput,
): ProjectCompletenessIssue[] {
  const issues: ProjectCompletenessIssue[] = [];
  const require = (condition: boolean, field: string, message: string) => {
    if (!condition) issues.push({ field, message });
  };

  require(hasText(project.name, 2), 'name', 'Thiếu tên dự án.');
  require(typeof project.slug === 'string' &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(
      project.slug,
    ), 'slug', 'Slug chưa hợp lệ.');
  require(hasText(
    project.description,
    80,
  ), 'description', 'Mô tả cần ít nhất 80 ký tự.');
  require(hasText(project.location), 'location', 'Thiếu địa điểm.');
  require(hasText(
    project.priceRange,
  ), 'priceRange', 'Thiếu trạng thái hoặc khoảng giá.');
  require(hasDate(
    project.priceAsOf,
  ), 'priceAsOf', 'Thiếu thời điểm cập nhật giá.');
  require(hasText(
    project.legalStatus,
  ), 'legalStatus', 'Thiếu tình trạng pháp lý.');
  require(isHttpUrl(
    project.legalSourceUrl,
  ), 'legalSourceUrl', 'Thiếu URL nguồn pháp lý HTTP(S).');
  require(hasDate(
    project.legalCheckedAt,
  ), 'legalCheckedAt', 'Thiếu ngày kiểm tra pháp lý.');
  require(hasText(
    project.yieldAssumptions,
    20,
  ), 'yieldAssumptions', 'Thiếu giả định lợi suất hoặc ghi chú chưa đủ dữ liệu.');
  require(isHttpUrl(
    project.thumbnailUrl,
  ), 'thumbnailUrl', 'Thiếu ảnh đại diện HTTP(S) hợp lệ.');
  require(project.imageRightsConfirmed ===
    true, 'imageRightsConfirmed', 'Chưa xác nhận quyền sử dụng ảnh.');
  require(hasRiskNotes(
    project.analysis,
  ), 'analysis.cons', 'Thiếu ít nhất một ghi chú rủi ro.');
  require(hasText(
    project.analystName,
  ), 'analystName', 'Thiếu người phân tích.');
  require(hasText(
    project.reviewerName,
  ), 'reviewerName', 'Thiếu người kiểm duyệt.');
  require(hasText(
    project.commercialDisclosure,
    20,
  ), 'commercialDisclosure', 'Thiếu công bố quan hệ thương mại/xung đột lợi ích.');

  return issues;
}

export function isProjectComplete(project: ProjectCompletenessInput): boolean {
  return getProjectCompletenessIssues(project).length === 0;
}
