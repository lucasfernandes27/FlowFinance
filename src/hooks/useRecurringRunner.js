import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRecurringItems } from '@/hooks/useFinanceData';
import { runDueRecurrences } from '@/lib/recurring';

// Garante que as contas recorrentes do mês existam assim que o app abre.
export default function useRecurringRunner() {
  const { data: items } = useRecurringItems();
  const queryClient = useQueryClient();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current || !items) return;
    ran.current = true;
    runDueRecurrences(items)
      .then(count => {
        if (count > 0) {
          queryClient.invalidateQueries({ queryKey: ['transactions'] });
          queryClient.invalidateQueries({ queryKey: ['recurring'] });
        }
      })
      .catch(error => console.error(error));
  }, [items, queryClient]);
}