import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module.js';
import { AccountTokensService } from './account-tokens.service.js';

/**
 * Eigenes Modul, damit die Token-Logik nicht in AuthModule liegen muss: sie
 * haengt an PrismaService und MailService, aber bewusst NICHT an UsersService
 * — sonst entstuende ein Import-Zyklus, weil AuthModule UsersModule bereits
 * importiert.
 */
@Module({
  imports: [MailModule],
  providers: [AccountTokensService],
  exports: [AccountTokensService],
})
export class AccountTokensModule {}
