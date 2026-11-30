import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { BadRequestException, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { env } from '../../config/env.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import { signInCodeEmail } from '../mail/templates.js';
import type { UserRow } from '../users/entities/user.entity.js';

type Client = Pick<PrismaService['db'], 'orm'>;

/** The cookie that marks a browser as remembered. Sent only to the auth routes, like the refresh cookie. */
export const DEVICE_COOKIE = 'renta_device';
export const DEVICE_TTL_MS = 30 * 86_400_000;
export const CODE_TTL_MS = 10 * 60_000;
/** Wrong codes allowed per email; the next wrong one ends the code. */
export const CODE_ATTEMPTS = 5;
/** No new email for an account within this time of the last one. */
const RESEND_AFTER_MS = 60_000;
/** At most this many sign-in emails per account per hour. */
const HOURLY_LIMIT = 5;

export const INVALID_SIGN_IN_CODE = 'That code is wrong or has expired. Check the newest email from Renta, or sign in again.';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
/** Keyed, so a copy of the table can't be turned back into codes. */
const codeHash = (challengeId: string, code: string) => createHmac('sha256', env.jwtRefreshSecret).update(`sign-in-code:${challengeId}:${code}`).digest('hex');
const sameHash = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const clip = (value: string | undefined, max: number) => (value ? value.slice(0, max) : null);

/**
 * Forgets remembered browsers (a password change, a reset, a suspension, a deactivation), so the
 * next password sign-in on them asks for a code. `keepToken` spares the browser making the change.
 */
export async function forgetDevices(client: Client, userId: string, keepToken?: string): Promise<void> {
  const keep = keepToken ? sha256(keepToken) : null;
  await client.orm.public.TrustedDevice.where({ userId })
    .where((d) => d.revokedAt.isNull())
    .where((d) => (keep ? d.tokenHash.neq(keep) : d.tokenHash.isNotNull()))
    .updateAll({ revokedAt: new Date() });
}

/**
 * The sign-in code on new browsers (PRD AUTH-08). A correct password from a browser Renta doesn't
 * remember gets a 6-digit code by email instead of a session; entering it signs in and remembers
 * the browser for 30 days. Google sign-in never asks.
 */
@Injectable()
export class SignInCodeService {
  private readonly logger = new Logger(SignInCodeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  /** Whether this browser's cookie remembers this account. */
  async isTrusted(userId: string, rawToken: string | undefined): Promise<boolean> {
    if (!rawToken) return false;
    const db = this.prisma.db.orm.public;
    const device = await db.TrustedDevice.where({ tokenHash: sha256(rawToken) }).first();
    if (!device || device.userId !== userId || device.revokedAt || device.expiresAt.getTime() <= Date.now()) return false;
    await db.TrustedDevice.where({ id: device.id }).update({ lastUsedAt: new Date() });
    return true;
  }

  /** Remembers a browser. The raw token goes in the cookie; only its hash is stored. */
  async trust(client: Client, userId: string, userAgent: string | undefined): Promise<{ token: string; expiresAt: Date }> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + DEVICE_TTL_MS);
    await client.orm.public.TrustedDevice.create({ userId, tokenHash: sha256(token), userAgent: clip(userAgent, 500), expiresAt });
    return { token, expiresAt };
  }

  /**
   * Starts a sign-in that needs a code and returns its id. Signing in again within a minute, or
   * after five emails in an hour, reuses the open code instead of sending another email.
   */
  async challenge(user: UserRow, userAgent: string | undefined): Promise<string> {
    const recent = await this.recent(user.id);
    const open = recent.find((c) => !c.usedAt && c.expiresAt.getTime() > Date.now());
    if (open && (recent.length >= HOURLY_LIMIT || Date.now() - open.createdAt.getTime() < RESEND_AFTER_MS)) return open.id;
    if (recent.length >= HOURLY_LIMIT) throw this.tooMany('We sent several codes already. Try again in an hour, or reset your password.');
    return this.send(user, userAgent);
  }

  /** A new code for an open sign-in; the old one stops working. */
  async resend(challengeId: string, userAgent: string | undefined): Promise<string> {
    const db = this.prisma.db.orm.public;
    const current = await db.SignInChallenge.where({ id: challengeId }).first();
    if (!current || current.usedAt || current.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException({ message: 'This sign-in has expired. Sign in again to get a new code.', errors: ['challengeId is invalid or expired'] });
    }
    const recent = await this.recent(current.userId);
    if (Date.now() - recent[0]!.createdAt.getTime() < RESEND_AFTER_MS) throw this.tooMany('Wait a minute before asking for a new code.');
    if (recent.length >= HOURLY_LIMIT) throw this.tooMany('We sent several codes already. Try again in an hour, or reset your password.');
    const user = await db.User.where({ id: current.userId }).first();
    if (!user || user.status !== 'active') throw new BadRequestException({ message: INVALID_SIGN_IN_CODE, errors: ['challengeId is invalid or expired'] });
    return this.send(user, userAgent);
  }

  /**
   * Checks a code inside the caller's transaction. Returns the account on success and ends the
   * code; a wrong code counts against it and returns null, so the caller can commit and refuse.
   */
  async verify(client: Client, challengeId: string, code: string): Promise<UserRow | null> {
    const db = client.orm.public;
    const challenge = await db.SignInChallenge.where({ id: challengeId }).forUpdate().first();
    if (!challenge || challenge.usedAt || challenge.expiresAt.getTime() <= Date.now()) return null;
    if (!sameHash(codeHash(challenge.id, code), challenge.codeHash)) {
      const attempts = challenge.attempts + 1;
      await db.SignInChallenge.where({ id: challenge.id }).update({ attempts, usedAt: attempts >= CODE_ATTEMPTS ? new Date() : null });
      return null;
    }
    await db.SignInChallenge.where({ id: challenge.id }).update({ usedAt: new Date() });
    const user = await db.User.where({ id: challenge.userId }).first();
    return user && user.status === 'active' ? user : null;
  }

  private recent(userId: string) {
    return this.prisma.db.orm.public.SignInChallenge.where({ userId })
      .where((c) => c.createdAt.gt(new Date(Date.now() - 3_600_000)))
      .orderBy((c) => c.createdAt.desc())
      .all();
  }

  /** Ends the account's open codes, saves a new one and emails it. */
  private async send(user: UserRow, userAgent: string | undefined): Promise<string> {
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const id = randomUUID();
    await this.prisma.db.transaction(async (tx) => {
      const now = new Date();
      await tx.orm.public.SignInChallenge.where({ userId: user.id })
        .where((c) => c.usedAt.isNull())
        .updateAll({ usedAt: now });
      await tx.orm.public.SignInChallenge.create({ id, userId: user.id, codeHash: codeHash(id, code), expiresAt: new Date(now.getTime() + CODE_TTL_MS) });
    });
    const profile = await this.prisma.db.orm.public.UserProfile.where({ userId: user.id }).first();
    const email = signInCodeEmail({ to: user.email, firstName: profile?.fullName.split(' ')[0] ?? null, code, minutes: CODE_TTL_MS / 60_000, userAgent });
    // The log leaves out the subject, which holds the code.
    this.mail.send(email).catch((error: unknown) => this.logger.error(`Could not send a sign-in code: ${String(error)}`));
    return id;
  }

  private tooMany(message: string) {
    return new HttpException({ message, errors: ['too many sign-in codes'] }, HttpStatus.TOO_MANY_REQUESTS);
  }
}
