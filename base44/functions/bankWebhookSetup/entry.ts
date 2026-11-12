import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getApiKey, pluggyGet, pluggyPost, webhookToken } from '../../shared/pluggy.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const origin = req.headers.get('X-Base44-App-Url');
    if (!origin) {
      return Response.json({ error: 'Não foi possível identificar o endereço do app' }, { status: 400 });
    }
    const url = `${origin.replace(/\/+$/, '')}/functions/bankWebhook`;

    const { check } = await req.json().catch(() => ({}));

    const apiKey = await getApiKey();
    const list = await pluggyGet('/webhooks', apiKey);
    const existing = (list?.results || []).find((hook) => hook.url === url && !hook.disabledAt);

    if (check) return Response.json({ active: Boolean(existing), url });
    if (existing) return Response.json({ active: true, url });

    await pluggyPost('/webhooks', apiKey, {
      url,
      event: 'all',
      headers: { 'x-ff-webhook-token': await webhookToken() },
    });

    return Response.json({ active: true, url });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}