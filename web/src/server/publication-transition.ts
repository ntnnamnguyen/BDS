import { PublicationStatus } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";

export const PUBLICATION_ACTIONS = [
  "NONE",
  "PUBLISH",
  "ARCHIVE",
  "RESTORE_DRAFT",
] as const;

export type PublicationAction = (typeof PUBLICATION_ACTIONS)[number];

export interface PublicationTransitionRule {
  allowedFrom: readonly PublicationStatus[];
  nextStatus: PublicationStatus;
  resolvePublishedAt: (currentPublishedAt: Date | null, now: Date) => Date | null;
}

export type PublicationTransitionRules = Record<
  Exclude<PublicationAction, "NONE">,
  PublicationTransitionRule
>;

export interface PublicationTransitionResult {
  publicationStatus: PublicationStatus;
  publishedAt: Date | null;
}

/**
 * Validates and computes the next publication status & timestamp from a declarative transition table.
 */
export function applyPublicationTransition(input: {
  currentStatus: PublicationStatus;
  currentPublishedAt: Date | null;
  action: PublicationAction;
  rules: PublicationTransitionRules;
  errorCode: string;
  formatInvalidMessage: (
    currentStatus: PublicationStatus,
    action: Exclude<PublicationAction, "NONE">,
  ) => string;
  now?: Date;
}): PublicationTransitionResult {
  if (input.action === "NONE") {
    return {
      publicationStatus: input.currentStatus,
      publishedAt: input.currentPublishedAt,
    };
  }

  const rule = input.rules[input.action];
  if (!rule.allowedFrom.includes(input.currentStatus)) {
    throw new ApiError(
      input.formatInvalidMessage(input.currentStatus, input.action),
      {
        status: 400,
        code: input.errorCode,
        details: {
          currentStatus: input.currentStatus,
          requestedAction: input.action,
        },
      },
    );
  }

  return {
    publicationStatus: rule.nextStatus,
    publishedAt: rule.resolvePublishedAt(
      input.currentPublishedAt,
      input.now ?? new Date(),
    ),
  };
}

const AUDIT_ACTION_SUFFIX: Record<Exclude<PublicationAction, "NONE">, string> = {
  PUBLISH: "PUBLISHED",
  ARCHIVE: "ARCHIVED",
  RESTORE_DRAFT: "RESTORED_DRAFT",
};

/**
 * Maps a publication action to its audit action name.
 */
export function resolvePublicationAuditAction(
  entityPrefix: "PROJECT" | "ARTICLE",
  action: PublicationAction,
  fallbackAction: string,
): string {
  if (action === "NONE") return fallbackAction;
  return `${entityPrefix}_${AUDIT_ACTION_SUFFIX[action]}`;
}
