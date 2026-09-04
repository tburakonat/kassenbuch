import { IsIn, IsOptional } from 'class-validator';
import type { MailLocale } from '../../mail/templates/index.js';

/**
 * Nur die Sprache der Mail, die eine Admin-Aktion ausloest. Alle Felder
 * optional, damit ein Request ohne Body (`{}`) unter `forbidNonWhitelisted`
 * gueltig bleibt.
 *
 * Das ist die Sprache des Admins, nicht die der Empfaengerin — eine
 * Sprachpraeferenz pro Nutzerin waere eine eigene Spalte und ist verschoben.
 */
export class AdminActionDto {
  @IsOptional()
  @IsIn(['de', 'tr'], { message: 'LANG_INVALID' })
  locale?: MailLocale;
}
