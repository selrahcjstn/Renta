import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { NotificationPageDto } from './dto/notification.dto.js';
import { NotificationPageEntity, UnreadCountEntity } from './entities/notification.entity.js';
import { NotificationsService } from './notifications.service.js';

/** My in-app notifications (PRD 5.10). */
@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'My notifications, newest first, 20 at a time' })
  @ApiOkResponse({ type: NotificationPageEntity })
  page(@CurrentUser() user: UserEntity, @Query() query: NotificationPageDto) {
    return this.notifications.page(user.id, query.before);
  }

  @Get('unread')
  @ApiOperation({ summary: 'How many notifications are unread' })
  @ApiOkResponse({ type: UnreadCountEntity })
  async unread(@CurrentUser() user: UserEntity): Promise<UnreadCountEntity> {
    return { count: await this.notifications.unreadCount(user.id) };
  }

  @Post('read-all')
  @HttpCode(204)
  @ApiOperation({ summary: 'Mark every notification read' })
  @ApiNoContentResponse()
  readAll(@CurrentUser() user: UserEntity) {
    return this.notifications.markAllRead(user.id);
  }

  @Post(':id/read')
  @HttpCode(204)
  @ApiOperation({ summary: 'Mark one notification read' })
  @ApiNoContentResponse()
  read(@CurrentUser() user: UserEntity, @Param('id', ParseUUIDPipe) id: string) {
    return this.notifications.markRead(user.id, id);
  }
}
