import { ApiProperty } from '@nestjs/swagger';

export class RatingSummaryEntity {
  @ApiProperty({ example: '4.5', description: 'One decimal, as text' }) average: string;
  @ApiProperty() count: number;
}

/** A review as anyone sees it: the author's first name and initial only. */
export class ReviewEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ minimum: 1, maximum: 5 }) rating: number;
  @ApiProperty({ nullable: true, type: String }) comment: string | null;
  @ApiProperty({ example: 'Ana R.' }) authorName: string;
  @ApiProperty({ example: 'Canon EOS 250D' }) itemName: string;
  @ApiProperty() createdAt: Date;
}

export class ShopReviewsEntity {
  @ApiProperty({ type: RatingSummaryEntity, nullable: true, description: 'Null until the shop has a review' }) rating: RatingSummaryEntity | null;
  @ApiProperty({ type: [ReviewEntity], description: 'Newest first, 10 at a time' }) reviews: ReviewEntity[];
  @ApiProperty() hasMore: boolean;
}

/** The review of one rental, if the renter left one. */
export class RentalReviewEntity {
  @ApiProperty({ description: 'The viewer may leave a review now' }) canReview: boolean;
  @ApiProperty({ type: ReviewEntity, nullable: true }) review: ReviewEntity | null;
}
