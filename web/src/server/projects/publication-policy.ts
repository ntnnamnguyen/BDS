import { PublicationStatus } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";

export const PROJECT_PUBLICATION_ACTIONS = [
  "NONE",
  "PUBLISH",
  "ARCHIVE",
  "RESTORE_DRAFT",
] as const;

export type ProjectPublicationAction =
  (typeof PROJECT_PUBLICATION_ACTIONS)[number];

export interface PublicationTransition {
  publicationStatus: PublicationStatus;
  publishedAt: Date | null;
}

const allowedTransitions: Record<
  Exclude<ProjectPublicationAction, "NONE">,
  { from: PublicationStatus; to: PublicationStatus }
> = {
  PUBLISH: {
    from: PublicationStatus.DRAFT,
    to: PublicationStatus.PUBLISHED,
  },
  ARCHIVE: {
    from: PublicationStatus.PUBLISHED,
    to: PublicationStatus.ARCHIVED,
  },
  RESTORE_DRAFT: {
    from: PublicationStatus.ARCHIVED,
    to: PublicationStatus.DRAFT,
  },
};

export function resolvePublicationTransition(
  currentStatus: PublicationStatus,
  currentPublishedAt: Date | null,
  action: ProjectPublicationAction,
  now = new Date(),
): PublicationTransition {
  if (action === "NONE") {
    return {
      publicationStatus: currentStatus,
      publishedAt: currentPublishedAt,
    };
  }

  const transition = allowedTransitions[action];
  if (transition.from !== currentStatus) {
    throw new ApiError(
      `Không thể chuyển trạng thái dự án từ ${currentStatus} bằng thao tác ${action}.`,
      {
        status: 400,
        code: "PROJECT_TRANSITION_INVALID",
        details: { currentStatus, requestedAction: action },
      },
    );
  }

  return {
    publicationStatus: transition.to,
    publishedAt: action === "PUBLISH" ? now : null,
  };
}
