import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getApiKey, pluggyGet } from '../../shared/pluggy.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { itemId } = await req.json().catch(() => ({}));
    if (!itemId) return Response.json({ error: 'itemId é obrigatório' }, { status: 400 });

    const apiKey = await getApiKey();
    const item = await pluggyGet(`/items/${itemId}`, apiKey);
    if (!item?.id) {
      return Response.json({ error: 'Conexão não encontrada no provedor' }, { status: 404 });
    }
    if (item.clientUserId && item.clientUserId !== user.id) {
      return Response.json({ error: 'Esta conexão pertence a outra conta' }, { status: 403 });
    }

    const accountsRes = await pluggyGet(`/accounts?itemId=${itemId}`, apiKey);
    const accounts = (accountsRes?.results || []).map((account) => ({
      account_id: account.id,
      name: account.name || account.number || 'Conta',
      type: account.type || '',
      number: account.number || '',
      balance: typeof account.balance === 'number' ? account.balance : 0,
    }));

    const payload = {
      provider: 'pluggy',
      provider_item_id: itemId,
      institution_name: item.connector?.name || 'Instituição',
      institution_logo: item.connector?.imageUrl || '',
      status: item.status === 'UPDATED' ? 'conectado' : 'atualizando',
      status_message: '',
      accounts,
    };

    const existing = await base44.entities.BankConnection.filter({ provider_item_id: itemId }, { limit: 1 });
    const current = existing.items?.[0];

    const connection = current
      ? await base44.entities.BankConnection.update(current.id, payload)
      : await base44.entities.BankConnection.create(payload);

    return Response.json({ connection });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}