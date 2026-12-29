import { PublicationStatus } from "@/generated/prisma/client";
import {
  applyPublicationTransition,
  PUBLICATION_ACTIONS,
  type PublicationAction,
  type PublicationTransitionResult,
  type PublicationTransitionRules,
} from "@/server/publication-transition";

export const ARTICLE_PUBLICATION_ACTIONS = PUBLICATION_ACTIONS;

export type ArticlePublicationAction = PublicationAction;

export type ArticlePublicationTransition = PublicationTransitionResult;

const ARTICLE_TRANSITION_RULES: PublicationTransitionRules = {
  PUBLISH: {
    allowedFrom: [
      PublicationStatus.DRAFT,
      PublicationStatus.PUBLISHED,
      PublicationStatus.ARCHIVED,
    ],
    nextStatus: PublicationStatus.PUBLISHED,
    resolvePublishedAt: (currentPublishedAt, now) => currentPublishedAt ?? now,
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

const ARTICLE_INVALID_MESSAGES: Record<
  Exclude<ArticlePublicationAction, "NONE">,
  string
> = {
  PUBLISH: "Không thể xuất bản bài viết từ trạng thái hiện tại.",
  ARCHIVE: "Chỉ có thể lưu trữ bài viết đang xuất bản.",
  RESTORE_DRAFT:
    "Chỉ có thể chuyển về bản nháp từ bài viết đang xuất bản hoặc đã lưu trữ.",
};

/**
 * Validates and computes the next publication state for an article lifecycle action.
 */
export function resolveArticlePublicationTransition(
  currentStatus: PublicationStatus,
  currentPublishedAt: Date | null,
  action: ArticlePublicationAction,
  now = new Date(),
): ArticlePublicationTransition {
  return applyPublicationTransition({
    currentStatus,
    currentPublishedAt,
    action,
    rules: ARTICLE_TRANSITION_RULES,
    errorCode: "ARTICLE_TRANSITION_INVALID",
    formatInvalidMessage: (_status, requestedAction) =>
      ARTICLE_INVALID_MESSAGES[requestedAction],
    now,
  });
}
