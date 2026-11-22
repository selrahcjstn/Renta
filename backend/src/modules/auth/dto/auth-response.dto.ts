import { ApiProperty } from '@nestjs/swagger';
import { UserEntity } from '../../users/entities/user.entity.js';

export class AuthResponseDto {
  @ApiProperty() accessToken: string;
  @ApiProperty({ type: UserEntity }) user: UserEntity;
}

export class AuthConfigDto {
  @ApiProperty({ description: 'Whether "Sign in with Google" is available on this server' })
  google: boolean;
}
