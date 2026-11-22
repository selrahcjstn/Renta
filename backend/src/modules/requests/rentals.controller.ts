import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { RentalEntity } from './entities/rental.entity.js';
import { RentalsService } from './rentals.service.js';

const Id = Param('id', ParseUUIDPipe);

/** Handover, return and completion of the rental behind an accepted request (PRD 5.9). */
@ApiTags('rentals')
@ApiBearerAuth()
@Controller('rental-requests/:id/rental')
export class RentalsController {
  constructor(private readonly rentals: RentalsService) {}

  @Get()
  @ApiOperation({ summary: 'Where the rental stands, with the time of every step' })
  @ApiOkResponse({ type: RentalEntity })
  get(@CurrentUser() user: UserEntity, @Id id: string) {
    return this.rentals.get(user.id, id);
  }

  @Post('handover')
  @HttpCode(200)
  @ApiOperation({ summary: 'Owner: the item was handed over (needs a confirmed agreement)' })
  @ApiOkResponse({ type: RentalEntity })
  handover(@CurrentUser() user: UserEntity, @Id id: string) {
    return this.rentals.act(user.id, id, 'handover');
  }

  @Post('receive')
  @HttpCode(200)
  @ApiOperation({ summary: 'Renter: I received the item' })
  @ApiOkResponse({ type: RentalEntity })
  receive(@CurrentUser() user: UserEntity, @Id id: string) {
    return this.rentals.act(user.id, id, 'receive');
  }

  @Post('acknowledge-return')
  @HttpCode(200)
  @ApiOperation({ summary: "Renter: I returned the item (or, after the owner recorded it, I confirm it)" })
  @ApiOkResponse({ type: RentalEntity })
  acknowledgeReturn(@CurrentUser() user: UserEntity, @Id id: string) {
    return this.rentals.act(user.id, id, 'acknowledge-return');
  }

  @Post('return')
  @HttpCode(200)
  @ApiOperation({ summary: 'Owner: the item came back; completes the rental' })
  @ApiOkResponse({ type: RentalEntity })
  recordReturn(@CurrentUser() user: UserEntity, @Id id: string) {
    return this.rentals.act(user.id, id, 'return');
  }
}
