import { ServiceUnavailableException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import type { Request, Response } from 'express';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { UsersService } from '../users/users.service.js';
import type { PasswordResetService } from './password-reset.service.js';
import { AuthController, REFRESH_COOKIE } from './auth.controller.js';
import { AuthService, type Session } from './auth.service.js';
import type { GoogleVerifier } from './google-verifier.service.js';
import { DEVICE_COOKIE, type SignInCodeService } from './sign-in-code.service.js';

const session = {
  accessToken: 'access',
  refreshToken: 'refresh',
  refreshExpiresAt: new Date('2026-12-01T00:00:00Z'),
  refreshTokenId: 'id',
  user: { id: 'u1', email: 'ana@example.com' },
} as unknown as Session;

const fakeResponse = () => ({ cookie: vi.fn(), clearCookie: vi.fn(), status: vi.fn() }) as unknown as Response & {
  cookie: ReturnType<typeof vi.fn>;
  clearCookie: ReturnType<typeof vi.fn>;
  status: ReturnType<typeof vi.fn>;
};
const fakeRequest = (cookie?: string) =>
  ({ headers: { 'user-agent': 'vitest' }, ip: '127.0.0.1', cookies: cookie ? { [REFRESH_COOKIE]: cookie } : {} }) as unknown as Request;

/** These tests don't touch password reset. */
const noReset = {} as PasswordResetService;

describe('AuthController', () => {
  it('returns the access token in the body and the refresh token only as a strict httpOnly cookie', async () => {
    const auth = { login: vi.fn(async () => ({ session })) } as unknown as AuthService;
    const res = fakeResponse();
    const body = await new AuthController(auth, noReset).login({ email: 'ana@example.com', password: 'x' }, fakeRequest(), res);

    expect(body).toEqual({ accessToken: 'access', user: session.user });
    expect(body).not.toHaveProperty('refreshToken');
    expect(res.cookie).toHaveBeenCalledWith(REFRESH_COOKIE, 'refresh', {
      httpOnly: true,
      secure: false,
      sameSite: 'strict',
      path: '/api/auth',
      expires: session.refreshExpiresAt,
    });
    expect(res.cookie).toHaveBeenCalledTimes(1);
  });

  it('answers 202 with the challenge, and no cookie, when the browser needs a sign-in code', async () => {
    const auth = { login: vi.fn(async () => ({ challengeId: 'c1' })) } as unknown as AuthService;
    const res = fakeResponse();
    const body = await new AuthController(auth, noReset).login({ email: 'ana@example.com', password: 'x' }, fakeRequest(), res);
    expect(body).toEqual({ codeRequired: true, challengeId: 'c1' });
    expect(res.status).toHaveBeenCalledWith(202);
    expect(res.cookie).not.toHaveBeenCalled();
  });

  it('remembers the browser with a second strict httpOnly cookie after a correct code', async () => {
    const expiresAt = new Date('2026-12-30T00:00:00Z');
    const auth = { verifySignInCode: vi.fn(async () => ({ ...session, device: { token: 'device', expiresAt } })) } as unknown as AuthService;
    const res = fakeResponse();
    await new AuthController(auth, noReset).verifySignInCode({ challengeId: 'c1', code: '123456' }, fakeRequest(), res);
    expect(res.cookie).toHaveBeenCalledWith(DEVICE_COOKIE, 'device', { httpOnly: true, secure: false, sameSite: 'strict', path: '/api/auth', expires: expiresAt });
  });

  it('logs out with only the cookie and clears it', async () => {
    const logout = vi.fn(async () => undefined);
    const res = fakeResponse();
    await new AuthController({ logout } as unknown as AuthService, noReset).logout(fakeRequest('old-refresh'), res);
    expect(logout).toHaveBeenCalledWith('old-refresh');
    expect(res.clearCookie).toHaveBeenCalledWith(REFRESH_COOKIE, expect.objectContaining({ path: '/api/auth' }));
  });

  it('reports Google sign-in as off when no client ID is configured', () => {
    expect(new AuthController({} as AuthService, noReset).config()).toEqual({ google: false });
  });
});

describe('AuthService.signInWithGoogle', () => {
  it('answers 503 instead of trying to verify when Google is not configured', async () => {
    const verify = vi.fn();
    const google = { verify } as unknown as GoogleVerifier;
    const service = new AuthService({} as PrismaService, {} as UsersService, {} as JwtService, google, {} as SignInCodeService);
    await expect(service.signInWithGoogle('token', {})).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(verify).not.toHaveBeenCalled();
  });
});
