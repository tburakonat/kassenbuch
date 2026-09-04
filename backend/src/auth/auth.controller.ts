import { Body, Controller, Get, HttpCode, Post, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { RateLimit } from '../common/rate-limit.decorator.js';
import { RateLimitGuard } from '../common/rate-limit.guard.js';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';
import { ACCESS_TOKEN_COOKIE, accessTokenCookieOptions } from './cookie.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { SetPasswordDto } from './dto/set-password.dto.js';
import { VerifyTokenDto } from './dto/verify-token.dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

/** Fenster fuer die oeffentlichen Endpunkte: fuenf Versuche pro Minute und IP. */
const PUBLIC_RATE_LIMIT = { limit: 5, windowMs: 60_000 };

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
  ) {}

  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const user = await this.authService.validateUser(dto.email, dto.password);
    const { token, user: publicUser } = await this.authService.login(user);

    res.cookie(ACCESS_TOKEN_COOKIE, token, accessTokenCookieOptions(this.configService));

    return { user: publicUser };
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(ACCESS_TOKEN_COOKIE, { path: '/' });
    return { success: true };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@Req() req: Request & { user: { id: string } }) {
    const user = await this.usersService.findById(req.user.id);
    if (!user) {
      throw new UnauthorizedException();
    }
    return { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role };
  }

  /**
   * Oeffentliche Registrierung. Das Konto entsteht sofort, kann sich aber
   * erst nach der Freischaltung durch einen Admin anmelden.
   */
  @UseGuards(RateLimitGuard)
  @RateLimit(PUBLIC_RATE_LIMIT)
  @Post('register')
  @HttpCode(201)
  async register(@Body() dto: RegisterDto) {
    await this.authService.register(dto);
    return { success: true };
  }

  /**
   * Antwortet immer gleich, egal ob es das Konto gibt, ob es deaktiviert ist
   * oder ob der Mailversand geklappt hat. Jede Abweichung waere ein Orakel
   * darueber, welche Adressen registriert sind.
   */
  @UseGuards(RateLimitGuard)
  @RateLimit(PUBLIC_RATE_LIMIT)
  @Post('forgot-password')
  @HttpCode(200)
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.authService.forgotPassword(dto.email, dto.locale ?? 'de');
    return { success: true };
  }

  /**
   * Prueft einen Link, ohne ihn zu verbrauchen — das Frontend kann damit
   * "Link abgelaufen" zeigen, bevor die Nutzerin ein Passwort eintippt.
   * Der Token steht im Body, nicht im Pfad: sonst landet er in den
   * Access-Logs von nginx und Caddy.
   */
  @UseGuards(RateLimitGuard)
  @RateLimit(PUBLIC_RATE_LIMIT)
  @Post('verify-token')
  @HttpCode(200)
  verifyToken(@Body() dto: VerifyTokenDto) {
    return this.authService.verifyToken(dto.token);
  }

  /**
   * Setzt das Passwort und verbraucht den Token. Bewusst OHNE Cookie: die
   * Nutzerin meldet sich danach regulaer mit dem neuen Passwort an.
   */
  @UseGuards(RateLimitGuard)
  @RateLimit(PUBLIC_RATE_LIMIT)
  @Post('set-password')
  @HttpCode(200)
  async setPassword(@Body() dto: SetPasswordDto) {
    await this.authService.setPassword(dto.token, dto.password);
    return { success: true };
  }
}
