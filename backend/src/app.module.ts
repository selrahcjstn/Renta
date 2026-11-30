import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { JwtAuthGuard } from './common/jwt-auth.guard.js';
import { ApiThrottlerGuard, throttlerOptions } from './common/throttling.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { DiscoveryModule } from './modules/discovery/discovery.module.js';
import { EventsModule } from './modules/events/events.module.js';
import { MessagesModule } from './modules/messages/messages.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { ReviewsModule } from './modules/reviews/reviews.module.js';
import { RequestsModule } from './modules/requests/requests.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { ItemsModule } from './modules/items/items.module.js';
import { ShopsModule } from './modules/shops/shops.module.js';
import { StorageModule } from './modules/storage/storage.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

/**
 * Every route needs a valid access token unless it is marked @Public() or @OptionalAuth(), and
 * every route is rate limited per account or IP (ApiThrottlerGuard runs after the JWT guard).
 */
@Module({
  imports: [ScheduleModule.forRoot(), ThrottlerModule.forRootAsync({ useFactory: throttlerOptions }), PrismaModule, StorageModule, HealthModule, UsersModule, AuthModule, CategoriesModule, ShopsModule, ItemsModule, DiscoveryModule, RequestsModule, MessagesModule, NotificationsModule, ReviewsModule, ReportsModule, AdminModule, EventsModule],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: ApiThrottlerGuard },
  ],
})
export class AppModule {}
