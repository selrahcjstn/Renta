import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { WRITE_LIMITS } from '../../common/throttling.js';
import { UserThrottlerGuard } from '../../common/user-throttler.guard.js';
import { OptionalAuth } from '../../common/public.decorator.js';
import type { UploadedImage } from '../storage/image.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { IMAGE_BODY, imageUpload } from '../users/users.controller.js';
import { CreateShopDto, ShopStatusDto, UpdateShopDto } from './dto/shop.dto.js';
import { ShopEntity } from './entities/shop.entity.js';
import { ShopsService } from './shops.service.js';

@ApiTags('shops')
@Controller('shops')
export class ShopsController {
  constructor(private readonly shops: ShopsService) {}

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Open my shop; makes me an owner (one shop per account for now)' })
  @ApiCreatedResponse({ type: ShopEntity })
  create(@CurrentUser() user: UserEntity, @Body() dto: CreateShopDto) {
    return this.shops.create(user.id, dto);
  }

  @ApiBearerAuth()
  @Get('mine')
  @ApiOperation({ summary: 'My shop, with its full address' })
  @ApiOkResponse({ type: ShopEntity })
  mine(@CurrentUser() user: UserEntity) {
    return this.shops.mine(user.id);
  }

  @ApiBearerAuth()
  @Patch('mine')
  @ApiOperation({ summary: 'Update my shop' })
  @ApiOkResponse({ type: ShopEntity })
  update(@CurrentUser() user: UserEntity, @Body() dto: UpdateShopDto) {
    return this.shops.update(user.id, dto);
  }

  @ApiBearerAuth()
  @Patch('mine/status')
  @ApiOperation({ summary: 'Pause (hide) or resume my shop' })
  @ApiOkResponse({ type: ShopEntity })
  setStatus(@CurrentUser() user: UserEntity, @Body() dto: ShopStatusDto) {
    return this.shops.setStatus(user.id, dto.status);
  }

  @ApiBearerAuth()
  @Post('mine/logo')
  @UseGuards(UserThrottlerGuard)
  @Throttle(WRITE_LIMITS.photo)
  @UseInterceptors(imageUpload('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody(IMAGE_BODY)
  @ApiOperation({ summary: 'Upload my shop logo (JPEG, PNG or WebP, up to 5 MB)' })
  @ApiOkResponse({ type: ShopEntity })
  uploadLogo(@CurrentUser() user: UserEntity, @UploadedFile() file?: UploadedImage) {
    return this.shops.setLogo(user.id, file);
  }

  @ApiBearerAuth()
  @Delete('mine/logo')
  @ApiOperation({ summary: 'Remove my shop logo' })
  @ApiOkResponse({ type: ShopEntity })
  removeLogo(@CurrentUser() user: UserEntity) {
    return this.shops.removeLogo(user.id);
  }

  @OptionalAuth()
  @Get(':id')
  @ApiOperation({ summary: 'A public shop profile (active shops only; no street address)' })
  @ApiOkResponse({ type: ShopEntity })
  byId(@Param('id', ParseUUIDPipe) id: string, @Req() req: Request & { user?: UserEntity }) {
    return this.shops.publicById(id, req.user?.id ?? null);
  }
}
