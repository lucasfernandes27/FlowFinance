import { todayStr } from '@/lib/format';
import { dueDateFor } from '@/lib/recurring';
import {
  invoiceDueDate,
  invoiceItemsFor,
  invoiceMonthsFor,
  invoiceTotalCents,
  isInvoicePaid,
  monthKeyOf,
} from '@/lib/cards';
import { isBillSettled } from '@/lib/bills';

export function lastDayOfMonth(monthKey) {
  const [year, month] = String(monthKey).split('-').map(Number);
  const last = new Date(year, month, 0).getDate();
  return `${monthKey}-${String(last).padStart(2, '0')}`;
}

const toCents = (value) => Math.round((Number(value) || 0) * 100);

// Conta quitada conta no mês da quitação; sem data de quitação, usa o vencimento.
const settledMonthOf = (bill) => monthKeyOf(bill.paid_date || bill.due_date);

/**
 * Caixa realizado do mês: lançamentos + contas recebidas − contas pagas − faturas
 * quitadas no mês da quitação (paid_at). Cada valor entra uma única vez.
 * @param {{transactions?: Array<object>, bills?: Array<object>, cards?: Array<object>, monthKey: string}} args
 */
export function realizedCash({ transactions = [], bills = [], cards = [], monthKey }) {
  const transactionsCents = transactions
    .filter(txn => monthKeyOf(txn.date) === monthKey)
    .reduce((sum, txn) => sum + (txn.type === 'receita' ? toCents(txn.amount) : -toCents(txn.amount)), 0);

  const settled = bills.filter(isBillSettled).filter(bill => settledMonthOf(bill) === monthKey);
  const billsInCents = settled
    .filter(bill => bill.type === 'receber')
    .reduce((sum, bill) => sum + (Number(bill.amount_cents) || 0), 0);
  const billsOutCents = settled
    .filter(bill => bill.type !== 'receber')
    .reduce((sum, bill) => sum + (Number(bill.amount_cents) || 0), 0);

  const invoicesPaidCents = cards.reduce((sum, card) => sum + (card.paid_invoices || [])
    .filter(entry => monthKeyOf(entry.paid_at || invoiceDueDate(card, entry.month)) === monthKey)
    .reduce((subtotal, entry) => subtotal + (Number(entry.amount_cents) || 0), 0), 0);

  return {
    transactionsCents,
    billsInCents,
    billsOutCents,
    invoicesPaidCents,
    totalCents: transactionsCents + billsInCents - billsOutCents - invoicesPaidCents,
  };
}

/**
 * Projeção de caixa até o fim do mês: realizado + pendências (inclusive vencidas) + recorrências.
 * @param {{today?: string, transactions?: Array<object>, bills?: Array<object>, cards?: Array<object>, purchases?: Array<object>, recurring?: Array<object>}} args
 */
export function buildForecast({
  today = todayStr(),
  transactions = [],
  bills = [],
  cards = [],
  purchases = [],
  recurring = [],
}) {
  const monthKey = today.slice(0, 7);
  const monthEnd = lastDayOfMonth(monthKey);
  const realized = realizedCash({ transactions, bills, cards, monthKey });
  const entries = [];

  bills.filter(bill => !isBillSettled(bill)).forEach(bill => {
    const cents = Number(bill.amount_cents) || 0;
    if (!cents || !bill.due_date || bill.due_date > monthEnd) return;
    const overdue = bill.due_date < today;
    entries.push({
      id: `bill-${bill.id}`,
      kind: 'conta',
      label: overdue ? `${bill.description} (atrasada)` : bill.description,
      date: bill.due_date,
      direction: bill.type === 'receber' ? 'in' : 'out',
      cents,
      overdue,
    });
  });

  // Faturas em aberto: meses derivados das parcelas (inclusive antigas). Vencidas continuam visíveis.
  cards.forEach(card => {
    const cardItems = purchases.filter(purchase => purchase.card_id === card.id);
    invoiceMonthsFor(cardItems, card.closing_day).forEach(invoiceMonth => {
      if (isInvoicePaid(card, invoiceMonth)) return;
      const due = invoiceDueDate(card, invoiceMonth);
      if (due > monthEnd) return;
      const cents = invoiceTotalCents(invoiceItemsFor(cardItems, card.closing_day, invoiceMonth));
      if (!cents) return;
      const overdue = due < today;
      entries.push({
        id: `card-${card.id}-${invoiceMonth}`,
        kind: 'fatura',
        label: overdue ? `Fatura ${card.name} (atrasada)` : `Fatura ${card.name}`,
        invoiceMonth,
        date: due,
        direction: 'out',
        cents,
        overdue,
      });
    });
  });

  recurring.forEach(item => {
    if (item.active === false || item.last_generated === monthKey) return;
    const due = dueDateFor(monthKey, item.day);
    if (due <= today || due > monthEnd) return;
    const cents = toCents(item.amount);
    if (!cents) return;
    entries.push({
      id: `rec-${item.id}`,
      kind: 'recorrencia',
      label: item.description || 'Recorrência',
      date: due,
      direction: (item.type || 'despesa') === 'receita' ? 'in' : 'out',
      cents,
      overdue: false,
    });
  });

  entries.sort((a, b) => a.date.localeCompare(b.date) || a.label.localeCompare(b.label));

  const inflowCents = entries.filter(entry => entry.direction === 'in').reduce((sum, entry) => sum + entry.cents, 0);
  const outflowCents = entries.filter(entry => entry.direction === 'out').reduce((sum, entry) => sum + entry.cents, 0);
  const projectedCents = realized.totalCents + inflowCents - outflowCents;

  return {
    monthKey,
    monthEnd,
    realizedCents: realized.totalCents,
    realized,
    entries,
    inflowCents,
    outflowCents,
    projectedCents,
    deficit: projectedCents < 0,
    overdueCount: entries.filter(entry => entry.overdue).length,
  };
}