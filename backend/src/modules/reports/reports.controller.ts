import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { UserThrottlerGuard } from '../../common/user-throttler.guard.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { CreateReportDto } from './dto/report.dto.js';
import { ReportEntity } from './entities/report.entity.js';
import { ReportsService } from './reports.service.js';

/** Reports one account can send per hour. */
const REPORT_RATE_LIMIT = Number(process.env['REPORT_RATE_LIMIT'] ?? 10);

/** Reporting listings, shops, people, messages and rentals (PRD REP-03). */
@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Post()
  @UseGuards(UserThrottlerGuard)
  @Throttle({ default: { limit: REPORT_RATE_LIMIT, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Report something; one open report per target (rate limited)' })
  @ApiCreatedResponse({ type: ReportEntity })
  create(@CurrentUser() user: UserEntity, @Body() dto: CreateReportDto) {
    return this.reports.create(user.id, dto);
  }

  @Get('mine')
  @ApiOperation({ summary: 'Reports I sent, newest first, with their status' })
  @ApiOkResponse({ type: ReportEntity, isArray: true })
  mine(@CurrentUser() user: UserEntity) {
    return this.reports.mine(user.id);
  }
}
