import { useState } from 'react';
import { formatCurrency, formatDate, roundMoney } from '@/lib/format';
import { Pencil, Trash2, Plus, Check, X, Target } from 'lucide-react';

export default function GoalCard({ goal, onContribute, onEdit, onDelete }) {
  const [adding, setAdding] = useState(false);
  const [value, setValue] = useState('');

  const target = goal.target_amount || 0;
  const saved = goal.saved_amount || 0;
  const percentage = target > 0 ? Math.min((saved / target) * 100, 100) : 0;
  const done = target > 0 && saved >= target;

  const submit = async () => {
    const amount = parseFloat(value);
    if (!amount || amount <= 0) return;
    await onContribute(goal, roundMoney(amount));
    setValue('');
    setAdding(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 space-y-3">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: `${goal.color || '#3B82F6'}1A` }}>
          <Target size={18} style={{ color: goal.color || '#3B82F6' }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-slate-900 truncate">{goal.name}</p>
          <p className="text-xs text-slate-400">
            {done ? 'Meta concluída!' : goal.deadline ? `Prazo ${formatDate(goal.deadline)}` : 'Sem prazo'}
          </p>
        </div>
        <button
          onClick={() => onEdit(goal)}
          aria-label={`Editar meta ${goal.name}`}
          className="flex items-center justify-center w-11 h-11 -mr-2 text-slate-300 hover:text-primary"
        >
          <Pencil size={16} />
        </button>
        <button
          onClick={() => onDelete(goal)}
          aria-label={`Excluir meta ${goal.name}`}
          className="flex items-center justify-center w-11 h-11 text-slate-300 hover:text-red-500"
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500"
          style={{ width: `${percentage}%`, backgroundColor: done ? '#10B981' : goal.color || '#3B82F6' }} />
      </div>

      <div className="flex items-baseline justify-between text-xs">
        <span className="text-slate-500">{formatCurrency(saved)} de {formatCurrency(target)}</span>
        <span className="font-semibold text-slate-700">{percentage.toFixed(0)}%</span>
      </div>

      {adding ? (
        <div className="flex gap-2">
          <input type="number" inputMode="decimal" autoFocus value={value} onChange={e => setValue(e.target.value)}
            placeholder="Valor"
            className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
          <button
            onClick={submit}
            aria-label="Confirmar aporte"
            className="flex items-center justify-center w-11 h-11 bg-primary text-white rounded-xl"
          >
            <Check size={16} />
          </button>
          <button
            onClick={() => setAdding(false)}
            aria-label="Cancelar aporte"
            className="flex items-center justify-center w-11 h-11 bg-slate-100 text-slate-500 rounded-xl"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <button onClick={() => setAdding(true)}
          className="w-full py-2 rounded-xl bg-slate-50 text-primary text-sm font-medium flex items-center justify-center gap-1">
          <Plus size={15} /> Guardar dinheiro
        </button>
      )}
    </div>
  );
}