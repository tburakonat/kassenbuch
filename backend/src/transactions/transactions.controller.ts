import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { CreateTransactionDto } from './dto/create-transaction.dto.js';
import { ExportQueryDto } from './dto/export-query.dto.js';
import { TransactionQueryDto } from './dto/transaction-query.dto.js';
import { TransactionsService } from './transactions.service.js';

@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  @Post()
  create(@Req() req: Request & { user: { id: string } }, @Body() dto: CreateTransactionDto) {
    return this.transactionsService.create(req.user.id, dto);
  }

  @Get()
  findAll(@Query() query: TransactionQueryDto) {
    return this.transactionsService.findAll(query);
  }

  @Get('summary')
  summary(@Query() query: TransactionQueryDto) {
    return this.transactionsService.summary(query);
  }

  @Get('export')
  async export(@Query() query: ExportQueryDto, @Res() res: Response) {
    const lang = query.lang ?? 'de';
    const csv = await this.transactionsService.exportCsv(query);
    const filename = lang === 'tr' ? 'islemler.csv' : 'transaktionen.csv';

    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    res.send(csv);
  }

  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  @Delete(':id')
  @HttpCode(200)
  remove(@Param('id') id: string) {
    return this.transactionsService.softDelete(id);
  }
}
