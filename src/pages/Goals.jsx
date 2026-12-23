import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useGoals } from '@/hooks/useFinanceData';
import { formatCurrency, roundMoney, sumAmounts } from '@/lib/format';
import GoalCard from '@/components/goals/GoalCard';
import GoalFormDialog from '@/components/goals/GoalFormDialog';
import GoalSimulator from '@/components/goals/GoalSimulator';
import { LoadingState } from '@/components/ui/PageState';
import { optimisticUpdateList, removeById, patchById } from '@/lib/optimistic';
import { ChevronLeft, Plus, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Goals() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: goals = [], isLoading } = useGoals();
  const [formGoal, setFormGoal] = useState(null);

  const totalSaved = sumAmounts(goals.map(goal => goal.saved_amount));
  const totalTarget = sumAmounts(goals.map(goal => goal.target_amount));

  const handleContribute = async (goal, amount) => {
    const next = { saved_amount: roundMoney((goal.saved_amount || 0) + amount) };
    try {
      await optimisticUpdateList(
        queryClient,
        ['goals'],
        patchById(goal.id, next),
        () => base44.entities.Goal.update(goal.id, next),
      );
    } finally {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
    }
  };

  const handleDelete = async (goal) => {
    try {
      await optimisticUpdateList(
        queryClient,
        ['goals'],
        removeById(goal.id),
        () => base44.entities.Goal.delete(goal.id),
      );
    } finally {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
    }
  };

  if (isLoading) return <LoadingState />;

  return (
    <div className="px-4 pt-6 pb-6 space-y-4">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          aria-label="Voltar"
          className="flex items-center justify-center w-11 h-11 -ml-2"
        >
          <ChevronLeft size={24} className="text-slate-600" />
        </button>
        <h1 className="text-lg font-semibold text-slate-900">Metas</h1>
        <button
          onClick={() => setFormGoal({})}
          aria-label="Nova meta"
          className="flex items-center justify-center w-11 h-11 bg-primary text-white rounded-xl"
        >
          <Plus size={18} />
        </button>
      </div>

      {goals.length > 0 && (
        <div className="bg-gradient-to-br from-primary to-blue-600 rounded-3xl p-5 text-white">
          <p className="text-sm text-white/80">Guardado no total</p>
          <p className="text-2xl font-bold mt-1">{formatCurrency(totalSaved)}</p>
          <p className="text-xs text-white/70 mt-1">de {formatCurrency(totalTarget)} planejados</p>
        </div>
      )}

      {goals.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-slate-100">
          <Target size={32} className="mx-auto text-slate-300 mb-2" />
          <p className="text-sm text-slate-400">Nenhuma meta criada ainda</p>
          <button onClick={() => setFormGoal({})} className="text-sm text-primary mt-2 font-medium">
            Criar primeira meta
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {goals.map(goal => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onContribute={handleContribute}
              onEdit={setFormGoal}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <GoalSimulator goals={goals} />

      {formGoal && <GoalFormDialog goal={formGoal.id ? formGoal : null} onClose={() => setFormGoal(null)} />}
    </div>
  );
}