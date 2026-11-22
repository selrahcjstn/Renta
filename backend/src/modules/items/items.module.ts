import { Module } from '@nestjs/common';
import { ShopsModule } from '../shops/shops.module.js';
import { ItemsService } from './items.service.js';
import { MyItemsController, PublicItemsController } from './items.controller.js';

@Module({
  imports: [ShopsModule],
  controllers: [MyItemsController, PublicItemsController],
  providers: [ItemsService],
})
export class ItemsModule {}
