import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PAYMENT_METHODS, EXPENSE_KIND, INCOME_KIND } from '@/lib/categories';
import { kindOf } from '@/lib/categoryUtils';
import { roundMoney, todayStr } from '@/lib/format';
import BottomSheetSelect from '@/components/ui/BottomSheetSelect';

export default function EditTransactionDialog({ transaction, categories = [], places = [], onClose }) {
  const queryClient = useQueryClient();
  const [type, setType] = useState(transaction.type === INCOME_KIND ? INCOME_KIND : EXPENSE_KIND);
  const [amount, setAmount] = useState(String(transaction.amount ?? ''));
  const [date, setDate] = useState(transaction.date || todayStr());
  const [categoryId, setCategoryId] = useState(transaction.category_id || '');
  const [description, setDescription] = useState(transaction.description || '');
  const [location, setLocation] = useState(transaction.location || '');
  const [placeId, setPlaceId] = useState(transaction.place_id || '');
  const [paymentMethod, setPaymentMethod] = useState(transaction.payment_method || 'pix');
  const [saving, setSaving] = useState(false);

  const isIncome = type === INCOME_KIND;
  const typeCategories = categories.filter(cat => kindOf(cat) === type);

  const handleSave = async () => {
    if (!amount || !categoryId) return;
    setSaving(true);
    const category = categories.find(cat => cat.id === categoryId);
    const payload = {
      amount: roundMoney(parseFloat(amount)),
      date,
      type,
      category_id: categoryId,
      category_name: category?.name || '',
      category_color: category?.color || '',
      category_icon: category?.icon || '',
      description: description || '',
    };
    if (!isIncome) {
      payload.payment_method = paymentMethod;
      payload.location = location || '';
      payload.place_id = placeId || '';
      payload.place_name = places.find(p => p.id === placeId)?.name || '';
    }
    await base44.entities.Transaction.update(transaction.id, payload);
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    setSaving(false);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar lançamento</DialogTitle>
        </DialogHeader>

        <div className="flex bg-slate-100 rounded-xl p-1">
          {[{ v: EXPENSE_KIND, l: 'Despesa' }, { v: INCOME_KIND, l: 'Receita' }].map(option => (
            <button
              key={option.v}
              onClick={() => { setType(option.v); setCategoryId(''); }}
              className={`flex-1 min-h-[44px] py-2.5 rounded-lg text-sm font-medium transition-all ${
                type === option.v ? 'bg-white text-primary shadow-sm' : 'text-slate-500'
              }`}
            >
              {option.l}
            </button>
          ))}
        </div>

        <Field label="Valor">
          <input type="number" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
        </Field>

        <Field label="Data">
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
        </Field>

        <Field label="Categoria">
          <BottomSheetSelect
            value={categoryId}
            onChange={setCategoryId}
            title="Categoria"
            options={typeCategories.map(cat => ({ value: cat.id, label: cat.name }))}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
          />
        </Field>

        <Field label="Descrição">
          <input type="text" value={description} onChange={e => setDescription(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
        </Field>

        {!isIncome && (
          <>
            <Field label="Local">
              <input type="text" value={location} onChange={e => setLocation(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
            </Field>
            <Field label="Lugar">
              <BottomSheetSelect
                value={placeId}
                onChange={setPlaceId}
                placeholder="Sem lugar"
                title="Lugar"
                options={places.map(place => ({ value: place.id, label: place.name }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              />
            </Field>
            <Field label="Pagamento">
              <BottomSheetSelect
                value={paymentMethod}
                onChange={setPaymentMethod}
                title="Forma de pagamento"
                options={PAYMENT_METHODS.map(method => ({ value: method.value, label: method.label }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              />
            </Field>
          </>
        )}

        <button onClick={handleSave} disabled={!amount || !categoryId || saving}
          className="w-full py-3 bg-primary text-white rounded-xl font-medium disabled:opacity-40">
          {saving ? 'Salvando...' : 'Salvar alterações'}
        </button>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="text-xs font-medium text-slate-600 mb-1 block">{label}</label>
      {children}
    </div>
  );
}