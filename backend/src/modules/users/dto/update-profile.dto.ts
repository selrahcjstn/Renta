import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** Phone numbers as people type them: digits, spaces, +, -, parentheses. 7 to 20 characters. */
export const PHONE_RULE = /^\+?[\d\s()-]{7,20}$/;

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Juan Dela Cruz' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  fullName?: string;

  /** Send an empty string or null to remove the number. */
  @ApiPropertyOptional({ example: '+63 917 123 4567', nullable: true, type: String })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() || null : value))
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @Matches(PHONE_RULE, { message: 'phone must be a phone number, such as +63 917 123 4567' })
  phone?: string | null;
}

/** Turns kinds of event email on or off; leave out the ones that stay as they are. */
export class UpdateEmailNotificationsDto {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() requests?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() agreements?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() reminders?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() messages?: boolean;
}
