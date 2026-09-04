import { CanActivate, ExecutionContext, HttpException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { RATE_LIMIT_KEY, type RateLimitOptions } from './rate-limit.decorator.js';

/**
 * Schlichtes Pro-IP-Limit fuer die oeffentlichen Endpunkte.
 *
 * Bewusst handgeschrieben statt @nestjs/throttler: dessen 6.5.0 deklariert
 * `@nestjs/common: ^7 || ... || ^11`, dieses Projekt laeuft auf ^12 — die
 * Installation braeuchte --legacy-peer-deps. Das Projekt schreibt seine
 * Plumbing ohnehin selbst (siehe validationExceptionFactory, RolesGuard).
 *
 * In-Memory ist hier richtig, weil genau eine Backend-Instanz laeuft. Der
 * Zaehler wird beim Deploy zurueckgesetzt, das ist akzeptabel: dieses Limit
 * bremst Fluten (argon2-Rechenzeit, Mail-Kontingent), es schuetzt keine
 * einzelnen Konten — das macht der stille Cooldown im AccountTokensService.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const options = this.reflector.getAllAndOverride<RateLimitOptions | undefined>(RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!options) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    // `request.ip` respektiert die trust-proxy-Einstellung aus configure-app.ts.
    const key = `${context.getHandler().name}:${request.ip ?? 'unknown'}`;
    const now = Date.now();
    const cutoff = now - options.windowMs;

    const recent = (this.hits.get(key) ?? []).filter((at) => at > cutoff);

    if (recent.length >= options.limit) {
      this.hits.set(key, recent);
      throw new HttpException({ statusCode: 429, error: 'RATE_LIMITED', codes: ['RATE_LIMITED'] }, 429);
    }

    recent.push(now);
    this.hits.set(key, recent);
    this.sweep(cutoff);
    return true;
  }

  /**
   * Haelt die Map klein, ohne einen Timer zu brauchen: Eintraege, deren
   * Fenster komplett abgelaufen ist, fliegen beim naechsten Treffer raus.
   */
  private sweep(cutoff: number): void {
    for (const [key, timestamps] of this.hits) {
      if (timestamps.every((at) => at <= cutoff)) {
        this.hits.delete(key);
      }
    }
  }
}
