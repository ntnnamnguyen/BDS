import { PublicationStatus } from "@/generated/prisma/client";
import {
  applyPublicationTransition,
  PUBLICATION_ACTIONS,
  type PublicationAction,
  type PublicationTransitionResult,
  type PublicationTransitionRules,
} from "@/server/publication-transition";

export const PROJECT_PUBLICATION_ACTIONS = PUBLICATION_ACTIONS;

export type ProjectPublicationAction = PublicationAction;

export type PublicationTransition = PublicationTransitionResult;

const PROJECT_TRANSITION_RULES: PublicationTransitionRules = {
  PUBLISH: {
    allowedFrom: [PublicationStatus.DRAFT],
    nextStatus: PublicationStatus.PUBLISHED,
    resolvePublishedAt: (_currentPublishedAt, now) => now,
  },
  ARCHIVE: {
    allowedFrom: [PublicationStatus.PUBLISHED],
    nextStatus: PublicationStatus.ARCHIVED,
    resolvePublishedAt: () => null,
  },
  RESTORE_DRAFT: {
    allowedFrom: [PublicationStatus.PUBLISHED, PublicationStatus.ARCHIVED],
    nextStatus: PublicationStatus.DRAFT,
    resolvePublishedAt: () => null,
  },
};

/**
 * Validates and computes the next publication state for a project lifecycle action.
 */
export function resolvePublicationTransition(
  currentStatus: PublicationStatus,
  currentPublishedAt: Date | null,
  action: ProjectPublicationAction,
  now = new Date(),
): PublicationTransition {
  return applyPublicationTransition({
    currentStatus,
    currentPublishedAt,
    action,
    rules: PROJECT_TRANSITION_RULES,
    errorCode: "PROJECT_TRANSITION_INVALID",
    formatInvalidMessage: (status, requestedAction) =>
      `Không thể chuyển trạng thái dự án từ ${status} bằng thao tác ${requestedAction}.`,
    now,
  });
}
