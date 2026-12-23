import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useRecurringItems } from '@/hooks/useFinanceData';

const PAGE_SIZE = 100;
const MAX_PAGES = 60;

// Lista completa por cursor: sem truncar em 50/500 e sem perder faturas antigas.
async function listAll(entity, sort) {
  const items = [];
  let cursor;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const result = await entity.list({ sort, limit: PAGE_SIZE, cursor });
    items.push(...result.items);
    cursor = result.has_more ? result.next_cursor : null;
    if (!cursor) break;
  }
  return items;
}

export function useCards() {
  return useQuery({
    queryKey: ['cards'],
    queryFn: () => listAll(base44.entities.Card, '-created_date'),
    staleTime: 60 * 1000,
  });
}

export function useCardPurchases() {
  return useQuery({
    queryKey: ['cardPurchases'],
    queryFn: () => listAll(base44.entities.CardPurchase, '-purchase_date'),
    staleTime: 60 * 1000,
  });
}

export function useBills() {
  return useQuery({
    queryKey: ['bills'],
    queryFn: () => listAll(base44.entities.Bill, 'due_date'),
    staleTime: 60 * 1000,
  });
}

export function useCardsAndBills() {
  const cardsQuery = useCards();
  const purchasesQuery = useCardPurchases();
  const billsQuery = useBills();
  const recurringQuery = useRecurringItems();
  return {
    cards: cardsQuery.data || [],
    purchases: purchasesQuery.data || [],
    bills: billsQuery.data || [],
    recurring: recurringQuery.data || [],
  };
}

export function invalidateCardData(queryClient) {
  queryClient.invalidateQueries({ queryKey: ['cards'] });
  queryClient.invalidateQueries({ queryKey: ['cardPurchases'] });
}

export function invalidateBills(queryClient) {
  queryClient.invalidateQueries({ queryKey: ['bills'] });
}