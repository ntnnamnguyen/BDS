import { BadRequestException } from '@nestjs/common';
import { PublicationStatus } from '../../generated/prisma/client.js';
import {
  ProjectPublicationAction,
  resolvePublicationTransition,
} from './project-publication-policy.js';

describe('resolvePublicationTransition', () => {
  const now = new Date('2026-11-29T12:00:00.000Z');

  it.each([
    [
      PublicationStatus.DRAFT,
      ProjectPublicationAction.PUBLISH,
      PublicationStatus.PUBLISHED,
    ],
    [
      PublicationStatus.PUBLISHED,
      ProjectPublicationAction.ARCHIVE,
      PublicationStatus.ARCHIVED,
    ],
    [
      PublicationStatus.ARCHIVED,
      ProjectPublicationAction.RESTORE_DRAFT,
      PublicationStatus.DRAFT,
    ],
  ])('allows %s with %s', (from, action, to) => {
    const result = resolvePublicationTransition(from, null, action, now);
    expect(result.publicationStatus).toBe(to);
    expect(result.publishedAt).toEqual(
      action === ProjectPublicationAction.PUBLISH ? now : null,
    );
  });

  it.each([
    [PublicationStatus.PUBLISHED, ProjectPublicationAction.PUBLISH],
    [PublicationStatus.DRAFT, ProjectPublicationAction.ARCHIVE],
    [PublicationStatus.PUBLISHED, ProjectPublicationAction.RESTORE_DRAFT],
  ])('rejects invalid transition %s with %s', (from, action) => {
    expect(() => resolvePublicationTransition(from, null, action, now)).toThrow(
      BadRequestException,
    );
  });

  it('keeps state and publication date for NONE', () => {
    const publishedAt = new Date('2026-11-01T00:00:00.000Z');
    expect(
      resolvePublicationTransition(
        PublicationStatus.PUBLISHED,
        publishedAt,
        ProjectPublicationAction.NONE,
        now,
      ),
    ).toEqual({
      publicationStatus: PublicationStatus.PUBLISHED,
      publishedAt,
    });
  });
});
