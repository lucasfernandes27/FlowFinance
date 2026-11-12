import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getApiKey, pluggyDelete } from '../../shared/pluggy.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { connectionId } = await req.json().catch(() => ({}));
    if (!connectionId) return Response.json({ error: 'connectionId é obrigatório' }, { status: 400 });

    const connection = await base44.entities.BankConnection.get(connectionId).catch((e) =>
      e.status === 404 ? null : Promise.reject(e),
    );
    if (!connection) return Response.json({ error: 'Conexão não encontrada' }, { status: 404 });

    try {
      const apiKey = await getApiKey();
      await pluggyDelete(`/items/${connection.provider_item_id}`, apiKey);
    } catch {
      // Se o provedor não responder, seguimos com a desconexão local.
    }

    const updated = await base44.entities.BankConnection.update(connectionId, {
      status: 'desconectado',
      status_message: 'Acesso revogado pelo usuário',
    });

    return Response.json({ connection: updated });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}