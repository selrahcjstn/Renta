import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Matches, MaxLength, ValidateIf } from 'class-validator';
import { trim } from '../../../common/validators.js';
import { PASSWORD_RULE } from './register.dto.js';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'juan@example.com' })
  @Transform(trim)
  @IsEmail()
  @MaxLength(255)
  email: string;
}

/** Either the token from the emailed link, or the email address and the 6-digit code. */
export class ResetPasswordDto {
  @ApiPropertyOptional({ description: 'The token from the emailed link' })
  @ValidateIf((o: ResetPasswordDto) => o.token !== undefined || o.code === undefined)
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{43}$/, { message: 'token is not a valid reset token' })
  token?: string;

  @ApiPropertyOptional({ example: 'juan@example.com', description: 'With code, instead of token' })
  @ValidateIf((o: ResetPasswordDto) => o.email !== undefined || o.code !== undefined)
  @Transform(trim)
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @ApiPropertyOptional({ example: '482913', description: 'The 6-digit code from the email, with email' })
  @ValidateIf((o: ResetPasswordDto) => o.code !== undefined || o.email !== undefined)
  @IsString()
  @Matches(/^\d{6}$/, { message: 'code must be 6 digits' })
  code?: string;

  @ApiProperty({ minLength: 8, maxLength: 72 })
  @IsString()
  @Matches(PASSWORD_RULE, { message: 'password must be 8 to 72 characters and include a letter and a number' })
  password: string;
}

export class ForgotPasswordResponseDto {
  @ApiProperty({ example: 'If an account uses that email, we sent it a code and a link to reset the password.' })
  message: string;
}
