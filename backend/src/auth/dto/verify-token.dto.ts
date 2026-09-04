import { IsString, MinLength } from 'class-validator';

export class VerifyTokenDto {
  @IsString({ message: 'RESET_TOKEN_INVALID' })
  @MinLength(1, { message: 'RESET_TOKEN_INVALID' })
  token!: string;
}
