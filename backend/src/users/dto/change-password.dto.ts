import { IsString, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @IsString({ message: 'CURRENT_PASSWORD_REQUIRED' })
  @MinLength(1, { message: 'CURRENT_PASSWORD_REQUIRED' })
  currentPassword!: string;

  @IsString({ message: 'PASSWORD_TOO_SHORT' })
  @MinLength(8, { message: 'PASSWORD_TOO_SHORT' })
  newPassword!: string;
}
