import "server-only";

import type {
  CreateProjectInput,
  ProjectDetail,
  UpdateProjectEditorInput,
  UpdateProjectMetadataInput,
  UpdateProjectPageInput,
} from "@/features/projects/schemas";
import { PublicationStatus, MediaEntityType, type Prisma } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";
import { slugifyVietnamese } from "@/lib/format";
import { hasAdminPermission, type AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { deleteDraftEntity } from "@/server/db/draft-delete";
import { getPrisma } from "@/server/db/prisma";
import {
  cleanupEntityMediaLinks,
  runSafeUsageSync,
  syncProjectMediaUsageLinks,
} from "@/server/media/media-links.service";
import {
  resolvePublicationTransition,
  type ProjectPublicationAction,
} from "@/server/projects/publication-policy";
import { resolvePublicationAuditAction } from "@/server/publication-transition";
import { requireProjectDetailRow } from "./projects.queries";
import {
  assertProjectCompletenessForPublish,
  buildCandidateSummaryForCompleteness,
  normalizeEditorMetadata,
  projectDetailInclude,
  projectVersionConflict,
  rethrowKnownProjectError,
  serializeProjectDetail,
} from "./projects.serialization";

type PrismaClientInstance = ReturnType<typeof getPrisma>;

/**
 * Persists page blocks first and project metadata second with optimistic concurrency checks
 * and compensating page rollback. Interactive `prisma.$transaction(async ...)` is intentionally
 * avoided because Cloudflare D1 + Prisma 7 rejects interactive transactions at runtime.
 */
async function persistProjectEditorAtomically(input: {
  prisma: PrismaClientInstance;
  id: string;
  currentPage: { blocks: Prisma.JsonValue; version: number } | null;
  expectedProjectVersion: number;
  expectedPageVersion: number;
  blocks: UpdateProjectEditorInput["blocks"];
  metadata: Prisma.ProjectUpdateManyMutationInput;
  transition: { publicationStatus: PublicationStatus; publishedAt: Date | null };
}): Promise<void> {
  const {
    prisma,
    id,
    currentPage,
    expectedProjectVersion,
    expectedPageVersion,
    blocks,
    metadata,
    transition,
  } = input;

  let pageMutated = false;

  try {
    if (currentPage) {
      const pageUpdate = await prisma.projectPage.updateMany({
        where: { projectId: id, version: expectedPageVersion },
        data: {
          blocks: blocks as unknown as Prisma.InputJsonValue,
          version: { increment: 1 },
        },
      });
      if (pageUpdate.count !== 1) {
        const latest = await prisma.project.findUnique({
          where: { id },
          select: {
            contentVersion: true,
            page: { select: { version: true } },
          },
        });
        throw projectVersionConflict(
          latest?.contentVersion ?? expectedProjectVersion,
          latest?.page?.version ?? expectedPageVersion,
        );
      }
    } else {
      await prisma.projectPage.create({
        data: {
          projectId: id,
          blocks: blocks as unknown as Prisma.InputJsonValue,
          version: expectedPageVersion + 1,
        },
      });
    }
    pageMutated = true;

    const projectUpdate = await prisma.project.updateMany({
      where: { id, contentVersion: expectedProjectVersion },
      data: {
        ...metadata,
        ...transition,
        contentVersion: { increment: 1 },
      },
    });

    if (projectUpdate.count !== 1) {
      const latest = await prisma.project.findUnique({
        where: { id },
        select: {
          contentVersion: true,
          page: { select: { version: true } },
        },
      });
      throw projectVersionConflict(
        latest?.contentVersion ?? expectedProjectVersion,
        latest?.page?.version ?? expectedPageVersion,
      );
    }
  } catch (error) {
    if (pageMutated) {
      if (currentPage) {
        await prisma.projectPage
          .updateMany({
            where: { projectId: id, version: expectedPageVersion + 1 },
            data: {
              blocks: currentPage.blocks as Prisma.InputJsonValue,
              version: currentPage.version,
            },
          })
          .catch((rollbackError: unknown) => {
            console.error(
              `Failed to rollback projectPage for project ${id}:`,
              rollbackError,
            );
          });
      } else {
        await prisma.projectPage
          .deleteMany({
            where: { projectId: id, version: expectedPageVersion + 1 },
          })
          .catch((rollbackError: unknown) => {
            console.error(
              `Failed to rollback created projectPage for project ${id}:`,
              rollbackError,
            );
          });
      }
    }
    throw error;
  }
}

export async function createProject(
  input: CreateProjectInput,
  actor?: AdminActorProfile,
): Promise<ProjectDetail> {
  const prisma = getPrisma();
  const slug = slugifyVietnamese(input.name);
  if (!slug) {
    throw new ApiError("Tên dự án không thể tạo slug hợp lệ.", {
      status: 400,
      code: "PROJECT_SLUG_INVALID",
    });
  }

  try {
    const created = await prisma.project.create({
      data: {
        name: input.name.trim(),
        slug,
        publicationStatus: PublicationStatus.DRAFT,
        page: { create: { blocks: [] } },
      },
      include: projectDetailInclude,
    });

    await recordAudit({
      actor,
      action: "PROJECT_CREATED",
      entityType: "project",
      entityId: created.id,
      afterState: {
        slug: created.slug,
        publicationStatus: created.publicationStatus,
        contentVersion: created.contentVersion,
      },
    });

    return serializeProjectDetail(created);
  } catch (error: unknown) {
    rethrowKnownProjectError(error);
  }
}

/** @deprecated Prefer `updateProjectEditor` for atomic metadata + block updates. */
export async function updateProjectMetadata(
  id: string,
  input: UpdateProjectMetadataInput,
  actor?: AdminActorProfile,
): Promise<ProjectDetail> {
  const prisma = getPrisma();
  try {
    const data = normalizeEditorMetadata(input);
    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...data,
        contentVersion: { increment: 1 },
      },
      include: projectDetailInclude,
    });

    await runSafeUsageSync("project.updateProjectMetadata", () =>
      syncProjectMediaUsageLinks(prisma, id),
    );

    await recordAudit({
      actor,
      action: "PROJECT_UPDATED",
      entityType: "project",
      entityId: id,
      afterState: {
        slug: updated.slug,
        contentVersion: updated.contentVersion,
      },
    });

    return serializeProjectDetail(updated);
  } catch (error: unknown) {
    rethrowKnownProjectError(error);
  }
}

