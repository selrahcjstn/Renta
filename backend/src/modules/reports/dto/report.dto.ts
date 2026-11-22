import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength, ValidateIf } from 'class-validator';
import { trimOrNull } from '../../../common/validators.js';

/**
 * What can be reported (PRD REP-03, MSG-08, TRACK-09). For `rental` the id is the rental request's
 * id, the one the app shows in its address.
 */
export const REPORT_TARGETS = ['item', 'provider', 'user', 'message', 'rental'] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];

export const REPORT_REASONS = ['scam', 'unsafe', 'inappropriate', 'harassment', 'spam', 'misleading', 'item_problem', 'other'] as const;
export const DETAILS_MAX = 1000;

export class CreateReportDto {
  @ApiProperty({ enum: REPORT_TARGETS })
  @IsIn(REPORT_TARGETS)
  targetType: ReportTarget;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  targetId: string;

  @ApiProperty({ enum: REPORT_REASONS })
  @IsIn(REPORT_REASONS)
  reason: (typeof REPORT_REASONS)[number];

  @ApiPropertyOptional({ example: 'The listing photos are of a different camera.', nullable: true, type: String, maxLength: DETAILS_MAX })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(DETAILS_MAX)
  details?: string | null;
}
