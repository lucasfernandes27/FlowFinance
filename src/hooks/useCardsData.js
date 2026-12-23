import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useRecurringItems } from '@/hooks/useFinanceData';

export function useCards() {
  return useQuery({
    queryKey: ['cards'],
    queryFn: () => base44.entities.Card.list('-created_date', 50),
    staleTime: 60 * 1000,
  });
}

export function useCardPurchases() {
  return useQuery({
    queryKey: ['cardPurchases'],
    queryFn: () => base44.entities.CardPurchase.list('-purchase_date', 500),
    staleTime: 60 * 1000,
  });
}

export function useBills() {
  return useQuery({
    queryKey: ['bills'],
    queryFn: () => base44.entities.Bill.list('due_date', 500),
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