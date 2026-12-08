import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PublicationStatus } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { PaginatedResponse } from '../../common/dto/pagination-query.dto.js';
import { CreateProjectDto } from './dto/create-project.dto.js';
import {
  AdminProjectsQueryDto,
  ProjectsQueryDto,
} from './dto/projects-query.dto.js';
import { UpdateProjectDto } from './dto/update-project.dto.js';
import { UpdateProjectPageDto } from './dto/update-project-page.dto.js';
import {
  EditorProjectMetadataDto,
  UpdateProjectEditorDto,
} from './dto/update-project-editor.dto.js';
import {
  getProjectCompletenessIssues,
  type ProjectCompletenessInput,
} from './project-completeness.js';
import {
  ProjectPublicationAction,
  resolvePublicationTransition,
} from './project-publication-policy.js';

const projectSummarySelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  thumbnailUrl: true,
  publicationStatus: true,
  contentVersion: true,
  salesStatus: true,
  location: true,
  priceRange: true,
  legalStatus: true,
  legalSourceUrl: true,
  legalCheckedAt: true,
  priceAsOf: true,
  expectedYield: true,
  yieldAssumptions: true,
  analystName: true,
  reviewerName: true,
  commercialDisclosure: true,
  imageRightsConfirmed: true,
  features: true,
  analysis: true,
  featured: true,
  sortOrder: true,
  seoTitle: true,
  seoDescription: true,
  publishedAt: true,
  updatedAt: true,
} satisfies Prisma.ProjectSelect;

const publicProjectDetailSelect = {
  ...projectSummarySelect,
  page: {
    select: {
      blocks: true,
      version: true,
    },
  },
} satisfies Prisma.ProjectSelect;

