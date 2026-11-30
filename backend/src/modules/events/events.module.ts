import { Module } from '@nestjs/common';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

/** Live updates over server-sent events, fed by PostgreSQL NOTIFY (see live-events.ts). */
@Module({
  controllers: [EventsController],
  providers: [EventsService],
})
export class EventsModule {}
