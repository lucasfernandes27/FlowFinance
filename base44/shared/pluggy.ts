import { secrets } from "base44:runtime";

const API = "https://api.pluggy.ai";

let cachedKey: { key: string; expires: number } | null = null;

function readSecret(name: string): string {
  try {
    return secrets.get(name) || "";
  } catch {
    return "";
  }
}

export function providerConfigured(): boolean {
  return Boolean(readSecret("PLUGGY_CLIENT_ID") && readSecret("PLUGGY_CLIENT_SECRET"));
}

export async function getApiKey(): Promise<string> {
  const clientId = readSecret("PLUGGY_CLIENT_ID");
  const clientSecret = readSecret("PLUGGY_CLIENT_SECRET");
  if (!clientId || !clientSecret) throw new Error("Credenciais do Open Finance não configuradas");

  if (cachedKey && cachedKey.expires > Date.now()) return cachedKey.key;

  const res = await fetch(`${API}/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clientId, clientSecret }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Falha na autenticação do provedor (${res.status})`);

  const data = await res.json();
  if (!data?.apiKey) throw new Error("Provedor não retornou a chave de acesso");

  cachedKey = { key: data.apiKey, expires: Date.now() + 1000 * 60 * 100 };
  return data.apiKey;
}

export async function pluggyGet(path: string, apiKey: string) {
  const res = await fetch(`${API}${path}`, {
    headers: { "X-API-KEY": apiKey },
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Falha ao consultar o provedor (${res.status})`);
  return res.json();
}

export async function pluggyDelete(path: string, apiKey: string) {
  const res = await fetch(`${API}${path}`, {
    method: "DELETE",
    headers: { "X-API-KEY": apiKey },
    signal: AbortSignal.timeout(15000),
  });
  return res.ok;
}

export function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}