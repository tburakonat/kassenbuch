import { IsString, MinLength } from 'class-validator';
import { MIN_PASSWORD_LENGTH } from '../../users/password.js';

export class SetPasswordDto {
  @IsString({ message: 'RESET_TOKEN_INVALID' })
  @MinLength(1, { message: 'RESET_TOKEN_INVALID' })
  token!: string;

  @IsString({ message: 'PASSWORD_TOO_SHORT' })
  @MinLength(MIN_PASSWORD_LENGTH, { message: 'PASSWORD_TOO_SHORT' })
  password!: string;
}
