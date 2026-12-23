import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import BottomSheetSelect from '@/components/ui/BottomSheetSelect';
import { centsToInput, parseAmountToCents } from '@/lib/cards';
import { invalidateBills } from '@/hooks/useCardsData';
import { todayStr } from '@/lib/format';

const EMPTY = { type: 'pagar', description: '', amount: '', due_date: todayStr(), category_id: '' };

export default function BillFormDialog({ open, onClose, bill, categories = [] }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      bill
        ? {
            type: bill.type || 'pagar',
            description: bill.description || '',
            amount: centsToInput(bill.amount_cents),
            due_date: bill.due_date || todayStr(),
            category_id: bill.category_id || '',
          }
        : EMPTY,
    );
    setError('');
    setSaving(false);
  }, [open, bill]);

  const categoryOptions = useMemo(
    () =>
      categories
        .filter(cat => (form.type === 'receber' ? cat.kind === 'receita' : (cat.kind || 'despesa') !== 'receita'))
        .map(cat => ({ value: cat.id, label: cat.name })),
    [categories, form.type],
  );

  const handleSave = async () => {
    if (saving) return;
    const description = form.description.trim();
    const amountCents = parseAmountToCents(form.amount);
    if (!description) {
      setError('Informe a descrição da conta.');
      return;
    }
    if (amountCents <= 0) {
      setError('Informe um valor maior que zero.');
      return;
    }
    if (!form.due_date) {
      setError('Informe a data de vencimento.');
      return;
    }
    const category = categories.find(cat => cat.id === form.category_id);
    setSaving(true);
    setError('');
    const payload = {
      description,
      type: form.type,
      amount_cents: amountCents,
      due_date: form.due_date,
      category_id: category?.id || '',
      category_name: category?.name || '',
      category_color: category?.color || '',
      category_icon: category?.icon || '',
    };
    try {
      if (bill) await base44.entities.Bill.update(bill.id, payload);
      else await base44.entities.Bill.create({ ...payload, status: 'aberta' });
      invalidateBills(queryClient);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || 'Não foi possível salvar a conta.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !saving && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle>{bill ? 'Editar conta' : 'Nova conta'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex bg-slate-100 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setForm(prev => ({ ...prev, type: 'pagar', category_id: '' }))}
              className={`flex-1 min-h-[44px] rounded-lg text-sm font-medium ${form.type === 'pagar' ? 'bg-white text-red-500 shadow-sm' : 'text-slate-500'}`}
            >
              A pagar
            </button>
            <button
              type="button"
              onClick={() => setForm(prev => ({ ...prev, type: 'receber', category_id: '' }))}
              className={`flex-1 min-h-[44px] rounded-lg text-sm font-medium ${form.type === 'receber' ? 'bg-white text-green-600 shadow-sm' : 'text-slate-500'}`}
            >
              A receber
            </button>
          </div>

          <div>
            <label htmlFor="bill-description" className="text-xs font-medium text-slate-500">Descrição</label>
            <input
              id="bill-description"
              value={form.description}
              onChange={(event) => setForm(prev => ({ ...prev, description: event.target.value }))}
              placeholder="Aluguel, salário…"
              className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
            />
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label htmlFor="bill-amount" className="text-xs font-medium text-slate-500">Valor (R$)</label>
              <input
                id="bill-amount"
                value={form.amount}
                onChange={(event) => setForm(prev => ({ ...prev, amount: event.target.value }))}
                inputMode="decimal"
                placeholder="0,00"
                className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
              />
            </div>
            <div className="flex-1">
              <label htmlFor="bill-due" className="text-xs font-medium text-slate-500">Vencimento</label>
              <input
                id="bill-due"
                type="date"
                value={form.due_date}
                onChange={(event) => setForm(prev => ({ ...prev, due_date: event.target.value }))}
                className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500">Categoria</p>
            <BottomSheetSelect
              value={form.category_id}
              onChange={(value) => setForm(prev => ({ ...prev, category_id: value }))}
              options={categoryOptions}
              placeholder="Selecione"
              title="Categoria"
              className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
            />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="flex gap-2">
            <button
              onClick={onClose}
              disabled={saving}
              className="flex-1 py-3 rounded-xl bg-slate-100 text-slate-600 text-sm font-medium disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
            >
              {saving ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}