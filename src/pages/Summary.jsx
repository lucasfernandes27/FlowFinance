import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useSummaries } from '@/hooks/useFinanceData';
import { formatCurrency, formatDate, getMonthNameFull, todayStr } from '@/lib/format';
import { LoadingState, ErrorState } from '@/components/ui/PageState';
import SummaryDetail from '@/components/summary/SummaryDetail';
import { CalendarClock, TrendingUp, TrendingDown, Sparkles, ChevronRight, ChevronLeft } from 'lucide-react';

const PERIOD_TYPES = [
  { value: 'daily', label: 'Diário' },
  { value: 'weekly', label: 'Semanal' },
  { value: 'monthly', label: 'Mensal' },
];

function getPeriodLabel(periodType, refDate) {
  const [y, m, d] = refDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);

  if (periodType === 'daily') {
    return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }).format(date);
  } else if (periodType === 'weekly') {
    const dayOfWeek = date.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(date);
    monday.setDate(date.getDate() + mondayOffset);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const mondayStr = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(monday);
    const sundayStr = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(sunday);
    return `${mondayStr} - ${sundayStr}`;
  } else {
    return `${getMonthNameFull(m - 1)} ${y}`;
  }
}

function getHistoryItemLabel(summary) {
  if (summary.period_type === 'daily') {
    return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long' })
      .format(new Date(summary.period_start + 'T00:00:00'));
  } else if (summary.period_type === 'weekly') {
    return `${formatDate(summary.period_start)} - ${formatDate(summary.period_end)}`;
  } else {
    const [y, m] = summary.period_start.split('-').map(Number);
    return `${getMonthNameFull(m - 1)} ${y}`;
  }
}

export default function Summary() {
  const queryClient = useQueryClient();
  const [periodType, setPeriodType] = useState('monthly');
  const [refDate, setRefDate] = useState(todayStr());
  const [selectedSummary, setSelectedSummary] = useState(null);
  const [generating, setGenerating] = useState(false);

  const { data: summaries = [], isLoading, isError, refetch } = useSummaries(periodType);

  const changePeriod = (delta) => {
    const [y, m, d] = refDate.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    if (periodType === 'daily') {
      date.setDate(date.getDate() + delta);
    } else if (periodType === 'weekly') {
      date.setDate(date.getDate() + delta * 7);
    } else {
      date.setMonth(date.getMonth() + delta);
    }
    setRefDate(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`);
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const response = await base44.functions.invoke('generateSummary', {
        period_type: periodType,
        date: refDate,
        shift: 0,
      });
      const summary = response.data.summary;
      queryClient.invalidateQueries({ queryKey: ['summaries', periodType] });
      setSelectedSummary(summary);
    } catch (error) {
      console.error(error);
    } finally {
      setGenerating(false);
    }
  };

  if (isLoading) return <LoadingState />;
  if (isError && summaries.length === 0) return <ErrorState onRetry={refetch} />;

  if (selectedSummary) {
    return <SummaryDetail summary={selectedSummary} onBack={() => setSelectedSummary(null)} />;
  }

  return (
    <div className="px-4 pt-6 pb-24 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Resumo</h1>
        <p className="text-sm text-slate-400">Gere e consulte resumos de gastos</p>
      </div>

      {/* Period type tabs */}
      <div className="flex bg-slate-100 rounded-xl p-1">
        {PERIOD_TYPES.map(type => (
          <button
            key={type.value}
            onClick={() => { setPeriodType(type.value); setSelectedSummary(null); }}
            className={`flex-1 min-h-[44px] py-2.5 rounded-lg text-sm font-medium transition-all ${periodType === type.value ? 'bg-white text-primary shadow-sm' : 'text-slate-500'}`}
          >
            {type.label}
          </button>
        ))}
      </div>

      {/* Period selector + generate */}
      <div className="bg-white rounded-2xl p-5 border border-slate-100 space-y-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => changePeriod(-1)}
            aria-label="Período anterior"
            className="flex items-center justify-center w-11 h-11 text-slate-500"
          >
            <ChevronLeft size={22} />
          </button>
          <div className="text-center">
            <p className="text-sm text-slate-400">Gerar resumo de</p>
            <p className="text-base font-semibold text-slate-900">{getPeriodLabel(periodType, refDate)}</p>
          </div>
          <button
            onClick={() => changePeriod(1)}
            aria-label="Próximo período"
            className="flex items-center justify-center w-11 h-11 text-slate-500"
          >
            <ChevronRight size={22} />
          </button>
        </div>
        {periodType === 'daily' && (
          <input
            type="date"
            value={refDate}
            onChange={e => setRefDate(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary"
          />
        )}
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="w-full py-3 bg-primary text-white rounded-2xl font-medium disabled:opacity-40 flex items-center justify-center gap-2"
        >
          <Sparkles size={18} /> {generating ? 'Gerando resumo...' : 'Gerar resumo'}
        </button>
      </div>

      {/* History list */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-700">Resumos anteriores</h2>
        {summaries.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-2xl border border-slate-100">
            <CalendarClock size={32} className="mx-auto text-slate-300 mb-2" />
            <p className="text-sm text-slate-400">Nenhum resumo {periodType === 'daily' ? 'diário' : periodType === 'weekly' ? 'semanal' : 'mensal'} gerado ainda</p>
          </div>
        ) : (
          <div className="space-y-2">
            {summaries.map(s => {
              const isIncrease = s.comparison_percentage >= 0;
              return (
                <button
                  key={s.id}
                  onClick={() => setSelectedSummary(s)}
                  className="w-full flex items-center gap-3 p-4 bg-white rounded-2xl border border-slate-100 hover:border-slate-200 transition-colors text-left"
                >
                  <div className="flex-1">
                    <p className="font-medium text-slate-900">{getHistoryItemLabel(s)}</p>
                    {s.previous_period_spent > 0 && (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {isIncrease ? <TrendingUp size={14} className="text-red-400" /> : <TrendingDown size={14} className="text-green-400" />}
                        <span className={`text-xs ${isIncrease ? 'text-red-400' : 'text-green-400'}`}>
                          {isIncrease ? '+' : ''}{s.comparison_percentage?.toFixed(0) || 0}% vs. anterior
                        </span>
                      </div>
                    )}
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