import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UserEntity, type UserRow } from './entities/user.entity.js';

type Client = Pick<PrismaService['db'], 'orm'>;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Includes the password hash. Only for the auth module. */
  findByEmail(email: string, client: Client = this.prisma.db) {
    return client.orm.public.User.where({ email: normalizeEmail(email) }).first();
  }

  findByGoogleSub(sub: string, client: Client = this.prisma.db) {
    return client.orm.public.User.where({ googleSub: sub }).first();
  }

  async findActiveById(id: string): Promise<UserEntity | null> {
    const user = await this.prisma.db.orm.public.User.where({ id }).first();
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

  async toEntity(user: UserRow, client: Client = this.prisma.db): Promise<UserEntity> {
    const profile = await client.orm.public.UserProfile.where({ userId: user.id }).first();
    return UserEntity.from(user, profile);
  }
}
