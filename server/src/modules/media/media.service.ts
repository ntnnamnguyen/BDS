import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import type { PaginatedResponse } from '../../common/dto/pagination-query.dto.js';
import { PrismaService } from '../../database/prisma.service.js';
import { MediaQueryDto } from './dto/media-query.dto.js';
import { UploadMediaDto } from './dto/upload-media.dto.js';
import {
  MEDIA_STORAGE_PORT,
  type MediaStoragePort,
} from './ports/media-storage.port.js';

export interface UploadedMediaFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/svg+xml',
  'application/pdf',
]);

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(MEDIA_STORAGE_PORT)
    private readonly storage: MediaStoragePort,
  ) {}

  async findAll(query: MediaQueryDto) {
    const where: Prisma.MediaWhereInput = {
      ...(query.folder
        ? {
            folder: {
              contains: query.folder,
              mode: 'insensitive',
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { fileName: { contains: query.search, mode: 'insensitive' } },
              { publicId: { contains: query.search, mode: 'insensitive' } },
              { folder: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;
    const [data, total] = await this.prisma.$transaction([
      this.prisma.media.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
      this.prisma.media.count({ where }),
    ]);

    return this.paginate(data, total, query.page, query.limit);
  }

  async upload(file: UploadedMediaFile | undefined, dto: UploadMediaDto) {
    if (!file || !file.buffer || file.size <= 0) {
      throw new BadRequestException('File upload is required');
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('File size must not exceed 15MB');
    }

    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        'Unsupported file type. Allowed: JPEG, PNG, WEBP, AVIF, GIF, SVG, PDF',
      );
    }

    const uploaded = await this.storage.upload({
      buffer: file.buffer,
      fileName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      folder: dto.folder,
    });

    return this.prisma.media.create({
      data: {
        publicId: uploaded.publicId,
        url: uploaded.url,
        fileName: uploaded.fileName,
        folder: uploaded.folder,
        size: uploaded.size,
      },
    });
  }

  async remove(id: string): Promise<void> {
    const media = await this.prisma.media.findUnique({
      where: { id },
    });

    if (!media) {
      throw new NotFoundException('Media item not found');
    }

    await this.storage.delete(media.publicId);
    await this.prisma.media.delete({
      where: { id },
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
}