/** @deprecated Prefer `updateProjectEditor` for atomic metadata + block updates. */
export async function updateProjectPage(
  id: string,
  input: UpdateProjectPageInput,
) {
  const prisma = getPrisma();
  const result = await prisma.projectPage.updateMany({
    where: { projectId: id, version: input.expectedVersion },
    data: {
      blocks: input.blocks as unknown as Prisma.InputJsonValue,
      version: { increment: 1 },
    },
  });

  if (result.count === 0) {
    const page = await prisma.projectPage.findUnique({
      where: { projectId: id },
      select: { id: true },
    });

    if (!page) {
      throw new ApiError("Không tìm thấy trang nội dung của dự án.", {
        status: 404,
        code: "PROJECT_PAGE_NOT_FOUND",
      });
    }

    throw new ApiError(
      "Nội dung trang đã được cập nhật từ phiên khác; vui lòng tải lại trước khi lưu.",
      { status: 409, code: "PROJECT_VERSION_CONFLICT" },
    );
  }

  const updated = await prisma.projectPage.findUniqueOrThrow({
    where: { projectId: id },
    select: { blocks: true, version: true },
  });

  await runSafeUsageSync("project.updateProjectPage", () =>
    syncProjectMediaUsageLinks(prisma, id),
  );

  return {
    blocks: Array.isArray(updated.blocks) ? updated.blocks : [],
    version: updated.version,
  };
}

export async function updateProjectEditor(
  id: string,
  input: UpdateProjectEditorInput,
  actor?: AdminActorProfile,
): Promise<ProjectDetail> {
  const prisma = getPrisma();
  try {
    const current = await requireProjectDetailRow(prisma, id);
    const currentPageVersion = current.page?.version ?? 1;
    if (
      current.contentVersion !== input.expectedProjectVersion ||
      currentPageVersion !== input.expectedPageVersion
    ) {
      throw projectVersionConflict(current.contentVersion, currentPageVersion);
    }

    if (
      actor &&
      current.publicationStatus === PublicationStatus.PUBLISHED &&
      !hasAdminPermission(actor.role, "projects:publish")
    ) {
      throw new ApiError(
        "Chỉ ADMIN mới có quyền chỉnh sửa trực tiếp hồ sơ dự án đã xuất bản.",
        { status: 403, code: "ADMIN_PERMISSION_REQUIRED" },
      );
    }

    const metadata = normalizeEditorMetadata(input.metadata);
    const transition = resolvePublicationTransition(
      current.publicationStatus,
      current.publishedAt,
      input.requestedPublicationAction,
    );

    if (transition.publicationStatus === PublicationStatus.PUBLISHED) {
      const candidateSummary = buildCandidateSummaryForCompleteness(
        current,
        input.metadata,
        metadata,
        transition,
      );
      assertProjectCompletenessForPublish(candidateSummary);
    }

    await persistProjectEditorAtomically({
      prisma,
      id,
      currentPage: current.page,
      expectedProjectVersion: input.expectedProjectVersion,
      expectedPageVersion: input.expectedPageVersion,
      blocks: input.blocks,
      metadata,
      transition,
    });

    const updated = await requireProjectDetailRow(prisma, id);

    await runSafeUsageSync("project.updateProjectEditor", () =>
      syncProjectMediaUsageLinks(prisma, id),
    );

    await recordAudit({
      actor,
      action: resolvePublicationAuditAction(
        "PROJECT",
        input.requestedPublicationAction,
        "PROJECT_EDITOR_SAVED",
      ),
      entityType: "project",
      entityId: id,
      beforeState: {
        publicationStatus: current.publicationStatus,
        contentVersion: current.contentVersion,
      },
      afterState: {
        publicationStatus: updated.publicationStatus,
        contentVersion: updated.contentVersion,
      },
    });

    return serializeProjectDetail(updated);
  } catch (error: unknown) {
    rethrowKnownProjectError(error);
  }
}

