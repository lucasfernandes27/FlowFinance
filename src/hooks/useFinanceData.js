import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { DEFAULT_CATEGORIES } from '@/lib/categories';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      let cats = await base44.entities.Category.list();
      if (cats.length === 0) {
        cats = await base44.entities.Category.bulkCreate(DEFAULT_CATEGORIES);
      }
      return cats;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useTransactions() {
  return useQuery({
    queryKey: ['transactions'],
    queryFn: () => base44.entities.Transaction.list('-date', 500),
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

export function usePlannedBudget(id) {
  return useQuery({
    queryKey: ['plannedBudget', id],
    queryFn: () => base44.entities.PlannedBudget.get(id),
    enabled: !!id,
    staleTime: 60 * 1000,
  });
}

export function useBudgetItems(budgetId) {
  return useQuery({
    queryKey: ['budgetItems', budgetId],
    queryFn: () => base44.entities.BudgetItem.filter({ budget_id: budgetId }),
    enabled: !!budgetId,
    staleTime: 60 * 1000,
  });
}

export function useSummaries(periodType) {
  return useQuery({
    queryKey: ['summaries', periodType],
    queryFn: () => base44.entities.Summary.filter({ period_type: periodType }, '-created_date', 50),
    staleTime: 60 * 1000,
  });
}