import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDefined,
  IsEmail,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { PHONE_RULE } from '../../users/dto/update-profile.dto.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
/** Optional text: trimmed, and an empty string means "remove it" (null). */
const trimOrNull = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() || null : value);

export const PROVIDER_TYPES = ['individual', 'business'] as const;

export class ShopLocationDto {
  @ApiProperty({ example: '123 Rizal St.' })
  @Transform(trim)
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  addressLine: string;

  @ApiPropertyOptional({ example: 'San Vicente', nullable: true, type: String })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(120)
  barangay?: string | null;

  @ApiProperty({ example: 'Malolos' })
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  city: string;

  @ApiPropertyOptional({ example: 'Bulacan', nullable: true, type: String })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(120)
  province?: string | null;

  @ApiProperty({ example: 14.8433 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-90)
  @Max(90)
  latitude: number;

  @ApiProperty({ example: 120.8114 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-180)
  @Max(180)
  longitude: number;
}

export class CreateShopDto {
  @ApiProperty({ example: 'TechRental Hub' })
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  @ApiProperty({ enum: PROVIDER_TYPES, description: 'An individual owner or a registered business (PRD SHOP-02)' })
  @IsIn(PROVIDER_TYPES)
  providerType: (typeof PROVIDER_TYPES)[number];

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsEmail()
  @MaxLength(255)
  contactEmail?: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @Matches(PHONE_RULE, { message: 'contactPhone must be a phone number, such as +63 917 123 4567' })
  contactPhone?: string | null;

  @ApiPropertyOptional({ example: 'Mon–Sat, 9:00 AM – 7:00 PM', nullable: true, type: String })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(300)
  operatingHours?: string | null;

  @ApiProperty({ type: ShopLocationDto })
  @IsDefined({ message: 'location is required' })
  @ValidateNested()
  @Type(() => ShopLocationDto)
  location: ShopLocationDto;
}

export class UpdateShopDto extends PartialType(CreateShopDto) {}

export class ShopStatusDto {
  /** Owners can pause (hide) and resume their shop (PRD SHOP-07). */
  @ApiProperty({ enum: ['active', 'paused'] })
  @IsIn(['active', 'paused'])
  status: 'active' | 'paused';
}
