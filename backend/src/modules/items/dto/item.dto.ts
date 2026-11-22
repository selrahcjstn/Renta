import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDate,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { IsMoneyString, trim, trimOrNull } from '../../../common/validators.js';

export const RATE_UNITS = ['hour', 'day', 'week', 'month'] as const;
/** Statuses an owner can set. `hidden` is reserved for moderators (PRD REP-05). */
export const OWNER_STATUSES = ['draft', 'active', 'unavailable', 'archived'] as const;

export const MAX_CONDITIONS = 10;
export const MAX_IMAGES = 8;

export class CreateItemDto {
  @ApiProperty({ example: 'Canon EOS 250D with 18–55mm lens' })
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  @ApiProperty({ example: 'Light DSLR, two batteries, 64 GB card and a padded bag.' })
  @Transform(trim)
  @IsString()
  @MinLength(10, { message: 'description must be at least 10 characters, so renters know what they get' })
  @MaxLength(5000)
  description: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId: string;

  @ApiProperty({ example: '500.00', description: 'Decimal string, greater than 0' })
  @IsMoneyString({ allowZero: false })
  rentalRate: string;

  @ApiProperty({ enum: RATE_UNITS })
  @IsIn(RATE_UNITS)
  rateUnit: (typeof RATE_UNITS)[number];

  @ApiPropertyOptional({ example: '3000.00', nullable: true, type: String })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsMoneyString({ allowZero: true })
  depositAmount?: string | null;

  @ApiPropertyOptional({ nullable: true, type: String, description: 'Other offline terms, such as how the deposit is returned' })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(1000)
  depositTerms?: string | null;

  @ApiPropertyOptional({ type: [String], example: ['Valid ID shown at pickup'] })
  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value.map((v) => (typeof v === 'string' ? v.trim() : v)).filter((v) => v !== '') : value))
  @IsArray()
  @ArrayMaxSize(MAX_CONDITIONS)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  conditions?: string[];

  /** Save as a draft (default) or publish straight away. */
  @ApiPropertyOptional({ enum: ['draft', 'active'], default: 'draft' })
  @IsOptional()
  @IsIn(['draft', 'active'])
  status?: 'draft' | 'active';
}

export class UpdateItemDto extends PartialType(CreateItemDto) {}

export class ItemStatusDto {
  @ApiProperty({ enum: OWNER_STATUSES })
  @IsIn(OWNER_STATUSES)
  status: (typeof OWNER_STATUSES)[number];
}

export class ReorderImagesDto {
  /** Every photo id of the item, in the new order. The first one is the cover. */
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(MAX_IMAGES)
  @IsUUID('all', { each: true })
  imageIds: string[];
}

export class BlockDatesDto {
  @ApiProperty({ example: '2026-12-24T00:00:00.000Z' })
  @Type(() => Date)
  @IsDate()
  startsAt: Date;

  @ApiProperty({ example: '2026-12-26T00:00:00.000Z' })
  @Type(() => Date)
  @IsDate()
  endsAt: Date;

  @ApiPropertyOptional({ example: 'Holiday', nullable: true, type: String })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(200)
  reason?: string | null;
}
