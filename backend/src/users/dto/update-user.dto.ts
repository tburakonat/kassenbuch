import { IsBoolean, IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Role } from '../../generated/prisma/enums.js';

export class UpdateUserDto {
  @IsOptional()
  @IsEmail({}, { message: 'EMAIL_INVALID' })
  email?: string;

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
