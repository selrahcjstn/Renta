import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { trim } from '../../../common/validators.js';

export const BODY_MAX = 2000;
export const PAGE_MAX = 50;

/**
 * Opens (or finds) the thread for a shop, an item or a rental request (PRD MSG-01, MSG-09).
 * Exactly one of the three is given.
 */
export class StartConversationDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'A general thread with this shop' })
  @ValidateIf((o: StartConversationDto) => !o.itemId && !o.rentalRequestId)
  @IsUUID()
  shopId?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'A thread about this item' })
  @IsOptional()
  @IsUUID()
  itemId?: string;

  @ApiPropertyOptional({ format: 'uuid', description: "The thread about this request's item, linked to the request" })
  @IsOptional()
  @IsUUID()
  rentalRequestId?: string;
}

export class SendMessageDto {
  @ApiProperty({ example: 'Hi! Is the camera free this weekend?', maxLength: BODY_MAX })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'body must not be empty' })
  @MaxLength(BODY_MAX)
  body: string;
}

export class MessagePageDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Load messages older than this one' })
  @IsOptional()
  @IsUUID()
  before?: string;

  @ApiPropertyOptional({ default: 30, maximum: PAGE_MAX })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PAGE_MAX)
  limit?: number;
}
