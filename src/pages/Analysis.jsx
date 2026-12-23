import { useCallback, useState, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import PullToRefresh from '@/components/ui/PullToRefresh';
import { useCategories, useTransactionsByRange } from '@/hooks/useFinanceData';
import { formatCurrency, getMonthName, getMonthNameFull, monthRange, monthsRange, sumAmounts } from '@/lib/format';
import { isExpense, groupByCategory, groupByPlace, groupByLocation } from '@/lib/categoryUtils';
import CategoryDonut from '@/components/charts/CategoryDonut';
import MonthlyBars from '@/components/charts/MonthlyBars';
import CategoryIcon from '@/components/categories/CategoryIcon';
import { LoadingState, ErrorState } from '@/components/ui/PageState';
import { useCardsAndBills } from '@/hooks/useCardsData';
import { cardsExpensesCentsForMonth, invoicesAsExpenses } from '@/lib/cards';
import { buildCashRows, buildReportRows } from '@/lib/report';
import ReportSection from '@/components/analysis/ReportSection';
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, MapPin, Lightbulb } from 'lucide-react';

const EVOLUTION_MONTHS = 6;

function inMonth(txn, year, month) {
  const d = new Date(txn.date + 'T00:00:00');
  return d.getMonth() === month && d.getFullYear() === year;
}

