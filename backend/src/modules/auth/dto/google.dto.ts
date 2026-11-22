import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class GoogleSignInDto {
  /** The ID token (JWT) that Google Identity Services gives the browser after the user picks an account. */
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(4096)
  credential: string;
}
