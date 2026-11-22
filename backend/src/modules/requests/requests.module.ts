import { Module } from '@nestjs/common';
import { AgreementsController } from './agreements.controller.js';
import { AgreementsService } from './agreements.service.js';
import { IncomingRequestsController, RequestsController } from './requests.controller.js';
import { RequestsService } from './requests.service.js';

@Module({
  controllers: [RequestsController, IncomingRequestsController, AgreementsController],
  providers: [RequestsService, AgreementsService],
})
export class RequestsModule {}
