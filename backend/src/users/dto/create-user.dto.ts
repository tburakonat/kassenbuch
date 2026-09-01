import { IsEmail, IsEnum, IsString, MinLength } from 'class-validator';
import { Role } from '../../generated/prisma/enums.js';

export class CreateUserDto {
  @IsEmail({}, { message: 'EMAIL_INVALID' })
  email!: string;

  @IsString({ message: 'FIRST_NAME_REQUIRED' })
  @MinLength(1, { message: 'FIRST_NAME_REQUIRED' })
  firstName!: string;

  @IsString({ message: 'LAST_NAME_REQUIRED' })
  @MinLength(1, { message: 'LAST_NAME_REQUIRED' })
  lastName!: string;

  @IsString({ message: 'PASSWORD_TOO_SHORT' })
  @MinLength(8, { message: 'PASSWORD_TOO_SHORT' })
  password!: string;

  @IsEnum(Role, { message: 'ROLE_INVALID' })
  role!: Role;
}
