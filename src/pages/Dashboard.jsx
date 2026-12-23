import { useState, useMemo, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import {
  useCategories,
  useTransactionsByMonth,
  useRecentTransactions,
  useBudget,
  usePlaces,
} from '@/hooks/useFinanceData';
import { formatCurrency, getMonthNameFull, sumAmounts } from '@/lib/format';
import { isExpense, isIncome, groupByCategory, groupByPlace } from '@/lib/categoryUtils';
import TransactionCard from '@/components/transactions/TransactionCard';
import LinkedAccounts from '@/components/dashboard/LinkedAccounts';
import PendingBankNotice from '@/components/dashboard/PendingBankNotice';
import BudgetProgress from '@/components/budget/BudgetProgress';
import CategoryDonut from '@/components/charts/CategoryDonut';
import { LoadingState, ErrorState } from '@/components/ui/PageState';
import ThemeToggle from '@/components/theme/ThemeToggle';
import PullToRefresh from '@/components/ui/PullToRefresh';
import { optimisticUpdateList, removeById } from '@/lib/optimistic';
import { useCardsAndBills } from '@/hooks/useCardsData';
import { cardsExpensesCentsForMonth, formatCents, invoicesAsExpenses } from '@/lib/cards';
import { billAlerts, billsTotalCents, isBillSettled } from '@/lib/bills';
import { buildForecast } from '@/lib/forecast';
import ForecastCard from '@/components/dashboard/ForecastCard';
import CardsBillsLinks from '@/components/dashboard/CardsBillsLinks';
import { Link } from 'react-router-dom';
import useRecurringRunner from '@/hooks/useRecurringRunner';
import { AlertTriangle, ChevronRight, Wallet, MapPin, ArrowUpCircle, ArrowDownCircle, Sparkles } from 'lucide-react';

export default function Dashboard() {
  const queryClient = useQueryClient();
  const [now] = useState(() => new Date());
  const [viewMode, setViewMode] = useState('category');

  const { data: categories = [], isLoading: catLoading, isError: catError, refetch: refetchCats } = useCategories();
  const {
    data: monthTransactions = [],
    isLoading: txnLoading,
    isError: txnError,
    refetch: refetchTxns,
  } = useTransactionsByMonth(now.getFullYear(), now.getMonth());
  const { data: recentTransactions = [] } = useRecentTransactions(6);
  const { data: budget, isLoading: budgetLoading } = useBudget();
  const { data: places = [] } = usePlaces();
  const { cards, purchases, bills, recurring } = useCardsAndBills();

  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  useRecurringRunner();

  const loading = catLoading || txnLoading || budgetLoading;

  const monthExpenses = useMemo(() => monthTransactions.filter(isExpense), [monthTransactions]);
  const cashSpent = useMemo(() => sumAmounts(monthExpenses.map(t => t.amount)), [monthExpenses]);
  // Parcelas das faturas com vencimento neste mês entram uma única vez.
  const cardExpenses = useMemo(() => invoicesAsExpenses(cards, purchases, monthKey), [cards, purchases, monthKey]);
  const cardCents = useMemo(() => cardsExpensesCentsForMonth(cards, purchases, monthKey), [cards, purchases, monthKey]);
  const totalSpent = useMemo(() => sumAmounts([cashSpent, cardCents / 100]), [cashSpent, cardCents]);
  const totalIncome = useMemo(
    () => sumAmounts(monthTransactions.filter(isIncome).map(t => t.amount)),
    [monthTransactions],
  );
  const balance = useMemo(() => sumAmounts([totalIncome, -totalSpent]), [totalIncome, totalSpent]);

  const breakdownSource = useMemo(() => [...monthExpenses, ...cardExpenses], [monthExpenses, cardExpenses]);
  const categoryBreakdown = useMemo(() => groupByCategory(breakdownSource, categories), [breakdownSource, categories]);
  const placeBreakdown = useMemo(() => groupByPlace(breakdownSource), [breakdownSource]);

  // A previsão calcula o próprio caixa realizado (lançamentos + contas + faturas quitadas).
  const forecast = useMemo(
    () => buildForecast({ transactions: monthTransactions, bills, cards, purchases, recurring }),
    [monthTransactions, bills, cards, purchases, recurring],
  );
  const billsOpenCents = useMemo(
    () => billsTotalCents(bills.filter(bill => !isBillSettled(bill) && String(bill.due_date || '').slice(0, 7) === monthKey)),
    [bills, monthKey],
  );
  const alertCount = useMemo(() => {
    const alerts = billAlerts(bills);
    return alerts.today.length + alerts.next7.length + alerts.overdue.length;
  }, [bills]);

  const percentage = budget && budget.monthly_limit > 0 ? (totalSpent / budget.monthly_limit) * 100 : 0;
  const showAlert = budget && percentage >= (budget.alert_threshold || 80);

  const refreshAll = useCallback(() => queryClient.invalidateQueries(), [queryClient]);

  const handleDelete = useCallback(async (txn) => {
    try {
      await optimisticUpdateList(
        queryClient,
        ['transactions'],
        removeById(txn.id),
        () => base44.entities.Transaction.delete(txn.id),
      );
    } finally {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    }
  }, [queryClient]);

  if (loading) return <LoadingState />;
  if (txnError && monthTransactions.length === 0) return <ErrorState onRetry={refetchTxns} />;
  if (catError && categories.length === 0) return <ErrorState onRetry={refetchCats} />;

  return (
    <PullToRefresh onRefresh={refreshAll}>
    <div className="px-4 pt-6 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-400">Resumo de</p>
          <h1 className="text-xl font-bold text-slate-900">{getMonthNameFull(now.getMonth())} {now.getFullYear()}</h1>
        </div>
        <div className="flex items-center gap-1">
          <Link
            to="/assistente"
            aria-label="Abrir assistente financeiro"
            className="flex items-center justify-center min-w-11 min-h-11 text-slate-400"
          >
            <Sparkles size={18} />
          </Link>
          <ThemeToggle />
        </div>
      </div>

      <div className="bg-gradient-to-br from-primary to-blue-600 rounded-3xl p-5 text-white shadow-lg shadow-primary/20">
        <p className="text-sm text-white/80">Resultado do mês</p>
        <p className="text-3xl font-bold mt-1">{formatCurrency(balance)}</p>
        <p className="text-xs text-white/70 mt-1">Competência: lançamentos e faturas com vencimento no mês</p>

        <div className="flex gap-3 mt-4">
          <div className="flex items-center gap-2 flex-1 bg-white/10 rounded-xl px-3 py-2">
            <ArrowUpCircle size={18} className="text-white/80 flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-white/90">Receitas</p>
              <p className="text-sm font-semibold truncate">{formatCurrency(totalIncome)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-1 bg-white/10 rounded-xl px-3 py-2">
            <ArrowDownCircle size={18} className="text-white/80 flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-white/90">Despesas</p>
              <p className="text-sm font-semibold truncate">{formatCurrency(totalSpent)}</p>
            </div>
          </div>
        </div>

        {cardCents > 0 && (
          <p className="text-xs text-white/70 mt-2">Inclui {formatCents(cardCents)} de faturas de cartão.</p>
        )}

        {budget ? (
          <p className="text-sm text-white/80 mt-3">
            Resta {formatCurrency(Math.max(budget.monthly_limit - totalSpent, 0))} de {formatCurrency(budget.monthly_limit)}
          </p>
        ) : (
          <Link to="/orcamento" className="text-sm text-white/90 mt-1 inline-flex items-center min-h-[44px] underline">Definir orçamento</Link>
        )}
      </div>

      {showAlert && (
        <div className="flex items-center gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl">
          <AlertTriangle size={20} className="text-amber-500 flex-shrink-0" />
          <p className="text-sm text-amber-700">
            Você já gastou {percentage.toFixed(0)}% do seu orçamento mensal. Atenção aos próximos gastos.
          </p>
        </div>
      )}

      {budget && <BudgetProgress spent={totalSpent} limit={budget.monthly_limit} threshold={budget.alert_threshold || 80} />}

      <CardsBillsLinks cardCents={cardCents} billsOpenCents={billsOpenCents} alertCount={alertCount} />

      <ForecastCard forecast={forecast} />

      <LinkedAccounts />
      <PendingBankNotice />

      {categoryBreakdown.length > 0 && (
        <div className="space-y-3">
          <div className="flex bg-slate-100 rounded-xl p-1">
            <button onClick={() => setViewMode('category')}
              className={`flex-1 min-h-[44px] py-2.5 rounded-lg text-xs font-medium transition-all ${viewMode === 'category' ? 'bg-white text-primary shadow-sm' : 'text-slate-500'}`}>
              Categoria
            </button>
            <button onClick={() => setViewMode('place')}
              className={`flex-1 min-h-[44px] py-2.5 rounded-lg text-xs font-medium transition-all ${viewMode === 'place' ? 'bg-white text-primary shadow-sm' : 'text-slate-500'}`}>
              Lugar
            </button>
          </div>
          {viewMode === 'category' ? (
            <div className="flex items-center gap-4 bg-white rounded-2xl p-4 border border-slate-100">
              <CategoryDonut data={categoryBreakdown} size={130} />
              <div className="flex-1 space-y-2">
                {categoryBreakdown.slice(0, 4).map(cat => (
                  <div key={cat.id} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                    <span className="text-xs text-slate-600 flex-1 truncate">{cat.name}</span>
                    <span className="text-xs font-medium text-slate-900">{formatCurrency(cat.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : placeBreakdown.length > 0 ? (
            <div className="bg-white rounded-2xl p-4 border border-slate-100 space-y-3">
              {placeBreakdown.map(pl => (
                <div key={pl.name} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                    <MapPin size={16} className="text-slate-500" />
                  </div>
                  <span className="text-sm text-slate-600 flex-1">{pl.name}</span>
                  <span className="text-sm font-medium text-slate-900">{formatCurrency(pl.amount)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 bg-white rounded-2xl border border-slate-100">
              <MapPin size={28} className="mx-auto text-slate-300 mb-1" />
              <p className="text-sm text-slate-400">Nenhum gasto vinculado a lugares</p>
            </div>
          )}
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Transações recentes</h2>
          <Link to="/transacoes" className="text-xs text-primary flex items-center gap-0.5 min-h-[44px] px-2 -mr-2">
            Ver tudo <ChevronRight size={14} />
          </Link>
        </div>
        {recentTransactions.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-2xl border border-slate-100">
            <Wallet size={32} className="mx-auto text-slate-300 mb-2" />
            <p className="text-sm text-slate-400">Nenhum lançamento registrado ainda</p>
            <Link to="/adicionar" className="text-sm text-primary mt-2 inline-flex items-center min-h-[44px] font-medium">Registrar primeiro lançamento</Link>
          </div>
        ) : (
          <div className="space-y-2">
            {recentTransactions.map(t => (
              <TransactionCard key={t.id} transaction={t} categories={categories} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>
    </div>
    </PullToRefresh>
  );
}