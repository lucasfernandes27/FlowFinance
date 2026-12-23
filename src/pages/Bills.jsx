import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useBills, invalidateBills } from '@/hooks/useCardsData';
import { useCategories } from '@/hooks/useFinanceData';
import { billAlerts, billStatus, isBillSettled, monthSettled, billsTotalCents } from '@/lib/bills';
import { formatCents, monthKeyLabel, shiftMonthKey } from '@/lib/cards';
import { formatDate, todayStr } from '@/lib/format';
import BillRow from '@/components/bills/BillRow';
import BillFormDialog from '@/components/bills/BillFormDialog';
import { LoadingState, ErrorState } from '@/components/ui/PageState';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  ChevronLeft, ChevronRight, Plus, Search, CalendarClock, CheckCircle2, AlertTriangle, X,
} from 'lucide-react';

const errorText = (error, fallback) => error?.response?.data?.error || error?.message || fallback;

const TYPE_FILTERS = [
  { value: 'todos', label: 'Todas' },
  { value: 'pagar', label: 'A pagar' },
  { value: 'receber', label: 'A receber' },
];

const STATUS_FILTERS = [
  { value: 'todas', label: 'Todas' },
  { value: 'abertas', label: 'Abertas' },
  { value: 'quitadas', label: 'Quitadas' },
  { value: 'atrasadas', label: 'Atrasadas' },
];

