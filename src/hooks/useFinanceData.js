import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  EXPENSE_KIND,
  INCOME_KIND,
} from '@/lib/categories';
import { monthRange } from '@/lib/format';

const RANGE_LIMIT = 1000;
const PAGE_SIZE = 500;
const MAX_ROWS = 2000;

// `filter` com options devolve uma página ({ items, has_more, next_cursor }):
// percorre as páginas até atingir o limite pedido, sem truncar silenciosamente.
async function listTransactions(query, limit = RANGE_LIMIT) {
  const cap = Math.min(limit, MAX_ROWS);
  const items = [];
  let cursor = null;
  let guard = 0;

  do {
    const options = { sort: '-date', limit: Math.max(Math.min(PAGE_SIZE, cap - items.length), 1) };
    if (cursor) options.cursor = cursor;
    const page = await base44.entities.Transaction.filter(query, options);
    items.push(...(page.items || []));
    cursor = page.has_more ? page.next_cursor : null;
    guard += 1;
  } while (cursor && items.length < cap && guard < 10);

  return items;
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      let cats = await base44.entities.Category.list();
      const missing = [];
      if (!cats.some(c => (c.kind || EXPENSE_KIND) === EXPENSE_KIND)) {
        missing.push(...DEFAULT_CATEGORIES);
      }
      if (!cats.some(c => c.kind === INCOME_KIND)) {
        missing.push(...DEFAULT_INCOME_CATEGORIES);
      }
      if (missing.length > 0) {
        await base44.entities.Category.bulkCreate(missing);
        cats = await base44.entities.Category.list();
      }
      return cats;
    },
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * @param {string} [start] data inicial (AAAA-MM-DD)
 * @param {string} [end] data final (AAAA-MM-DD)
 */
export function useTransactionsByRange(start, end) {
  return useQuery({
    queryKey: ['transactions', 'range', start, end],
    queryFn: () => listTransactions({ date: { $gte: start, $lte: end } }),
    enabled: Boolean(start && end),
    staleTime: 60 * 1000,
  });
}

/**
 * @param {number} year
 * @param {number} month mês 0-based
 */
export function useTransactionsByMonth(year, month) {
  const { start, end } = monthRange(year, month);
  return useTransactionsByRange(start, end);
}

/**
 * @param {number} [limit]
 */
export function useRecentTransactions(limit = 6) {
  return useQuery({
    queryKey: ['transactions', 'recent', limit],
    queryFn: () => listTransactions({}, limit),
    staleTime: 60 * 1000,
  });
}

/**
 * @param {string} [budgetId]
 */
export function useTransactionsByBudget(budgetId) {
  return useQuery({
    queryKey: ['transactions', 'budget', budgetId],
    queryFn: () => listTransactions({ budget_id: budgetId }),
    enabled: Boolean(budgetId),
    staleTime: 60 * 1000,
  });
}

export function useBudget() {
  return useQuery({
    queryKey: ['budget'],
    queryFn: async () => {
      const now = new Date();
      const budgets = await base44.entities.Budget.filter({
        month: now.getMonth() + 1,
        year: now.getFullYear(),
      });
      return budgets[0] || null;
    },
    staleTime: 60 * 1000,
  });
}

export function usePlaces() {
  return useQuery({
    queryKey: ['places'],
    queryFn: () => base44.entities.Place.list('-created_date', 100),
    staleTime: 60 * 1000,
  });
}

export function usePlannedBudgets() {
  return useQuery({
    queryKey: ['plannedBudgets'],
    queryFn: () => base44.entities.PlannedBudget.list('-created_date', 50),
    staleTime: 60 * 1000,
  });
}

/**
 * @param {string} [id]
 */
export function usePlannedBudget(id) {
  return useQuery({
    queryKey: ['plannedBudget', id],
    queryFn: () => base44.entities.PlannedBudget.get(id),
    enabled: !!id,
    staleTime: 60 * 1000,
  });
}

/**
 * @param {string} [budgetId]
 */
export function useBudgetItems(budgetId) {
  return useQuery({
    queryKey: ['budgetItems', budgetId],
    queryFn: () => base44.entities.BudgetItem.filter({ budget_id: budgetId }),
    enabled: !!budgetId,
    staleTime: 60 * 1000,
  });
}

export function useGoals() {
  return useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.Goal.list('-created_date', 50),
    staleTime: 60 * 1000,
  });
}

export function useRecurringItems() {
  return useQuery({
    queryKey: ['recurring'],
    queryFn: () => base44.entities.Recurring.list('-created_date', 100),
    staleTime: 60 * 1000,
  });
}

/**
 * @param {"daily"|"weekly"|"monthly"} periodType
 */
export function useSummaries(periodType) {
  return useQuery({
    queryKey: ['summaries', periodType],
    queryFn: () => base44.entities.Summary.filter({ period_type: periodType }, '-created_date', 50),
    staleTime: 60 * 1000,
  });
}