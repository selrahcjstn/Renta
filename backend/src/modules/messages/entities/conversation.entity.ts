import { ApiProperty } from '@nestjs/swagger';

/** The other side of a thread: the shop for a renter, the renter for the shop's owner. */
export class CounterpartEntity {
  @ApiProperty({ enum: ['shop', 'renter'] }) kind: 'shop' | 'renter';
  @ApiProperty({ format: 'uuid', description: 'The shop id, or the renter user id' }) id: string;
  @ApiProperty() name: string;
  @ApiProperty({ nullable: true, type: String }) imageUrl: string | null;
}

export class ConversationItemEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() name: string;
  @ApiProperty() categorySlug: string;
  @ApiProperty({ example: '500.00' }) rentalRate: string;
  @ApiProperty({ enum: ['hour', 'day', 'week', 'month'] }) rateUnit: string;
  @ApiProperty({ nullable: true, type: String }) coverUrl: string | null;
}

export class ConversationRequestEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ enum: ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'] }) status: string;
}

export class LastMessageEntity {
  @ApiProperty() body: string;
  @ApiProperty() at: Date;
  @ApiProperty({ description: 'Sent by the viewer' }) mine: boolean;
}

export class ConversationEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ enum: ['renter', 'owner'], description: "The viewer's side" }) role: 'renter' | 'owner';
  @ApiProperty({ type: CounterpartEntity }) with: CounterpartEntity;
  @ApiProperty({ type: ConversationItemEntity, nullable: true }) item: ConversationItemEntity | null;
  @ApiProperty({ type: ConversationRequestEntity, nullable: true }) rentalRequest: ConversationRequestEntity | null;
  @ApiProperty({ type: LastMessageEntity, nullable: true }) lastMessage: LastMessageEntity | null;
  @ApiProperty({ description: 'Messages from the other side the viewer has not read (capped at 100)' }) unread: number;
  @ApiProperty() updatedAt: Date;
}

export class MessageEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() body: string;
  @ApiProperty() at: Date;
  @ApiProperty({ description: 'Sent by the viewer' }) mine: boolean;
}

export class MessagePageEntity {
  @ApiProperty({ type: [MessageEntity], description: 'Oldest first' }) messages: MessageEntity[];
  @ApiProperty({ description: 'Older messages exist' }) hasMore: boolean;
}

export class UnreadEntity {
  @ApiProperty({ description: 'Threads with unread messages' }) conversations: number;
}
