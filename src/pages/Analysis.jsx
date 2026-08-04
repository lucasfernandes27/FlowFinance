import { useState, useMemo } from 'react';
import { useCategories, useTransactions, usePlaces } from '@/hooks/useFinanceData';
import { formatCurrency, getMonthName, getMonthNameFull } from '@/lib/format';
import CategoryDonut from '@/components/charts/CategoryDonut';
import MonthlyBars from '@/components/charts/MonthlyBars';
import CategoryIcon from '@/components/categories/CategoryIcon';
import { LoadingState, ErrorState } from '@/components/ui/PageState';
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, MapPin, Lightbulb } from 'lucide-react';

export default function Analysis() {
  const { data: categories = [], isLoading: catLoading, isError: catError, refetch: refetchCats } = useCategories();
  const { data: transactions = [], isLoading: txnLoading, isError: txnError, refetch: refetchTxns } = useTransactions();
  const { data: places = [] } = usePlaces();
  const [selMonth, setSelMonth] = useState(new Date().getMonth());
  const [selYear, setSelYear] = useState(new Date().getFullYear());

  const loading = catLoading || txnLoading;

  const monthData = useMemo(() => {
    const monthTxns = transactions.filter(t => {
      const d = new Date(t.date + 'T00:00:00');
      return d.getMonth() === selMonth && d.getFullYear() === selYear;
    });
    const total = monthTxns.reduce((s, t) => s + t.amount, 0);

    const byCategory = categories.map(cat => {
      const catTxns = monthTxns.filter(t => t.category_name === cat.name);
      return { name: cat.name, value: catTxns.reduce((s, t) => s + t.amount, 0), color: cat.color, icon: cat.icon };
    }).filter(c => c.value > 0).sort((a, b) => b.value - a.value);

    const byLocation = {};
    monthTxns.forEach(t => {
      if (t.location) {
        byLocation[t.location] = (byLocation[t.location] || 0) + t.amount;
      }
    });
    const topLocations = Object.entries(byLocation)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount).slice(0, 5);

    const byPlace = places.map(pl => {
      const plTxns = monthTxns.filter(t => t.place_name === pl.name);
      return { name: pl.name, amount: plTxns.reduce((s, t) => s + t.amount, 0) };
    }).filter(p => p.amount > 0).sort((a, b) => b.amount - a.amount);

    return { monthTxns, total, byCategory, topLocations, byPlace };
  }, [transactions, categories, places, selMonth, selYear]);

  const evolution = useMemo(() => {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(selYear, selMonth - i, 1);
      const total = transactions.filter(t => {
        const td = new Date(t.date + 'T00:00:00');
        return td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear();
      }).reduce((s, t) => s + t.amount, 0);
      months.push({ label: getMonthName(d.getMonth()), value: total, isCurrent: i === 0 });
    }
    return months;
  }, [transactions, selMonth, selYear]);

  const insights = useMemo(() => {
    const result = [];
    const prevMonth = selMonth === 0 ? 11 : selMonth - 1;
    const prevYear = selMonth === 0 ? selYear - 1 : selYear;

    const prevTotal = transactions.filter(t => {
      const d = new Date(t.date + 'T00:00:00');
      return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
    }).reduce((s, t) => s + t.amount, 0);

    if (prevTotal > 0 && monthData.total > 0) {
      const change = ((monthData.total - prevTotal) / prevTotal) * 100;
      if (Math.abs(change) >= 10) {
        result.push({
          type: change > 0 ? 'increase' : 'decrease',
          text: `Seus gastos ${change > 0 ? 'aumentaram' : 'diminuíram'} ${Math.abs(change).toFixed(0)}% em relação a ${getMonthNameFull(prevMonth)}.`,
        });
      }
    }

    categories.forEach(cat => {
      const current = monthData.byCategory.find(c => c.name === cat.name)?.value || 0;
      const prevCatTxns = transactions.filter(t => {
        const d = new Date(t.date + 'T00:00:00');
        return d.getMonth() === prevMonth && d.getFullYear() === prevYear && t.category_name === cat.name;
      });
      const prev = prevCatTxns.reduce((s, t) => s + t.amount, 0);
      if (prev > 0 && current > 0) {
        const change = ((current - prev) / prev) * 100;
        if (change >= 25) {
          result.push({
            type: 'increase',
            text: `Gastos com ${cat.name} aumentaram ${change.toFixed(0)}% vs. mês anterior.`,
          });
        }
      }
    });

    return result;
  }, [transactions, categories, monthData, selMonth, selYear]);

  const changeMonth = (delta) => {
    let m = selMonth + delta;
    let y = selYear;
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }
    setSelMonth(m); setSelYear(y);
  };

  if (loading) return <LoadingState />;
  if (txnError && transactions.length === 0) return <ErrorState onRetry={refetchTxns} />;
  if (catError && categories.length === 0) return <ErrorState onRetry={refetchCats} />;

  return (
    <div className="px-4 pt-6 pb-24 space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={() => changeMonth(-1)} className="p-1"><ChevronLeft size={22} className="text-slate-500" /></button>
        <h1 className="text-lg font-semibold text-slate-900">{getMonthNameFull(selMonth)} {selYear}</h1>
        <button onClick={() => changeMonth(1)} className="p-1"><ChevronRight size={22} className="text-slate-500" /></button>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-slate-100 text-center">
        <p className="text-sm text-slate-400">Total gasto</p>
        <p className="text-3xl font-bold text-slate-900 mt-1">{formatCurrency(monthData.total)}</p>
      </div>

      {monthData.byCategory.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700">Por categoria</h2>
          <div className="bg-white rounded-2xl p-4 border border-slate-100">
            <div className="flex justify-center mb-4">
              <CategoryDonut data={monthData.byCategory} size={160} />
            </div>
            <div className="space-y-2.5">
              {monthData.byCategory.map(cat => (
                <div key={cat.name} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${cat.color}1A` }}>
                    <CategoryIcon name={cat.icon} size={16} style={{ color: cat.color }} />
                  </div>
                  <span className="text-sm text-slate-600 flex-1">{cat.name}</span>
                  <span className="text-sm font-medium text-slate-900">{formatCurrency(cat.value)}</span>
                  <span className="text-xs text-slate-400 w-12 text-right">
                    {((cat.value / monthData.total) * 100).toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {monthData.byPlace.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700">Por lugar</h2>
          <div className="bg-white rounded-2xl p-4 border border-slate-100 space-y-3">
            {monthData.byPlace.map(pl => (
              <div key={pl.name} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                  <MapPin size={16} className="text-slate-500" />
                </div>
                <span className="text-sm text-slate-600 flex-1">{pl.name}</span>
                <span className="text-sm font-medium text-slate-900">{formatCurrency(pl.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-700">Evolução (6 meses)</h2>
        <div className="bg-white rounded-2xl p-4 border border-slate-100">
          <MonthlyBars data={evolution.map(m => ({ ...m, color: m.isCurrent ? '#3B82F6' : '#CBD5E1' }))} />
        </div>
      </div>

      {monthData.topLocations.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700">Onde mais gastou</h2>
          <div className="bg-white rounded-2xl p-4 border border-slate-100 space-y-3">
            {monthData.topLocations.map((loc, i) => (
              <div key={loc.name} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                  <MapPin size={16} className="text-slate-500" />
                </div>
                <span className="text-sm text-slate-600 flex-1 truncate">{loc.name}</span>
                <span className="text-sm font-medium text-slate-900">{formatCurrency(loc.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {insights.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
            <Lightbulb size={16} className="text-amber-400" /> Análise inteligente
          </h2>
          <div className="space-y-2">
            {insights.map((ins, i) => (
              <div key={i} className={`flex items-start gap-3 p-3.5 rounded-2xl border ${ins.type === 'increase' ? 'bg-red-50 border-red-100' : 'bg-green-50 border-green-100'}`}>
                {ins.type === 'increase'
                  ? <TrendingUp size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
                  : <TrendingDown size={18} className="text-green-500 flex-shrink-0 mt-0.5" />}
                <p className="text-sm text-slate-700">{ins.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}