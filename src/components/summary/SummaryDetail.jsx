import { formatCurrency, formatDate, getMonthNameFull } from '@/lib/format';
import CategoryIcon from '@/components/categories/CategoryIcon';
import { TrendingUp, TrendingDown, Sparkles, ChevronLeft, MapPin } from 'lucide-react';

function getSummaryPeriodLabel(summary) {
  if (summary.period_type === 'daily') {
    return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
      .format(new Date(summary.period_start + 'T00:00:00'));
  } else if (summary.period_type === 'weekly') {
    return `${formatDate(summary.period_start)} - ${formatDate(summary.period_end)}`;
  } else {
    const [y, m] = summary.period_start.split('-').map(Number);
    return `${getMonthNameFull(m - 1)} ${y}`;
  }
}

function getComparisonLabel(periodType) {
  if (periodType === 'daily') return 'vs. média 7 dias anteriores';
  if (periodType === 'weekly') return 'vs. semana anterior';
  return 'vs. mês anterior';
}

function getPeriodTypeLabel(periodType) {
  if (periodType === 'daily') return 'Resumo diário';
  if (periodType === 'weekly') return 'Resumo semanal';
  return 'Resumo mensal';
}

export default function SummaryDetail({ summary, onBack }) {
  const isIncrease = summary.comparison_percentage >= 0;
  const periodLabel = getSummaryPeriodLabel(summary);

  return (
    <div className="px-4 pt-6 pb-24 space-y-5">
      <button onClick={onBack} className="text-sm text-primary flex items-center gap-1">
        <ChevronLeft size={18} /> Voltar
      </button>
      <div>
        <h1 className="text-xl font-bold text-slate-900">{periodLabel}</h1>
        <p className="text-sm text-slate-400">{getPeriodTypeLabel(summary.period_type)}</p>
      </div>

      <div className="bg-gradient-to-br from-primary to-blue-600 rounded-3xl p-5 text-white shadow-lg shadow-primary/20">
        <p className="text-sm text-white/80">Total gasto</p>
        <p className="text-3xl font-bold mt-1">{formatCurrency(summary.total_spent)}</p>
        {summary.total_income > 0 && (
          <p className="text-sm text-white/80 mt-1">Receitas: {formatCurrency(summary.total_income)}</p>
        )}
        {summary.previous_period_spent > 0 && (
          <div className="flex items-center gap-1.5 mt-2">
            {isIncrease ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            <span className="text-sm text-white/80">
              {isIncrease ? '+' : ''}{summary.comparison_percentage.toFixed(0)}% {getComparisonLabel(summary.period_type)}
            </span>
          </div>
        )}
      </div>

      {summary.top_categories?.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700">Categorias de destaque</h2>
          <div className="bg-white rounded-2xl p-4 border border-slate-100 space-y-3">
            {summary.top_categories.map((cat, i) => (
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

      {summary.top_locations?.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700">Onde mais gastou</h2>
          <div className="bg-white rounded-2xl p-4 border border-slate-100 space-y-3">
            {summary.top_locations.map((loc, i) => (
              <div key={i} className="flex items-center gap-3">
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

      {summary.top_places?.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700">Gastos por lugar</h2>
          <div className="bg-white rounded-2xl p-4 border border-slate-100 space-y-3">
            {summary.top_places.map((pl, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <MapPin size={16} className="text-primary" />
                </div>
                <span className="text-sm text-slate-600 flex-1">{pl.name}</span>
                <span className="text-sm font-medium text-slate-900">{formatCurrency(pl.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {summary.suggestions && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
            <Sparkles size={16} className="text-amber-400" /> Sugestões de economia
          </h2>
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
            <p className="text-sm text-slate-700 whitespace-pre-wrap">{summary.suggestions}</p>
          </div>
        </div>
      )}
    </div>
  );
}