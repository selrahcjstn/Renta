import { Module } from '@nestjs/common';
import { IncomingRequestsController, RequestsController } from './requests.controller.js';
import { RequestsService } from './requests.service.js';

@Module({
  controllers: [RequestsController, IncomingRequestsController],
  providers: [RequestsService],
})
export class RequestsModule {}
