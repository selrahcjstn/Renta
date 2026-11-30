import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class TokenCleanupService {
  private readonly logger = new Logger(TokenCleanupService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async purgeExpired() {
    const deleted = await this.prisma.db.orm.public.RefreshToken.where(
      (token) => token.expiresAt.lt(new Date()),
    ).deleteAndCount();
    // Used or not, reset links are removed a day after they expire.
    const resets = await this.prisma.db.orm.public.PasswordResetToken.where(
      (token) => token.expiresAt.lt(new Date(Date.now() - 86_400_000)),
    ).deleteAndCount();
    // Sign-in codes likewise; remembered browsers a day after they expire or are forgotten.
    const codes = await this.prisma.db.orm.public.SignInChallenge.where(
      (challenge) => challenge.expiresAt.lt(new Date(Date.now() - 86_400_000)),
    ).deleteAndCount();
    const dayAgo = new Date(Date.now() - 86_400_000);
    const devices =
      (await this.prisma.db.orm.public.TrustedDevice.where((device) => device.expiresAt.lt(dayAgo)).deleteAndCount()) +
      (await this.prisma.db.orm.public.TrustedDevice.where((device) => device.revokedAt.lt(dayAgo)).deleteAndCount());
    this.logger.log(`Purged ${deleted} expired refresh tokens, ${resets} old password reset links, ${codes} old sign-in codes and ${devices} remembered browsers`);
    return deleted;
  }
}
