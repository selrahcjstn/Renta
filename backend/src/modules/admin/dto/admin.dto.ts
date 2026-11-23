import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { trim, trimOrNull } from '../../../common/validators.js';

export const ADMIN_PAGE_SIZE = 25;
export const NOTE_MAX = 500;

export const USER_FILTERS = ['active', 'suspended', 'deactivated', 'admin'] as const;
export const SHOP_FILTERS = ['active', 'paused', 'deactivated', 'suspended'] as const;
export const ITEM_FILTERS = ['draft', 'active', 'unavailable', 'archived', 'hidden'] as const;
export const REVIEW_FILTERS = ['visible', 'hidden'] as const;
export const REPORT_FILTERS = ['open', 'reviewing', 'resolved', 'dismissed'] as const;
export const RENTAL_FILTERS = [
  'PENDING',
  'REJECTED',
  'CANCELLED',
  'AGREEMENT_PENDING',
  'AGREEMENT_CONFIRMED',
  'ITEM_RELEASED',
  'ONGOING',
  'RETURN_PENDING',
  'OVERDUE',
  'COMPLETED',
] as const;

/** Search, filter and page through an admin table. Each list validates `status` against its own values. */
class PageQueryDto {
  @ApiPropertyOptional({ example: 'ana', description: 'Words to look for; every word must match' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000)
  page?: number;
}

export class UserQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: USER_FILTERS, description: 'An account status, or "admin" for admin accounts' })
  @IsOptional()
  @IsIn(USER_FILTERS)
  status?: (typeof USER_FILTERS)[number];
}

export class ShopQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: SHOP_FILTERS })
  @IsOptional()
  @IsIn(SHOP_FILTERS)
  status?: (typeof SHOP_FILTERS)[number];
}

export class ItemQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: ITEM_FILTERS })
  @IsOptional()
  @IsIn(ITEM_FILTERS)
  status?: (typeof ITEM_FILTERS)[number];
}

export class ReviewQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: REVIEW_FILTERS })
  @IsOptional()
  @IsIn(REVIEW_FILTERS)
  status?: (typeof REVIEW_FILTERS)[number];
}

export class ReportQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: REPORT_FILTERS })
  @IsOptional()
  @IsIn(REPORT_FILTERS)
  status?: (typeof REPORT_FILTERS)[number];
}

export class RentalQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: RENTAL_FILTERS, description: "The rental's status, or the request's while there is no rental" })
  @IsOptional()
  @IsIn(RENTAL_FILTERS)
  status?: (typeof RENTAL_FILTERS)[number];
}

export class AuditQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000)
  page?: number;
}

/** Suspending or hiding needs a reason; it goes into the audit log (PRD ADMIN-08). */
export class ReasonDto {
  @ApiProperty({ example: 'Listing photos are of a different item.', minLength: 3, maxLength: NOTE_MAX })
  @Transform(trim)
  @IsString()
  @MinLength(3, { message: 'Give a short reason (at least 3 characters).' })
  @MaxLength(NOTE_MAX)
  note: string;
}

/** Reversing an action; the note is optional. */
export class OptionalNoteDto {
  @ApiPropertyOptional({ nullable: true, type: String, maxLength: NOTE_MAX })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(NOTE_MAX)
  note?: string | null;
}

export class UpdateReportDto extends OptionalNoteDto {
  @ApiProperty({ enum: ['reviewing', 'resolved', 'dismissed'] })
  @IsIn(['reviewing', 'resolved', 'dismissed'])
  status: 'reviewing' | 'resolved' | 'dismissed';
}
