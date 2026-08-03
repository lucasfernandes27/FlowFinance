import { formatCurrency } from '@/lib/format';

export default function BudgetProgress({ spent, limit, threshold = 80, label = "Orçamento mensal" }) {
  const percentage = limit > 0 ? (spent / limit) * 100 : 0;
  const isOver = percentage >= 100;
  const isWarning = percentage >= threshold && !isOver;

  const barColor = isOver ? 'bg-red-500' : isWarning ? 'bg-amber-500' : 'bg-primary';
  const statusText = isOver ? 'Limite ultrapassado!' : isWarning ? 'Atenção: próximo do limite' : '';
  const statusColor = isOver ? 'text-red-500' : 'text-amber-500';

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-slate-500">{label}</span>
        <span
          className="text-sm font-semibold"
          style={{ color: isOver ? '#EF4444' : isWarning ? '#F59E0B' : '#3B82F6' }}
        >
          {percentage.toFixed(0)}%
        </span>
      </div>
      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
      <div className="flex items-baseline justify-between">
        <span className="text-xs text-slate-400">{formatCurrency(spent)} gastos</span>
        <span className="text-xs text-slate-400">de {formatCurrency(limit)}</span>
      </div>
      {(isWarning || isOver) && (
        <p className={`text-xs font-medium ${statusColor}`}>{statusText}</p>
      )}
    </div>
  );
}