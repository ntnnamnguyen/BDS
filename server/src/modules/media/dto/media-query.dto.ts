import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';

export class MediaQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'projects' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  folder?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  search?: string;
}

