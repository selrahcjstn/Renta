import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { hashPassword } from '../../common/password.js';
import { env } from '../../config/env.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { Email } from '../mail/layout.js';
import { MailService } from '../mail/mail.service.js';
import { passwordChangedEmail, passwordResetEmail } from '../mail/templates.js';
import { UsersService } from '../users/users.service.js';
import { forgetDevices } from './sign-in-code.service.js';

/** How long an emailed code and link work. */
export const RESET_TTL_MS = 30 * 60_000;
/** No new email for an account within this time of the last one. */
const RESEND_AFTER_MS = 60_000;
/** At most this many emails per account per hour. */
const HOURLY_LIMIT = 5;
/** Wrong codes allowed per email; the next wrong one ends the code and the link. */
export const CODE_ATTEMPTS = 5;

export const FORGOT_MESSAGE = 'If an account uses that email, we sent it a code and a link to reset the password.';
export const INVALID_LINK = 'This reset link is invalid or has expired. Ask for a new one.';
export const INVALID_CODE = 'That code is wrong or has expired. Check the newest email from Renta, or ask for a new code.';

type Client = Pick<PrismaService['db'], 'orm'>;

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
/**
 * A code has only a million values, so a plain hash could be reversed from a copy of the table.
 * Keying it with a server secret prevents that; the link's token hash makes it unique per email.
 */
const codeHash = (tokenHash: string, code: string) => createHmac('sha256', env.jwtRefreshSecret).update(`reset-code:${tokenHash}:${code}`).digest('hex');
const sameHash = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** The link in the email. The token is in the fragment, so it never reaches a server log. */
export const resetLink = (token: string) => `${env.frontendOrigin}/reset-password#token=${token}`;

/**
 * "Forgot password" (PRD AUTH-03). One email carries a 6-digit code and a link; either sets a new
 * password. The answer to a request never says whether the email has an account. Both work once,
 * expire after 30 minutes, and a newer email replaces older ones; five wrong codes end them.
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
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const tokenHash = sha256(token);
    await this.prisma.db.transaction(async (tx) => {
      // Only the newest email works.
      await tx.orm.public.PasswordResetToken.where({ userId: user.id })
        .where((t) => t.usedAt.isNull())
        .updateAll({ usedAt: new Date(now) });
      await tx.orm.public.PasswordResetToken.create({ userId: user.id, tokenHash, codeHash: codeHash(tokenHash, code), expiresAt: new Date(now + RESET_TTL_MS) });
    });

    // Not awaited, so a known email answers as fast as an unknown one.
    this.deliver(passwordResetEmail({ to: user.email, firstName: await this.firstName(user.id), code, link: resetLink(token), minutes: RESET_TTL_MS / 60_000 }));
    return { message: FORGOT_MESSAGE };
  }

  /** With the link from the email. */
  async reset(token: string, password: string): Promise<void> {
    const passwordHash = await hashPassword(password);
    const user = await this.prisma.db.transaction(async (tx) => {
      const stored = await tx.orm.public.PasswordResetToken.where({ tokenHash: sha256(token) }).forUpdate().first();
      if (!stored || stored.usedAt || stored.expiresAt.getTime() <= Date.now()) return null;
      return this.setPassword(tx, stored.userId, passwordHash);
    });
    if (!user) throw new BadRequestException({ message: INVALID_LINK, errors: ['token is invalid or expired'] });
    await this.confirm(user);
  }

  /** With the email address and the code from the email. Wrong codes count against that email. */
  async resetWithCode(email: string, code: string, password: string): Promise<void> {
    const passwordHash = await hashPassword(password);
    const account = await this.users.findByEmail(email);
    const user = await this.prisma.db.transaction(async (tx) => {
      if (!account || account.status !== 'active') return null;
      const stored = await tx.orm.public.PasswordResetToken.where({ userId: account.id })
        .where((t) => t.usedAt.isNull())
        .where((t) => t.expiresAt.gt(new Date()))
        .orderBy((t) => t.createdAt.desc())
        .forUpdate()
        .first();
      if (!stored) return null;
      if (!sameHash(codeHash(stored.tokenHash, code), stored.codeHash)) {
        const attempts = stored.attempts + 1;
        await tx.orm.public.PasswordResetToken.where({ id: stored.id }).update({ attempts, usedAt: attempts >= CODE_ATTEMPTS ? new Date() : null });
        return null;
      }
      return this.setPassword(tx, account.id, passwordHash);
    });
    if (!user) throw new BadRequestException({ message: INVALID_CODE, errors: ['code is invalid or expired'] });
    await this.confirm(user);
  }

  /** Sets the password, ends every reset email, signs out every device and forgets remembered browsers. Null if the account can't. */
  private async setPassword(tx: Client, userId: string, passwordHash: string) {
    const user = await tx.orm.public.User.where({ id: userId }).first();
    if (!user || user.status !== 'active') return null;
    const now = new Date();
    await tx.orm.public.User.where({ id: user.id }).update({ passwordHash });
    await tx.orm.public.PasswordResetToken.where({ userId: user.id })
      .where((t) => t.usedAt.isNull())
      .updateAll({ usedAt: now });
    await tx.orm.public.RefreshToken.where({ userId: user.id })
      .where((t) => t.revokedAt.isNull())
      .updateAll({ revokedAt: now });
    await forgetDevices(tx, user.id);
    return { id: user.id, email: user.email };
  }

  private async confirm(user: { id: string; email: string }) {
    this.deliver(passwordChangedEmail({ to: user.email, firstName: await this.firstName(user.id), signInUrl: `${env.frontendOrigin}/signin` }));
  }

  private async firstName(userId: string): Promise<string | null> {
    const profile = await this.prisma.db.orm.public.UserProfile.where({ userId }).first();
    return profile?.fullName.split(' ')[0] ?? null;
  }

  /**
   * Emails go out after the change is saved; a failure is logged, never shown to the requester.
   * The log leaves out the subject, which can hold a code.
   */
  private deliver(email: Email) {
    this.mail.send(email).catch((error: unknown) => this.logger.error(`Could not send a password email: ${String(error)}`));
  }
}
