import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { IsMoneyString, trim } from '../../../common/validators.js';

export const ITEM_SORTS = ['relevance', 'distance', 'price', 'newest'] as const;
export const SHOP_SORTS = ['distance', 'name'] as const;
export const MAX_PAGE_SIZE = 48;

/** Where the renter is looking from and how far. Both coordinates or neither (PRD LOC-04/05). */
class NearDto {
  @ApiPropertyOptional({ example: 14.8433, description: 'Latitude of the selected location' })
  // Optional, but only together with lng: one without the other is an error.
  @ValidateIf((o: NearDto) => o.lat !== undefined || o.lng !== undefined)
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @ApiPropertyOptional({ example: 120.8114 })
  // Optional, but only together with lat: one without the other is an error.
  @ValidateIf((o: NearDto) => o.lat !== undefined || o.lng !== undefined)
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number;

  @ApiPropertyOptional({ example: 25, description: 'Only within this many km of lat/lng (1–200)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(200)
  radiusKm?: number;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  page?: number;

  @ApiPropertyOptional({ default: 24, minimum: 1, maximum: MAX_PAGE_SIZE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  pageSize?: number;
}

export class ItemSearchDto extends NearDto {
  @ApiPropertyOptional({ example: 'camera', description: 'Words matched against item, category and shop names and the description' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ example: 'cameras', description: 'Category slug' })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9-]{1,80}$/)
  category?: string;

  @ApiPropertyOptional({ example: '100', description: 'Lowest rate (decimal string)' })
  @IsOptional()
  @IsMoneyString({ allowZero: true })
  minRate?: string;

  @ApiPropertyOptional({ example: '1000', description: 'Highest rate (decimal string)' })
  @IsOptional()
  @IsMoneyString({ allowZero: true })
  maxRate?: string;

  @ApiPropertyOptional({ default: false, description: 'Only items that can be requested now' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true' || value === '1')
  @IsBoolean()
  availableOnly?: boolean;

  @ApiPropertyOptional({ enum: ITEM_SORTS, default: 'relevance' })
  @IsOptional()
  @IsIn(ITEM_SORTS)
  sort?: (typeof ITEM_SORTS)[number];
}

export class ShopSearchDto extends NearDto {
  @ApiPropertyOptional({ example: 'techrental', description: 'Words matched against the shop name' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ enum: SHOP_SORTS, default: 'distance', description: 'Distance needs lat/lng; otherwise name order is used' })
  @IsOptional()
  @IsIn(SHOP_SORTS)
  sort?: (typeof SHOP_SORTS)[number];
}
