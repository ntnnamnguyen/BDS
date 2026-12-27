import type { PostMetadata } from "@/features/insights/schemas";

export function getPostIndexabilityIssues(metadata: PostMetadata): string[] {
  const issues: string[] = [];
  if (!metadata.indexable) issues.push("Chưa được duyệt để lập chỉ mục");
  if (!metadata.author) issues.push("Thiếu tác giả đã xác minh");
  if (!metadata.authorUrl) issues.push("Thiếu liên kết hồ sơ tác giả");
  if (!metadata.updated) issues.push("Thiếu ngày cập nhật");
  if (!metadata.excerpt || metadata.excerpt.trim().length === 0) {
    issues.push("Thiếu mô tả ngắn (excerpt)");
  }
  if (metadata.summary.length < 40) issues.push("Thiếu tóm tắt kết luận");
  if (metadata.methodology.length < 20) issues.push("Thiếu phương pháp/giả định");
  if (metadata.sources.length === 0) issues.push("Thiếu nguồn có liên kết");

  const needsReviewer = /pháp lý|tài chính|thuế|lãi suất/i.test(
    metadata.category,
  );
  if (needsReviewer && !metadata.reviewer) {
    issues.push("Thiếu reviewer cho nội dung rủi ro cao");
  }

  return issues;
}

export function isPostIndexable(metadata: PostMetadata): boolean {
  return getPostIndexabilityIssues(metadata).length === 0;
}
