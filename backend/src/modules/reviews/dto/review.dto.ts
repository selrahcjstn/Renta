import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { trimOrNull } from '../../../common/validators.js';

export const COMMENT_MAX = 1000;

/** A renter's review of the shop after a completed rental (PRD REP-01, REP-02). */
export class CreateReviewDto {
  @ApiProperty({ minimum: 1, maximum: 5, example: 5 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @ApiPropertyOptional({ example: 'Camera was spotless and pickup was easy.', nullable: true, type: String, maxLength: COMMENT_MAX })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(COMMENT_MAX)
  comment?: string | null;
}

export class ReviewPageDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Load reviews older than this one' })
  @IsOptional()
  @IsUUID()
  before?: string;
}
