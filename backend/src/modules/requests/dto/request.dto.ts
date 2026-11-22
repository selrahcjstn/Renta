import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsDate, IsIn, IsOptional, IsString, IsUUID, MaxLength, ValidateIf } from 'class-validator';
import { trimOrNull } from '../../../common/validators.js';

export const REQUEST_STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
/** Still in progress; the rest are closed and stay as history. */
export const OPEN_STATUSES: RequestStatus[] = ['PENDING', 'ACCEPTED'];
export const MESSAGE_MAX = 500;

/** A renter's request for an item (PRD RENT-01..03). */
export class CreateRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  itemId: string;

  @ApiProperty({ example: '2026-12-24T10:00:00.000Z', description: 'Preferred pickup' })
  @Type(() => Date)
  @IsDate()
  startsAt: Date;

  @ApiProperty({ example: '2026-12-26T10:00:00.000Z', description: 'Preferred return' })
  @Type(() => Date)
  @IsDate()
  endsAt: Date;

  @ApiPropertyOptional({ example: 'Hi! Can I pick it up in the morning?', nullable: true, type: String })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(MESSAGE_MAX)
  message?: string | null;
}

export class RequestListDto {
  @ApiPropertyOptional({ enum: ['open', 'closed'], description: 'Open: pending or accepted. Closed: rejected or cancelled.' })
  @IsOptional()
  @IsIn(['open', 'closed'])
  scope?: 'open' | 'closed';
}
