import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useRecurringItems } from '@/hooks/useFinanceData';
import { fetchAllPages } from '@/lib/paginate';

// Lista completa por cursor: sem truncar e com erro explícito se a paginação travar.
const listAll = (entity, sort) => fetchAllPages(options => entity.list(options), { sort });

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