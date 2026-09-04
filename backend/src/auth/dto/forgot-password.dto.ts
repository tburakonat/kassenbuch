import { IsEmail, IsIn, IsOptional } from 'class-validator';
import type { MailLocale } from '../../mail/templates/index.js';

export class ForgotPasswordDto {
  @IsEmail({}, { message: 'EMAIL_INVALID' })
  email!: string;

  /** Sprache der Mail. Fehlt sie, entscheidet das Template-Fallback (de). */
  @IsOptional()
  @IsIn(['de', 'tr'], { message: 'LANG_INVALID' })
  locale?: MailLocale;
}
