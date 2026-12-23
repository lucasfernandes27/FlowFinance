import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PAYMENT_METHODS, EXPENSE_KIND, INCOME_KIND } from '@/lib/categories';
import { kindOf } from '@/lib/categoryUtils';
import { roundMoney } from '@/lib/format';
import BottomSheetSelect from '@/components/ui/BottomSheetSelect';

export default function RecurringFormDialog({ item, categories = [], onClose }) {
  const queryClient = useQueryClient();
  const [description, setDescription] = useState(item?.description || '');
  const [amount, setAmount] = useState(item?.amount ?? '');
  const [type, setType] = useState(item?.type || EXPENSE_KIND);
  const [categoryId, setCategoryId] = useState(item?.category_id || '');
  const [day, setDay] = useState(item?.day ?? 1);
  const [paymentMethod, setPaymentMethod] = useState(item?.payment_method || 'pix');
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(item?.id);
  const isIncome = type === INCOME_KIND;
  const typeCategories = categories.filter(cat => kindOf(cat) === type);

  const handleSave = async () => {
    if (!description || !amount || !categoryId) return;
    setSaving(true);
    const category = categories.find(cat => cat.id === categoryId);
    const payload = {
      description,
      amount: roundMoney(parseFloat(amount)),
      type,
      category_id: categoryId,
      category_name: category?.name || '',
      category_color: category?.color || '',
      category_icon: category?.icon || '',
      day: Math.min(Math.max(Number(day) || 1, 1), 31),
      payment_method: isIncome ? undefined : paymentMethod,
    };
    if (isEdit) {
      await base44.entities.Recurring.update(item.id, payload);
    } else {
      await base44.entities.Recurring.create({ ...payload, active: true });
    }
    queryClient.invalidateQueries({ queryKey: ['recurring'] });
    setSaving(false);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Editar recorrência' : 'Nova recorrência'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex bg-slate-100 rounded-xl p-1">
            {[{ v: EXPENSE_KIND, l: 'Despesa' }, { v: INCOME_KIND, l: 'Receita' }].map(option => (
              <button key={option.v} onClick={() => { setType(option.v); setCategoryId(''); }}
                className={`flex-1 min-h-[44px] py-2.5 rounded-lg text-sm font-medium transition-all ${
                  type === option.v ? 'bg-white text-primary shadow-sm' : 'text-slate-500'
                }`}>
                {option.l}
              </button>
            ))}
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Descrição</label>
            <input value={description} onChange={e => setDescription(e.target.value)} placeholder="Ex: Aluguel"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Valor</label>
              <input type="number" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0,00"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Dia do mês</label>
              <input type="number" min="1" max="31" value={day} onChange={e => setDay(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Categoria</label>
            <BottomSheetSelect
              value={categoryId}
              onChange={setCategoryId}
              title="Categoria"
              options={typeCategories.map(cat => ({ value: cat.id, label: cat.name }))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            />
          </div>

          {!isIncome && (
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Pagamento</label>
              <BottomSheetSelect
                value={paymentMethod}
                onChange={setPaymentMethod}
                title="Forma de pagamento"
                options={PAYMENT_METHODS.map(method => ({ value: method.value, label: method.label }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              />
            </div>
          )}

          <button onClick={handleSave} disabled={!description || !amount || !categoryId || saving}
            className="w-full py-3 bg-primary text-white rounded-xl font-medium disabled:opacity-40">
            {saving ? 'Salvando...' : isEdit ? 'Salvar' : 'Criar recorrência'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}