import { todayStr } from '@/lib/format';

export const BILL_PAGAR = 'pagar';
export const BILL_RECEBER = 'receber';

export function isBillSettled(bill) {
  return (bill?.status || 'aberta') === 'quitada';
}

export function billStatus(bill, today = todayStr()) {
  if (isBillSettled(bill)) return 'quitada';
  if (bill.due_date < today) return 'atrasada';
  if (bill.due_date === today) return 'hoje';
  return 'pendente';
}

export const BILL_STATUS_LABEL = {
  quitada: 'Quitada',
  atrasada: 'Atrasada',
  hoje: 'Vence hoje',
  pendente: 'Em aberto',
};

export function addDays(dateStr, days) {
  const date = new Date(`${dateStr}T00:00:00`);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// Alertas internos: hoje, atrasadas e próximos 7 dias.
export function billAlerts(bills = [], today = todayStr()) {
  const limit = addDays(today, 7);
  const open = bills.filter(bill => !isBillSettled(bill));
  return {
    today: open.filter(bill => bill.due_date === today),
    overdue: open.filter(bill => bill.due_date < today),
    next7: open.filter(bill => bill.due_date > today && bill.due_date <= limit),
  };
}

export function monthSettled(bills = [], monthKey) {
  const inMonth = bills.filter(bill => String(bill.due_date || '').slice(0, 7) === monthKey);
  if (inMonth.length === 0) return false;
  return inMonth.every(isBillSettled);
}

export function billsTotalCents(bills = []) {
  return bills.reduce((sum, bill) => sum + (Number(bill.amount_cents) || 0), 0);
}