export default function Analysis() {
  const queryClient = useQueryClient();
  const refreshAll = useCallback(() => queryClient.invalidateQueries(), [queryClient]);
  const [selMonth, setSelMonth] = useState(new Date().getMonth());
  const [selYear, setSelYear] = useState(new Date().getFullYear());

  const range = useMemo(() => monthsRange(selYear, selMonth, EVOLUTION_MONTHS), [selYear, selMonth]);

  const { data: categories = [], isLoading: catLoading, isError: catError, refetch: refetchCats } = useCategories();
  const {
    data: rangeTransactions = [],
    isLoading: txnLoading,
    isError: txnError,
    refetch: refetchTxns,
  } = useTransactionsByRange(range.start, range.end);

  const loading = catLoading || txnLoading;

  const expenses = useMemo(() => rangeTransactions.filter(isExpense), [rangeTransactions]);

  const { cards, purchases, bills } = useCardsAndBills();
  const monthKey = `${selYear}-${String(selMonth + 1).padStart(2, '0')}`;
  const cardExpenses = useMemo(() => invoicesAsExpenses(cards, purchases, monthKey), [cards, purchases, monthKey]);
  const cardCents = useMemo(() => cardsExpensesCentsForMonth(cards, purchases, monthKey), [cards, purchases, monthKey]);

  const monthTransactions = useMemo(
    () => rangeTransactions.filter(t => inMonth(t, selYear, selMonth)),
    [rangeTransactions, selYear, selMonth],
  );
  const reportRows = useMemo(
    () => buildReportRows({ transactions: monthTransactions, cardExpenses }),
    [monthTransactions, cardExpenses],
  );
  // Caixa realizado do mês: contas quitadas na data de quitação e faturas na data de pagamento.
  const cashRange = useMemo(() => monthRange(selYear, selMonth), [selYear, selMonth]);
  const cashRows = useMemo(
    () => buildCashRows({
      transactions: monthTransactions,
      bills,
      cards,
      periodStart: cashRange.start,
      periodEnd: cashRange.end,
    }),
    [monthTransactions, bills, cards, cashRange],
  );

  const monthData = useMemo(() => {
    const monthExpenses = [...expenses.filter(t => inMonth(t, selYear, selMonth)), ...cardExpenses];
    const total = sumAmounts(monthExpenses.map(t => t.amount));

    return {
      total,
      byCategory: groupByCategory(monthExpenses, categories),
      byPlace: groupByPlace(monthExpenses),
      topLocations: groupByLocation(monthExpenses).slice(0, 5),
    };
  }, [expenses, categories, selMonth, selYear, cardExpenses]);

  const evolution = useMemo(() => {
    const months = [];
    for (let i = EVOLUTION_MONTHS - 1; i >= 0; i--) {
      const d = new Date(selYear, selMonth - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const total = sumAmounts([
        ...expenses.filter(t => inMonth(t, d.getFullYear(), d.getMonth())).map(t => t.amount),
        cardsExpensesCentsForMonth(cards, purchases, key) / 100,
      ]);
      months.push({ label: getMonthName(d.getMonth()), value: total, isCurrent: i === 0 });
    }
    return months;
  }, [expenses, selMonth, selYear, cards, purchases]);

  const insights = useMemo(() => {
    const result = [];
    const prevMonth = selMonth === 0 ? 11 : selMonth - 1;
    const prevYear = selMonth === 0 ? selYear - 1 : selYear;

    const prevMonthExpenses = expenses.filter(t => inMonth(t, prevYear, prevMonth));
    const prevTotal = sumAmounts(prevMonthExpenses.map(t => t.amount));

    if (prevTotal > 0 && monthData.total > 0) {
      const change = ((monthData.total - prevTotal) / prevTotal) * 100;
      if (Math.abs(change) >= 10) {
        result.push({
          type: change > 0 ? 'increase' : 'decrease',
          text: `Seus gastos ${change > 0 ? 'aumentaram' : 'diminuíram'} ${Math.abs(change).toFixed(0)}% em relação a ${getMonthNameFull(prevMonth)}.`,
        });
      }
    }

    const prevByCategory = groupByCategory(prevMonthExpenses, categories);
    monthData.byCategory.forEach(cat => {
      const prev = prevByCategory.find(p => p.id === cat.id)?.value || 0;
      if (prev > 0 && cat.value > 0) {
        const change = ((cat.value - prev) / prev) * 100;
        if (change >= 25) {
          result.push({
            type: 'increase',
            text: `Gastos com ${cat.name} aumentaram ${change.toFixed(0)}% vs. mês anterior.`,
          });
        }
      }
    });

    return result;
  }, [expenses, categories, monthData, selMonth, selYear]);

  const changeMonth = (delta) => {
    let m = selMonth + delta;
    let y = selYear;
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }
    setSelMonth(m); setSelYear(y);
  };

  if (loading) return <LoadingState />;
  if (txnError && rangeTransactions.length === 0) return <ErrorState onRetry={refetchTxns} />;
  if (catError && categories.length === 0) return <ErrorState onRetry={refetchCats} />;

  return (
    <PullToRefresh onRefresh={refreshAll}>
    <div className="px-4 pt-6 pb-24 space-y-5">
      <div className="flex items-center justify-between">
        <button
          onClick={() => changeMonth(-1)}
          aria-label="Mês anterior"
          className="flex items-center justify-center w-11 h-11 text-slate-500"
        >
          <ChevronLeft size={22} />
        </button>
        <h1 className="text-lg font-semibold text-slate-900">{getMonthNameFull(selMonth)} {selYear}</h1>
        <button
          onClick={() => changeMonth(1)}
          aria-label="Próximo mês"
          className="flex items-center justify-center w-11 h-11 text-slate-500"
        >
          <ChevronRight size={22} />
        </button>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-slate-100 text-center">
        <p className="text-sm text-slate-400">Total gasto (competência)</p>
        <p className="text-3xl font-bold text-slate-900 mt-1">{formatCurrency(monthData.total)}</p>
        {cardCents > 0 && (
          <p className="text-xs text-slate-400 mt-1">Inclui {formatCurrency(cardCents / 100)} de faturas de cartão</p>
        )}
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
                <div key={cat.id} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${cat.color}1A` }}>
                    <CategoryIcon name={cat.icon} size={16} style={{ color: cat.color }} />
                  </div>
                  <span className="text-sm text-slate-600 flex-1">{cat.name}</span>
                  <span className="text-sm font-medium text-slate-900">{formatCurrency(cat.value)}</span>
                  <span className="text-xs text-slate-400 w-12 text-right">
                    {monthData.total > 0 ? ((cat.value / monthData.total) * 100).toFixed(0) : 0}%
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
        <h2 className="text-sm font-semibold text-slate-700">Evolução ({EVOLUTION_MONTHS} meses)</h2>
        <div className="bg-white rounded-2xl p-4 border border-slate-100">
          <MonthlyBars data={evolution.map(m => ({ ...m, color: m.isCurrent ? '#3B82F6' : '#CBD5E1' }))} />
        </div>
      </div>

      {monthData.topLocations.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700">Onde mais gastou</h2>
          <div className="bg-white rounded-2xl p-4 border border-slate-100 space-y-3">
            {monthData.topLocations.map(loc => (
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

      <ReportSection
        rows={reportRows}
        cashRows={cashRows}
        periodLabel={`${getMonthNameFull(selMonth)} ${selYear}`}
        periodKey={monthKey}
      />
    </div>
    </PullToRefresh>
  );
}