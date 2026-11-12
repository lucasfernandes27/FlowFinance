import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getApiKey, pluggyGet, dateKey } from '../../shared/pluggy.ts';

const MAX_ITEMS = 600;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { connectionId, days } = await req.json().catch(() => ({}));
    if (!connectionId) return Response.json({ error: 'connectionId é obrigatório' }, { status: 400 });

    const connection = await base44.entities.BankConnection.get(connectionId).catch((e) =>
      e.status === 404 ? null : Promise.reject(e),
    );
    if (!connection) return Response.json({ error: 'Conexão não encontrada' }, { status: 404 });

    await base44.entities.BankConnection.update(connectionId, { status: 'atualizando', status_message: '' });

    try {
      const apiKey = await getApiKey();
      const item = await pluggyGet(`/items/${connection.provider_item_id}`, apiKey);
      if (!item || item.status === 'LOGIN_ERROR') {
        const message =
          'A autorização desta conta expirou no Open Finance. Reconecte o banco para voltar a receber os lançamentos.';
        await base44.entities.BankConnection.update(connectionId, { status: 'erro', status_message: message });
        return Response.json({ error: message, reconnect: true }, { status: 409 });
      }

      const accountsRes = await pluggyGet(`/accounts?itemId=${connection.provider_item_id}`, apiKey);
      if (!accountsRes) {
        const message =
          'O provedor não liberou os dados desta conta agora. Tente sincronizar novamente em instantes.';
        await base44.entities.BankConnection.update(connectionId, { status: 'erro', status_message: message });
        return Response.json({ error: message }, { status: 502 });
      }
      const accounts = accountsRes.results || [];

      const to = new Date();
      const from = new Date(to.getTime() - (Number(days) || 90) * 86400000);
      const range = `from=${dateKey(from)}&to=${dateKey(to)}`;

      const collected = [];
      for (const account of accounts) {
        const txRes = await pluggyGet(`/transactions?accountId=${account.id}&${range}`, apiKey);
        for (const txn of txRes?.results || []) {
          if (!txn?.id) continue;
          collected.push({
            connection_id: connectionId,
            connection_name: connection.institution_name,
            account_name: account.name || account.number || 'Conta',
            external_id: txn.id,
            description: txn.description || txn.descriptionRaw || 'Movimentação',
            amount: Math.abs(Number(txn.amount) || 0),
            date: String(txn.date || '').slice(0, 10),
            type: String(txn.type || '').toUpperCase() === 'CREDIT' ? 'receita' : 'despesa',
            status: 'pendente',
          });
          if (collected.length >= MAX_ITEMS) break;
        }
        if (collected.length >= MAX_ITEMS) break;
      }

      const known = new Set();
      const existing = await base44.entities.BankTransaction.filter(
        { connection_id: connectionId },
        { sort: '-created_date', limit: 500 },
      );
      for (const record of existing.items || []) {
        if (record.external_id) known.add(record.external_id);
      }

      const fresh = [];
      for (const txn of collected) {
        if (known.has(txn.external_id) || !txn.date) continue;
        known.add(txn.external_id);
        fresh.push(txn);
      }
      for (let i = 0; i < fresh.length; i += 100) {
        await base44.entities.BankTransaction.bulkCreate(fresh.slice(i, i + 100));
      }

      const pendingCount = await base44.entities.BankTransaction.count({
        connection_id: connectionId,
        status: 'pendente',
      });

      const updated = await base44.entities.BankConnection.update(connectionId, {
        status: 'conectado',
        status_message: '',
        last_sync_at: new Date().toISOString(),
        pending_count: pendingCount,
        accounts: accounts.map((account) => ({
          account_id: account.id,
          name: account.name || account.number || 'Conta',
          type: account.type || '',
          number: account.number || '',
          balance: typeof account.balance === 'number' ? account.balance : 0,
        })),
      });

      return Response.json({
        connection: updated,
        created: fresh.length,
        skipped: collected.length - fresh.length,
        accounts: accounts.length,
      });
    } catch (error) {
      await base44.entities.BankConnection.update(connectionId, {
        status: 'erro',
        status_message: error.message,
      });
      return Response.json({ error: error.message }, { status: 502 });
    }
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}