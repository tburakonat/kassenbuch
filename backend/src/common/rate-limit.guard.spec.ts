import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RateLimitGuard } from './rate-limit.guard.js';

function contextFor(ip: string, handlerName = 'forgotPassword'): ExecutionContext {
  return {
    getHandler: () => ({ name: handlerName }),
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ ip }) }),
  } as unknown as ExecutionContext;
}

function guardWith(options: { limit: number; windowMs: number } | undefined) {
  const reflector = new Reflector();
  vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(options as never);
  return new RateLimitGuard(reflector);
}

describe('RateLimitGuard', () => {
  it('laesst ohne @RateLimit alles durch', () => {
    const guard = guardWith(undefined);
    for (let i = 0; i < 50; i++) {
      expect(guard.canActivate(contextFor('1.1.1.1'))).toBe(true);
    }
  });

  it('laesst genau `limit` Treffer zu und wirft danach 429', () => {
    const guard = guardWith({ limit: 3, windowMs: 60_000 });
    const ctx = contextFor('1.1.1.1');

    expect(guard.canActivate(ctx)).toBe(true);
    expect(guard.canActivate(ctx)).toBe(true);
    expect(guard.canActivate(ctx)).toBe(true);

    try {
      guard.canActivate(ctx);
      expect.unreachable('haette werfen muessen');
    } catch (err) {
      expect((err as { getStatus: () => number }).getStatus()).toBe(429);
      // Der Code muss stabil sein, sonst faellt das Frontend auf GENERIC.
      expect((err as { getResponse: () => { codes: string[] } }).getResponse().codes).toEqual(['RATE_LIMITED']);
    }
  });

  it('zaehlt pro IP getrennt', () => {
    const guard = guardWith({ limit: 1, windowMs: 60_000 });
    expect(guard.canActivate(contextFor('1.1.1.1'))).toBe(true);
    // Andere IP hat ihr eigenes Kontingent.
    expect(guard.canActivate(contextFor('2.2.2.2'))).toBe(true);
    expect(() => guard.canActivate(contextFor('1.1.1.1'))).toThrow();
  });

  it('zaehlt pro Endpunkt getrennt', () => {
    const guard = guardWith({ limit: 1, windowMs: 60_000 });
    expect(guard.canActivate(contextFor('1.1.1.1', 'forgotPassword'))).toBe(true);
    expect(guard.canActivate(contextFor('1.1.1.1', 'setPassword'))).toBe(true);
  });

  it('das Fenster gleitet: nach Ablauf ist wieder frei', () => {
    vi.useFakeTimers();
    try {
      const guard = guardWith({ limit: 2, windowMs: 60_000 });
      const ctx = contextFor('1.1.1.1');

      guard.canActivate(ctx);
      guard.canActivate(ctx);
      expect(() => guard.canActivate(ctx)).toThrow();

      vi.advanceTimersByTime(60_001);
      expect(guard.canActivate(ctx)).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
