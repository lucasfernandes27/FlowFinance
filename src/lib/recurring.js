import { base44 } from '@/api/base44Client';
import { fetchAllPages } from '@/lib/paginate';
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

// Cada ocorrência é identificada pela regra + competência, nunca por valor/descrição.
export function occurrenceKey(ruleId, monthKey) {
  return `rec:${ruleId}:${monthKey}`;
}

// Execução única por vez: chamadas concorrentes reaproveitam a mesma promise.
let running = null;

export function runDueRecurrences(items = []) {
  if (running) return running;
  running = executeRecurrences(items).finally(() => {
    running = null;
  });
  return running;
}

async function executeRecurrences(items) {
  const today = todayStr();
  const monthKey = today.slice(0, 7);
  // Regras já marcadas para esta competência não são reprocessadas.
  const due = items.filter(item => isDue(item, today));
  if (due.length === 0) return 0;

  const keys = due.map(item => occurrenceKey(item.id, monthKey));
  // Consulta as chaves já geradas, paginando até o fim. Lançamentos manuais não têm chave.
  const existing = await fetchAllPages(options => base44.entities.Transaction.filter(
    { recurring_key: { $in: keys } },
    options,
  ));
  const seen = new Set(existing.map(txn => txn.recurring_key).filter(Boolean));

  const pending = due.filter(item => !seen.has(occurrenceKey(item.id, monthKey)));

  if (pending.length > 0) {
    await base44.entities.Transaction.bulkCreate(pending.map(item => {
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
        recurring_key: occurrenceKey(item.id, monthKey),
      };
    }));
  }

  await base44.entities.Recurring.bulkUpdate(
    due.map(item => ({ id: item.id, last_generated: monthKey })),
  );
  return pending.length;
}