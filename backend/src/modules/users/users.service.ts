import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { StorageService } from '../storage/storage.service.js';
import type { UpdateEmailNotificationsDto, UpdateProfileDto } from './dto/update-profile.dto.js';
import { UserEntity, type UserRow } from './entities/user.entity.js';

type Client = Pick<PrismaService['db'], 'orm'>;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  /** Includes the password hash. Only for the auth module. */
  findByEmail(email: string, client: Client = this.prisma.db) {
    return client.orm.public.User.where({ email: normalizeEmail(email) }).first();
  }

  findByGoogleSub(sub: string, client: Client = this.prisma.db) {
    return client.orm.public.User.where({ googleSub: sub }).first();
  }

  /** Includes the password hash. Only for the auth module. */
  findById(id: string, client: Client = this.prisma.db) {
    return client.orm.public.User.where({ id }).first();
  }

  async findActiveById(id: string): Promise<UserEntity | null> {
    const user = await this.findById(id);
    return user?.status === 'active' ? this.toEntity(user) : null;
  }

  /** Creates the account and its profile together. Pass a transaction client. */
  async create(
    client: Client,
    input: { email: string; passwordHash: string | null; googleSub: string | null; fullName: string; avatarUrl?: string | null },
  ): Promise<UserRow> {
    const user = await client.orm.public.User.create({
      email: normalizeEmail(input.email),
      passwordHash: input.passwordHash,
      googleSub: input.googleSub,
      role: 'renter',
    });
    await client.orm.public.UserProfile.create({
      userId: user.id,
      fullName: input.fullName.trim(),
      avatarUrl: input.avatarUrl ?? null,
    });
    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<UserEntity> {
    const changes: { fullName?: string; phone?: string | null } = {};
    if (dto.fullName !== undefined) changes.fullName = dto.fullName;
    if (dto.phone !== undefined) changes.phone = dto.phone;
    if (Object.keys(changes).length === 0) throw new BadRequestException('Nothing to update');
    await this.prisma.db.orm.public.UserProfile.where({ userId }).update(changes);
    return this.entityById(userId);
  }

  /** Stores the new photo first, then swaps it in and deletes the old one, so a failed upload never loses the old photo. */
  async setAvatar(userId: string, file: { buffer: Buffer; size: number } | undefined): Promise<UserEntity> {
    const key = await this.storage.saveImage(file, 'avatars');
    const previous = await this.prisma.db.orm.public.UserProfile.where({ userId }).first();
    await this.prisma.db.orm.public.UserProfile.where({ userId }).update({ avatarUrl: key });
    await this.storage.remove(previous?.avatarUrl);
    return this.entityById(userId);
  }

  async removeAvatar(userId: string): Promise<UserEntity> {
    const previous = await this.prisma.db.orm.public.UserProfile.where({ userId }).first();
    await this.prisma.db.orm.public.UserProfile.where({ userId }).update({ avatarUrl: null });
    await this.storage.remove(previous?.avatarUrl);
    return this.entityById(userId);
  }

  async updateEmailNotifications(userId: string, dto: UpdateEmailNotificationsDto): Promise<UserEntity> {
    const changes: { emailRequests?: boolean; emailAgreements?: boolean; emailReminders?: boolean; emailMessages?: boolean } = {};
    if (dto.requests !== undefined) changes.emailRequests = dto.requests;
    if (dto.agreements !== undefined) changes.emailAgreements = dto.agreements;
    if (dto.reminders !== undefined) changes.emailReminders = dto.reminders;
    if (dto.messages !== undefined) changes.emailMessages = dto.messages;
    if (Object.keys(changes).length > 0) await this.prisma.db.orm.public.UserProfile.where({ userId }).update(changes);
    return this.entityById(userId);
  }

  async toEntity(user: UserRow, client: Client = this.prisma.db): Promise<UserEntity> {
    const profile = await client.orm.public.UserProfile.where({ userId: user.id }).first();
    return UserEntity.from(user, profile);
  }

  private async entityById(userId: string): Promise<UserEntity> {
    const user = await this.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    return this.toEntity(user);
  }
}
