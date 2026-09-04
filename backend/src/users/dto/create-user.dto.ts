import { IsEmail, IsEnum, IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import { Role } from '../../generated/prisma/enums.js';
import type { MailLocale } from '../../mail/templates/index.js';

export class CreateUserDto {
  @IsEmail({}, { message: 'EMAIL_INVALID' })
  email!: string;

  @IsString({ message: 'FIRST_NAME_REQUIRED' })
  @MinLength(1, { message: 'FIRST_NAME_REQUIRED' })
  firstName!: string;

  @IsString({ message: 'LAST_NAME_REQUIRED' })
  @MinLength(1, { message: 'LAST_NAME_REQUIRED' })
  lastName!: string;

  @IsEnum(Role, { message: 'ROLE_INVALID' })
  role!: Role;

  /** Sprache der Einladungsmail. Kein Passwort mehr: die Nutzerin setzt es selbst. */
  @IsOptional()
  @IsIn(['de', 'tr'], { message: 'LANG_INVALID' })
  locale?: MailLocale;
}
