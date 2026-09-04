import { IsIn, IsOptional } from 'class-validator';
import type { MailLocale } from '../../mail/templates/index.js';

/**
 * Nur die Sprache der Mail. Alle Felder optional, damit ein Request ohne Body
 * (`{}`) unter `forbidNonWhitelisted` gueltig bleibt.
 *
 * Das ist die Sprache des Admins, nicht die der Empfaengerin — eine
 * Sprachpraeferenz pro Nutzerin waere eine eigene Spalte und ist bewusst
 * verschoben.
 */
export class AdminResetPasswordDto {
  @IsOptional()
  @IsIn(['de', 'tr'], { message: 'LANG_INVALID' })
  locale?: MailLocale;
}
