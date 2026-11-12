import { EXPENSE_KIND, INCOME_KIND } from '@/lib/categories';

export const EXPENSE = EXPENSE_KIND;
export const INCOME = INCOME_KIND;

// Registros antigos não têm `type` — são despesas por definição.
export function isIncome(txn) {
  return txn?.type === INCOME;
}

export function isExpense(txn) {
  return !isIncome(txn);
}

export function kindOf(category) {
  return category?.kind || EXPENSE_KIND;
}

export function buildCategoryMap(categories = []) {
  return categories.reduce((acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  }, {});
}

// Resolve nome/cor/ícone a partir da categoria viva, com fallback nos campos duplicados.
export function resolveCategory(txn, byId = {}) {
  const live = txn?.category_id ? byId[txn.category_id] : null;
  return {
    id: txn?.category_id || txn?.category_name || '',
    name: live?.name || txn?.category_name || 'Sem categoria',
    color: live?.color || txn?.category_color || '#94A3B8',
    icon: live?.icon || txn?.category_icon || 'MoreHorizontal',
  };
}

export function groupByCategory(transactions = [], categories = []) {
  const byId = buildCategoryMap(categories);
  const groups = new Map();
  transactions.forEach(txn => {
    const cat = resolveCategory(txn, byId);
    const current = groups.get(cat.id) || { ...cat, value: 0 };
    current.value += txn.amount || 0;
    groups.set(cat.id, current);
  });
  return [...groups.values()].sort((a, b) => b.value - a.value);
}

export function groupByPlace(transactions = []) {
  const groups = new Map();
  transactions.forEach(txn => {
    if (!txn.place_name) return;
    groups.set(txn.place_name, (groups.get(txn.place_name) || 0) + (txn.amount || 0));
  });
  return [...groups.entries()]
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function groupByLocation(transactions = []) {
  const groups = new Map();
  transactions.forEach(txn => {
    if (!txn.location) return;
    groups.set(txn.location, (groups.get(txn.location) || 0) + (txn.amount || 0));
  });
  return [...groups.entries()]
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);
}