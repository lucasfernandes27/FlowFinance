import { useEffect, useMemo, useState } from 'react';
import BottomSheetSelect from '@/components/ui/BottomSheetSelect';
import { simulateGoal } from '@/lib/goals';
import { parseAmountToCents } from '@/lib/cards';
import { formatCurrency, formatDate, todayStr } from '@/lib/format';
import { CalendarClock, CheckCircle2, AlertTriangle, Calculator } from 'lucide-react';

export default function GoalSimulator({ goals = [] }) {
  const active = useMemo(() => goals.filter(goal => !goal.archived), [goals]);
  const [goalId, setGoalId] = useState('');
  const [monthly, setMonthly] = useState('');
  const [deadline, setDeadline] = useState('');

  useEffect(() => {
    if (goalId || active.length === 0) return;
    setGoalId(active[0].id);
    setDeadline(active[0].deadline || '');
  }, [active, goalId]);

  const goal = active.find(item => item.id === goalId) || active[0] || null;

  const result = useMemo(() => {
    if (!goal) return null;
    return simulateGoal({
      target: goal.target_amount,
      saved: goal.saved_amount,
      monthly: parseAmountToCents(monthly) / 100,
      deadline,
      today: todayStr(),
    });
  }, [goal, monthly, deadline]);

  if (!goal || !result) return null;

  const selectGoal = (value) => {
    setGoalId(value);
    const next = active.find(item => item.id === value);
    setDeadline(next?.deadline || '');
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Calculator size={16} className="text-primary" />
        <p className="text-sm font-semibold text-slate-700">Simulador de aporte</p>
      </div>
      <p className="text-xs text-slate-400">
        Cálculo feito no seu aparelho. Nada é salvo nem enviado.
      </p>

      <div>
        <p className="text-xs font-medium text-slate-500">Meta</p>
        <BottomSheetSelect
          value={goal.id}
          onChange={selectGoal}
          options={active.map(item => ({ value: item.id, label: item.name }))}
          title="Meta"
          className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
        />
      </div>

      <div className="flex gap-2">
        <div className="flex-1">
          <label htmlFor="goal-monthly" className="text-xs font-medium text-slate-500">Aporte mensal (R$)</label>
          <input
            id="goal-monthly"
            value={monthly}
            onChange={(event) => setMonthly(event.target.value)}
            inputMode="decimal"
            placeholder="0,00"
            className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
          />
        </div>
        <div className="flex-1">
          <label htmlFor="goal-deadline" className="text-xs font-medium text-slate-500">Prazo</label>
          <input
            id="goal-deadline"
            type="date"
            value={deadline}
            onChange={(event) => setDeadline(event.target.value)}
            className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
          />
        </div>
      </div>

      <div className="p-3 bg-slate-50 rounded-xl space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">Falta guardar</span>
          <span className="text-sm font-semibold text-slate-900">{formatCurrency(result.remaining)}</span>
        </div>

        {result.reached ? (
          <div className="flex items-center gap-2 text-green-600">
            <CheckCircle2 size={16} />
            <p className="text-xs font-medium">Meta atingida! Você já guardou o valor necessário.</p>
          </div>
        ) : result.months > 0 ? (
          <>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">Tempo estimado</span>
              <span className="text-sm font-medium text-slate-900">
                {result.months} {result.months === 1 ? 'mês' : 'meses'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <CalendarClock size={14} className="text-slate-400" />
              Conclusão em {formatDate(result.estimatedDate)}
            </div>
            {result.onTrack !== null && (
              <div className={`flex items-start gap-2 p-2 rounded-lg ${result.onTrack ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>
                {result.onTrack ? <CheckCircle2 size={14} className="mt-0.5" /> : <AlertTriangle size={14} className="mt-0.5" />}
                <p className="text-xs">
                  {result.onTrack
                    ? `Dentro do prazo de ${result.deadlineMonths} mês(es).`
                    : `Fora do prazo: para atingir em ${result.deadlineMonths} mês(es), guarde ${formatCurrency(result.requiredMonthly)} por mês.`}
                </p>
              </div>
            )}
          </>
        ) : null}

        {result.errors.map(message => (
          <p key={message} className="text-xs text-red-500">{message}</p>
        ))}
      </div>
    </div>
  );
}