import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { SalesStatus } from '../../../generated/prisma/client.js';
import { ProjectPublicationAction } from '../project-publication-policy.js';
import { ProjectAnalysisDto } from './project-analysis.dto.js';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const trimNullableString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

export class EditorProjectMetadataDto {
  @ApiPropertyOptional()
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name?: string;

  @ApiPropertyOptional()
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(180)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  slug?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(5_000)
  description?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2_000)
  thumbnailUrl?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  location?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  priceRange?: string | null;

  @ApiPropertyOptional({ enum: SalesStatus })
  @IsOptional()
  @IsEnum(SalesStatus)
  salesStatus?: SalesStatus;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  legalStatus?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Transform(trimNullableString)
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2_000)
  legalSourceUrl?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Transform(trimNullableString)
  @IsOptional()
  @IsDateString()
  legalCheckedAt?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Transform(trimNullableString)
  @IsOptional()
  @IsDateString()
  priceAsOf?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  expectedYield?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2_000)
  yieldAssumptions?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  analystName?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  reviewerName?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2_000)
  commercialDisclosure?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  imageRightsConfirmed?: boolean;

  @ApiPropertyOptional({ type: ProjectAnalysisDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => ProjectAnalysisDto)
  analysis?: ProjectAnalysisDto | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  seoTitle?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(320)
  seoDescription?: string | null;
}

export class UpdateProjectEditorDto {
  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  expectedProjectVersion!: number;

  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  expectedPageVersion!: number;

  @ApiProperty({ type: 'array', items: { type: 'object' } })
  @IsArray()
  @ArrayMaxSize(100)
  @IsObject({ each: true })
  blocks!: Record<string, unknown>[];

  @ApiPropertyOptional({ type: EditorProjectMetadataDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => EditorProjectMetadataDto)
  metadata?: EditorProjectMetadataDto;

  @ApiProperty({ enum: ProjectPublicationAction })
  @IsEnum(ProjectPublicationAction)
  requestedPublicationAction!: ProjectPublicationAction;
}