async function transitionProjectPublication(
  id: string,
  action: ProjectPublicationAction,
  actor?: AdminActorProfile,
): Promise<ProjectDetail> {
  const prisma = getPrisma();
  const current = await requireProjectDetailRow(prisma, id);

  const transition = resolvePublicationTransition(
    current.publicationStatus,
    current.publishedAt,
    action,
  );

  if (transition.publicationStatus === PublicationStatus.PUBLISHED) {
    const candidateSummary = buildCandidateSummaryForCompleteness(
      current,
      undefined,
      {},
      transition,
    );
    assertProjectCompletenessForPublish(candidateSummary);
  }

  const updated = await prisma.project.update({
    where: { id },
    data: {
      ...transition,
      contentVersion: { increment: 1 },
    },
    include: projectDetailInclude,
  });

  await recordAudit({
    actor,
    action: resolvePublicationAuditAction("PROJECT", action, "PROJECT_UPDATED"),
    entityType: "project",
    entityId: id,
    beforeState: { publicationStatus: current.publicationStatus },
    afterState: { publicationStatus: updated.publicationStatus },
  });

  return serializeProjectDetail(updated);
}

/** @deprecated Prefer `updateProjectEditor` with `requestedPublicationAction: "PUBLISH"`. */
export async function publishProject(
  id: string,
  actor?: AdminActorProfile,
): Promise<ProjectDetail> {
  return transitionProjectPublication(id, "PUBLISH", actor);
}

/** @deprecated Prefer `updateProjectEditor` with `requestedPublicationAction: "ARCHIVE"`. */
export async function archiveProject(
  id: string,
  actor?: AdminActorProfile,
): Promise<void> {
  await transitionProjectPublication(id, "ARCHIVE", actor);
}

export async function removeDraftProject(
  id: string,
  actor?: AdminActorProfile,
): Promise<void> {
  const prisma = getPrisma();
  const quoteSnapshotCount = await prisma.projectQuoteSnapshot.count({
    where: { projectId: id },
  });
  if (quoteSnapshotCount > 0) {
    throw new ApiError(
      `Dự án nháp đang có ${quoteSnapshotCount} phiếu tính giá (/q/[code]). Vui lòng thu hồi và xóa phiếu tính giá trước khi xóa dự án.`,
      { status: 409, code: "PROJECT_DRAFT_HAS_QUOTES" },
    );
  }

  await deleteDraftEntity({
    id,
    actor,
    entityType: "project",
    auditAction: "PROJECT_DRAFT_DELETED",
    notFoundError: {
      message: "Không tìm thấy dự án.",
      code: "PROJECT_NOT_FOUND",
    },
    requiresDraftError: {
      message:
        "Chỉ có thể xóa vĩnh viễn dự án ở trạng thái bản nháp; hãy lưu trữ dự án đã xuất bản.",
      code: "PROJECT_DELETE_REQUIRES_DRAFT",
    },
    deleteDraft: () =>
      prisma.project.deleteMany({
        where: { id, publicationStatus: PublicationStatus.DRAFT },
      }),
    findExists: () =>
      prisma.project.findUnique({ where: { id }, select: { id: true } }),
  });

  await runSafeUsageSync("project.removeDraftProject", () =>
    cleanupEntityMediaLinks(prisma, MediaEntityType.PROJECT, id),
  );
}
