import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'EMAIL_INVALID' })
  email!: string;

  @IsString({ message: 'PASSWORD_REQUIRED' })
  @MinLength(1, { message: 'PASSWORD_REQUIRED' })
  password!: string;
}
