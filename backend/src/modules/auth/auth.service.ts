import { createHash, randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { conflictOnUnique } from '../../common/db-errors.js';
import { hashPassword, verifyPassword } from '../../common/password.js';
import { env } from '../../config/env.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UserEntity, type UserRow } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { GoogleVerifier } from './google-verifier.service.js';
import { forgetDevices, INVALID_PASSWORD_CODE, INVALID_SIGN_IN_CODE, SignInCodeService } from './sign-in-code.service.js';

export interface SessionMeta {
  userAgent?: string;
  ipAddress?: string;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
  refreshTokenId: string;
  user: UserEntity;
  /** Set when this browser should be remembered from now on (a sign-up, or a correct sign-in code). */
  device?: { token: string; expiresAt: Date };
}

/** A password sign-in either opens a session, or needs the code emailed for this sign-in. */
export type LoginOutcome = { session: Session } | { challengeId: string };

type Client = Pick<PrismaService['db'], 'orm'>;

/** The passwords of a change; no current one when a Google-only account sets its first. */
type PasswordChange = { currentPassword?: string; newPassword: string };

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const clip = (value: string | undefined, max: number) => (value ? value.slice(0, max) : null);

export const INVALID_LOGIN = 'Invalid email or password';

@Injectable()
export class AuthService {
  /** Compared against when the email is unknown, so timing does not reveal which emails exist. */
  private readonly dummyHash = hashPassword(randomUUID());

  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly google: GoogleVerifier,
    private readonly signInCodes: SignInCodeService,
  ) {}

  async register(input: { fullName: string; email: string; password: string }, meta: SessionMeta): Promise<Session> {
    const passwordHash = await hashPassword(input.password);
    try {
      return await this.prisma.db.transaction(async (tx) => {
        if (await this.users.findByEmail(input.email, tx)) throw this.emailTaken();
        const user = await this.users.create(tx, {
          email: input.email,
          passwordHash,
          googleSub: null,
          fullName: input.fullName,
        });
        // The browser that signed up is remembered, so its next sign-in needs no code.
        const device = await this.signInCodes.trust(tx, user.id, meta.userAgent);
        return { ...(await this.openSession(tx, user, randomUUID(), meta)), device };
      });
    } catch (error) {
      // Two sign-ups racing for the same email: the unique index decides, never a 500.
      if (error instanceof ConflictException) throw error;
      return conflictOnUnique(error, this.emailTaken().message);
    }
  }

  /** A remembered browser signs straight in; any other gets a code by email (PRD AUTH-08). */
  async login(email: string, password: string, meta: SessionMeta, deviceToken: string | undefined): Promise<LoginOutcome> {
    const user = await this.users.findByEmail(email);
    const passwordOk = await verifyPassword(password, user?.passwordHash ?? (await this.dummyHash));
    if (!user || !user.passwordHash || user.status !== 'active' || !passwordOk) {
      throw new UnauthorizedException(INVALID_LOGIN);
    }
    if (!env.signInCodes || (await this.signInCodes.isTrusted(user.id, deviceToken))) {
      return { session: await this.openSession(this.prisma.db, user, randomUUID(), meta) };
    }
    return { challengeId: await this.signInCodes.challenge(user, meta.userAgent) };
  }

  /** Finishes a sign-in with the emailed code, and remembers the browser. */
  async verifySignInCode(challengeId: string, code: string, meta: SessionMeta): Promise<Session> {
    const session = await this.prisma.db.transaction(async (tx) => {
      const user = await this.signInCodes.verify(tx, challengeId, code);
      if (!user) return null;
      const device = await this.signInCodes.trust(tx, user.id, meta.userAgent);
      return { ...(await this.openSession(tx, user, randomUUID(), meta)), device };
    });
    if (!session) throw new BadRequestException({ message: INVALID_SIGN_IN_CODE, errors: ['code is invalid or expired'] });
    return session;
  }

  resendSignInCode(challengeId: string, meta: SessionMeta): Promise<string> {
    return this.signInCodes.resend(challengeId, meta.userAgent);
  }

  /**
   * Signs in with a Google ID token. Finds the account by Google id, else links the account with
   * the same (Google-verified) email, else creates a new renter account with no password.
   */
  async signInWithGoogle(credential: string, meta: SessionMeta): Promise<Session> {
    if (!env.googleClientId) {
      throw new ServiceUnavailableException('Google sign-in is not available right now.');
    }
    const identity = await this.google.verify(credential, env.googleClientId);
    try {
      return await this.prisma.db.transaction(async (tx) => {
        let user: UserRow | null = await this.users.findByGoogleSub(identity.sub, tx);
        if (!user) {
          const byEmail = await this.users.findByEmail(identity.email, tx);
          if (byEmail) {
            user = (await tx.orm.public.User.where({ id: byEmail.id }).update({ googleSub: identity.sub })) ?? byEmail;
          } else {
            user = await this.users.create(tx, {
              email: identity.email,
              passwordHash: null,
              googleSub: identity.sub,
              fullName: identity.name ?? identity.email.split('@')[0]!,
              avatarUrl: identity.picture,
            });
          }
        }
        if (user.status !== 'active') throw new UnauthorizedException('This account is not active.');
        return this.openSession(tx, user, randomUUID(), meta);
      });
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      return conflictOnUnique(error, 'Please try signing in again.');
    }
  }

  /**
   * Rotates the refresh token. A token that was already rotated is a replay:
   * the whole family is revoked (and that revocation is committed) before the 401.
   */
  async refresh(rawToken: string, meta: SessionMeta): Promise<Session> {
    const payload = await this.verifyRefreshToken(rawToken);
    const outcome = await this.prisma.db.transaction(async (tx) => {
      const tokens = tx.orm.public.RefreshToken;
      const stored = await tokens.where({ tokenHash: sha256(rawToken) }).forUpdate().first();
      if (!stored || stored.userId !== payload.sub) return null;
      if (stored.revokedAt) {
        await this.revokeFamily(tx, stored.familyId);
        return null;
      }
      if (stored.expiresAt <= new Date()) return null;

      const user = await tx.orm.public.User.where({ id: stored.userId }).first();
      if (user?.status !== 'active') {
        await this.revokeFamily(tx, stored.familyId);
        return null;
      }
      const session = await this.openSession(tx, user, stored.familyId, meta);
      await tokens.where({ id: stored.id }).update({
        revokedAt: new Date(),
        replacedById: session.refreshTokenId,
      });
      return session;
    });
    if (!outcome) throw new UnauthorizedException('Your session has ended. Please sign in again.');
    return outcome;
  }

  /** Revokes the presented refresh token. Never throws on a bad token: logout always succeeds. */
  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    await this.prisma.db.orm.public.RefreshToken.where((token) => token.tokenHash.eq(sha256(rawToken)))
      .where((token) => token.revokedAt.isNull())
      .updateAll({ revokedAt: new Date() });
  }

  /**
   * Step 1 of a password change (PRD AUTH-05): checks the current and new passwords, then emails a
   * code. Nothing changes yet. With sign-in codes off (development only) no code is needed.
   */
  async requestPasswordChange(userId: string, input: PasswordChange, meta: SessionMeta): Promise<{ codeRequired: boolean; challengeId: string | null }> {
    const user = await this.checkPasswordChange(userId, input);
    if (!env.signInCodes) return { codeRequired: false, challengeId: null };
    return { codeRequired: true, challengeId: await this.signInCodes.challenge(user, meta.userAgent, 'password_change') };
  }

  resendPasswordChangeCode(userId: string, challengeId: string, meta: SessionMeta): Promise<string> {
    return this.signInCodes.resend(challengeId, meta.userAgent, 'password_change', userId);
  }

  /**
   * Step 2: the same passwords, checked again, with the emailed code. Changes the password, or sets
   * a first one for a Google-only account. Every other session is signed out and every other
   * remembered browser forgotten; the session and browser that made the change stay.
   */
  async changePassword(
    userId: string,
    input: PasswordChange & { challengeId?: string; code?: string },
    rawRefreshToken: string | undefined,
    deviceToken?: string,
  ): Promise<UserEntity> {
    const user = await this.checkPasswordChange(userId, input);
    const { challengeId, code } = input;
    if (env.signInCodes && (!challengeId || !code)) {
      throw new BadRequestException({ message: 'Enter the 6-digit code from the email.', errors: ['code is required'] });
    }
    const passwordHash = await hashPassword(input.newPassword);
    const keepFamily = await this.familyOf(rawRefreshToken, userId);
    const changed = await this.prisma.db.transaction(async (tx) => {
      // A wrong code is counted and committed, then refused below.
      if (env.signInCodes && !(await this.signInCodes.verify(tx, challengeId!, code!, 'password_change', userId))) return false;
      await tx.orm.public.User.where({ id: userId }).update({ passwordHash });
      await tx.orm.public.RefreshToken.where({ userId })
        .where((token) => token.revokedAt.isNull())
        .where((token) => (keepFamily ? token.familyId.neq(keepFamily) : token.familyId.isNotNull()))
        .updateAll({ revokedAt: new Date() });
      await forgetDevices(tx, userId, deviceToken);
      return true;
    });
    if (!changed) throw new BadRequestException({ message: INVALID_PASSWORD_CODE, errors: ['code is invalid or expired'] });
    return this.users.toEntity({ ...user, passwordHash });
  }

  /** The current password must be right, and the new one different from it. */
  private async checkPasswordChange(userId: string, input: PasswordChange): Promise<UserRow> {
    const user = await this.users.findById(userId);
    if (!user || user.status !== 'active') throw new UnauthorizedException();
    if (user.passwordHash) {
      if (!input.currentPassword || !(await verifyPassword(input.currentPassword, user.passwordHash))) {
        throw new BadRequestException({ message: 'Your current password is incorrect.', errors: ['currentPassword is incorrect'] });
      }
      if (await verifyPassword(input.newPassword, user.passwordHash)) {
        throw new BadRequestException({ message: 'Choose a password you have not used here.', errors: ['newPassword must be different from your current password'] });
      }
    }
    return user;
  }

  /**
   * Deactivates the account (PRD AUTH-06): refused while the user has open rental requests, as a
   * renter or as an owner. The shop is closed, every session is signed out, and records are kept.
   */
  async deactivate(userId: string, password: string | undefined): Promise<void> {
    const user = await this.users.findById(userId);
    if (!user || user.status !== 'active') throw new UnauthorizedException();
    if (user.passwordHash && !(password && (await verifyPassword(password, user.passwordHash)))) {
      throw new BadRequestException({ message: 'Your password is incorrect.', errors: ['password is incorrect'] });
    }
    await this.prisma.db.transaction(async (tx) => {
      const open = ['PENDING', 'ACCEPTED'];
      const asRenter = await tx.orm.public.RentalRequest.where({ renterId: userId })
        .where((request) => request.status.in(open))
        .first();
      const shops = await tx.orm.public.ProviderProfile.where({ ownerId: userId }).all();
      const shopItems = shops.length
        ? await tx.orm.public.Item.where((item) => item.providerId.in(shops.map((s) => s.id))).all()
        : [];
      const asOwner = shopItems.length
        ? await tx.orm.public.RentalRequest.where((request) => request.itemId.in(shopItems.map((i) => i.id)))
            .where((request) => request.status.in(open))
            .first()
        : null;
      if (asRenter || asOwner) {
        throw new ConflictException('Finish or cancel your open rental requests before deactivating your account.');
      }
      for (const shop of shops) {
        await tx.orm.public.ProviderProfile.where({ id: shop.id }).update({ status: 'deactivated' });
      }
      await tx.orm.public.User.where({ id: userId }).update({ status: 'deactivated' });
      await tx.orm.public.RefreshToken.where({ userId })
        .where((token) => token.revokedAt.isNull())
        .updateAll({ revokedAt: new Date() });
      await forgetDevices(tx, userId);
    });
  }

  private async familyOf(rawToken: string | undefined, userId: string): Promise<string | null> {
    if (!rawToken) return null;
    const stored = await this.prisma.db.orm.public.RefreshToken.where({ tokenHash: sha256(rawToken) }).first();
    return stored && stored.userId === userId && !stored.revokedAt ? stored.familyId : null;
  }

  private emailTaken() {
    return new ConflictException('An account with this email already exists. Try signing in instead.');
  }

  private revokeFamily(client: Client, familyId: string) {
    return client.orm.public.RefreshToken.where({ familyId })
      .where((token) => token.revokedAt.isNull())
      .updateAll({ revokedAt: new Date() });
  }

  private async verifyRefreshToken(rawToken: string): Promise<{ sub: string }> {
    try {
      return await this.jwt.verifyAsync<{ sub: string }>(rawToken, {
        secret: env.jwtRefreshSecret,
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Your session has ended. Please sign in again.');
    }
  }

  private async openSession(client: Client, user: UserRow, familyId: string, meta: SessionMeta): Promise<Session> {
    const tokenId = randomUUID();
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, jti: tokenId, family: familyId },
      { secret: env.jwtRefreshSecret, algorithm: 'HS256', expiresIn: env.jwtRefreshTtl },
    );
    const { exp } = this.jwt.decode<{ exp: number }>(refreshToken);
    const refreshExpiresAt = new Date(exp * 1000);
    await client.orm.public.RefreshToken.create({
      id: tokenId,
      userId: user.id,
      familyId,
      tokenHash: sha256(refreshToken),
      expiresAt: refreshExpiresAt,
      userAgent: clip(meta.userAgent, 500),
      ipAddress: clip(meta.ipAddress, 64),
    });
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, role: user.role },
      { secret: env.jwtAccessSecret, algorithm: 'HS256', expiresIn: env.jwtAccessTtl },
    );
    return {
      accessToken,
      refreshToken,
      refreshExpiresAt,
      refreshTokenId: tokenId,
      user: await this.users.toEntity(user, client),
    };
  }
}
