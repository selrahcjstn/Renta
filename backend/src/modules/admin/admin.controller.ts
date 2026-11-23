import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { AdminGuard } from './admin.guard.js';
import { AdminService } from './admin.service.js';
import {
  AuditQueryDto,
  ItemQueryDto,
  OptionalNoteDto,
  ReasonDto,
  RentalQueryDto,
  ReportQueryDto,
  ReviewQueryDto,
  ShopQueryDto,
  UpdateReportDto,
  UserQueryDto,
} from './dto/admin.dto.js';
import {
  AdminItemEntity,
  AdminItemPage,
  AdminRentalPage,
  AdminReportEntity,
  AdminReportPage,
  AdminReviewEntity,
  AdminReviewPage,
  AdminShopEntity,
  AdminShopPage,
  AdminSummaryEntity,
  AdminUserEntity,
  AdminUserPage,
  AuditPage,
} from './entities/admin.entity.js';

const Id = () => Param('id', new ParseUUIDPipe());

/** The admin dashboard (PRD 5.12). Admins only; every change is recorded in the audit log. */
@ApiTags('admin')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Not an admin' })
@UseGuards(AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Counts of users, shops, listings, rentals and open reports, with the latest actions' })
  @ApiOkResponse({ type: AdminSummaryEntity })
  summary() {
    return this.admin.summary();
  }

  @Get('audit')
  @ApiOperation({ summary: 'The audit log, newest first' })
  @ApiOkResponse({ type: AuditPage })
  audit(@Query() query: AuditQueryDto) {
    return this.admin.audit(query);
  }

  @Get('users')
  @ApiOperation({ summary: 'Search accounts by name or email' })
  @ApiOkResponse({ type: AdminUserPage })
  users(@Query() query: UserQueryDto) {
    return this.admin.users(query);
  }

  @Get('users/:id')
  @ApiOkResponse({ type: AdminUserEntity })
  user(@Id() id: string) {
    return this.admin.user(id);
  }

  @Post('users/:id/suspend')
  @HttpCode(200)
  @ApiOperation({ summary: 'Suspend an account and its shops; it is signed out at once' })
  @ApiOkResponse({ type: AdminUserEntity })
  suspendUser(@CurrentUser() me: UserEntity, @Id() id: string, @Body() dto: ReasonDto) {
    return this.admin.suspendUser(me.id, id, dto.note);
  }

  @Post('users/:id/reactivate')
  @HttpCode(200)
  @ApiOperation({ summary: 'Let a suspended account sign in again (its shops stay suspended)' })
  @ApiOkResponse({ type: AdminUserEntity })
  reactivateUser(@CurrentUser() me: UserEntity, @Id() id: string, @Body() dto: OptionalNoteDto) {
    return this.admin.reactivateUser(me.id, id, dto.note ?? null);
  }

  @Get('shops')
  @ApiOperation({ summary: 'Search shops by name or owner' })
  @ApiOkResponse({ type: AdminShopPage })
  shops(@Query() query: ShopQueryDto) {
    return this.admin.shops(query);
  }

  @Post('shops/:id/suspend')
  @HttpCode(200)
  @ApiOkResponse({ type: AdminShopEntity })
  suspendShop(@CurrentUser() me: UserEntity, @Id() id: string, @Body() dto: ReasonDto) {
    return this.admin.suspendShop(me.id, id, dto.note);
  }

  @Post('shops/:id/reactivate')
  @HttpCode(200)
  @ApiOkResponse({ type: AdminShopEntity })
  reactivateShop(@CurrentUser() me: UserEntity, @Id() id: string, @Body() dto: OptionalNoteDto) {
    return this.admin.reactivateShop(me.id, id, dto.note ?? null);
  }

  @Get('items')
  @ApiOperation({ summary: 'Search listings by name or shop' })
  @ApiOkResponse({ type: AdminItemPage })
  items(@Query() query: ItemQueryDto) {
    return this.admin.items(query);
  }

  @Post('items/:id/hide')
  @HttpCode(200)
  @ApiOkResponse({ type: AdminItemEntity })
  hideItem(@CurrentUser() me: UserEntity, @Id() id: string, @Body() dto: ReasonDto) {
    return this.admin.hideItem(me.id, id, dto.note);
  }

  @Post('items/:id/restore')
  @HttpCode(200)
  @ApiOperation({ summary: 'Unhide a listing; it becomes a draft for the owner to publish' })
  @ApiOkResponse({ type: AdminItemEntity })
  restoreItem(@CurrentUser() me: UserEntity, @Id() id: string, @Body() dto: OptionalNoteDto) {
    return this.admin.restoreItem(me.id, id, dto.note ?? null);
  }

  @Get('reviews')
  @ApiOkResponse({ type: AdminReviewPage })
  reviews(@Query() query: ReviewQueryDto) {
    return this.admin.reviews(query);
  }

  @Post('reviews/:id/hide')
  @HttpCode(200)
  @ApiOkResponse({ type: AdminReviewEntity })
  hideReview(@CurrentUser() me: UserEntity, @Id() id: string, @Body() dto: ReasonDto) {
    return this.admin.hideReview(me.id, id, dto.note);
  }

  @Post('reviews/:id/restore')
  @HttpCode(200)
  @ApiOkResponse({ type: AdminReviewEntity })
  restoreReview(@CurrentUser() me: UserEntity, @Id() id: string, @Body() dto: OptionalNoteDto) {
    return this.admin.restoreReview(me.id, id, dto.note ?? null);
  }

  @Get('reports')
  @ApiOperation({ summary: 'Reports; open and under review by default' })
  @ApiOkResponse({ type: AdminReportPage })
  reports(@Query() query: ReportQueryDto) {
    return this.admin.reports(query);
  }

  @Patch('reports/:id')
  @ApiOperation({ summary: 'Mark a report as under review, resolved or dismissed' })
  @ApiOkResponse({ type: AdminReportEntity })
  updateReport(@CurrentUser() me: UserEntity, @Id() id: string, @Body() dto: UpdateReportDto) {
    return this.admin.updateReport(me.id, id, dto.status, dto.note ?? null);
  }

  @Get('rentals')
  @ApiOperation({ summary: 'Rental requests and rentals, for support (read only)' })
  @ApiOkResponse({ type: AdminRentalPage })
  rentals(@Query() query: RentalQueryDto) {
    return this.admin.rentals(query);
  }
}
