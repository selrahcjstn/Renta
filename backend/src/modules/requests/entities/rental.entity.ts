import { ApiProperty } from '@nestjs/swagger';

const ACTIONS = ['handover', 'receive', 'acknowledge-return', 'return'];

/** Where a rental stands, with every step's time (PRD 5.9, TRACK-06, TRACK-07). */
export class RentalEntity {
  @ApiProperty({ enum: ['AGREEMENT_PENDING', 'AGREEMENT_CONFIRMED', 'ITEM_RELEASED', 'ONGOING', 'RETURN_PENDING', 'COMPLETED', 'CANCELLED', 'OVERDUE'] })
  status: string;
  @ApiProperty({ enum: ['renter', 'owner'] }) role: 'renter' | 'owner';
  @ApiProperty({ nullable: true, type: Date, description: 'The agreed return time' }) dueAt: Date | null;
  @ApiProperty({ nullable: true, type: Date, description: 'When both sides had agreed to the current version' }) confirmedAt: Date | null;
  @ApiProperty({ nullable: true, type: Date, description: 'Owner recorded the handover' }) releasedAt: Date | null;
  @ApiProperty({ nullable: true, type: Date, description: 'Renter confirmed receiving the item' }) receivedAt: Date | null;
  @ApiProperty({ nullable: true, type: Date, description: 'Renter confirmed the return' }) returnAckAt: Date | null;
  @ApiProperty({ nullable: true, type: Date, description: 'Owner recorded the return' }) returnedAt: Date | null;
  @ApiProperty({ nullable: true, type: Date }) completedAt: Date | null;
  @ApiProperty({ enum: ACTIONS, isArray: true, description: 'What the viewer can do next' }) actions: string[];
}
