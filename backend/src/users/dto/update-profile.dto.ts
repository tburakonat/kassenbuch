import { IsString, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @IsString({ message: 'FIRST_NAME_REQUIRED' })
  @MinLength(1, { message: 'FIRST_NAME_REQUIRED' })
  firstName!: string;

  @IsString({ message: 'LAST_NAME_REQUIRED' })
  @MinLength(1, { message: 'LAST_NAME_REQUIRED' })
  lastName!: string;
}
