import assert from "node:assert/strict";
import test from "node:test";

import { getPostIndexabilityIssues, isPostIndexable } from "@/features/insights/editorial";
import { getProjectCompletenessIssues } from "@/features/projects/completeness";
import type { ProjectSummary } from "@/features/projects/schemas";
import { hasAdminPermission } from "@/lib/rbac";
import { redactAuditPayload } from "@/server/audit/audit-redaction";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import {
  resolveLeadReopen,
  resolveLeadStatusTransition,
} from "@/server/leads/lead-lifecycle.policy";
import { findMediaReferencesInContent } from "@/server/media/media-usage";
import { validateMediaUpload } from "@/server/media/media-validation";
import { resolvePublicationTransition } from "@/server/projects/publication-policy";

function buildCompleteProject(overrides: Partial<ProjectSummary> = {}): ProjectSummary {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    name: "The Heritage West Lake",
    slug: "the-heritage-west-lake",
    description:
      "Tổ hợp căn hộ hạng sang bên Hồ Tây với phân tích pháp lý, dòng tiền và rủi ro chi tiết cho nhà đầu tư.",
    thumbnailUrl: "/api/media/hanoi-estate/projects/cover.png",
    publicationStatus: "PUBLISHED",
    contentVersion: 1,
    salesStatus: "OPEN_FOR_SALE",
    location: "Tây Hồ, Hà Nội",
    priceRange: "Từ 140 triệu/m²",
    legalStatus: "Sổ hồng lâu dài",
    legalSourceUrl: "https://hanoiestate.vn/phap-ly/heritage",
    legalCheckedAt: "2026-10-01T00:00:00.000Z",
    priceAsOf: "2026-10-01T00:00:00.000Z",
    expectedYield: "5.5%",
    yieldAssumptions: "Giả định công suất lấp đầy 85% trong 12 tháng đầu.",
    analystName: "Nguyễn Minh Anh",
    reviewerName: "Trần Quốc Bảo",
    commercialDisclosure: "Không nhận hoa hồng độc quyền từ chủ đầu tư.",
    imageRightsConfirmed: true,
    features: ["View Hồ Tây"],
    analysis: {
      pros: ["Vị trí ven hồ"],
      cons: ["Tổng giá trị tài sản lớn"],
      investmentTarget: "Nhà đầu tư tích sản dài hạn",
    },
    featured: true,
    sortOrder: 1,
    seoTitle: null,
    seoDescription: null,
    publishedAt: "2026-10-02T00:00:00.000Z",
    updatedAt: "2026-10-03T00:00:00.000Z",
    ...overrides,
  };
}

test("project-publication-policy transitions DRAFT -> PUBLISHED -> ARCHIVED -> DRAFT", () => {
  const pub = resolvePublicationTransition("DRAFT", null, "PUBLISH");
  assert.equal(pub.publicationStatus, "PUBLISHED");
  assert.ok(pub.publishedAt instanceof Date);

  const arch = resolvePublicationTransition("PUBLISHED", pub.publishedAt, "ARCHIVE");
  assert.equal(arch.publicationStatus, "ARCHIVED");
  assert.equal(arch.publishedAt, null);

  const restored = resolvePublicationTransition("ARCHIVED", null, "RESTORE_DRAFT");
  assert.equal(restored.publicationStatus, "DRAFT");

  assert.throws(
    () => resolvePublicationTransition("DRAFT", null, "ARCHIVE"),
    /Không thể chuyển trạng thái/,
  );
});

test("project-completeness accepts R2 /api/media/... thumbnailUrl and reports missing fields", () => {
  assert.deepEqual(getProjectCompletenessIssues(buildCompleteProject()), []);

  const missingIssues = getProjectCompletenessIssues(
    buildCompleteProject({
      thumbnailUrl: "ftp://invalid.local/a.png",
      legalSourceUrl: null,
    }),
  );
  assert.ok(missingIssues.some((item) => item.field === "thumbnailUrl"));
  assert.ok(missingIssues.some((item) => item.field === "legalSourceUrl"));
});

test("lead-lifecycle.policy enforces status transitions and reopen rules", () => {
  assert.equal(
    resolveLeadStatusTransition({
      currentStatus: "NEW",
      nextStatus: "CONTACTED",
      expectedStatus: "NEW",
    }),
    "CONTACTED",
  );

  assert.throws(
    () =>
      resolveLeadStatusTransition({
        currentStatus: "CONTACTED",
        nextStatus: "CLOSED",
      }),
    /Không thể chuyển trạng thái lead/,
  );

  assert.throws(
    () =>
      resolveLeadStatusTransition({
        currentStatus: "CONTACTED",
        nextStatus: "FOLLOWING",
        expectedStatus: "NEW",
      }),
    /tải lại/,
  );

  const reopened = resolveLeadReopen({
    currentStatus: "CLOSED",
    targetStatus: "FOLLOWING",
    reason: "Khách hàng liên hệ lại để hỏi căn góc",
  });
  assert.equal(reopened.nextStatus, "FOLLOWING");
});

