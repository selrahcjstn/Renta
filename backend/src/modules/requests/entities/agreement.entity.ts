import { ApiProperty } from '@nestjs/swagger';

/** One version of the agreed details, with who proposed and acknowledged it (PRD AGR-02, AGR-07). */
export class AgreementVersionEntity {
  @ApiProperty() version: number;
  @ApiProperty() startsAt: Date;
  @ApiProperty() endsAt: Date;
  @ApiProperty({ example: '500.00' }) rentalRate: string;
  @ApiProperty({ enum: ['hour', 'day', 'week', 'month'] }) rateUnit: string;
  @ApiProperty() units: number;
  @ApiProperty({ example: '1000.00', description: 'Rate × started units. An estimate, not a charge.' }) estimatedTotal: string;
  @ApiProperty({ nullable: true, type: String }) depositTerms: string | null;
  @ApiProperty({ nullable: true, type: String }) meetingArrangement: string | null;
  @ApiProperty({ nullable: true, type: String }) conditionNotes: string | null;
  @ApiProperty({ nullable: true, type: String }) returnArrangement: string | null;
  @ApiProperty({ nullable: true, type: String }) terms: string | null;
  @ApiProperty({ enum: ['renter', 'owner', 'system'], description: 'System: the draft made on acceptance' }) proposedBy: 'renter' | 'owner' | 'system';
  @ApiProperty({ nullable: true, type: Date }) renterAckAt: Date | null;
  @ApiProperty({ nullable: true, type: Date }) ownerAckAt: Date | null;
  @ApiProperty() createdAt: Date;
}

export class AgreementEntity {
  @ApiProperty({ enum: ['AGREEMENT_PENDING', 'AGREEMENT_CONFIRMED', 'ITEM_RELEASED', 'ONGOING', 'RETURN_PENDING', 'COMPLETED', 'CANCELLED', 'OVERDUE'] })
  status: string;
  @ApiProperty({ description: 'Both sides acknowledged the current version' }) confirmed: boolean;
  @ApiProperty({ description: 'The viewer may propose a new version now' }) canRevise: boolean;
  @ApiProperty({ enum: ['renter', 'owner'] }) role: 'renter' | 'owner';
  @ApiProperty({ type: AgreementVersionEntity }) current: AgreementVersionEntity;
  @ApiProperty({ type: [AgreementVersionEntity], description: 'Earlier versions, newest first' }) history: AgreementVersionEntity[];
}
