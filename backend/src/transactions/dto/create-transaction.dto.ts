import { IsDateString, IsEnum, IsNotEmpty, IsNumber, IsPositive, IsString } from 'class-validator';
import { TransactionType } from '../../generated/prisma/enums.js';

export class CreateTransactionDto {
  @IsDateString({}, { message: 'DATE_INVALID' })
  date!: string;

  @IsString({ message: 'DESCRIPTION_REQUIRED' })
  @IsNotEmpty({ message: 'DESCRIPTION_REQUIRED' })
  description!: string;

  @IsEnum(TransactionType, { message: 'TYPE_INVALID' })
  type!: TransactionType;

  @IsNumber({}, { message: 'AMOUNT_MUST_BE_POSITIVE' })
  @IsPositive({ message: 'AMOUNT_MUST_BE_POSITIVE' })
  amount!: number;
}
