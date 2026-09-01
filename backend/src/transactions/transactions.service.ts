import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { buildTransactionsCsv } from './csv.js';
import { CreateTransactionDto } from './dto/create-transaction.dto.js';
import type { ExportLang } from './dto/export-query.dto.js';
import { TransactionQueryDto } from './dto/transaction-query.dto.js';

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhere(query: TransactionQueryDto): Prisma.TransactionWhereInput {
    const where: Prisma.TransactionWhereInput = { deletedAt: null };

    if (query.month) {
      const [year, month] = query.month.split('-').map(Number);
      const start = new Date(Date.UTC(year, month - 1, 1));
      const end = new Date(Date.UTC(year, month, 1));
      where.date = { gte: start, lt: end };
    }

    if (query.type) {
      where.type = query.type;
    }

    return where;
  }

  create(userId: string, dto: CreateTransactionDto) {
    return this.prisma.transaction.create({
      data: {
        date: new Date(dto.date),
        description: dto.description.trim(),
        type: dto.type,
        amount: dto.amount,
        createdById: userId,
      },
    });
  }

  findAll(query: TransactionQueryDto) {
    return this.prisma.transaction.findMany({
      where: this.buildWhere(query),
      orderBy: { date: 'desc' },
    });
  }

  async summary(query: TransactionQueryDto) {
    const where = this.buildWhere(query);

    const [incomeAgg, expenseAgg] = await Promise.all([
      this.prisma.transaction.aggregate({ where: { ...where, type: 'EINNAHME' }, _sum: { amount: true } }),
      this.prisma.transaction.aggregate({ where: { ...where, type: 'AUSGABE' }, _sum: { amount: true } }),
    ]);

    const income = Number(incomeAgg._sum.amount ?? 0);
    const expense = Number(expenseAgg._sum.amount ?? 0);

    return { income, expense, balance: income - expense };
  }

  async exportCsv(query: TransactionQueryDto & { lang?: ExportLang }) {
    const transactions = await this.findAll(query);
    return buildTransactionsCsv(transactions, query.lang ?? 'de');
  }

  async softDelete(id: string) {
    const transaction = await this.prisma.transaction.findUnique({ where: { id } });
    if (!transaction || transaction.deletedAt) {
      throw new NotFoundException({ statusCode: 404, error: 'TRANSACTION_NOT_FOUND', codes: ['TRANSACTION_NOT_FOUND'] });
    }

    return this.prisma.transaction.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
