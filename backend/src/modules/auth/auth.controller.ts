import { BadRequestException, Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { Public } from '../../common/public.decorator.js';
import { env } from '../../config/env.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { AuthThrottlerGuard } from './auth-throttler.guard.js';
import { AuthService, type Session } from './auth.service.js';
import { PasswordResetService } from './password-reset.service.js';
import { ChangePasswordDto, DeactivateDto } from './dto/account.dto.js';
import { AuthConfigDto, AuthResponseDto } from './dto/auth-response.dto.js';
import { GoogleSignInDto } from './dto/google.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { ForgotPasswordDto, ForgotPasswordResponseDto, ResetPasswordDto } from './dto/password-reset.dto.js';
import { RegisterDto } from './dto/register.dto.js';

export const REFRESH_COOKIE = 'refresh_token';
/** The refresh cookie is only ever sent to the auth routes. */
const COOKIE_PATH = '/api/auth';
const REFRESH_RATE_LIMIT = 30;

/**
 * Access token: short-lived JWT in the response body, kept in memory by the app and sent as a
 * Bearer header. Refresh token: long-lived JWT in an httpOnly, SameSite=Strict cookie scoped to
 * /api/auth, rotated on every use.
 */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly passwordReset: PasswordResetService,
  ) {}

  @Public()
  @Get('config')
  @ApiOperation({ summary: 'Which sign-in methods this server offers' })
  @ApiOkResponse({ type: AuthConfigDto })
  config(): AuthConfigDto {
    return { google: env.googleClientId !== null };
  }

  @Public()
  @UseGuards(AuthThrottlerGuard)
  @Post('register')
  @ApiOperation({ summary: 'Create an account with email and password; signs in' })
  @ApiOkResponse({ type: AuthResponseDto })
  async register(@Body() dto: RegisterDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, await this.auth.register(dto, this.meta(req)));
  }

  @Public()
  @UseGuards(AuthThrottlerGuard)
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sign in with email and password; sets the refresh cookie' })
  @ApiOkResponse({ type: AuthResponseDto })
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, await this.auth.login(dto.email, dto.password, this.meta(req)));
  }

  @Public()
  @UseGuards(AuthThrottlerGuard)
  @Post('google')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sign in (or sign up) with a Google ID token' })
  @ApiOkResponse({ type: AuthResponseDto })
  async google(@Body() dto: GoogleSignInDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, await this.auth.signInWithGoogle(dto.credential, this.meta(req)));
  }

  // Refresh has no email to key on and runs on every page load, so it gets a higher per-IP limit.
  @Public()
  @UseGuards(AuthThrottlerGuard)
  @Throttle({ default: { limit: REFRESH_RATE_LIMIT, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Rotate the refresh cookie and get a new access token' })
  @ApiOkResponse({ type: AuthResponseDto })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, await this.auth.refresh(this.cookie(req) ?? '', this.meta(req)));
  }

  /** Public on purpose: it only revokes the cookie the browser itself presents, so it works after the access token expires. */
  @Public()
  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Revoke the refresh token and clear the cookie' })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(this.cookie(req));
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  @ApiBearerAuth()
  @UseGuards(AuthThrottlerGuard)
  @Post('password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Change my password (or set one for a Google-only account); signs out other devices' })
  @ApiOkResponse({ type: UserEntity })
  changePassword(@CurrentUser() user: UserEntity, @Body() dto: ChangePasswordDto, @Req() req: Request) {
    return this.auth.changePassword(user.id, dto, this.cookie(req));
  }

  // Limited per IP and email like sign-in; the service also sends at most one email a minute and
  // five an hour per account.
  @Public()
  @UseGuards(AuthThrottlerGuard)
  @Post('password/forgot')
  @HttpCode(202)
  @ApiOperation({ summary: 'Email a password reset code and link; the answer never says whether the email has an account' })
  @ApiOkResponse({ type: ForgotPasswordResponseDto })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.passwordReset.request(dto.email);
  }

  @Public()
  @UseGuards(AuthThrottlerGuard)
  @Post('password/reset')
  @HttpCode(204)
  @ApiOperation({ summary: 'Set a new password with the link token, or the email and code, from the email; signs out every device' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    if (dto.token !== undefined && dto.code !== undefined) {
      throw new BadRequestException({ message: 'Use the link or the code, not both.', errors: ['send token, or email and code'] });
    }
    if (dto.token !== undefined) await this.passwordReset.reset(dto.token, dto.password);
    else await this.passwordReset.resetWithCode(dto.email!, dto.code!, dto.password);
  }

  @ApiBearerAuth()
  @UseGuards(AuthThrottlerGuard)
  @Post('deactivate')
  @HttpCode(204)
  @ApiOperation({ summary: 'Deactivate my account; signs out everywhere and closes my shop' })
  async deactivate(@CurrentUser() user: UserEntity, @Body() dto: DeactivateDto, @Res({ passthrough: true }) res: Response) {
    await this.auth.deactivate(user.id, dto.password);
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'The signed-in user' })
  @ApiOkResponse({ type: UserEntity })
  me(@CurrentUser() user: UserEntity) {
    return user;
  }

  private respond(res: Response, session: Session): AuthResponseDto {
    res.cookie(REFRESH_COOKIE, session.refreshToken, {
      ...this.cookieOptions(),
      expires: session.refreshExpiresAt,
    });
    return { accessToken: session.accessToken, user: session.user };
  }

  private cookie(req: Request): string | undefined {
    return (req.cookies as Record<string, string> | undefined)?.[REFRESH_COOKIE];
  }

  private cookieOptions() {
    return {
      httpOnly: true,
      secure: env.nodeEnv === 'production',
      sameSite: 'strict' as const,
      path: COOKIE_PATH,
    };
  }

  private meta(req: Request) {
    return { userAgent: req.headers['user-agent'], ipAddress: req.ip };
  }
}