const projectDetailInclude = {
  page: {
    select: {
      blocks: true,
      version: true,
    },
  },
} satisfies Prisma.ProjectInclude;

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async findPublished(query: ProjectsQueryDto) {
    const where: Prisma.ProjectWhereInput = {
      publicationStatus: PublicationStatus.PUBLISHED,
      featured: query.featured,
      salesStatus: query.salesStatus,
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { location: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const skip = (query.page - 1) * query.limit;
    const [data, total] = await this.prisma.$transaction([
      this.prisma.project.findMany({
        where,
        select: projectSummarySelect,
        orderBy: [
          { featured: 'desc' },
          { sortOrder: 'asc' },
          { updatedAt: 'desc' },
        ],
        skip,
        take: query.limit,
      }),
      this.prisma.project.count({ where }),
    ]);

    return this.paginate(data, total, query.page, query.limit);
  }

  async findPublishedBySlug(slug: string) {
    const project = await this.prisma.project.findFirst({
      where: {
        slug,
        publicationStatus: PublicationStatus.PUBLISHED,
      },
      select: publicProjectDetailSelect,
    });

    if (!project) {
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    return project;
  }

  async findAllAdmin(query: AdminProjectsQueryDto) {
    const where: Prisma.ProjectWhereInput = {
      publicationStatus: query.publicationStatus,
      featured: query.featured,
      salesStatus: query.salesStatus,
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { slug: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const skip = (query.page - 1) * query.limit;
    const [data, total] = await this.prisma.$transaction([
      this.prisma.project.findMany({
        where,
        include: projectDetailInclude,
        orderBy: [{ updatedAt: 'desc' }],
        skip,
        take: query.limit,
      }),
      this.prisma.project.count({ where }),
    ]);

    return this.paginate(data, total, query.page, query.limit);
  }

  async findAdminById(id: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: projectDetailInclude,
    });

    if (!project) {
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    return project;
  }

  async create(dto: CreateProjectDto) {
    const slug = dto.slug ?? this.slugify(dto.name);

    if (!slug) {
      throw new BadRequestException('Project name cannot produce a valid slug');
    }

    try {
      return await this.prisma.project.create({
        data: {
          name: dto.name,
          slug,
          description: dto.description,
          thumbnailUrl: dto.thumbnailUrl,
          location: dto.location,
          priceRange: dto.priceRange,
          salesStatus: dto.salesStatus,
          legalStatus: dto.legalStatus,
          legalSourceUrl: dto.legalSourceUrl,
          legalCheckedAt: dto.legalCheckedAt,
          priceAsOf: dto.priceAsOf,
          expectedYield: dto.expectedYield,
          yieldAssumptions: dto.yieldAssumptions,
          analystName: dto.analystName,
          reviewerName: dto.reviewerName,
          commercialDisclosure: dto.commercialDisclosure,
          imageRightsConfirmed: dto.imageRightsConfirmed,
          features: dto.features ?? [],
          analysis: dto.analysis as Prisma.InputJsonValue | undefined,
          featured: dto.featured,
          sortOrder: dto.sortOrder,
          seoTitle: dto.seoTitle,
          seoDescription: dto.seoDescription,
          publicationStatus: PublicationStatus.DRAFT,
          page: { create: { blocks: [] } },
        },
        include: projectDetailInclude,
      });
    } catch (error: unknown) {
      this.rethrowKnownError(error);
    }
  }

  async update(id: string, dto: UpdateProjectDto) {
    try {
      return await this.prisma.project.update({
        where: { id },
        data: {
          ...dto,
          analysis: dto.analysis as Prisma.InputJsonValue | undefined,
          contentVersion: { increment: 1 },
        },
        include: projectDetailInclude,
      });
    } catch (error: unknown) {
      this.rethrowKnownError(error);
    }
  }

  async updatePage(id: string, dto: UpdateProjectPageDto) {
    const result = await this.prisma.projectPage.updateMany({
      where: { projectId: id, version: dto.expectedVersion },
      data: {
        blocks: dto.blocks as Prisma.InputJsonValue,
        version: { increment: 1 },
      },
    });

    if (result.count === 0) {
      const page = await this.prisma.projectPage.findUnique({
        where: { projectId: id },
        select: { id: true },
      });

      if (!page) {
        throw new NotFoundException('Project page not found');
      }

      throw new ConflictException(
        'Project page has changed; reload it before saving',
      );
    }

    return this.prisma.projectPage.findUniqueOrThrow({
      where: { projectId: id },
      select: { blocks: true, version: true },
    });
  }

  async updateEditor(id: string, dto: UpdateProjectEditorDto) {
    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const current = await transaction.project.findUnique({
            where: { id },
            include: projectDetailInclude,
          });

          if (!current) {
            throw new NotFoundException({
              code: 'PROJECT_NOT_FOUND',
              message: 'Project not found.',
            });
          }

          const currentPageVersion = current.page?.version ?? 1;
          if (
            current.contentVersion !== dto.expectedProjectVersion ||
            currentPageVersion !== dto.expectedPageVersion
          ) {
            throw this.projectVersionConflict(
              current.contentVersion,
              currentPageVersion,
            );
          }

          const metadata = this.normalizeEditorMetadata(dto.metadata);
          const candidate = { ...current, ...metadata };
          const transition = resolvePublicationTransition(
            current.publicationStatus,
            current.publishedAt,
            dto.requestedPublicationAction,
          );

          if (
            dto.requestedPublicationAction === ProjectPublicationAction.PUBLISH
          ) {
            const issues = getProjectCompletenessIssues(
              candidate as unknown as ProjectCompletenessInput,
            );
            if (issues.length > 0) {
              throw new BadRequestException({
                code: 'PROJECT_INCOMPLETE',
                message: 'Project does not satisfy the publish quality gate.',
                issues,
              });
            }
          }

          const projectUpdate = await transaction.project.updateMany({
            where: {
              id,
              contentVersion: dto.expectedProjectVersion,
            },
            data: {
              ...metadata,
              ...transition,
              contentVersion: { increment: 1 },
            },
          });

          if (projectUpdate.count !== 1) {
            const latest = await transaction.project.findUnique({
              where: { id },
              select: {
                contentVersion: true,
                page: { select: { version: true } },
              },
            });
            throw this.projectVersionConflict(
              latest?.contentVersion ?? dto.expectedProjectVersion,
              latest?.page?.version ?? dto.expectedPageVersion,
            );
          }

          if (current.page) {
            const pageUpdate = await transaction.projectPage.updateMany({
              where: {
                projectId: id,
                version: dto.expectedPageVersion,
              },
              data: {
                blocks: dto.blocks as Prisma.InputJsonValue,
                version: { increment: 1 },
              },
            });
            if (pageUpdate.count !== 1) {
              throw this.projectVersionConflict(
                dto.expectedProjectVersion,
                dto.expectedPageVersion,
              );
            }
          } else {
            await transaction.projectPage.create({
              data: {
                projectId: id,
                blocks: dto.blocks as Prisma.InputJsonValue,
                version: dto.expectedPageVersion + 1,
              },
            });
          }

          return transaction.project.findUniqueOrThrow({
            where: { id },
            include: projectDetailInclude,
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error: unknown) {
      this.rethrowKnownError(error);
    }
  }

  async publish(id: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      select: {
        publicationStatus: true,
        name: true,
        slug: true,
        description: true,
        location: true,
        priceRange: true,
        priceAsOf: true,
        legalStatus: true,
        legalSourceUrl: true,
        legalCheckedAt: true,
        expectedYield: true,
        yieldAssumptions: true,
        thumbnailUrl: true,
        imageRightsConfirmed: true,
        analysis: true,
        analystName: true,
        reviewerName: true,
        commercialDisclosure: true,
      },
    });

    if (!project) {
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const issues = getProjectCompletenessIssues(project);
    if (issues.length > 0) {
      throw new BadRequestException({
        code: 'PROJECT_INCOMPLETE',
        message: 'Project does not satisfy the publish quality gate.',
        issues,
      });
    }

    resolvePublicationTransition(
      project.publicationStatus,
      null,
      ProjectPublicationAction.PUBLISH,
    );
    return this.transitionPublication(id, ProjectPublicationAction.PUBLISH);
  }

  async archive(id: string) {
    return this.transitionPublication(id, ProjectPublicationAction.ARCHIVE);
  }

  async restoreDraft(id: string) {
    return this.transitionPublication(
      id,
      ProjectPublicationAction.RESTORE_DRAFT,
    );
  }

  async removeDraft(id: string): Promise<void> {
    const result = await this.prisma.project.deleteMany({
      where: { id, publicationStatus: PublicationStatus.DRAFT },
    });

    if (result.count === 1) return;

    const project = await this.prisma.project.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!project) {
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    throw new ConflictException({
      code: 'PROJECT_DELETE_REQUIRES_DRAFT',
      message:
        'Only draft projects can be permanently deleted; archive published projects.',
    });
  }

  private async transitionPublication(
    id: string,
    action: ProjectPublicationAction,
  ) {
    const current = await this.prisma.project.findUnique({
      where: { id },
      select: {
        publicationStatus: true,
        publishedAt: true,
        contentVersion: true,
      },
    });
    if (!current) {
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const transition = resolvePublicationTransition(
      current.publicationStatus,
      current.publishedAt,
      action,
    );
    return this.prisma.project.update({
      where: { id },
      data: {
        ...transition,
        contentVersion: { increment: 1 },
      },
      include: projectDetailInclude,
    });
  }

  private normalizeEditorMetadata(
    metadata: EditorProjectMetadataDto | undefined,
  ): Prisma.ProjectUpdateManyMutationInput {
    if (!metadata) return {};

    const data = {
      ...metadata,
    } as unknown as Prisma.ProjectUpdateManyMutationInput;
    const nullableTextFields = [
      'description',
      'thumbnailUrl',
      'location',
      'priceRange',
      'legalStatus',
      'legalSourceUrl',
      'expectedYield',
      'yieldAssumptions',
      'analystName',
      'reviewerName',
      'commercialDisclosure',
      'seoTitle',
      'seoDescription',
    ] as const;

    for (const field of nullableTextFields) {
      const value = metadata[field];
      if (typeof value === 'string') {
        data[field] = value.trim() || null;
      }
    }

    if (metadata.name !== undefined) data.name = metadata.name.trim();
    if (metadata.slug !== undefined) data.slug = metadata.slug.trim();
    if (Object.prototype.hasOwnProperty.call(metadata, 'analysis')) {
      data.analysis =
        metadata.analysis === null
          ? Prisma.DbNull
          : (metadata.analysis as unknown as Prisma.InputJsonValue);
    } else {
      delete data.analysis;
    }

    return data;
  }

  private projectVersionConflict(
    projectVersion: number,
    pageVersion: number,
  ): ConflictException {
    return new ConflictException({
      code: 'PROJECT_VERSION_CONFLICT',
      message: 'Project has changed; reload it before saving.',
      serverState: { projectVersion, pageVersion },
    });
  }

  private paginate<T>(
    data: T[],
    total: number,
    page: number,
    limit: number,
  ): PaginatedResponse<T> {
    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  private slugify(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  private rethrowKnownError(error: unknown): never {
    if (this.hasPrismaCode(error, 'P2034')) {
      throw new ConflictException({
        code: 'PROJECT_VERSION_CONFLICT',
        message: 'Concurrent project update detected; reload before saving.',
      });
    }

    if (this.hasPrismaCode(error, 'P2002')) {
      throw new ConflictException({
        code: 'PROJECT_SLUG_CONFLICT',
        message: 'Project slug already exists.',
      });
    }

    if (this.hasPrismaCode(error, 'P2025')) {
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    throw error;
  }

  private hasPrismaCode(error: unknown, code: string): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === code
    );
  }
}
