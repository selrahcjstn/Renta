import { ApiProperty } from '@nestjs/swagger';
import { RatingSummaryEntity } from '../../reviews/entities/review.entity.js';

export interface ShopRow {
  id: string;
  ownerId: string;
  name: string;
  providerType: string;
  description: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  imageUrl: string | null;
  operatingHours: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface LocationRow {
  addressLine: string;
  barangay: string | null;
  city: string;
  province: string | null;
  latitude: string | number;
  longitude: string | number;
}

export class ShopLocationEntity {
  @ApiProperty() addressLine: string;
  @ApiProperty({ nullable: true, type: String }) barangay: string | null;
  @ApiProperty() city: string;
  @ApiProperty({ nullable: true, type: String }) province: string | null;
  @ApiProperty() latitude: number;
  @ApiProperty() longitude: number;
  /** "San Vicente, Malolos, Bulacan": the area shown publicly. The street line stays with the owner. */
  @ApiProperty() area: string;
}

export class ShopEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() name: string;
  @ApiProperty({ enum: ['individual', 'business'] }) providerType: string;
  @ApiProperty({ nullable: true, type: String }) description: string | null;
  @ApiProperty({ nullable: true, type: String }) contactEmail: string | null;
  @ApiProperty({ nullable: true, type: String }) contactPhone: string | null;
  @ApiProperty({ nullable: true, type: String, description: 'A /uploads/… path on this API' }) logoUrl: string | null;
  @ApiProperty({ nullable: true, type: String }) operatingHours: string | null;
  @ApiProperty({ enum: ['active', 'paused', 'deactivated', 'suspended'] }) status: string;
  @ApiProperty({ type: ShopLocationEntity, nullable: true }) location: ShopLocationEntity | null;
  @ApiProperty({ type: RatingSummaryEntity, nullable: true, description: 'From real reviews only' }) rating: RatingSummaryEntity | null = null;
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;

  static from(shop: ShopRow, location: LocationRow | null): ShopEntity {
    const entity = new ShopEntity();
    entity.id = shop.id;
    entity.name = shop.name;
    entity.providerType = shop.providerType;
    entity.description = shop.description;
    entity.contactEmail = shop.contactEmail;
    entity.contactPhone = shop.contactPhone;
    entity.logoUrl = shop.imageUrl;
    entity.operatingHours = shop.operatingHours;
    entity.status = shop.status;
    entity.location = location ? toLocation(location) : null;
    entity.createdAt = shop.createdAt;
    entity.updatedAt = shop.updatedAt;
    return entity;
  }

  /** What anyone may see: the street address is left out (only the area and the map pin). */
  toPublic(): ShopEntity {
    const copy = Object.assign(new ShopEntity(), this);
    if (copy.location) copy.location = Object.assign(new ShopLocationEntity(), copy.location, { addressLine: '' });
    return copy;
  }
}

function toLocation(row: LocationRow): ShopLocationEntity {
  const location = new ShopLocationEntity();
  location.addressLine = row.addressLine;
  location.barangay = row.barangay;
  location.city = row.city;
  location.province = row.province;
  location.latitude = Number(row.latitude);
  location.longitude = Number(row.longitude);
  location.area = [row.barangay, row.city, row.province].filter(Boolean).join(', ');
  return location;
}
