import { TransactionType } from '../generated/prisma/enums.js';
import type { ExportLang } from './dto/export-query.dto.js';

interface CsvTransaction {
  date: Date;
  description: string;
  type: TransactionType;
  amount: unknown;
}

const LABELS: Record<ExportLang, { headers: string[]; type: Record<TransactionType, string>; totals: string[] }> = {
  de: {
    headers: ['Datum', 'Beschreibung', 'Art', 'Betrag (EUR)'],
    type: { EINNAHME: 'Einnahme', AUSGABE: 'Ausgabe' },
    totals: ['Einnahmen gesamt', 'Ausgaben gesamt', 'Saldo'],
  },
  tr: {
    headers: ['Tarih', 'Açıklama', 'Tür', 'Tutar (EUR)'],
    type: { EINNAHME: 'Gelir', AUSGABE: 'Gider' },
    totals: ['Toplam Gelir', 'Toplam Gider', 'Bakiye'],
  },
};

function formatDate(date: Date): string {
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${day}.${month}.${date.getUTCFullYear()}`;
}

function formatAmount(value: number): string {
  return value.toFixed(2).replace('.', ',');
}

function escapeField(value: string): string {
  if (value.includes(';') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildTransactionsCsv(transactions: CsvTransaction[], lang: ExportLang): string {
  const labels = LABELS[lang];
  const rows: string[] = [labels.headers.join(';')];

  let totalIncome = 0;
  let totalExpense = 0;

  for (const tx of transactions) {
    const amount = Number(tx.amount);
    const signedAmount = tx.type === 'AUSGABE' ? -amount : amount;
    if (tx.type === 'EINNAHME') {
      totalIncome += amount;
    } else {
      totalExpense += amount;
    }

    rows.push(
      [
        formatDate(tx.date),
        escapeField(tx.description),
        labels.type[tx.type],
        formatAmount(signedAmount),
      ].join(';'),
    );
  }

  rows.push('');
  rows.push(`${labels.totals[0]};${formatAmount(totalIncome)}`);
  rows.push(`${labels.totals[1]};${formatAmount(-totalExpense)}`);
  rows.push(`${labels.totals[2]};${formatAmount(totalIncome - totalExpense)}`);

  return `﻿${rows.join('\r\n')}`;
}
