import { ApiProperty } from '@nestjs/swagger';
import { REPORT_REASONS, REPORT_TARGETS } from '../dto/report.dto.js';

/** A report as its author sees it: what they reported and where it stands. */
export class ReportEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ enum: REPORT_TARGETS }) targetType: string;
  @ApiProperty({ format: 'uuid' }) targetId: string;
  @ApiProperty({ enum: REPORT_REASONS }) reason: string;
  @ApiProperty({ nullable: true, type: String }) details: string | null;
  @ApiProperty({ enum: ['open', 'reviewing', 'resolved', 'dismissed'] }) status: string;
  @ApiProperty() createdAt: Date;
}
