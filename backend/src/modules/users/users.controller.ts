import { Body, Controller, Delete, Patch, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { WRITE_LIMITS } from '../../common/throttling.js';
import { UserThrottlerGuard } from '../../common/user-throttler.guard.js';
import { MAX_IMAGE_BYTES, type UploadedImage } from '../storage/image.js';
import { UpdateEmailNotificationsDto, UpdateProfileDto } from './dto/update-profile.dto.js';
import { UserEntity } from './entities/user.entity.js';
import { UsersService } from './users.service.js';

/** Multer keeps the upload in memory and stops reading past the size limit (plus one byte to detect "too big"). */
export const imageUpload = (field: string) =>
  FileInterceptor(field, { limits: { fileSize: MAX_IMAGE_BYTES + 1, files: 1 } });

export const IMAGE_BODY = {
  schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } }, required: ['file'] },
};

@ApiTags('users')
@ApiBearerAuth()
@Controller('users/me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Patch()
  @ApiOperation({ summary: 'Update my name or phone number' })
  @ApiOkResponse({ type: UserEntity })
  update(@CurrentUser() user: UserEntity, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(user.id, dto);
  }

  @Patch('email-notifications')
  @ApiOperation({ summary: 'Turn kinds of event email on or off' })
  @ApiOkResponse({ type: UserEntity })
  updateEmailNotifications(@CurrentUser() user: UserEntity, @Body() dto: UpdateEmailNotificationsDto) {
    return this.users.updateEmailNotifications(user.id, dto);
  }

  @Post('avatar')
  @UseGuards(UserThrottlerGuard)
  @Throttle(WRITE_LIMITS.photo)
  @UseInterceptors(imageUpload('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody(IMAGE_BODY)
  @ApiOperation({ summary: 'Upload my profile photo (JPEG, PNG or WebP, up to 5 MB)' })
  @ApiOkResponse({ type: UserEntity })
  uploadAvatar(@CurrentUser() user: UserEntity, @UploadedFile() file?: UploadedImage) {
    return this.users.setAvatar(user.id, file);
  }

  @Delete('avatar')
  @ApiOperation({ summary: 'Remove my profile photo' })
  @ApiOkResponse({ type: UserEntity })
  removeAvatar(@CurrentUser() user: UserEntity) {
    return this.users.removeAvatar(user.id);
  }
}
