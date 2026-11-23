import { ApiProperty } from '@nestjs/swagger';
import { REQUEST_STATUSES } from '../dto/request.dto.js';

export class RequestItemEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() name: string;
  @ApiProperty() categorySlug: string;
  @ApiProperty({ example: '500.00' }) rentalRate: string;
  @ApiProperty({ enum: ['hour', 'day', 'week', 'month'] }) rateUnit: string;
  @ApiProperty({ nullable: true, type: String, example: '3000.00' }) depositAmount: string | null;
  @ApiProperty({ nullable: true, type: String }) coverUrl: string | null;
}

export class RequestShopEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() name: string;
  @ApiProperty({ nullable: true, type: String }) logoUrl: string | null;
  @ApiProperty({ example: 'San Vicente, Malolos, Bulacan' }) area: string;
}

/** What the owner sees of the renter: a name and photo, no contact details. */
export class RequestRenterEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() fullName: string;
  @ApiProperty({ nullable: true, type: String }) avatarUrl: string | null;
}

export class RequestEventEntity {
  @ApiProperty({ enum: REQUEST_STATUSES }) status: string;
  @ApiProperty() at: Date;
  @ApiProperty({ enum: ['renter', 'owner', 'renta'], description: 'renta: an admin, e.g. a request cancelled when an account or shop was suspended' }) by: 'renter' | 'owner' | 'renta';
}

export class EstimateEntity {
  @ApiProperty({ description: 'Started rate units in the period' }) units: number;
  @ApiProperty({ example: '1000.00', description: 'Rate × units. An estimate, not a charge.' }) total: string;
}

/** A rental request as its renter or the item's owner sees it (PRD RENT-10). */
export class RentalRequestEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ enum: REQUEST_STATUSES }) status: string;
  @ApiProperty({ nullable: true, type: String, description: 'Set once accepted: AGREEMENT_PENDING, AGREEMENT_CONFIRMED, … (PRD 5.8, 5.9)' })
  rentalStatus: string | null;
  @ApiProperty() startsAt: Date;
  @ApiProperty() endsAt: Date;
  @ApiProperty({ nullable: true, type: String }) message: string | null;
  @ApiProperty({ enum: ['renter', 'owner'], description: "The viewer's side of this request" }) role: 'renter' | 'owner';
  @ApiProperty({ type: RequestItemEntity }) item: RequestItemEntity;
  @ApiProperty({ type: RequestShopEntity }) shop: RequestShopEntity;
  @ApiProperty({ type: RequestRenterEntity }) renter: RequestRenterEntity;
  @ApiProperty({ type: EstimateEntity }) estimate: EstimateEntity;
  @ApiProperty({ type: [RequestEventEntity], description: 'Every status change, oldest first' }) events: RequestEventEntity[];
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}
