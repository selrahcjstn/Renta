import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';
import { PASSWORD_RULE } from './register.dto.js';

/** Step 1 of a password change: checked, then a code is emailed. */
export class PasswordChangeCodeDto {
  /** Required when the account already has a password; omitted when a Google-only account sets its first one. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(72)
  currentPassword?: string;

  @ApiProperty({ minLength: 8, maxLength: 72 })
  @IsString()
  @Matches(PASSWORD_RULE, {
    message: 'newPassword must be 8 to 72 characters and include a letter and a number',
  })
  newPassword: string;
}

/** Step 2: the same passwords again, with the emailed code. */
export class ChangePasswordDto extends PasswordChangeCodeDto {
  /** From step 1. Needed unless sign-in codes are off (development only). */
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  challengeId?: string;

  @ApiPropertyOptional({ example: '482913' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{6}$/, { message: 'code must be 6 digits' })
  code?: string;
}

/** The answer to step 1. `codeRequired` is false only when sign-in codes are off (development). */
export class PasswordChangeCodeResponseDto {
  @ApiProperty() codeRequired: boolean;
  @ApiProperty({ format: 'uuid', nullable: true, type: String, description: 'Send it back with the code from the email' }) challengeId: string | null;
}

export class DeactivateDto {
  /** Required when the account has a password. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(72)
  password?: string;
}
