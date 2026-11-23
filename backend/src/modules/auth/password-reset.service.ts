import { createHash, randomBytes } from 'node:crypto';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { hashPassword } from '../../common/password.js';
import { env } from '../../config/env.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import { UsersService } from '../users/users.service.js';

/** How long an emailed link works. */
export const RESET_TTL_MS = 30 * 60_000;
/** No new email for an account within this time of the last one. */
const RESEND_AFTER_MS = 60_000;
/** At most this many emails per account per hour. */
const HOURLY_LIMIT = 5;

export const FORGOT_MESSAGE = 'If an account uses that email, we sent it a link to reset the password.';
export const INVALID_LINK = 'This reset link is invalid or has expired. Ask for a new one.';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

/** The link in the email. The token is in the fragment, so it never reaches a server log. */
export const resetLink = (token: string) => `${env.frontendOrigin}/reset-password#token=${token}`;

/**
 * "Forgot password" (PRD AUTH-03). The answer to a request never says whether the email has an
 * account. Links are single use, expire after 30 minutes, and a newer link replaces older ones.
 * Setting a new password signs the account out everywhere.
 */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly mail: MailService,
  ) {}

  async request(email: string): Promise<{ message: string }> {
    const user = await this.users.findByEmail(email);
    if (!user || user.status !== 'active') return { message: FORGOT_MESSAGE };

    const db = this.prisma.db.orm.public;
    const now = Date.now();
    const recent = await db.PasswordResetToken.where({ userId: user.id })
      .where((t) => t.createdAt.gt(new Date(now - 3_600_000)))
      .orderBy((t) => t.createdAt.desc())
      .all();
    if (recent.length >= HOURLY_LIMIT || (recent[0] && now - recent[0].createdAt.getTime() < RESEND_AFTER_MS)) {
      return { message: FORGOT_MESSAGE };
    }

    const token = randomBytes(32).toString('base64url');
    await this.prisma.db.transaction(async (tx) => {
      // Only the newest link works.
      await tx.orm.public.PasswordResetToken.where({ userId: user.id })
        .where((t) => t.usedAt.isNull())
        .updateAll({ usedAt: new Date(now) });
      await tx.orm.public.PasswordResetToken.create({ userId: user.id, tokenHash: sha256(token), expiresAt: new Date(now + RESET_TTL_MS) });
    });

    const profile = await db.UserProfile.where({ userId: user.id }).first();
    const greeting = profile ? `Hi ${profile.fullName.split(' ')[0]},` : 'Hi,';
    // Not awaited, so a known email answers as fast as an unknown one.
    this.deliver({
      to: user.email,
      subject: 'Reset your Renta password',
      text: `${greeting}\n\nSomeone asked to reset the password for your Renta account. If it was you, use the button below within 30 minutes. The link works once.\n\nIf you didn't ask, ignore this email. Your password stays the same.`,
      action: { label: 'Choose a new password', url: resetLink(token) },
    });
    return { message: FORGOT_MESSAGE };
  }

  async reset(token: string, password: string): Promise<void> {
    const passwordHash = await hashPassword(password);
    const email = await this.prisma.db.transaction(async (tx) => {
      const stored = await tx.orm.public.PasswordResetToken.where({ tokenHash: sha256(token) }).forUpdate().first();
      if (!stored || stored.usedAt || stored.expiresAt.getTime() <= Date.now()) throw this.invalid();
      const user = await tx.orm.public.User.where({ id: stored.userId }).first();
      if (!user || user.status !== 'active') throw this.invalid();
      const now = new Date();
      await tx.orm.public.User.where({ id: user.id }).update({ passwordHash });
      await tx.orm.public.PasswordResetToken.where({ userId: user.id })
        .where((t) => t.usedAt.isNull())
        .updateAll({ usedAt: now });
      await tx.orm.public.RefreshToken.where({ userId: user.id })
        .where((t) => t.revokedAt.isNull())
        .updateAll({ revokedAt: now });
      return user.email;
    });
    this.deliver({
      to: email,
      subject: 'Your Renta password was changed',
      text: "Your Renta password was just changed, and you were signed out on every device.\n\nIf this wasn't you, reset your password again right away and contact support.",
      action: { label: 'Sign in', url: `${env.frontendOrigin}/signin` },
    });
  }

  /** Emails go out after the change is saved; a failure is logged, never shown to the requester. */
  private deliver(email: Parameters<MailService['send']>[0]) {
    this.mail.send(email).catch((error: unknown) => this.logger.error(`Could not send "${email.subject}": ${String(error)}`));
  }

  private invalid() {
    return new BadRequestException({ message: INVALID_LINK, errors: ['token is invalid or expired'] });
  }
}