test("media-validation rejects SVG and accepts valid PNG with dimensions", () => {
  assert.throws(
    () =>
      validateMediaUpload({
        originalname: "malicious.svg",
        mimetype: "image/svg+xml",
        size: 32,
        buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
      }),
    /SVG/,
  );

  // Valid 1x1 PNG header + IHDR chunk (width=1, height=1)
  const pngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00,
  ]);
  const validated = validateMediaUpload({
    originalname: "../Tổng quan.png",
    mimetype: "image/png",
    size: pngBuffer.length,
    buffer: pngBuffer,
  });
  assert.equal(validated.mimeType, "image/png");
  assert.equal(validated.width, 1);
  assert.equal(validated.height, 1);
  assert.ok(validated.fileName.endsWith(".png"));
});

test("media-usage detects references in both Projects and Articles", () => {
  const refs = findMediaReferencesInContent(
    {
      id: "m1",
      url: "/api/media/hanoi-estate/general/hero.webp",
      publicId: "hanoi-estate/general/hero.webp",
    },
    [],
    [
      {
        id: "a1",
        title: "Phân tích Tây Hồ",
        slug: "phan-tich-tay-ho",
        status: "PUBLISHED",
        coverUrl: "/api/media/hanoi-estate/general/hero.webp",
        content: "Nội dung bài viết",
      },
    ],
  );
  assert.equal(refs.length, 1);
  assert.ok(refs[0]?.locations.includes("coverUrl"));
});

test("audit-redaction redacts PII and secrets recursively", () => {
  const redacted = redactAuditPayload({
    password: "secret",
    phone: "0901234567",
    email: "test@example.com",
    nested: { interestData: { capital: 5000 }, safeKey: "ok" },
  }) as Record<string, unknown>;

  assert.equal(redacted.password, "[REDACTED]");
  assert.equal(redacted.phone, "[REDACTED]");
  assert.equal(redacted.email, "[REDACTED]");
  assert.deepEqual(redacted.nested, {
    interestData: "[REDACTED]",
    safeKey: "ok",
  });
});

test("password hashing verifies correct password and rejects wrong one", () => {
  const hash = hashPassword("StrongPass#2026");
  assert.ok(hash.startsWith("scrypt$"));
  assert.equal(verifyPassword("StrongPass#2026", hash), true);
  assert.equal(verifyPassword("WrongPass", hash), false);
});

test("editorial gate requires reviewer on high-risk categories and RBAC stays 2-role", () => {
  const missingReviewer = getPostIndexabilityIssues({
    title: "Phân tích pháp lý dự án",
    date: "2026-10-01",
    updated: "2026-10-02",
    category: "Pháp lý",
    author: "Nguyễn Văn A",
    authorUrl: "/about",
    readTime: "6 phút đọc",
    excerpt: "Tóm tắt",
    summary: "Đây là tóm tắt kết luận tối thiểu 40 ký tự để kiểm tra điều kiện duyệt SEO.",
    methodology: "Phương pháp đối chiếu hồ sơ pháp lý.",
    sources: [{ title: "Nghị định", url: "https://chinhphu.vn" }],
    indexable: true,
    cover: "/window.svg",
  });
  assert.ok(missingReviewer.some((item) => item.includes("reviewer")));

  const valid = isPostIndexable({
    title: "Phân tích pháp lý dự án",
    date: "2026-10-01",
    updated: "2026-10-02",
    category: "Pháp lý",
    author: "Nguyễn Văn A",
    authorUrl: "/about",
    reviewer: "Luật sư B",
    readTime: "6 phút đọc",
    excerpt: "Tóm tắt",
    summary: "Đây là tóm tắt kết luận tối thiểu 40 ký tự để kiểm tra điều kiện duyệt SEO.",
    methodology: "Phương pháp đối chiếu hồ sơ pháp lý.",
    sources: [{ title: "Nghị định", url: "https://chinhphu.vn" }],
    indexable: true,
    cover: "/window.svg",
  });
  assert.equal(valid, true);

  assert.equal(hasAdminPermission("ADMIN", "content:publish"), true);
  assert.equal(hasAdminPermission("EDITOR", "content:publish"), false);
  assert.equal(hasAdminPermission("EDITOR", "content:write"), true);
});
