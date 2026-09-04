import { IsBoolean, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Role } from '../../generated/prisma/enums.js';

/**
 * Die E-Mail-Adresse ist bewusst NICHT aenderbar: sie ist der Anmeldename und
 * wird bei der Registrierung von der Nutzerin selbst gesetzt. Ein Tippfehler
 * hindert sie nicht am Anmelden — nur Mails an sie kommen dann nicht an.
 */
export class UpdateUserDto {
  @IsOptional()
  @IsString({ message: 'FIRST_NAME_REQUIRED' })
  @MinLength(1, { message: 'FIRST_NAME_REQUIRED' })
  firstName?: string;

  @IsOptional()
  @IsString({ message: 'LAST_NAME_REQUIRED' })
  @MinLength(1, { message: 'LAST_NAME_REQUIRED' })
  lastName?: string;

  @IsOptional()
  @IsEnum(Role, { message: 'ROLE_INVALID' })
  role?: Role;

  @IsOptional()
  @IsBoolean({ message: 'IS_ACTIVE_INVALID' })
  isActive?: boolean;
}
