import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { verifyWebhookToken } from '../../shared/pluggy.ts';

const SYNC_EVENTS = new Set([
  'item/created',
  'item/updated',
  'transactions/created',
  'transactions/updated',
]);

export default async function (req) {
  if (req.method !== 'POST') return Response.json({ error: 'Método não permitido' }, { status: 405 });

  try {
    const body = await req.json().catch(() => ({}));

    const authorized = await verifyWebhookToken(req.headers.get('x-ff-webhook-token') || body.token);
    if (!authorized) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const itemId = body.itemId;
    if (!itemId) return Response.json({ error: 'itemId é obrigatório' }, { status: 400 });

    const base44 = createClientFromRequest(req);
    const page = await base44.asServiceRole.entities.BankConnection.filter(
      { provider_item_id: itemId },
      { limit: 1 },
    );
    const connection = page.items?.[0];
    if (!connection) return Response.json({ received: true, ignored: 'conexao_desconhecida' });

    if (body.event === 'item/error' || body.event === 'item/login_error') {
      await base44.asServiceRole.entities.BankConnection.update(connection.id, {
        status: 'erro',
        status_message: 'O banco precisa de uma nova autorização para continuar enviando os lançamentos.',
      });
      return Response.json({ received: true });
    }

    if (!SYNC_EVENTS.has(body.event)) {
      return Response.json({ received: true, ignored: body.event || 'evento_sem_acao' });
    }

    await base44.asServiceRole.entities.BankConnection.update(connection.id, {
      sync_requested_at: new Date().toISOString(),
    });

    return Response.json({ received: true, requested: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}