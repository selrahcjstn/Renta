import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { WRITE_LIMITS } from '../../common/throttling.js';
import { UserThrottlerGuard } from '../../common/user-throttler.guard.js';
import { Public } from '../../common/public.decorator.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { CreateReviewDto, ReviewPageDto } from './dto/review.dto.js';
import { RentalReviewEntity, ShopReviewsEntity } from './entities/review.entity.js';
import { ReviewsService } from './reviews.service.js';

const Id = (name: string) => Param(name, ParseUUIDPipe);

/** Reviews of shops after completed rentals (PRD 5.11). */
@ApiTags('reviews')
@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get('rental-requests/:id/review')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'The review of this rental, and whether the viewer can leave one' })
  @ApiOkResponse({ type: RentalReviewEntity })
  forRental(@CurrentUser() user: UserEntity, @Id('id') id: string) {
    return this.reviews.forRental(user.id, id);
  }

  @Post('rental-requests/:id/review')
  @UseGuards(UserThrottlerGuard)
  @Throttle(WRITE_LIMITS.review)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Renter: review the shop after a completed rental (once)' })
  @ApiCreatedResponse({ type: RentalReviewEntity })
  create(@CurrentUser() user: UserEntity, @Id('id') id: string, @Body() dto: CreateReviewDto) {
    return this.reviews.create(user.id, id, dto);
  }

  @Public()
  @Get('shops/:id/reviews')
  @ApiOperation({ summary: "A shop's reviews, newest first, with its rating" })
  @ApiOkResponse({ type: ShopReviewsEntity })
  forShop(@Id('id') id: string, @Query() query: ReviewPageDto) {
    return this.reviews.forShop(id, query.before);
  }
}
