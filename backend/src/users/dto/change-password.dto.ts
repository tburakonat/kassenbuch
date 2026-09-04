import { IsString, MinLength } from 'class-validator';
import { MIN_PASSWORD_LENGTH } from '../password.js';

export class ChangePasswordDto {
  @IsString({ message: 'CURRENT_PASSWORD_REQUIRED' })
  @MinLength(1, { message: 'CURRENT_PASSWORD_REQUIRED' })
  currentPassword!: string;

  @IsString({ message: 'PASSWORD_TOO_SHORT' })
  @MinLength(MIN_PASSWORD_LENGTH, { message: 'PASSWORD_TOO_SHORT' })
  newPassword!: string;
}
