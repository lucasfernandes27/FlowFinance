import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCards, useCardPurchases, invalidateCardData } from '@/hooks/useCardsData';
import { useCategories } from '@/hooks/useFinanceData';
import {
  cardPurchases,
  formatCents,
  invoiceDueDate,
  invoiceItemsFor,
  invoiceTotalCents,
  isInvoicePaid,
  monthKeyLabel,
  shiftMonthKey,
} from '@/lib/cards';
import { formatDate, todayStr } from '@/lib/format';
import CardRow from '@/components/cards/CardRow';
import CardFormDialog from '@/components/cards/CardFormDialog';
import PurchaseFormDialog from '@/components/cards/PurchaseFormDialog';
import InvoiceItem from '@/components/cards/InvoiceItem';
import { LoadingState, ErrorState } from '@/components/ui/PageState';
import {
  ChevronLeft, ChevronRight, CreditCard, Plus, CheckCircle2, AlertTriangle, Loader2, X,
} from 'lucide-react';

const errorText = (error, fallback) => error?.response?.data?.error || error?.message || fallback;

export default function Cards() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: cards = [], isLoading, isError, refetch } = useCards();
  const { data: purchases = [] } = useCardPurchases();
  const { data: categories = [] } = useCategories();

  const [selectedId, setSelectedId] = useState(null);
  const [monthKey, setMonthKey] = useState(() => todayStr().slice(0, 7));
  const [cardDialog, setCardDialog] = useState({ open: false, card: null });
  const [purchaseDialog, setPurchaseDialog] = useState({ open: false, purchase: null });
  const [notice, setNotice] = useState(null);
  const [paying, setPaying] = useState(false);
  const [refundingId, setRefundingId] = useState(null);
  const [showRefunds, setShowRefunds] = useState(false);

  const selected = cards.find(card => card.id === selectedId) || cards[0] || null;

  const items = useMemo(
    () => (selected ? invoiceItemsFor(cardPurchases(purchases, selected.id), selected.closing_day, monthKey) : []),
    [selected, purchases, monthKey],
  );
  const totalCents = invoiceTotalCents(items);
  const paid = selected ? isInvoicePaid(selected, monthKey) : false;
  const dueDate = selected ? invoiceDueDate(selected, monthKey) : '';
  const refunded = useMemo(
    () => (selected
      ? cardPurchases(purchases, selected.id).filter(purchase => purchase.status === 'estornada')
      : []),
    [selected, purchases],
  );

  const togglePaid = async () => {
    if (!selected || paying) return;
    setPaying(true);
    setNotice(null);
    try {
      // Usa a versão mais recente do cache e mantém no máximo um registro por mês.
      const cached = queryClient.getQueryData(['cards']);
      const fresh = (Array.isArray(cached) ? cached : []).find(card => card.id === selected.id) || selected;
      const current = fresh.paid_invoices || [];
      const alreadyPaid = current.some(entry => entry.month === monthKey);
      const others = current.filter(entry => entry.month !== monthKey);
      const next = alreadyPaid
        ? others
        : [...others, { month: monthKey, amount_cents: totalCents, paid_at: todayStr() }];

      await base44.entities.Card.update(fresh.id, { paid_invoices: next });
      queryClient.setQueryData(['cards'], (old) => (Array.isArray(old)
        ? old.map(card => (card.id === fresh.id ? { ...card, paid_invoices: next } : card))
        : old));
      invalidateCardData(queryClient);
      setNotice(
        alreadyPaid
          ? 'Quitação desfeita. A fatura volta a ficar em aberto.'
          : 'Fatura marcada como quitada (registro interno, sem novo lançamento).',
      );
    } catch (error) {
      setNotice(errorText(error, 'Não foi possível atualizar a fatura.'));
    } finally {
      setPaying(false);
    }
  };

  const refundPurchase = async (purchase) => {
    if (refundingId) return;
    setRefundingId(purchase.id);
    setNotice(null);
    try {
      await base44.entities.CardPurchase.update(purchase.id, {
        status: 'estornada',
        refunded_at: todayStr(),
      });
      invalidateCardData(queryClient);
      setNotice('Compra estornada: sai das faturas e libera o limite.');
    } catch (error) {
      setNotice(errorText(error, 'Não foi possível estornar a compra.'));
    } finally {
      setRefundingId(null);
    }
  };

  const reactivatePurchase = async (purchase) => {
    if (refundingId) return;
    setRefundingId(purchase.id);
    setNotice(null);
    try {
      await base44.entities.CardPurchase.update(purchase.id, { status: 'ativa', refunded_at: '' });
      invalidateCardData(queryClient);
      setNotice('Compra reativada: volta para as faturas e para o limite.');
    } catch (error) {
      setNotice(errorText(error, 'Não foi possível reativar a compra.'));
    } finally {
      setRefundingId(null);
    }
  };

  if (isLoading) return <LoadingState />;
  if (isError && cards.length === 0) return <ErrorState onRetry={refetch} />;

  return (
    <div className="px-4 pt-6 pb-8 space-y-4">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          aria-label="Voltar"
          className="flex items-center justify-center w-11 h-11 -ml-2 text-slate-600"
        >
          <ChevronLeft size={24} />
        </button>
        <h1 className="text-lg font-semibold text-slate-900">Cartões</h1>
        <button
          onClick={() => setCardDialog({ open: true, card: null })}
          aria-label="Novo cartão"
          className="flex items-center justify-center w-11 h-11 -mr-2 text-primary"
        >
          <Plus size={22} />
        </button>
      </div>

      {notice && (
        <div className="flex items-start gap-2 p-3 bg-white border border-slate-100 rounded-2xl">
          <CheckCircle2 size={16} className="text-primary flex-shrink-0 mt-0.5" />
          <p className="flex-1 text-xs text-slate-600">{notice}</p>
          <button onClick={() => setNotice(null)} aria-label="Fechar aviso" className="min-w-11 min-h-11 flex items-center justify-center text-slate-400 -m-2">
            <X size={14} />
          </button>
        </div>
      )}

      {cards.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
          <CreditCard size={30} className="mx-auto text-slate-300 mb-2" />
          <p className="text-sm text-slate-500">Nenhum cartão cadastrado</p>
          <p className="text-xs text-slate-400 mt-1 px-8">
            Cadastre o cartão com limite, fechamento e vencimento para acompanhar as faturas.
          </p>
          <button
            onClick={() => setCardDialog({ open: true, card: null })}
            className="mt-3 min-h-[44px] px-4 rounded-xl bg-primary text-primary-foreground text-sm font-medium"
          >
            Cadastrar cartão
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {cards.map(card => (
            <CardRow
              key={card.id}
              card={card}
              purchases={purchases}
              active={selected?.id === card.id}
              onSelect={setSelectedId}
              onEdit={(target) => setCardDialog({ open: true, card: target })}
            />
          ))}
        </div>
      )}

      {selected && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between px-2 py-1 border-b border-slate-100">
              <button
                onClick={() => setMonthKey(prev => shiftMonthKey(prev, -1))}
                aria-label="Fatura do mês anterior"
                className="flex items-center justify-center w-11 h-11 text-slate-500"
              >
                <ChevronLeft size={20} />
              </button>
              <p className="text-sm font-semibold text-slate-900">{monthKeyLabel(monthKey)}</p>
              <button
                onClick={() => setMonthKey(prev => shiftMonthKey(prev, 1))}
                aria-label="Próxima fatura"
                className="flex items-center justify-center w-11 h-11 text-slate-500"
              >
                <ChevronRight size={20} />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-slate-100">
              <p className="text-xs text-slate-400">Fatura de {selected.name}</p>
              <p className="text-2xl font-bold text-slate-900 mt-0.5">{formatCents(totalCents)}</p>
              <p className="text-xs text-slate-500 mt-1">
                Vencimento {formatDate(dueDate)} ·{' '}
                {paid ? (
                  <span className="text-green-600 font-medium">Quitada</span>
                ) : (
                  <span className="text-amber-600 font-medium">Em aberto</span>
                )}
              </p>

              <div className="flex gap-2 mt-3">
                <button
                  onClick={() => setPurchaseDialog({ open: true, purchase: null })}
                  className="flex-1 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-1.5"
                >
                  <Plus size={16} /> Compra
                </button>
                <button
                  onClick={togglePaid}
                  disabled={paying || totalCents === 0}
                  className={`flex-1 min-h-[44px] rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 disabled:opacity-50 ${
                    paid ? 'bg-slate-100 text-slate-600' : 'bg-green-50 text-green-700 border border-green-100'
                  }`}
                >
                  {paying ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  {paid ? 'Desfazer' : 'Quitar'}
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Quitar a fatura é só um registro interno: não cria lançamento nem soma o valor de novo.
              </p>
            </div>

            {items.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-slate-400">Nenhuma compra nesta fatura</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {items.map(item => (
                  <InvoiceItem
                    key={`${item.purchase.id}-${item.number}`}
                    item={item}
                    busy={refundingId === item.purchase.id}
                    onEdit={(purchase) => setPurchaseDialog({ open: true, purchase })}
                    onRefund={refundPurchase}
                  />
                ))}
              </div>
            )}
          </div>

          {refunded.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <button
                onClick={() => setShowRefunds(prev => !prev)}
                aria-expanded={showRefunds}
                className="w-full flex items-center justify-between px-4 min-h-[48px] text-left"
              >
                <span className="text-sm font-medium text-slate-700">Estornos ({refunded.length})</span>
                <span className="text-xs text-primary">{showRefunds ? 'Ocultar' : 'Ver'}</span>
              </button>
              {showRefunds && (
                <div className="divide-y divide-slate-100 border-t border-slate-100">
                  {refunded.map(purchase => (
                    <div key={purchase.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-500 line-through truncate">{purchase.description}</p>
                        <p className="text-xs text-slate-400">
                          {formatCents(purchase.total_cents)}
                          {purchase.refunded_at ? ` · estornada em ${formatDate(purchase.refunded_at)}` : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => reactivatePurchase(purchase)}
                        disabled={refundingId === purchase.id}
                        aria-label={`Reativar ${purchase.description}`}
                        className="min-h-[44px] px-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 disabled:opacity-50"
                      >
                        Reativar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-2xl">
            <AlertTriangle size={16} className="text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700">
              As parcelas desta fatura entram na análise do mês do vencimento, uma única vez.
            </p>
          </div>
        </div>
      )}

      <CardFormDialog
        open={cardDialog.open}
        card={cardDialog.card}
        purchases={purchases}
        onClose={() => setCardDialog({ open: false, card: null })}
      />
      {selected && (
        <PurchaseFormDialog
          open={purchaseDialog.open}
          card={selected}
          purchase={purchaseDialog.purchase}
          categories={categories}
          onClose={() => setPurchaseDialog({ open: false, purchase: null })}
        />
      )}
    </div>
  );
}