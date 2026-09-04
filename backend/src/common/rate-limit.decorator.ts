import { SetMetadata } from '@nestjs/common';

export interface RateLimitOptions {
  /** Erlaubte Treffer pro Fenster und IP. */
  limit: number;
  /** Fensterlaenge in Millisekunden. */
  windowMs: number;
}

export const RATE_LIMIT_KEY = 'rateLimit';
export const RateLimit = (options: RateLimitOptions) => SetMetadata(RATE_LIMIT_KEY, options);
