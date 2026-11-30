import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { WRITE_LIMITS } from '../../common/throttling.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { MessagePageDto, SendMessageDto, StartConversationDto } from './dto/message.dto.js';
import { ConversationEntity, MessageEntity, MessagePageEntity, UnreadEntity } from './entities/conversation.entity.js';
import { UserThrottlerGuard } from '../../common/user-throttler.guard.js';
import { MessagesService } from './messages.service.js';

/** Messages a minute one account can send. */
const SEND_RATE_LIMIT = Number(process.env['MESSAGE_RATE_LIMIT'] ?? 20);
const Id = Param('id', ParseUUIDPipe);

/** Private conversations between renters and shops (PRD 5.7). Signed-in participants only. */
@ApiTags('messages')
@ApiBearerAuth()
@Controller('conversations')
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @Get()
  @ApiOperation({ summary: 'My conversations, most recent first' })
  @ApiOkResponse({ type: ConversationEntity, isArray: true })
  list(@CurrentUser() user: UserEntity) {
    return this.messages.list(user.id);
  }

  @Get('unread')
  @ApiOperation({ summary: 'How many conversations have unread messages' })
  @ApiOkResponse({ type: UnreadEntity })
  async unread(@CurrentUser() user: UserEntity): Promise<UnreadEntity> {
    return { conversations: await this.messages.unreadCount(user.id) };
  }

  @Post()
  @UseGuards(UserThrottlerGuard)
  @Throttle(WRITE_LIMITS.conversation)
  @HttpCode(200)
  @ApiOperation({ summary: 'Open the conversation for a shop, an item or a request (created on first use)' })
  @ApiOkResponse({ type: ConversationEntity })
  start(@CurrentUser() user: UserEntity, @Body() dto: StartConversationDto) {
    return this.messages.start(user.id, dto);
  }

  @Get(':id')
  @ApiOkResponse({ type: ConversationEntity })
  get(@CurrentUser() user: UserEntity, @Id id: string) {
    return this.messages.get(user.id, id);
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'A page of messages, oldest first; pass `before` for older ones' })
  @ApiOkResponse({ type: MessagePageEntity })
  page(@CurrentUser() user: UserEntity, @Id id: string, @Query() query: MessagePageDto) {
    return this.messages.messages(user.id, id, query);
  }

  @Post(':id/messages')
  @UseGuards(UserThrottlerGuard)
  @Throttle({ default: { limit: SEND_RATE_LIMIT, ttl: 60_000 } })
  @ApiOperation({ summary: 'Send a text message (rate limited)' })
  @ApiOkResponse({ type: MessageEntity })
  send(@CurrentUser() user: UserEntity, @Id id: string, @Body() dto: SendMessageDto) {
    return this.messages.send(user.id, id, dto.body);
  }

  @Post(':id/read')
  @HttpCode(204)
  @ApiOperation({ summary: 'Mark the conversation as read up to now' })
  @ApiNoContentResponse()
  read(@CurrentUser() user: UserEntity, @Id id: string) {
    return this.messages.markRead(user.id, id);
  }
}
