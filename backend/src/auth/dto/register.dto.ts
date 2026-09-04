import { IsEmail, IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import type { MailLocale } from '../../mail/templates/index.js';
import { MIN_PASSWORD_LENGTH } from '../../users/password.js';

/**
 * Oeffentliche Registrierung. Bewusst OHNE `role` — die Rolle kommt aus dem
 * Schema-Default (VIEWER) und darf nicht von aussen gesetzt werden.
 * `forbidNonWhitelisted: true` weist ein mitgeschicktes `role` mit 400 ab.
 */
export class RegisterDto {
  @IsEmail({}, { message: 'EMAIL_INVALID' })
  email!: string;

  @IsString({ message: 'FIRST_NAME_REQUIRED' })
  @MinLength(1, { message: 'FIRST_NAME_REQUIRED' })
  firstName!: string;

  @IsString({ message: 'LAST_NAME_REQUIRED' })
  @MinLength(1, { message: 'LAST_NAME_REQUIRED' })
  lastName!: string;

  @IsString({ message: 'PASSWORD_TOO_SHORT' })
  @MinLength(MIN_PASSWORD_LENGTH, { message: 'PASSWORD_TOO_SHORT' })
  password!: string;

  /** Sprache der Freischaltungs-Mail, die spaeter folgt. */
  @IsOptional()
  @IsIn(['de', 'tr'], { message: 'LANG_INVALID' })
  locale?: MailLocale;
}
