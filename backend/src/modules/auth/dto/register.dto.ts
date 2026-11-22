import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

export class RegisterDto {
  @ApiProperty({ example: 'Juan Dela Cruz' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  fullName: string;

  @ApiProperty({ example: 'juan@example.com' })
  @IsEmail()
  @MaxLength(255)
  email: string;

  /** 8–72 characters (bcrypt reads at most 72 bytes), with at least one letter and one number. */
  @ApiProperty({ minLength: 8, maxLength: 72 })
  @IsString()
  @Matches(PASSWORD_RULE, {
    message: 'password must be 8 to 72 characters and include a letter and a number',
  })
  password: string;
}
