import { todayStr } from '@/lib/format';
import { dueDateFor } from '@/lib/recurring';
import {
  invoiceDueDate,
  invoiceItemsFor,
  invoiceTotalCents,
  isInvoicePaid,
  shiftMonthKey,
} from '@/lib/cards';
import { isBillSettled } from '@/lib/bills';

export function lastDayOfMonth(monthKey) {
  const [year, month] = String(monthKey).split('-').map(Number);
  const last = new Date(year, month, 0).getDate();
  return `${monthKey}-${String(last).padStart(2, '0')}`;
}

// Previsão até o fim do mês: saldo + entradas futuras - saídas futuras.
export function buildForecast({
  today = todayStr(),
  balanceCents = 0,
  bills = [],
  cards = [],
  purchases = [],
  recurring = [],
}) {
  const monthKey = today.slice(0, 7);
  const monthEnd = lastDayOfMonth(monthKey);
  const entries = [];

  bills.forEach(bill => {
    if (isBillSettled(bill)) return;
    const cents = Number(bill.amount_cents) || 0;
    if (!cents || !bill.due_date || bill.due_date > monthEnd) return;
    const direction = bill.type === 'receber' ? 'in' : 'out';
    const overdue = bill.due_date < today;
    entries.push({
      id: `bill-${bill.id}`,
      kind: 'conta',
      label: overdue ? `${bill.description} (atrasada)` : bill.description,
      date: overdue ? today : bill.due_date,
      direction,
      cents,
      overdue,
    });
  });

  cards.forEach(card => {
    const cardItems = purchases.filter(purchase => purchase.card_id === card.id);
    [shiftMonthKey(monthKey, -1), monthKey, shiftMonthKey(monthKey, 1)].forEach(invoiceMonth => {
      if (isInvoicePaid(card, invoiceMonth)) return;
      const due = invoiceDueDate(card, invoiceMonth);
      if (due < today || due > monthEnd) return;
      const cents = invoiceTotalCents(invoiceItemsFor(cardItems, card.closing_day, invoiceMonth));
      if (!cents) return;
      entries.push({
        id: `card-${card.id}-${invoiceMonth}`,
        kind: 'fatura',
        label: `Fatura ${card.name}`,
        date: due,
        direction: 'out',
        cents,
        overdue: false,
      });
    });
  });

  recurring.forEach(item => {
    if (item.active === false || item.last_generated === monthKey) return;
    const due = dueDateFor(monthKey, item.day);
    if (due <= today) return;
    const cents = Math.round((Number(item.amount) || 0) * 100);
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

  const inflowCents = entries.filter(e => e.direction === 'in').reduce((sum, e) => sum + e.cents, 0);
  const outflowCents = entries.filter(e => e.direction === 'out').reduce((sum, e) => sum + e.cents, 0);
  const projectedCents = balanceCents + inflowCents - outflowCents;

  return {
    monthKey,
    monthEnd,
    balanceCents,
    entries,
    inflowCents,
    outflowCents,
    projectedCents,
    deficit: projectedCents < 0,
  };
}