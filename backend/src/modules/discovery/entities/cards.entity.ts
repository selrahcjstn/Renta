import { ApiProperty } from '@nestjs/swagger';
import { CategoryEntity } from '../../categories/entities/category.entity.js';
import { RatingSummaryEntity } from '../../reviews/entities/review.entity.js';

/** A shop as search results and the map show it: no street address, no contact details. */
export class ShopCardEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() name: string;
  @ApiProperty({ enum: ['individual', 'business'] }) providerType: string;
  @ApiProperty({ nullable: true, type: String }) description: string | null;
  @ApiProperty({ nullable: true, type: String }) logoUrl: string | null;
  @ApiProperty({ example: 'San Vicente, Malolos, Bulacan' }) area: string;
  @ApiProperty() latitude: number;
  @ApiProperty() longitude: number;
  @ApiProperty({ nullable: true, type: Number, description: 'Approximate km from the given lat/lng' }) distanceKm: number | null;
  @ApiProperty({ description: 'Published items that can be requested' }) activeListings: number;
  @ApiProperty({ type: RatingSummaryEntity, nullable: true, description: 'From real reviews only' }) rating: RatingSummaryEntity | null;
  @ApiProperty() createdAt: Date;
}

export class CardShopEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() name: string;
  @ApiProperty() area: string;
  @ApiProperty({ nullable: true, type: String }) logoUrl: string | null;
  @ApiProperty() latitude: number;
  @ApiProperty() longitude: number;
}

/** A listing as search results show it. */
export class ListingCardEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() name: string;
  @ApiProperty({ example: '500.00' }) rentalRate: string;
  @ApiProperty({ enum: ['hour', 'day', 'week', 'month'] }) rateUnit: string;
  @ApiProperty({ enum: ['active', 'unavailable'] }) status: string;
  @ApiProperty({ type: CategoryEntity }) category: CategoryEntity;
  @ApiProperty({ nullable: true, type: String, description: 'The first photo, card-sized' }) coverUrl: string | null;
  @ApiProperty({ type: CardShopEntity }) shop: CardShopEntity;
  @ApiProperty({ nullable: true, type: Number }) distanceKm: number | null;
  @ApiProperty() createdAt: Date;
}

export class ShopPageEntity {
  @ApiProperty({ type: [ShopCardEntity] }) results: ShopCardEntity[];
  @ApiProperty() total: number;
  @ApiProperty() page: number;
  @ApiProperty() pageSize: number;
}

export class ListingPageEntity {
  @ApiProperty({ type: [ListingCardEntity] }) results: ListingCardEntity[];
  @ApiProperty() total: number;
  @ApiProperty() page: number;
  @ApiProperty() pageSize: number;
}
