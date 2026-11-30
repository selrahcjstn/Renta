import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { WRITE_LIMITS } from '../../common/throttling.js';
import { UserThrottlerGuard } from '../../common/user-throttler.guard.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { CreateRequestDto, RequestListDto } from './dto/request.dto.js';
import { RentalRequestEntity } from './entities/request.entity.js';
import { RequestsService } from './requests.service.js';

const Id = Param('id', ParseUUIDPipe);

/** Rental requests between a renter and an item's owner (PRD 5.6). Signed-in users only. */
@ApiTags('rental requests')
@ApiBearerAuth()
@Controller('rental-requests')
export class RequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Post()
  @UseGuards(UserThrottlerGuard)
  @Throttle(WRITE_LIMITS.rentalRequest)
  @ApiOperation({ summary: 'Request an active item for a period, with an optional message' })
  @ApiCreatedResponse({ type: RentalRequestEntity })
  create(@CurrentUser() user: UserEntity, @Body() dto: CreateRequestDto) {
    return this.requests.create(user.id, dto);
  }

  @Get('mine')
  @ApiOperation({ summary: 'Requests I sent, newest first' })
  @ApiOkResponse({ type: RentalRequestEntity, isArray: true })
  mine(@CurrentUser() user: UserEntity, @Query() query: RequestListDto) {
    return this.requests.listMine(user.id, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'One request, for its renter or the item owner' })
  @ApiOkResponse({ type: RentalRequestEntity })
  get(@CurrentUser() user: UserEntity, @Id id: string) {
    return this.requests.get(user.id, id);
  }

  @Post(':id/accept')
  @HttpCode(200)
  @ApiOperation({ summary: 'Owner: accept a pending request (fails if the dates are taken)' })
  @ApiOkResponse({ type: RentalRequestEntity })
  accept(@CurrentUser() user: UserEntity, @Id id: string) {
    return this.requests.act(user.id, id, 'accept');
  }

  @Post(':id/reject')
  @HttpCode(200)
  @ApiOperation({ summary: 'Owner: reject a pending request' })
  @ApiOkResponse({ type: RentalRequestEntity })
  reject(@CurrentUser() user: UserEntity, @Id id: string) {
    return this.requests.act(user.id, id, 'reject');
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @ApiOperation({ summary: 'Renter: cancel a pending or accepted request. Owner: cancel an accepted one.' })
  @ApiOkResponse({ type: RentalRequestEntity })
  cancel(@CurrentUser() user: UserEntity, @Id id: string) {
    return this.requests.act(user.id, id, 'cancel');
  }
}

/** The owner's inbox of requests for items in their shop (PRD RENT-04). */
@ApiTags('rental requests')
@ApiBearerAuth()
@Controller('shops/mine/requests')
export class IncomingRequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Get()
  @ApiOperation({ summary: 'Requests for my items, newest first' })
  @ApiOkResponse({ type: RentalRequestEntity, isArray: true })
  list(@CurrentUser() user: UserEntity, @Query() query: RequestListDto) {
    return this.requests.listIncoming(user.id, query);
  }
}
