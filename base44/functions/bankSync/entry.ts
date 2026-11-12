import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getApiKey, pluggyGet, dateKey } from '../../shared/pluggy.ts';

const MAX_ITEMS = 600;

const normalizeText = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const EXPENSE_RULES = [
  ['Alimentação', ['supermerc', 'mercado', 'padaria', 'restaurant', 'lanchonete', 'ifood', 'rappi', 'eats', 'cafe', 'cafeteria', 'pizza', 'acougue', 'hortifruti', 'food', 'groc', 'bakery', 'aliment']],
  ['Transporte', ['uber', 'cabify', 'posto', 'combustiv', 'gasolina', 'etanol', 'diesel', 'estacionament', 'pedagio', 'sem parar', 'veloe', 'onibus', 'metro', 'taxi', 'transport', 'fuel', 'parking', 'toll', 'passagem']],
  ['Contas Fixas', ['energia', 'eletric', 'saneamento', 'internet', 'telefone', 'celular', 'vivo', 'claro', 'netflix', 'spotify', 'streaming', 'assinatura', 'fatura', 'boleto', 'seguro', 'plano de saude', 'utility']],
  ['Moradia', ['aluguel', 'condominio', 'iptu', 'reforma', 'movel', 'rent', 'mortgage']],
  ['Lazer', ['cinema', 'show', 'ingresso', 'jogo', 'viagem', 'hotel', 'lazer', 'entertainment', 'travel', 'game']],
  ['Saúde', ['farmacia', 'drogaria', 'hospital', 'clinica', 'medic', 'consulta', 'exame', 'laborator', 'dentist', 'academia', 'fitness', 'pharmac', 'health']],
  ['Compras', ['shopping', 'loja', 'magazine', 'americanas', 'mercado livre', 'amazon', 'shein', 'shopee', 'renner', 'zara', 'roupa', 'sapato', 'eletronic', 'casas bahia', 'store']],
];

const INCOME_RULES = [
  ['Salário', ['salario', 'salary', 'payroll', 'folha', 'proventos']],
  ['Freelas', ['freela', 'freelance', 'honorario']],
  ['Rendimentos', ['rendimento', 'juros', 'investimento', 'dividendo', 'resgate', 'interest', 'dividend', 'cdb', 'poupanca']],
  ['Presentes', ['presente', 'gift']],
];

function pickCategory(categories, type, text) {
  const kind = type === 'receita' ? 'receita' : 'despesa';
  const pool = (categories || []).filter((cat) => (cat.kind || 'despesa') === kind);
  const normalized = normalizeText(text);
  const rules = kind === 'receita' ? INCOME_RULES : EXPENSE_RULES;
  const guessed = rules.find(([, keywords]) => keywords.some((word) => normalized.includes(word)));
  const match = guessed ? pool.find((cat) => normalizeText(cat.name) === normalizeText(guessed[0])) : null;
  const fallback = pool.find((cat) => normalizeText(cat.name) === 'outros') || pool[0] || null;
  return { category: match || fallback, confident: Boolean(match) };
}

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
      const providerCategory = new Map();
      for (const account of accounts) {
        const txRes = await pluggyGet(`/transactions?accountId=${account.id}&${range}`, apiKey);
        for (const txn of txRes?.results || []) {
          if (!txn?.id) continue;
          providerCategory.set(txn.id, txn.category || '');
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
      let imported = 0;
      if (fresh.length > 0) {
        const categories = await base44.entities.Category.list();
        for (let i = 0; i < fresh.length; i += 100) {
          const banks = await base44.entities.BankTransaction.bulkCreate(fresh.slice(i, i + 100));
          if (!banks?.length) continue;

          const decisions = banks.map((bank) =>
            pickCategory(
              categories,
              bank.type,
              `${bank.description || ''} ${providerCategory.get(bank.external_id) || ''}`,
            ),
          );

          const createdTxns = await base44.entities.Transaction.bulkCreate(
            banks.map((bank, index) => {
              const category = decisions[index].category;
              return {
                amount: bank.amount,
                date: bank.date,
                type: bank.type,
                category_id: category?.id || '',
                category_name: category?.name || 'Outros',
                category_color: category?.color || '#64748B',
                category_icon: category?.icon || 'MoreHorizontal',
                description: bank.description,
                source: 'open_finance',
                bank_connection_id: connectionId,
                bank_account_name: bank.account_name,
                external_id: bank.external_id,
              };
            }),
          );
          imported += (createdTxns || []).length;

          await base44.entities.BankTransaction.bulkUpdate(
            banks.map((bank, index) => ({
              id: bank.id,
              transaction_id: createdTxns?.[index]?.id || '',
              category_id: decisions[index].category?.id || '',
              status: decisions[index].confident ? 'importado' : 'pendente',
            })),
          );
        }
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
        imported,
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