import { IsBoolean, IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Role } from '../../generated/prisma/enums.js';

export class UpdateUserDto {
  @IsOptional()
  @IsEmail({}, { message: 'EMAIL_INVALID' })
  email?: string;

  @IsOptional()
  @IsString({ message: 'NAME_REQUIRED' })
  @MinLength(1, { message: 'NAME_REQUIRED' })
  name?: string;

  @IsOptional()
  @IsEnum(Role, { message: 'ROLE_INVALID' })
  role?: Role;

  @IsOptional()
  @IsBoolean({ message: 'IS_ACTIVE_INVALID' })
  isActive?: boolean;
}
