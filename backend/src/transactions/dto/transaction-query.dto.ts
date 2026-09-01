import { IsEnum, IsOptional, Matches } from 'class-validator';
import { TransactionType } from '../../generated/prisma/enums.js';

export class TransactionQueryDto {
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'MONTH_INVALID' })
  month?: string;

  @IsOptional()
  @IsEnum(TransactionType, { message: 'TYPE_INVALID' })
  type?: TransactionType;
}
