import { ApiProperty } from '@nestjs/swagger';

export class NotificationEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ example: 'request.created' }) type: string;
  @ApiProperty({ example: 'New request for Canon EOS 250D' }) title: string;
  @ApiProperty({ nullable: true, type: String }) body: string | null;
  @ApiProperty({ nullable: true, type: String, example: '/app/rentals/…', description: 'App path to open' }) link: string | null;
  @ApiProperty({ nullable: true, type: Date }) readAt: Date | null;
  @ApiProperty() createdAt: Date;
}

export class NotificationPageEntity {
  @ApiProperty({ type: [NotificationEntity], description: 'Newest first' }) notifications: NotificationEntity[];
  @ApiProperty() hasMore: boolean;
  @ApiProperty({ description: 'Unread notifications in total' }) unread: number;
}

export class UnreadCountEntity {
  @ApiProperty() count: number;
}
