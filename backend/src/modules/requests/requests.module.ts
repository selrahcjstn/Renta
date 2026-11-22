import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { AgreementsController } from './agreements.controller.js';
import { AgreementsService } from './agreements.service.js';
import { RentalsController } from './rentals.controller.js';
import { RentalsService } from './rentals.service.js';
import { IncomingRequestsController, RequestsController } from './requests.controller.js';
import { RequestsService } from './requests.service.js';

@Module({
  imports: [NotificationsModule],
  controllers: [RequestsController, IncomingRequestsController, AgreementsController, RentalsController],
  providers: [RequestsService, AgreementsService, RentalsService],
})
export class RequestsModule {}
