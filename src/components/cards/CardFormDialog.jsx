import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { centsToInput, hasClosedCycleHistory, parseAmountToCents } from '@/lib/cards';
import { invalidateCardData } from '@/hooks/useCardsData';

const COLORS = ['#2463EB', '#7C3AED', '#DB2777', '#F59E0B', '#10B981', '#0EA5E9'];

const EMPTY = { name: '', brand: '', limit: '', closing_day: '5', due_day: '12', color: COLORS[0] };

export default function CardFormDialog({ open, onClose, card, purchases = [] }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      card
        ? {
            name: card.name || '',
            brand: card.brand || '',
            limit: centsToInput(card.limit_cents),
            closing_day: String(card.closing_day || 1),
            due_day: String(card.due_day || 10),
            color: card.color || COLORS[0],
          }
        : EMPTY,
    );
    setError('');
    setSaving(false);
  }, [open, card]);

  const update = (field) => (event) => setForm(prev => ({ ...prev, [field]: event.target.value }));

  // Ciclo já usado por faturas passadas/quitadas: mudar o fechamento remapearia o histórico.
  const cycleLocked = Boolean(card) && hasClosedCycleHistory(card, purchases);

  const handleSave = async () => {
    if (saving) return;
    const name = form.name.trim();
    const closing = Number(form.closing_day);
    const due = Number(form.due_day);
    if (!name) {
      setError('Informe o nome do cartão.');
      return;
    }
    if (!(closing >= 1 && closing <= 31) || !(due >= 1 && due <= 31)) {
      setError('Fechamento e vencimento devem ser dias entre 1 e 31.');
      return;
    }
    if (cycleLocked && closing !== Number(card.closing_day)) {
      setError('Este cartão já tem faturas passadas ou quitadas: o dia de fechamento não pode mudar.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      name,
      brand: form.brand.trim(),
      color: form.color,
      limit_cents: parseAmountToCents(form.limit),
      closing_day: closing,
      due_day: due,
    };
    try {
      if (card) await base44.entities.Card.update(card.id, payload);
      else await base44.entities.Card.create(payload);
      invalidateCardData(queryClient);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || 'Não foi possível salvar o cartão.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !saving && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle>{card ? 'Editar cartão' : 'Novo cartão'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label htmlFor="card-name" className="text-xs font-medium text-slate-500">Nome</label>
            <input
              id="card-name"
              value={form.name}
              onChange={update('name')}
              placeholder="Cartão principal"
              className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
            />
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label htmlFor="card-limit" className="text-xs font-medium text-slate-500">Limite (R$)</label>
              <input
                id="card-limit"
                value={form.limit}
                onChange={update('limit')}
                inputMode="decimal"
                placeholder="0,00"
                className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
              />
            </div>
            <div className="flex-1">
              <label htmlFor="card-brand" className="text-xs font-medium text-slate-500">Bandeira</label>
              <input
                id="card-brand"
                value={form.brand}
                onChange={update('brand')}
                placeholder="Visa"
                className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label htmlFor="card-closing" className="text-xs font-medium text-slate-500">Fechamento</label>
              <input
                id="card-closing"
                type="number"
                min="1"
                max="31"
                value={form.closing_day}
                onChange={update('closing_day')}
                disabled={cycleLocked}
                className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px] disabled:opacity-60"
              />
            </div>
            <div className="flex-1">
              <label htmlFor="card-due" className="text-xs font-medium text-slate-500">Vencimento</label>
              <input
                id="card-due"
                type="number"
                min="1"
                max="31"
                value={form.due_day}
                onChange={update('due_day')}
                className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
              />
            </div>
          </div>

          {cycleLocked && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
              O fechamento está travado: este cartão já tem faturas passadas ou quitadas. O vencimento ainda pode
              ser ajustado.
            </p>
          )}

          <div>
            <p className="text-xs font-medium text-slate-500">Cor</p>
            <div className="flex gap-2 mt-1.5">
              {COLORS.map(color => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm(prev => ({ ...prev, color }))}
                  aria-label={`Cor ${color}`}
                  aria-pressed={form.color === color}
                  className={`w-11 h-11 rounded-full border-2 ${form.color === color ? 'border-slate-900' : 'border-transparent'}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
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