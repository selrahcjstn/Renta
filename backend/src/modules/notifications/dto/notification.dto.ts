import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class NotificationPageDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Load notifications older than this one' })
  @IsOptional()
  @IsUUID()
  before?: string;
}
