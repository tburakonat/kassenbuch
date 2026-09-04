import { IsString, MinLength } from 'class-validator';

export class SetPasswordDto {
  @IsString({ message: 'RESET_TOKEN_INVALID' })
  @MinLength(1, { message: 'RESET_TOKEN_INVALID' })
  token!: string;

  // 8 Zeichen wie in ChangePasswordDto — beide Wege setzen dasselbe Passwort.
  @IsString({ message: 'PASSWORD_TOO_SHORT' })
  @MinLength(8, { message: 'PASSWORD_TOO_SHORT' })
  password!: string;
}
