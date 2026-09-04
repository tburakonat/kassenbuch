import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { validationExceptionFactory } from './validation-exception-factory.js';

/**
 * Alles, was ueber das reine Modul-Geruest hinaus zur App gehoert.
 *
 * Bewusst aus main.ts herausgezogen, damit E2E-Tests dieselbe Konfiguration
 * bekommen: `Test.createTestingModule(...).createNestApplication()` uebernimmt
 * weder Prefix noch ValidationPipe, Tests liefen also gegen eine anders
 * konfigurierte App als die Produktion.
 */
export function configureApp(app: NestExpressApplication): void {
  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  );
  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    credentials: true,
  });

  // Ohne das sieht das Rate-Limit nur die IP des nginx-Containers und wuerde
  // alle Anfragen in einen Eimer werfen. Kette in Produktion ist
  // Caddy -> nginx -> Backend, also zwei Hops; lokal ohne Proxy null.
  // Bewusst NICHT `true`: das vertraut dem linkesten X-Forwarded-For-Eintrag,
  // der vollstaendig client-kontrolliert ist.
  app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS ?? 0));
}
