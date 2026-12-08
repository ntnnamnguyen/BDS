import { BadRequestException, ConflictException } from '@nestjs/common';
import { jest } from '@jest/globals';
import { PublicationStatus } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../database/prisma.service.js';
import { ProjectPublicationAction } from './project-publication-policy.js';
import { ProjectsService } from './projects.service.js';

function createTransaction(current: Record<string, unknown>) {
  return {
    project: {
      findUnique: jest
        .fn<(...args: unknown[]) => Promise<Record<string, unknown>>>()
        .mockResolvedValue(current),
      updateMany: jest
        .fn<(...args: unknown[]) => Promise<{ count: number }>>()
        .mockResolvedValue({ count: 1 }),
      findUniqueOrThrow: jest
        .fn<(...args: unknown[]) => Promise<Record<string, unknown>>>()
        .mockResolvedValue({
          ...current,
          contentVersion: 2,
          page: { blocks: [], version: 2 },
        }),
    },
    projectPage: {
      updateMany: jest
        .fn<(...args: unknown[]) => Promise<{ count: number }>>()
        .mockResolvedValue({ count: 1 }),
      create: jest
        .fn<(...args: unknown[]) => Promise<{ id: string }>>()
        .mockResolvedValue({ id: 'page-id' }),
    },
  };
}

function createService(transaction: ReturnType<typeof createTransaction>) {
  const run = async (
    callback: (value: typeof transaction) => Promise<unknown>,
  ) => callback(transaction);
  const prisma = { $transaction: jest.fn(run) } as unknown as PrismaService;
  return new ProjectsService(prisma);
}

const baseInput = {
  expectedProjectVersion: 1,
  expectedPageVersion: 1,
  blocks: [],
  requestedPublicationAction: ProjectPublicationAction.NONE,
};

describe('ProjectsService.updateEditor', () => {
  it('rejects a stale project version before any write', async () => {
    const transaction = createTransaction({
      id: 'project-id',
      contentVersion: 2,
      publicationStatus: PublicationStatus.DRAFT,
      publishedAt: null,
      page: { blocks: [], version: 1 },
    });
    const service = createService(transaction);

    await expect(
      service.updateEditor('project-id', baseInput),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(transaction.project.updateMany).not.toHaveBeenCalled();
    expect(transaction.projectPage.updateMany).not.toHaveBeenCalled();
  });

  it('rejects a stale page version before any write', async () => {
    const transaction = createTransaction({
      id: 'project-id',
      contentVersion: 1,
      publicationStatus: PublicationStatus.DRAFT,
      publishedAt: null,
      page: { blocks: [], version: 2 },
    });
    const service = createService(transaction);

    await expect(
      service.updateEditor('project-id', baseInput),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(transaction.project.updateMany).not.toHaveBeenCalled();
    expect(transaction.projectPage.updateMany).not.toHaveBeenCalled();
  });

  it('clears nullable metadata and creates a missing legacy page atomically', async () => {
    const transaction = createTransaction({
      id: 'project-id',
      contentVersion: 1,
      publicationStatus: PublicationStatus.DRAFT,
      publishedAt: null,
      page: null,
    });
    const service = createService(transaction);

    await service.updateEditor('project-id', {
      ...baseInput,
      metadata: { description: null, thumbnailUrl: null, seoTitle: null },
    });

    expect(transaction.project.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'project-id', contentVersion: 1 },
        // Jest's asymmetric matcher is intentionally untyped here.
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        data: expect.objectContaining({
          description: null,
          thumbnailUrl: null,
          seoTitle: null,
          contentVersion: { increment: 1 },
        }),
      }),
    );
    expect(transaction.projectPage.create).toHaveBeenCalledWith({
      data: {
        projectId: 'project-id',
        blocks: [],
        version: 2,
      },
    });
  });

  it('does not write any candidate state when publish completeness fails', async () => {
    const transaction = createTransaction({
      id: 'project-id',
      name: 'Draft',
      slug: 'draft',
      contentVersion: 1,
      publicationStatus: PublicationStatus.DRAFT,
      publishedAt: null,
      page: { blocks: [], version: 1 },
    });
    const service = createService(transaction);

    await expect(
      service.updateEditor('project-id', {
        ...baseInput,
        requestedPublicationAction: ProjectPublicationAction.PUBLISH,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(transaction.project.updateMany).not.toHaveBeenCalled();
    expect(transaction.projectPage.updateMany).not.toHaveBeenCalled();
  });
});
