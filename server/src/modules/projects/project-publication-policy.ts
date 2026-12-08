import { BadRequestException } from '@nestjs/common';
import { PublicationStatus } from '../../generated/prisma/client.js';

export enum ProjectPublicationAction {
  NONE = 'NONE',
  PUBLISH = 'PUBLISH',
  ARCHIVE = 'ARCHIVE',
  RESTORE_DRAFT = 'RESTORE_DRAFT',
}

export interface PublicationTransition {
  publicationStatus: PublicationStatus;
  publishedAt: Date | null;
}

const allowedTransitions: Record<
  Exclude<ProjectPublicationAction, ProjectPublicationAction.NONE>,
  { from: PublicationStatus; to: PublicationStatus }
> = {
  [ProjectPublicationAction.PUBLISH]: {
    from: PublicationStatus.DRAFT,
    to: PublicationStatus.PUBLISHED,
  },
  [ProjectPublicationAction.ARCHIVE]: {
    from: PublicationStatus.PUBLISHED,
    to: PublicationStatus.ARCHIVED,
  },
  [ProjectPublicationAction.RESTORE_DRAFT]: {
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
  if (action === ProjectPublicationAction.NONE) {
    return {
      publicationStatus: currentStatus,
      publishedAt: currentPublishedAt,
    };
  }

  const transition = allowedTransitions[action];
  if (transition.from !== currentStatus) {
    throw new BadRequestException({
      code: 'PROJECT_TRANSITION_INVALID',
      message: `Cannot ${action} a project in ${currentStatus} state.`,
      currentStatus,
      requestedAction: action,
    });
  }

  return {
    publicationStatus: transition.to,
    publishedAt: action === ProjectPublicationAction.PUBLISH ? now : null,
  };
}
