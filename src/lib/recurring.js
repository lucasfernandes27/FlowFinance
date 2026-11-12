import { base44 } from '@/api/base44Client';
import { roundMoney, todayStr } from '@/lib/format';

// Data de cobrança do mês (ajustada para o último dia em meses curtos).
export function dueDateFor(monthKey, day) {
  const [year, month] = monthKey.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  const safeDay = Math.min(Math.max(Number(day) || 1, 1), lastDay);
  return `${monthKey}-${String(safeDay).padStart(2, '0')}`;
}

export function isDue(item, today = todayStr()) {
  if (item.active === false) return false;
  if (item.last_generated === today.slice(0, 7)) return false;
  return dueDateFor(today.slice(0, 7), item.day) <= today;
}

// Gera os lançamentos do mês para as recorrências vencidas.
export async function runDueRecurrences(items = []) {
  const today = todayStr();
  const monthKey = today.slice(0, 7);
  const due = items.filter(item => isDue(item, today));
  if (due.length === 0) return 0;

  await base44.entities.Transaction.bulkCreate(due.map(item => {
    const isExpense = (item.type || 'despesa') !== 'receita';
    return {
      amount: roundMoney(item.amount),
      date: dueDateFor(monthKey, item.day),
      type: item.type || 'despesa',
      category_id: item.category_id,
      category_name: item.category_name,
      category_color: item.category_color,
      category_icon: item.category_icon,
      description: item.description,
      payment_method: isExpense ? item.payment_method || 'pix' : undefined,
    };
  }));

  await base44.entities.Recurring.bulkUpdate(
    due.map(item => ({ id: item.id, last_generated: monthKey })),
  );
  return due.length;
}