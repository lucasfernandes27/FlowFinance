import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const TXN_LIMIT = 1000;

function formatDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function roundMoney(value: number): number {
  return Math.round(((Number(value) || 0) + Number.EPSILON) * 100) / 100;
}

function sumAmounts(items: any[]): number {
  return roundMoney(items.reduce((s, t) => s + (Number(t.amount) || 0), 0));
}

// Receitas e despesas nunca se misturam nos totais de gasto.
function isIncome(txn: any): boolean {
  return txn.type === 'receita';
}

async function fetchRange(base44: any, userId: string | null, start: string, end: string, asServiceRole: boolean) {
  const client = asServiceRole ? base44.asServiceRole : base44;
  const query: any = { date: { $gte: start, $lte: end } };
  if (asServiceRole && userId) query.created_by_id = userId;
  const page = await client.entities.Transaction.filter(query, { sort: '-date', limit: TXN_LIMIT });
  return page.items || [];
}

function buildCategoryGroups(expenses: any[], categories: any[]) {
  const byId: Record<string, any> = {};
  categories.forEach((cat: any) => { byId[cat.id] = cat; });

  const groups: Record<string, any> = {};
  expenses.forEach((txn: any) => {
    const live = txn.category_id ? byId[txn.category_id] : null;
    const key = txn.category_id || txn.category_name || 'sem-categoria';
    if (!groups[key]) {
      groups[key] = {
        name: live?.name || txn.category_name || 'Sem categoria',
        amount: 0,
        color: live?.color || txn.category_color || '#94A3B8',
        icon: live?.icon || txn.category_icon || 'MoreHorizontal',
      };
    }
    groups[key].amount = roundMoney(groups[key].amount + (Number(txn.amount) || 0));
  });

  return Object.values(groups).sort((a: any, b: any) => b.amount - a.amount);
}

function groupByField(items: any[], field: string) {
  const map: Record<string, number> = {};
  items.forEach((t) => {
    if (t[field]) map[t[field]] = roundMoney((map[t[field]] || 0) + (Number(t.amount) || 0));
  });
  return Object.entries(map)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a: any, b: any) => b.amount - a.amount)
    .slice(0, 5);
}

async function generateSummaryForUser(
  base44: any,
  userId: string,
  periodType: string,
  periodStart: string,
  periodEnd: string,
  prevPeriodStart: string,
  prevPeriodEnd: string,
  asServiceRole: boolean,
) {
  // Uma única consulta cobrindo período atual + anterior.
  const allTxns = await fetchRange(base44, userId, prevPeriodStart, periodEnd, asServiceRole);

  const periodTxns = allTxns.filter((t: any) => t.date >= periodStart && t.date <= periodEnd);
  const prevTxns = allTxns.filter((t: any) => t.date >= prevPeriodStart && t.date <= prevPeriodEnd);

  const periodExpenses = periodTxns.filter((t: any) => !isIncome(t));
  const periodIncomes = periodTxns.filter(isIncome);
  const prevExpenses = prevTxns.filter((t: any) => !isIncome(t));

  const total = sumAmounts(periodExpenses);
  const totalIncome = sumAmounts(periodIncomes);
  const prevTotal = sumAmounts(prevExpenses);

  let comparisonValue: number;
  if (periodType === 'daily') {
    comparisonValue = roundMoney(prevTotal / 7);
  } else {
    comparisonValue = prevTotal;
  }
  const comparisonPct = comparisonValue > 0 ? roundMoney(((total - comparisonValue) / comparisonValue) * 100) : 0;

  // Caminho do app usa o cliente do próprio usuário (RLS aplica);
  // caminho do workflow precisa isolar explicitamente por created_by_id.
  const allCats = asServiceRole
    ? await base44.asServiceRole.entities.Category.list('-created_date', 1000)
    : await base44.entities.Category.list('-created_date', 1000);
  const userCats = asServiceRole ? allCats.filter((c: any) => c.created_by_id === userId) : allCats;

  const byCategory = buildCategoryGroups(periodExpenses, userCats);
  const topPlaces = groupByField(periodExpenses, 'place_name');
  const topLocations = groupByField(periodExpenses, 'location');

  const nextLabel = periodType === 'daily' ? 'amanhã' : periodType === 'weekly' ? 'a próxima semana' : 'o próximo mês';

  const prompt = `Atue como consultor financeiro. Com base nos dados de gastos, gere 3 sugestões práticas de economia para ${nextLabel}.
Período: ${periodStart} a ${periodEnd}
Total gasto (despesas): R$ ${total.toFixed(2)}
Total recebido (receitas): R$ ${totalIncome.toFixed(2)}
${periodType === 'daily' ? `Média dos 7 dias anteriores: R$ ${comparisonValue.toFixed(2)}` : `Total do período anterior: R$ ${prevTotal.toFixed(2)}`}
Variação: ${comparisonPct.toFixed(0)}%
Categorias de despesa: ${byCategory.map((c: any) => `${c.name} (R$ ${c.amount.toFixed(2)})`).join(', ') || 'nenhuma'}
Locais: ${topLocations.map((l: any) => `${l.name} (R$ ${l.amount.toFixed(2)})`).join(', ') || 'nenhum'}
Responda em português do Brasil, em no máximo 3 parágrafos curtos.`;

  const llmResult = await base44.asServiceRole.integrations.Core.InvokeLLM({
    prompt,
    response_json_schema: {
      type: 'object',
      properties: { suggestions: { type: 'string' } },
      required: ['suggestions'],
    },
  });

  const summaryData = {
    owner_id: userId,
    period_type: periodType,
    period_start: periodStart,
    period_end: periodEnd,
    total_spent: total,
    total_income: totalIncome,
    previous_period_spent: comparisonValue,
    comparison_percentage: comparisonPct,
    top_categories: byCategory.slice(0, 5),
    top_places: topPlaces,
    top_locations: topLocations,
    suggestions: llmResult.suggestions || '',
  };

  const summaryClient = asServiceRole ? base44.asServiceRole.entities.Summary : base44.entities.Summary;

  const existing = await summaryClient.filter({
    owner_id: userId,
    period_type: periodType,
    period_start: periodStart,
  });
  if (existing.length > 0) {
    return summaryClient.update(existing[0].id, summaryData);
  }
  return summaryClient.create(summaryData);
}

