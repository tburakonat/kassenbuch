import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module.js';
import { AccountTokensService } from './account-tokens.service.js';

/**
 * Eigenes Modul, damit sowohl AuthModule (Self-Service) als auch UsersModule
 * (Admin) die Token-Logik nutzen koennen. Laege sie in einem der beiden,
 * entstuende ein Import-Zyklus — AuthModule importiert UsersModule bereits.
 * Deshalb haengt AccountTokensService bewusst NICHT an UsersService.
 */
@Module({
  imports: [MailModule],
  providers: [AccountTokensService],
  exports: [AccountTokensService],
})
export class AccountTokensModule {}
