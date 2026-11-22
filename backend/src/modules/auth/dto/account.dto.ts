import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { PASSWORD_RULE } from './register.dto.js';

export class ChangePasswordDto {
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

export class DeactivateDto {
  /** Required when the account has a password. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(72)
  password?: string;
}
