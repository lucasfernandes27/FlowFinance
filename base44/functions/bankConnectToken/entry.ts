import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getApiKey, providerConfigured } from '../../shared/pluggy.ts';

const API = 'https://api.pluggy.ai';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    if (!providerConfigured()) {
      return Response.json({
        configured: false,
        message: 'As credenciais do provedor de Open Finance ainda não foram cadastradas.',
      });
    }

    const { check } = await req.json().catch(() => ({}));
    if (check) return Response.json({ configured: true });

    const apiKey = await getApiKey();
    const res = await fetch(`${API}/connect_token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-KEY': apiKey },
      // Liga a conexão ao usuário que a iniciou: ninguém registra a conexão de outra pessoa.
      body: JSON.stringify({ options: { clientUserId: user.id } }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      return Response.json(
        { configured: true, error: `Não foi possível iniciar a conexão (${res.status})` },
        { status: 502 },
      );
    }

    const data = await res.json();
    return Response.json({ configured: true, accessToken: data.accessToken });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}