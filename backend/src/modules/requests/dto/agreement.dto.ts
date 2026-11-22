import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsDate, IsIn, IsInt, IsOptional, IsString, MaxLength, Min, ValidateIf } from 'class-validator';
import { IsMoneyString, trimOrNull } from '../../../common/validators.js';

export const RATE_UNITS = ['hour', 'day', 'week', 'month'] as const;
export const NOTE_MAX = 1000;
export const TERMS_MAX = 2000;

const Note = (max: number, example: string) => (target: object, key: string) => {
  ApiPropertyOptional({ example, nullable: true, type: String, maxLength: max })(target, key);
  IsOptional()(target, key);
  Transform(trimOrNull)(target, key);
  ValidateIf((_, value) => value !== null)(target, key);
  IsString()(target, key);
  MaxLength(max)(target, key);
};

/** A proposed version of the agreement: every field, as it should read (PRD AGR-02, AGR-06). */
export class ReviseAgreementDto {
  @ApiProperty({ example: '2026-12-24T10:00:00.000Z' })
  @Type(() => Date)
  @IsDate()
  startsAt: Date;

  @ApiProperty({ example: '2026-12-26T10:00:00.000Z' })
  @Type(() => Date)
  @IsDate()
  endsAt: Date;

  @ApiProperty({ example: '500.00' })
  @IsMoneyString({ allowZero: false })
  rentalRate: string;

  @ApiProperty({ enum: RATE_UNITS })
  @IsIn(RATE_UNITS)
  rateUnit: (typeof RATE_UNITS)[number];

  @Note(NOTE_MAX, '₱3,000 refundable deposit, paid in cash at pickup')
  depositTerms?: string | null;

  @Note(NOTE_MAX, 'Meet at the shop on Rizal St., 10:00 AM')
  meetingArrangement?: string | null;

  @Note(NOTE_MAX, 'Small scratch on the lens hood')
  conditionNotes?: string | null;

  @Note(NOTE_MAX, 'Return to the shop by 6:00 PM')
  returnArrangement?: string | null;

  @Note(TERMS_MAX, 'Late returns: ₱500 per extra day')
  terms?: string | null;
}

/** Agreeing names the version, so nobody agrees to details that changed in the meantime. */
export class AcknowledgeAgreementDto {
  @ApiProperty({ example: 1, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  version: number;
}
