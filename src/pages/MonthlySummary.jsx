import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { formatCurrency, getMonthNameFull, getMonthName } from '@/lib/format';
import { DEFAULT_CATEGORIES } from '@/lib/categories';
import CategoryIcon from '@/components/categories/CategoryIcon';
import { CalendarClock, TrendingUp, TrendingDown, Sparkles, ChevronRight, ChevronLeft } from 'lucide-react';

export default function MonthlySummary() {
  const [summaries, setSummaries] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedSummary, setSelectedSummary] = useState(null);
  const [selMonth, setSelMonth] = useState(new Date().getMonth());
  const [selYear, setSelYear] = useState(new Date().getFullYear());

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      let cats = await base44.entities.Category.list();
      if (cats.length === 0) cats = await base44.entities.Category.bulkCreate(DEFAULT_CATEGORIES);
      setCategories(cats);
      const txns = await base44.entities.Transaction.list('-date', 500);
      setTransactions(txns);
      const sums = await base44.entities.MonthlySummary.list('-created_date', 50);
      setSummaries(sums);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const changeMonth = (delta) => {
    let m = selMonth + delta, y = selYear;
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }
    setSelMonth(m); setSelYear(y);
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const monthTxns = transactions.filter(t => {
        const d = new Date(t.date + 'T00:00:00');
        return d.getMonth() === selMonth && d.getFullYear() === selYear;
      });
      const prevMonth = selMonth === 0 ? 11 : selMonth - 1;
      const prevYear = selMonth === 0 ? selYear - 1 : selYear;
      const prevTxns = transactions.filter(t => {
        const d = new Date(t.date + 'T00:00:00');
        return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
      });

      const total = monthTxns.reduce((s, t) => s + t.amount, 0);
      const prevTotal = prevTxns.reduce((s, t) => s + t.amount, 0);
      const compPct = prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : 0;

      const byCategory = categories.map(cat => {
        const catTxns = monthTxns.filter(t => t.category_name === cat.name);
        return { name: cat.name, amount: catTxns.reduce((s, t) => s + t.amount, 0), color: cat.color, icon: cat.icon };
      }).filter(c => c.amount > 0).sort((a, b) => b.amount - a.amount);

      const byLocation = {};
      monthTxns.forEach(t => { if (t.location) byLocation[t.location] = (byLocation[t.location] || 0) + t.amount; });
      const topLocations = Object.entries(byLocation).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount).slice(0, 5);

      const existing = summaries.find(s => s.month === selMonth + 1 && s.year === selYear);
      const prompt = `Atue como consultor financeiro. Com base nos dados de gastos, gere 3 sugestões práticas de economia para o próximo mês.
Mês: ${getMonthNameFull(selMonth)}/${selYear}
Total gasto: R$ ${total.toFixed(2)}
Total mês anterior: R$ ${prevTotal.toFixed(2)}
Variação: ${compPct.toFixed(0)}%
Categorias: ${byCategory.map(c => `${c.name} (R$ ${c.amount.toFixed(2)})`).join(', ')}
Locais: ${topLocations.map(l => `${l.name} (R$ ${l.amount.toFixed(2)})`).join(', ')}`;

      const llmResult = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: { type: 'object', properties: { suggestions: { type: 'string' } }, required: ['suggestions'] },
      });

      const summaryData = {
        month: selMonth + 1, year: selYear, total_spent: total,
        previous_month_spent: prevTotal, comparison_percentage: compPct,
        top_categories: byCategory.slice(0, 5), top_locations: topLocations,
        suggestions: llmResult.suggestions || '',
      };

      if (existing) {
        const updated = await base44.entities.MonthlySummary.update(existing.id, summaryData);
        setSummaries(summaries.map(s => s.id === existing.id ? updated : s));
        setSelectedSummary(updated);
      } else {
        const created = await base44.entities.MonthlySummary.create(summaryData);
        setSummaries([created, ...summaries]);
        setSelectedSummary(created);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  if (selectedSummary) {
    const s = selectedSummary;
    const isIncrease = s.comparison_percentage >= 0;
    return (
      <div className="px-4 pt-6 pb-24 space-y-5">
        <button onClick={() => setSelectedSummary(null)} className="text-sm text-primary flex items-center gap-1">
          <ChevronLeft size={18} /> Voltar
        </button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">{getMonthNameFull(s.month - 1)} {s.year}</h1>
          <p className="text-sm text-slate-400">Resumo mensal</p>
        </div>

        <div className="bg-gradient-to-br from-primary to-blue-600 rounded-3xl p-5 text-white shadow-lg shadow-primary/20">
          <p className="text-sm text-white/80">Total gasto</p>
          <p className="text-3xl font-bold mt-1">{formatCurrency(s.total_spent)}</p>
          {s.previous_month_spent > 0 && (
            <div className="flex items-center gap-1.5 mt-2">
              {isIncrease ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
              <span className="text-sm text-white/80">
                {isIncrease ? '+' : ''}{s.comparison_percentage.toFixed(0)}% vs. mês anterior
              </span>
            </div>
          )}
        </div>

        {s.top_categories?.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-700">Categorias de destaque</h2>
            <div className="bg-white rounded-2xl p-4 border border-slate-100 space-y-3">
              {s.top_categories.map((cat, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${cat.color}1A` }}>
                    <CategoryIcon name={cat.icon} size={16} style={{ color: cat.color }} />
                  </div>
                  <span className="text-sm text-slate-600 flex-1">{cat.name}</span>
                  <span className="text-sm font-medium text-slate-900">{formatCurrency(cat.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {s.top_locations?.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-700">Onde mais gastou</h2>
            <div className="bg-white rounded-2xl p-4 border border-slate-100 space-y-3">
              {s.top_locations.map((loc, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">{loc.name}</span>
                  <span className="text-sm font-medium text-slate-900">{formatCurrency(loc.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {s.suggestions && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
              <Sparkles size={16} className="text-amber-400" /> Sugestões de economia
            </h2>
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{s.suggestions}</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-24 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Resumo mensal</h1>
        <p className="text-sm text-slate-400">Gere e consulte resumos de gastos</p>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-slate-100 space-y-4">
        <div className="flex items-center justify-between">
          <button onClick={() => changeMonth(-1)} className="p-1"><ChevronLeft size={22} className="text-slate-500" /></button>
          <div className="text-center">
            <p className="text-sm text-slate-400">Gerar resumo de</p>
            <p className="text-base font-semibold text-slate-900">{getMonthNameFull(selMonth)} {selYear}</p>
          </div>
          <button onClick={() => changeMonth(1)} className="p-1"><ChevronRight size={22} className="text-slate-500" /></button>
        </div>
        <button onClick={handleGenerate} disabled={generating}
          className="w-full py-3 bg-primary text-white rounded-2xl font-medium disabled:opacity-40 flex items-center justify-center gap-2">
          <Sparkles size={18} /> {generating ? 'Gerando resumo...' : 'Gerar resumo do mês'}
        </button>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-700">Resumos anteriores</h2>
        {summaries.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-2xl border border-slate-100">
            <CalendarClock size={32} className="mx-auto text-slate-300 mb-2" />
            <p className="text-sm text-slate-400">Nenhum resumo gerado ainda</p>
          </div>
        ) : (
          <div className="space-y-2">
            {summaries.map(s => {
              const isIncrease = s.comparison_percentage >= 0;
              return (
                <button key={s.id} onClick={() => setSelectedSummary(s)}
                  className="w-full flex items-center gap-3 p-4 bg-white rounded-2xl border border-slate-100 hover:border-slate-200 transition-colors text-left">
                  <div className="flex-1">
                    <p className="font-medium text-slate-900">{getMonthNameFull(s.month - 1)} {s.year}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                        {isIncrease ? <TrendingUp size={14} className="text-red-400" /> : <TrendingDown size={14} className="text-green-400" />}
                        <span className={`text-xs ${isIncrease ? 'text-red-400' : 'text-green-400'}`}>
                          {isIncrease ? '+' : ''}{s.comparison_percentage?.toFixed(0) || 0}% vs. anterior
                        </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-slate-900">{formatCurrency(s.total_spent)}</p>
                  </div>
                  <ChevronRight size={18} className="text-slate-300" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}