export default function Bills() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: bills = [], isLoading, isError, refetch } = useBills();
  const { data: categories = [] } = useCategories();

  const today = todayStr();
  const [monthKey, setMonthKey] = useState(today.slice(0, 7));
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todas');
  const [dialog, setDialog] = useState({ open: false, bill: null });
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  const alerts = useMemo(() => billAlerts(bills, today), [bills, today]);
  const settled = useMemo(() => monthSettled(bills, monthKey), [bills, monthKey]);

  const monthBills = useMemo(() => {
    const term = search.trim().toLowerCase();
    return bills
      .filter(bill => String(bill.due_date || '').slice(0, 7) === monthKey)
      .filter(bill => (typeFilter === 'todos' ? true : (bill.type || 'pagar') === typeFilter))
      .filter(bill => {
        if (statusFilter === 'abertas') return !isBillSettled(bill);
        if (statusFilter === 'quitadas') return isBillSettled(bill);
        if (statusFilter === 'atrasadas') return billStatus(bill, today) === 'atrasada';
        return true;
      })
      .filter(bill => (term ? String(bill.description || '').toLowerCase().includes(term) : true))
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
  }, [bills, monthKey, typeFilter, statusFilter, search, today]);

  const openTotal = billsTotalCents(monthBills.filter(bill => !isBillSettled(bill) && (bill.type || 'pagar') === 'pagar'));
  const incomeTotal = billsTotalCents(monthBills.filter(bill => !isBillSettled(bill) && bill.type === 'receber'));

  const togglePaid = async (bill) => {
    if (busyId) return;
    setBusyId(bill.id);
    setNotice(null);
    try {
      // Estado lido do cache: clique repetido não desfaz a quitação recém-feita.
      const cached = queryClient.getQueryData(['bills']);
      const fresh = (Array.isArray(cached) ? cached : []).find(item => item.id === bill.id) || bill;
      const nextStatus = isBillSettled(fresh) ? 'aberta' : 'quitada';
      await base44.entities.Bill.update(fresh.id, {
        status: nextStatus,
        paid_date: nextStatus === 'quitada' ? today : '',
      });
      invalidateBills(queryClient);
    } catch (error) {
      setNotice(errorText(error, 'Não foi possível atualizar a conta.'));
    } finally {
      setBusyId(null);
    }
  };

  const removeBill = async () => {
    const target = confirmDelete;
    if (!target || busyId) return;
    setBusyId(target.id);
    setConfirmDelete(null);
    try {
      await base44.entities.Bill.delete(target.id);
      invalidateBills(queryClient);
      setNotice('Conta excluída.');
    } catch (error) {
      setNotice(errorText(error, 'Não foi possível excluir a conta.'));
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) return <LoadingState />;
  if (isError && bills.length === 0) return <ErrorState onRetry={refetch} />;

  const alertItems = [...alerts.overdue, ...alerts.today, ...alerts.next7].slice(0, 4);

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
        <h1 className="text-lg font-semibold text-slate-900">Contas</h1>
        <button
          onClick={() => setDialog({ open: true, bill: null })}
          aria-label="Nova conta"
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

      {alertItems.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 p-4 space-y-2">
          <div className="flex items-center gap-2">
            <CalendarClock size={16} className="text-amber-500" />
            <p className="text-sm font-medium text-slate-700">Alertas</p>
          </div>
          <div className="flex gap-2 text-xs">
            <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
              Hoje: {alerts.today.length}
            </span>
            <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-200">
              Próximos 7 dias: {alerts.next7.length}
            </span>
            <span className="px-2 py-1 rounded-lg bg-red-50 text-red-600 border border-red-100">
              Atrasadas: {alerts.overdue.length}
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {alertItems.map(bill => (
              <div key={bill.id} className="flex items-center gap-2 py-2">
                <p className="flex-1 text-xs text-slate-600 truncate">{bill.description}</p>
                <span className="text-xs text-slate-400">{formatDate(bill.due_date)}</span>
                <span className="text-xs font-medium text-slate-900">{formatCents(bill.amount_cents)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-100">
        <button
          onClick={() => setMonthKey(prev => shiftMonthKey(prev, -1))}
          aria-label="Mês anterior"
          className="flex items-center justify-center w-11 h-11 text-slate-500"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
          <p className="text-sm font-semibold text-slate-900">{monthKeyLabel(monthKey)}</p>
          {settled && (
            <span className="inline-flex items-center gap-1 text-xs text-green-600 font-medium">
              <CheckCircle2 size={11} /> Mês quitado
            </span>
          )}
        </div>
        <button
          onClick={() => setMonthKey(prev => shiftMonthKey(prev, 1))}
          aria-label="Próximo mês"
          className="flex items-center justify-center w-11 h-11 text-slate-500"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="flex gap-2">
        <div className="flex-1 bg-white rounded-2xl border border-slate-100 p-3">
          <p className="text-xs text-slate-400">A pagar (aberto)</p>
          <p className="text-sm font-semibold text-red-500">{formatCents(openTotal)}</p>
        </div>
        <div className="flex-1 bg-white rounded-2xl border border-slate-100 p-3">
          <p className="text-xs text-slate-400">A receber (aberto)</p>
          <p className="text-sm font-semibold text-green-600">{formatCents(incomeTotal)}</p>
        </div>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar conta"
          aria-label="Buscar conta"
          className="w-full pl-9 pr-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
        />
      </div>

      <div className="space-y-2">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {TYPE_FILTERS.map(filter => (
            <button
              key={filter.value}
              onClick={() => setTypeFilter(filter.value)}
              aria-pressed={typeFilter === filter.value}
              className={`min-h-[44px] px-3 rounded-xl text-xs font-medium border whitespace-nowrap ${
                typeFilter === filter.value
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {STATUS_FILTERS.map(filter => (
            <button
              key={filter.value}
              onClick={() => setStatusFilter(filter.value)}
              aria-pressed={statusFilter === filter.value}
              className={`min-h-[44px] px-3 rounded-xl text-xs font-medium border whitespace-nowrap ${
                statusFilter === filter.value
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {monthBills.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
          <CalendarClock size={30} className="mx-auto text-slate-300 mb-2" />
          <p className="text-sm text-slate-500">Nenhuma conta neste mês</p>
          <p className="text-xs text-slate-400 mt-1 px-8">
            Cadastre contas a pagar e a receber para acompanhar vencimentos e alertas.
          </p>
          <button
            onClick={() => setDialog({ open: true, bill: null })}
            className="mt-3 min-h-[44px] px-4 rounded-xl bg-primary text-primary-foreground text-sm font-medium"
          >
            Cadastrar conta
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
          {monthBills.map(bill => (
            <BillRow
              key={bill.id}
              bill={bill}
              busy={busyId === bill.id}
              onToggle={togglePaid}
              onEdit={(target) => setDialog({ open: true, bill: target })}
              onDelete={setConfirmDelete}
            />
          ))}
        </div>
      )}

      <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-2xl">
        <AlertTriangle size={16} className="text-amber-500 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-amber-700">
          Marcar como quitada é um registro interno de acompanhamento: não cria lançamento no seu histórico.
        </p>
      </div>

      <BillFormDialog
        open={dialog.open}
        bill={dialog.bill}
        categories={categories}
        onClose={() => setDialog({ open: false, bill: null })}
      />

      {confirmDelete && (
        <Dialog open onOpenChange={(next) => !next && setConfirmDelete(null)}>
          <DialogContent className="max-w-sm rounded-2xl">
            <DialogHeader>
              <DialogTitle>Excluir {confirmDelete.description}?</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-slate-500">A conta será removida do acompanhamento. Essa ação não pode ser desfeita.</p>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="flex-1 py-3 rounded-xl bg-slate-100 text-slate-600 text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={removeBill}
                className="flex-1 py-3 rounded-xl bg-red-500 text-white text-sm font-medium"
              >
                Excluir
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}