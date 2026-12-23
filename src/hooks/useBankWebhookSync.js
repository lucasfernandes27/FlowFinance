import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useBankConnections } from '@/hooks/useBankData';

export default function useBankWebhookSync() {
  const queryClient = useQueryClient();
  const { data: connections = [] } = useBankConnections();
  const handled = useRef(new Set());

  useEffect(() => {
    const unsubscribe = base44.entities.BankConnection.subscribe(() => {
      queryClient.invalidateQueries({ queryKey: ['bank'] });
    });
    return unsubscribe;
  }, [queryClient]);

  useEffect(() => {
    connections.forEach(async (connection) => {
      const requested = connection.sync_requested_at;
      if (!requested || connection.status === 'desconectado') return;
      if (connection.last_sync_at && new Date(connection.last_sync_at) >= new Date(requested)) return;

      const key = `${connection.id}:${requested}`;
      if (handled.current.has(key)) return;
      handled.current.add(key);

      try {
        await base44.functions.invoke('bankSync', { connectionId: connection.id });
        queryClient.invalidateQueries({ queryKey: ['bank'] });
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
      } catch {
        queryClient.invalidateQueries({ queryKey: ['bank'] });
      }
    });
  }, [connections, queryClient]);
}