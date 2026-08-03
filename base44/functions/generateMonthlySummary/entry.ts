import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);

    let body = {};
    try { body = await req.json(); } catch { /* no body — use defaults */ }

    const now = new Date();
    let month = body.month || (now.getMonth() === 0 ? 12 : now.getMonth());
    let year = body.year || (now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear());

    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    const endDate = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`;

    const prevMonthNum = month === 1 ? 12 : month - 1;
    const prevYearNum = month === 1 ? year - 1 : year;
    const prevStart = `${prevYearNum}-${String(prevMonthNum).padStart(2, '0')}-01`;

    const allTxns = await base44.asServiceRole.entities.Transaction.list('-date', 2000);
    const monthTxns = allTxns.filter(t => t.date >= startDate && t.date < endDate);
    const prevTxns = allTxns.filter(t => t.date >= prevStart && t.date < startDate);

    const total = monthTxns.reduce((s, t) => s + t.amount, 0);
    const prevTotal = prevTxns.reduce((s, t) => s + t.amount, 0);
    const compPct = prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : 0;

    const categories = await base44.asServiceRole.entities.Category.list();
    const byCategory = categories.map(cat => {
      const catTxns = monthTxns.filter(t => t.category_name === cat.name);
      return { name: cat.name, amount: catTxns.reduce((s, t) => s + t.amount, 0), color: cat.color, icon: cat.icon };
    }).filter(c => c.amount > 0).sort((a, b) => b.amount - a.amount);

    const byLocation = {};
    monthTxns.forEach(t => { if (t.location) byLocation[t.location] = (byLocation[t.location] || 0) + t.amount; });
    const topLocations = Object.entries(byLocation)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount).slice(0, 5);

    const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

    const prompt = `Atue como consultor financeiro. Com base nos dados de gastos a seguir, gere 3 sugestões práticas de economia para o próximo mês.\nMês: ${monthNames[month - 1]}/${year}\nTotal gasto: R$ ${total.toFixed(2)}\nTotal mês anterior: R$ ${prevTotal.toFixed(2)}\nVariação: ${compPct.toFixed(0)}%\nCategorias: ${byCategory.map(c => `${c.name} (R$ ${c.amount.toFixed(2)})`).join(', ')}\nLocais: ${topLocations.map(l => `${l.name} (R$ ${l.amount.toFixed(2)})`).join(', ')}`;

    const llmResult = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: 'object',
        properties: { suggestions: { type: 'string' } },
        required: ['suggestions']
      }
    });

    const summaryData = {
      month, year, total_spent: total,
      previous_month_spent: prevTotal, comparison_percentage: compPct,
      top_categories: byCategory.slice(0, 5),
      top_locations: topLocations,
      suggestions: llmResult.suggestions || ''
    };

    const existing = await base44.asServiceRole.entities.MonthlySummary.filter({ month, year });
    let summary;
    if (existing.length > 0) {
      summary = await base44.asServiceRole.entities.MonthlySummary.update(existing[0].id, summaryData);
    } else {
      summary = await base44.asServiceRole.entities.MonthlySummary.create(summaryData);
    }

    return Response.json({ success: true, summary });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}