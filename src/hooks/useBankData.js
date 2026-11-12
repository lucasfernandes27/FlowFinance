import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export function useBankConnections() {
  return useQuery({
    queryKey: ['bank', 'connections'],
    queryFn: () => base44.entities.BankConnection.list('-created_date', 50),
    staleTime: 30 * 1000,
  });
}

export function usePendingBankTransactions() {
  return useQuery({
    queryKey: ['bank', 'pending'],
    queryFn: async () => {
      const page = await base44.entities.BankTransaction.filter(
        { status: 'pendente' },
        { sort: '-date', limit: 100 },
      );
      return page.items || [];
    },
    staleTime: 30 * 1000,
  });
}