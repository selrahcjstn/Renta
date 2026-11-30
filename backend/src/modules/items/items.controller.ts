import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { WRITE_LIMITS } from '../../common/throttling.js';
import { UserThrottlerGuard } from '../../common/user-throttler.guard.js';
import { OptionalAuth, Public } from '../../common/public.decorator.js';
import type { UploadedImage } from '../storage/image.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { IMAGE_BODY, imageUpload } from '../users/users.controller.js';
import { BlockDatesDto, CreateItemDto, ItemStatusDto, ReorderImagesDto, UpdateItemDto } from './dto/item.dto.js';
import { ItemEntity } from './entities/item.entity.js';
import { ItemsService } from './items.service.js';

const Id = (name: string) => Param(name, ParseUUIDPipe);

/** Owner listing management, under the owner's own shop. */
@ApiTags('items (owner)')
@ApiBearerAuth()
@Controller('shops/mine/items')
export class MyItemsController {
  constructor(private readonly items: ItemsService) {}

  @Get()
  @ApiOperation({ summary: 'All items in my shop, newest first, in every status' })
  @ApiOkResponse({ type: ItemEntity, isArray: true })
  list(@CurrentUser() user: UserEntity) {
    return this.items.listMine(user.id);
  }

  @Post()
  @UseGuards(UserThrottlerGuard)
  @Throttle(WRITE_LIMITS.listing)
  @ApiOperation({ summary: 'Create an item (a draft unless status is "active")' })
  @ApiCreatedResponse({ type: ItemEntity })
  create(@CurrentUser() user: UserEntity, @Body() dto: CreateItemDto) {
    return this.items.create(user.id, dto);
  }

  @Get(':itemId')
  @ApiOkResponse({ type: ItemEntity })
  get(@CurrentUser() user: UserEntity, @Id('itemId') itemId: string) {
    return this.items.getMine(user.id, itemId);
  }

  @Patch(':itemId')
  @ApiOperation({ summary: 'Edit an item' })
  @ApiOkResponse({ type: ItemEntity })
  update(@CurrentUser() user: UserEntity, @Id('itemId') itemId: string, @Body() dto: UpdateItemDto) {
    return this.items.update(user.id, itemId, dto);
  }

  @Patch(':itemId/status')
  @ApiOperation({ summary: 'Publish, mark unavailable, return to draft, or archive an item' })
  @ApiOkResponse({ type: ItemEntity })
  setStatus(@CurrentUser() user: UserEntity, @Id('itemId') itemId: string, @Body() dto: ItemStatusDto) {
    return this.items.setStatus(user.id, itemId, dto.status);
  }

  @Post(':itemId/images')
  @UseGuards(UserThrottlerGuard)
  @Throttle(WRITE_LIMITS.photo)
  @UseInterceptors(imageUpload('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody(IMAGE_BODY)
  @ApiOperation({ summary: 'Add a photo (JPEG, PNG or WebP, up to 5 MB; up to 8 per item)' })
  @ApiCreatedResponse({ type: ItemEntity })
  addImage(@CurrentUser() user: UserEntity, @Id('itemId') itemId: string, @UploadedFile() file?: UploadedImage) {
    return this.items.addImage(user.id, itemId, file);
  }

  @Patch(':itemId/images/order')
  @ApiOperation({ summary: 'Reorder photos; the first is the cover' })
  @ApiOkResponse({ type: ItemEntity })
  reorder(@CurrentUser() user: UserEntity, @Id('itemId') itemId: string, @Body() dto: ReorderImagesDto) {
    return this.items.reorderImages(user.id, itemId, dto.imageIds);
  }

  @Delete(':itemId/images/:imageId')
  @ApiOkResponse({ type: ItemEntity })
  removeImage(@CurrentUser() user: UserEntity, @Id('itemId') itemId: string, @Id('imageId') imageId: string) {
    return this.items.removeImage(user.id, itemId, imageId);
  }

  @Post(':itemId/blocks')
  @ApiOperation({ summary: 'Block dates when the item cannot be rented' })
  @ApiCreatedResponse({ type: ItemEntity })
  block(@CurrentUser() user: UserEntity, @Id('itemId') itemId: string, @Body() dto: BlockDatesDto) {
    return this.items.blockDates(user.id, itemId, dto);
  }

  @Delete(':itemId/blocks/:blockId')
  @ApiOkResponse({ type: ItemEntity })
  unblock(@CurrentUser() user: UserEntity, @Id('itemId') itemId: string, @Id('blockId') blockId: string) {
    return this.items.unblockDates(user.id, itemId, blockId);
  }
}

/** Public listing pages. */
@ApiTags('items')
@Controller()
export class PublicItemsController {
  constructor(private readonly items: ItemsService) {}

  @OptionalAuth()
  @Get('items/:id')
  @ApiOperation({ summary: 'A public item page (owners also see their own unpublished items)' })
  @ApiOkResponse({ type: ItemEntity })
  byId(@Id('id') id: string, @Req() req: Request & { user?: UserEntity }) {
    return this.items.publicById(id, req.user?.id ?? null);
  }

  @Public()
  @Get('shops/:id/items')
  @ApiOperation({ summary: "A shop's public listings, newest first" })
  @ApiOkResponse({ type: ItemEntity, isArray: true })
  forShop(@Id('id') id: string) {
    return this.items.publicForShop(id);
  }
}
