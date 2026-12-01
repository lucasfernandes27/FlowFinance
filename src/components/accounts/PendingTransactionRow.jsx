import { useState } from 'react';
import { Check, X } from 'lucide-react';
import BottomSheetSelect from '@/components/ui/BottomSheetSelect';

const TYPE_OPTIONS = [
  { value: 'despesa', label: 'Saída' },
  { value: 'receita', label: 'Entrada' },
];

export default function PendingTransactionRow({ item, categories = [], onConfirm, onIgnore }) {
  const [categoryId, setCategoryId] = useState(item.category_id || '');
  const [type, setType] = useState(item.type || 'despesa');
  const [busy, setBusy] = useState(false);

  const run = async (action) => {
    setBusy(true);
    await action();
    setBusy(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-3.5 space-y-3">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-900 truncate">{item.description}</p>
          <p className="text-xs text-slate-400 truncate">
            {new Date(`${item.date}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
            {item.account_name ? ` · ${item.account_name}` : ''}
          </p>
        </div>
        <p className={`text-sm font-semibold flex-shrink-0 ${type === 'receita' ? 'text-green-600' : 'text-slate-900'}`}>
          {(item.amount ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
        </p>
      </div>

      <div className="flex gap-2">
        <div className="flex bg-slate-100 rounded-xl p-1">
          {TYPE_OPTIONS.map(option => (
            <button
              key={option.value}
              onClick={() => setType(option.value)}
              className={`inline-flex items-center justify-center min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                type === option.value ? 'bg-white text-primary shadow-sm' : 'text-slate-500'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <BottomSheetSelect
          value={categoryId}
          onChange={setCategoryId}
          placeholder="Categoria"
          title="Categoria"
          options={categories.map(cat => ({ value: cat.id, label: cat.name }))}
          className="flex-1 min-w-0 min-h-[44px] px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-600"
        />
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => run(() => onConfirm(item, { categoryId, type }))}
          disabled={!categoryId || busy}
          className="flex-1 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-40"
        >
          <Check size={14} /> Confirmar
        </button>
        <button
          onClick={() => run(() => onIgnore(item))}
          disabled={busy}
          className="px-3 py-2 rounded-xl bg-slate-50 text-slate-500 text-xs font-medium flex items-center justify-center gap-1.5"
        >
          <X size={14} /> Ignorar
        </button>
      </div>
    </div>
  );
}