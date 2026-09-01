import { IsIn, IsOptional } from 'class-validator';
import { TransactionQueryDto } from './transaction-query.dto.js';

export type ExportLang = 'de' | 'tr';

export class ExportQueryDto extends TransactionQueryDto {
  @IsOptional()
  @IsIn(['de', 'tr'], { message: 'LANG_INVALID' })
  lang?: ExportLang;
}