function computePeriods(periodType: string, refDate: Date) {
  if (periodType === 'daily') {
    const periodStart = formatDate(refDate);
    const prevStart = new Date(refDate);
    prevStart.setDate(refDate.getDate() - 7);
    const prevEnd = new Date(refDate);
    prevEnd.setDate(refDate.getDate() - 1);
    return {
      periodStart,
      periodEnd: periodStart,
      prevPeriodStart: formatDate(prevStart),
      prevPeriodEnd: formatDate(prevEnd),
    };
  }

  if (periodType === 'weekly') {
    const dayOfWeek = refDate.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(refDate);
    monday.setDate(refDate.getDate() + mondayOffset);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const prevMonday = new Date(monday);
    prevMonday.setDate(monday.getDate() - 7);
    const prevSunday = new Date(prevMonday);
    prevSunday.setDate(prevMonday.getDate() + 6);
    return {
      periodStart: formatDate(monday),
      periodEnd: formatDate(sunday),
      prevPeriodStart: formatDate(prevMonday),
      prevPeriodEnd: formatDate(prevSunday),
    };
  }

  const y = refDate.getFullYear();
  const m = refDate.getMonth() + 1;
  const lastDay = new Date(y, m, 0).getDate();
  const prevMonth = m === 1 ? 12 : m - 1;
  const prevYear = m === 1 ? y - 1 : y;
  const prevLastDay = new Date(prevYear, prevMonth, 0).getDate();
  return {
    periodStart: `${y}-${String(m).padStart(2, '0')}-01`,
    periodEnd: `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
    prevPeriodStart: `${prevYear}-${String(prevMonth).padStart(2, '0')}-01`,
    prevPeriodEnd: `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(prevLastDay).padStart(2, '0')}`,
  };
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);

    const body = await req.json().catch(() => ({}));

    const periodType = body.period_type || 'monthly';
    const shift = body.shift !== undefined ? body.shift : -1;
    const dateStr = body.date || null;

    let refDate: Date;
    if (dateStr) {
      const [y, m, d] = dateStr.split('-').map(Number);
      refDate = new Date(y, m - 1, d);
    } else {
      refDate = new Date();
    }
    if (shift !== 0) {
      if (periodType === 'daily') refDate.setDate(refDate.getDate() + shift);
      else if (periodType === 'weekly') refDate.setDate(refDate.getDate() + shift * 7);
      else refDate.setMonth(refDate.getMonth() + shift);
    }

    const { periodStart, periodEnd, prevPeriodStart, prevPeriodEnd } = computePeriods(periodType, refDate);

    // Discriminador de contexto (app x workflow): qualquer falha de auth significa workflow.
    const currentUser = await base44.auth.me().catch(() => null);

    // Chamada do app: apenas o próprio usuário (RLS aplica).
    if (currentUser) {
      const summary = await generateSummaryForUser(
        base44, currentUser.id, periodType, periodStart, periodEnd, prevPeriodStart, prevPeriodEnd, false,
      );
      return Response.json({ success: true, summary });
    }

    // Chamada do workflow: usuário por usuário, com isolamento de falhas.
    const users = await base44.asServiceRole.entities.User.list();
    const summaries: any[] = [];
    const skipped: string[] = [];
    const failed: any[] = [];

    for (const appUser of users) {
      try {
        const probe = await fetchRange(base44, appUser.id, periodStart, periodEnd, true);
        const hasExpenses = probe.some((t: any) => !isIncome(t));
        if (!hasExpenses) {
          skipped.push(appUser.id);
          continue;
        }
        const summary = await generateSummaryForUser(
          base44, appUser.id, periodType, periodStart, periodEnd, prevPeriodStart, prevPeriodEnd, true,
        );
        summaries.push(summary);
      } catch (error: any) {
        // Falha de um usuário não impede os outros.
        failed.push({ user_id: appUser.id, error: error.message });
      }
    }

    return Response.json({
      success: true,
      period_type: periodType,
      period_start: periodStart,
      period_end: periodEnd,
      generated: summaries.length,
      skipped: skipped.length,
      failed,
    });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}