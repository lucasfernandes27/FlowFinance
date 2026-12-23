import { CalendarClock, CreditCard, Repeat, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';
import { formatCents } from '@/lib/cards';
import { formatDate } from '@/lib/format';

const KIND_ICON = { conta: CalendarClock, fatura: CreditCard, recorrencia: Repeat };

export default function ForecastCard({ forecast }) {
  const {
    monthEnd,
    realizedCents,
    realized,
    entries,
    inflowCents,
    outflowCents,
    projectedCents,
    deficit,
    overdueCount,
  } = forecast;
  const visible = entries.slice(0, 6);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-700">Previsão de caixa até {formatDate(monthEnd)}</p>
          <p className="text-xs text-slate-400">Caixa realizado + pendências, inclusive atrasadas</p>
        </div>
        <div className="text-right">
          <p className={`text-lg font-bold ${deficit ? 'text-red-500' : 'text-slate-900'}`}>{formatCents(projectedCents)}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-slate-50 py-2">
          <p className="text-xs text-slate-400">Caixa realizado</p>
          <p className="text-xs font-semibold text-slate-900">{formatCents(realizedCents)}</p>
        </div>
        <div className="rounded-xl bg-slate-50 py-2">
          <p className="text-xs text-slate-400">Entradas previstas</p>
          <p className="text-xs font-semibold text-green-600">{formatCents(inflowCents)}</p>
        </div>
        <div className="rounded-xl bg-slate-50 py-2">
          <p className="text-xs text-slate-400">Saídas previstas</p>
          <p className="text-xs font-semibold text-red-500">{formatCents(outflowCents)}</p>
        </div>
      </div>

      <div className="space-y-1">
        <p className="text-xs text-slate-400">
          {entries.length} compromisso(s) previsto(s). Faturas entram aqui, não no caixa realizado.
        </p>
        {realized.invoicesPaidCents > 0 && (
          <p className="text-xs text-slate-400">
            {formatCents(realized.invoicesPaidCents)} de faturas quitadas neste mês já estão no caixa.
          </p>
        )}
        {overdueCount > 0 && (
          <p className="text-xs text-amber-600 font-medium">
            {overdueCount} compromisso(s) em atraso incluído(s) na previsão.
          </p>
        )}
      </div>

      {deficit && (
        <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-100 rounded-xl">
          <AlertTriangle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-red-600">
            Atenção: com os compromissos previstos até o fim do mês, o saldo fica negativo em{' '}
            {formatCents(Math.abs(projectedCents))}.
          </p>
        </div>
      )}

      {visible.length === 0 ? (
        <p className="text-xs text-slate-400">Nada previsto até o fim do mês.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {visible.map(entry => {
            const Icon = KIND_ICON[entry.kind] || CalendarClock;
            const isIn = entry.direction === 'in';
            return (
              <div key={entry.id} className="flex items-center gap-2 py-2">
                <Icon size={14} className={entry.overdue ? 'text-red-500' : 'text-slate-400'} />
                <p className="flex-1 text-xs text-slate-600 truncate">{entry.label}</p>
                <span className={`text-xs ${entry.overdue ? 'text-red-500' : 'text-slate-400'}`}>{formatDate(entry.date)}</span>
                <span className={`text-xs font-medium flex items-center gap-0.5 ${isIn ? 'text-green-600' : 'text-slate-900'}`}>
                  {isIn ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                  {formatCents(entry.cents)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}