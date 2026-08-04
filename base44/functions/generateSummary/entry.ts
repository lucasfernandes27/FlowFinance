import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

function formatDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);

    let body = {};
    try { body = await req.json(); } catch { /* no body — workflow defaults */ }

    const periodType = body.period_type || 'monthly';
    const shift = body.shift !== undefined ? body.shift : -1; // default -1 = previous period (workflow)
    const dateStr = body.date || null;

    // Compute reference date
    let refDate: Date;
    if (dateStr) {
      const [y, m, d] = dateStr.split('-').map(Number);
      refDate = new Date(y, m - 1, d);
    } else {
      refDate = new Date();
    }
    if (shift !== 0) {
      if (periodType === 'daily') {
        refDate.setDate(refDate.getDate() + shift);
      } else if (periodType === 'weekly') {
        refDate.setDate(refDate.getDate() + shift * 7);
      } else {
        refDate.setMonth(refDate.getMonth() + shift);
      }
    }

    // Compute period boundaries (inclusive)
    let periodStart: string, periodEnd: string;
    let prevPeriodStart: string, prevPeriodEnd: string;
    let comparisonLabel: string;

    if (periodType === 'daily') {
      periodStart = formatDate(refDate);
      periodEnd = periodStart;
      const prevStart = new Date(refDate);
      prevStart.setDate(refDate.getDate() - 7);
      const prevEnd = new Date(refDate);
      prevEnd.setDate(refDate.getDate() - 1);
      prevPeriodStart = formatDate(prevStart);
      prevPeriodEnd = formatDate(prevEnd);
      comparisonLabel = 'média dos 7 dias anteriores';
    } else if (periodType === 'weekly') {
      const dayOfWeek = refDate.getDay();
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const monday = new Date(refDate);
      monday.setDate(refDate.getDate() + mondayOffset);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      periodStart = formatDate(monday);
      periodEnd = formatDate(sunday);
      const prevMonday = new Date(monday);
      prevMonday.setDate(monday.getDate() - 7);
      const prevSunday = new Date(prevMonday);
      prevSunday.setDate(prevMonday.getDate() + 6);
      prevPeriodStart = formatDate(prevMonday);
      prevPeriodEnd = formatDate(prevSunday);
      comparisonLabel = 'semana anterior';
    } else { // monthly
      const y = refDate.getFullYear();
      const m = refDate.getMonth() + 1;
      periodStart = `${y}-${String(m).padStart(2, '0')}-01`;
      const lastDay = new Date(y, m, 0).getDate();
      periodEnd = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      const prevMonth = m === 1 ? 12 : m - 1;
      const prevYear = m === 1 ? y - 1 : y;
      const prevLastDay = new Date(prevYear, prevMonth, 0).getDate();
      prevPeriodStart = `${prevYear}-${String(prevMonth).padStart(2, '0')}-01`;
      prevPeriodEnd = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(prevLastDay).padStart(2, '0')}`;
      comparisonLabel = 'mês anterior';
    }

    // Fetch transactions
    const allTxns = await base44.asServiceRole.entities.Transaction.list('-date', 2000);
    const periodTxns = allTxns.filter(t => t.date >= periodStart && t.date <= periodEnd);
    const prevTxns = allTxns.filter(t => t.date >= prevPeriodStart && t.date <= prevPeriodEnd);

    const total = periodTxns.reduce((s, t) => s + t.amount, 0);
    const prevTotal = prevTxns.reduce((s, t) => s + t.amount, 0);

    // Comparison: daily uses 7-day average, others use previous period total
    let comparisonValue: number, comparisonPct: number;
    if (periodType === 'daily') {
      comparisonValue = prevTotal / 7;
      comparisonPct = comparisonValue > 0 ? ((total - comparisonValue) / comparisonValue) * 100 : 0;
    } else {
      comparisonValue = prevTotal;
      comparisonPct = prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : 0;
    }

    // Categories
    const categories = await base44.asServiceRole.entities.Category.list();
    const byCategory = categories.map(cat => {
      const catTxns = periodTxns.filter(t => t.category_name === cat.name);
      return { name: cat.name, amount: catTxns.reduce((s, t) => s + t.amount, 0), color: cat.color, icon: cat.icon };
    }).filter(c => c.amount > 0).sort((a, b) => b.amount - a.amount);

    // Locations
    const byLocation = {};
    periodTxns.forEach(t => { if (t.location) byLocation[t.location] = (byLocation[t.location] || 0) + t.amount; });
    const topLocations = Object.entries(byLocation)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount).slice(0, 5);

    // Period label for prompt
    const periodLabel = periodType === 'daily' ? 'hoje' : periodType === 'weekly' ? 'desta semana' : 'deste mês';
    const nextLabel = periodType === 'daily' ? 'amanhã' : periodType === 'weekly' ? 'a próxima semana' : 'o próximo mês';

    const prompt = `Atue como consultor financeiro. Com base nos dados de gastos, gere 3 sugestões práticas de economia para ${nextLabel}.
Período: ${periodStart} a ${periodEnd}
Total gasto: R$ ${total.toFixed(2)}
${periodType === 'daily' ? `Média dos 7 dias anteriores: R$ ${comparisonValue.toFixed(2)}` : `Total do período anterior: R$ ${prevTotal.toFixed(2)}`}
Variação: ${comparisonPct.toFixed(0)}%
Categorias: ${byCategory.map(c => `${c.name} (R$ ${c.amount.toFixed(2)})`).join(', ')}
Locais: ${topLocations.map(l => `${l.name} (R$ ${l.amount.toFixed(2)})`).join(', ')}`;

    const llmResult = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: 'object',
        properties: { suggestions: { type: 'string' } },
        required: ['suggestions']
      }
    });

    const summaryData = {
      period_type: periodType,
      period_start: periodStart,
      period_end: periodEnd,
      total_spent: total,
      previous_period_spent: comparisonValue,
      comparison_percentage: comparisonPct,
      top_categories: byCategory.slice(0, 5),
      top_locations: topLocations,
      suggestions: llmResult.suggestions || ''
    };

    // Find and update or create
    const existing = await base44.asServiceRole.entities.Summary.filter({
      period_type: periodType,
      period_start: periodStart
    });
    let summary;
    if (existing.length > 0) {
      summary = await base44.asServiceRole.entities.Summary.update(existing[0].id, summaryData);
    } else {
      summary = await base44.asServiceRole.entities.Summary.create(summaryData);
    }

    return Response.json({ success: true, summary });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}