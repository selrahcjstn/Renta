import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, Matches } from 'class-validator';

export class ResendSignInCodeDto {
  /** From the sign-in answer that asked for a code. */
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  challengeId: string;
}

export class VerifySignInCodeDto extends ResendSignInCodeDto {
  @ApiProperty({ example: '482913' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'code must be 6 digits' })
  code: string;
}

/** The answer to a correct password from a browser Renta doesn't remember (HTTP 202). */
export class CodeRequiredDto {
  @ApiProperty({ enum: [true] }) codeRequired: true;
  @ApiProperty({ format: 'uuid', description: 'Send it back with the code from the email' }) challengeId: string;
}
