import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import BottomSheetSelect from '@/components/ui/BottomSheetSelect';
import {
  centsToInput,
  formatCents,
  invoiceMonthFor,
  monthKeyLabel,
  parseAmountToCents,
  purchaseHasPaidInstallments,
  splitInstallments,
} from '@/lib/cards';
import { invalidateCardData } from '@/hooks/useCardsData';
import { todayStr } from '@/lib/format';

const INSTALLMENT_OPTIONS = Array.from({ length: 24 }, (_, index) => ({
  value: String(index + 1),
  label: index === 0 ? 'À vista' : `${index + 1}x`,
}));

export default function PurchaseFormDialog({ open, onClose, card, purchase, categories = [] }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ description: '', total: '', installments: '1', purchase_date: todayStr(), category_id: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      purchase
        ? {
            description: purchase.description || '',
            total: centsToInput(purchase.total_cents),
            installments: String(purchase.installments || 1),
            purchase_date: purchase.purchase_date || todayStr(),
            category_id: purchase.category_id || '',
          }
        : { description: '', total: '', installments: '1', purchase_date: todayStr(), category_id: '' },
    );
    setError('');
    setSaving(false);
  }, [open, purchase]);

  const categoryOptions = useMemo(
    () => categories.filter(cat => (cat.kind || 'despesa') !== 'receita').map(cat => ({ value: cat.id, label: cat.name })),
    [categories],
  );

  const totalCents = parseAmountToCents(form.total);
  const parts = Number(form.installments) || 1;
  const preview = useMemo(() => splitInstallments(totalCents, parts), [totalCents, parts]);
  const firstInvoice = card ? invoiceMonthFor(form.purchase_date || todayStr(), card.closing_day) : '';
  // Parcela já quitada trava valor, data e número de parcelas.
  const locked = Boolean(purchase) && purchaseHasPaidInstallments(card, purchase);

  const handleSave = async () => {
    if (saving || !card) return;
    const description = form.description.trim();
    if (!description) {
      setError('Informe a descrição da compra.');
      return;
    }
    if (!locked && totalCents <= 0) {
      setError('Informe um valor maior que zero.');
      return;
    }
    const category = categories.find(cat => cat.id === form.category_id);
    setSaving(true);
    setError('');
    const payload = {
      card_id: card.id,
      description,
      total_cents: locked ? Number(purchase.total_cents) || 0 : totalCents,
      installments: locked ? Number(purchase.installments) || 1 : parts,
      purchase_date: locked ? purchase.purchase_date : (form.purchase_date || todayStr()),
      category_id: category?.id || '',
      category_name: category?.name || '',
      category_color: category?.color || '',
      category_icon: category?.icon || '',
    };
    try {
      if (purchase) {
        await base44.entities.CardPurchase.update(purchase.id, payload);
      } else {
        await base44.entities.CardPurchase.create({ ...payload, status: 'ativa' });
      }
      invalidateCardData(queryClient);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || 'Não foi possível salvar a compra.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !saving && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle>{purchase ? 'Editar compra' : 'Nova compra'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label htmlFor="purchase-description" className="text-xs font-medium text-slate-500">Descrição</label>
            <input
              id="purchase-description"
              value={form.description}
              onChange={(event) => setForm(prev => ({ ...prev, description: event.target.value }))}
              placeholder="Mercado, farmácia…"
              className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
            />
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label htmlFor="purchase-total" className="text-xs font-medium text-slate-500">Valor total (R$)</label>
              <input
                id="purchase-total"
                value={form.total}
                onChange={(event) => setForm(prev => ({ ...prev, total: event.target.value }))}
                inputMode="decimal"
                placeholder="0,00"
                disabled={locked}
                className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px] disabled:opacity-60"
              />
            </div>
            <div className="flex-1">
              <label htmlFor="purchase-date" className="text-xs font-medium text-slate-500">Data</label>
              <input
                id="purchase-date"
                type="date"
                value={form.purchase_date}
                onChange={(event) => setForm(prev => ({ ...prev, purchase_date: event.target.value }))}
                disabled={locked}
                className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px] disabled:opacity-60"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <p className="text-xs font-medium text-slate-500">Parcelas</p>
              <BottomSheetSelect
                value={form.installments}
                onChange={(value) => setForm(prev => ({ ...prev, installments: value }))}
                options={INSTALLMENT_OPTIONS}
                title="Parcelas"
                disabled={locked}
                className="mt-1 w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
              />
            </div>
            <div className="flex-1">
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
          </div>

          {locked && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
              <p className="text-xs text-amber-700">
                Esta compra já tem parcelas quitadas: valor, data e número de parcelas não podem mudar. Você
                ainda pode ajustar descrição e categoria.
              </p>
            </div>
          )}

          {!locked && totalCents > 0 && (
            <div className="p-3 bg-slate-50 rounded-xl">
              <p className="text-xs text-slate-600">
                {parts > 1
                  ? `${parts}x de ${formatCents(preview[0])}${preview[0] !== preview[parts - 1] ? ` (última de ${formatCents(preview[parts - 1])})` : ''}`
                  : `À vista: ${formatCents(totalCents)}`}
              </p>
              {firstInvoice && (
                <p className="text-xs text-slate-400 mt-0.5">1ª parcela na fatura de {monthKeyLabel(firstInvoice)}</p>
              )}
            </div>
          )}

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