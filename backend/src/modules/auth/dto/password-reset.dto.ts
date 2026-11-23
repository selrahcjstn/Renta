import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Matches, MaxLength } from 'class-validator';
import { trim } from '../../../common/validators.js';
import { PASSWORD_RULE } from './register.dto.js';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'juan@example.com' })
  @Transform(trim)
  @IsEmail()
  @MaxLength(255)
  email: string;
}

export class ResetPasswordDto {
  /** The token from the emailed link. */
  @ApiProperty()
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{43}$/, { message: 'token is not a valid reset token' })
  token: string;

  @ApiProperty({ minLength: 8, maxLength: 72 })
  @IsString()
  @Matches(PASSWORD_RULE, { message: 'password must be 8 to 72 characters and include a letter and a number' })
  password: string;
}

export class ForgotPasswordResponseDto {
  @ApiProperty({ example: 'If an account uses that email, we sent it a link to reset the password.' })
  message: string;
}
