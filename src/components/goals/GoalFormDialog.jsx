import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { COLOR_PALETTE } from '@/lib/categories';
import { roundMoney } from '@/lib/format';

export default function GoalFormDialog({ goal, onClose }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(goal?.name || '');
  const [target, setTarget] = useState(goal?.target_amount ?? '');
  const [deadline, setDeadline] = useState(goal?.deadline || '');
  const [color, setColor] = useState(goal?.color || COLOR_PALETTE[6]);
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(goal?.id);

  const handleSave = async () => {
    if (!name || !target) return;
    setSaving(true);
    const payload = {
      name,
      target_amount: roundMoney(parseFloat(target)),
      deadline: deadline || '',
      color,
      icon: 'PiggyBank',
    };
    if (isEdit) {
      await base44.entities.Goal.update(goal.id, payload);
    } else {
      await base44.entities.Goal.create({ ...payload, saved_amount: 0, archived: false });
    }
    queryClient.invalidateQueries({ queryKey: ['goals'] });
    setSaving(false);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Editar meta' : 'Nova meta'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Nome</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Viagem para a praia"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Valor alvo</label>
            <input type="number" inputMode="decimal" value={target} onChange={e => setTarget(e.target.value)}
              placeholder="0,00"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Prazo (opcional)</label>
            <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
          </div>
          <div className="flex gap-2 flex-wrap">
            {COLOR_PALETTE.map(option => (
              <button key={option} onClick={() => setColor(option)}
                className={`w-7 h-7 rounded-full ${color === option ? 'ring-2 ring-offset-2 ring-slate-400' : ''}`}
                style={{ backgroundColor: option }} />
            ))}
          </div>
          <button onClick={handleSave} disabled={!name || !target || saving}
            className="w-full py-3 bg-primary text-white rounded-xl font-medium disabled:opacity-40">
            {saving ? 'Salvando...' : isEdit ? 'Salvar' : 'Criar meta'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}