import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCategories, usePlaces } from '@/hooks/useFinanceData';
import { formatCurrency, formatDate, getMonthNameFull, monthRange, sumAmounts } from '@/lib/format';
import { isIncome } from '@/lib/categoryUtils';
import TransactionCard from '@/components/transactions/TransactionCard';
import TransactionFilters from '@/components/transactions/TransactionFilters';
import EditTransactionDialog from '@/components/transactions/EditTransactionDialog';
import QuickCategoryDialog from '@/components/transactions/QuickCategoryDialog';
import PullToRefresh from '@/components/ui/PullToRefresh';
import { optimisticUpdateList, removeById } from '@/lib/optimistic';
import { LoadingState } from '@/components/ui/PageState';
import { ChevronLeft, ChevronRight, Plus, Wallet } from 'lucide-react';

export default function Transactions() {
  const queryClient = useQueryClient();
  const { data: categories = [], isLoading: catLoading } = useCategories();
  const { data: places = [] } = usePlaces();

  const [now] = useState(() => new Date());
  const [period, setPeriod] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryId, setCategoryId] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [quickCategory, setQuickCategory] = useState(null);

  const { start, end } = monthRange(period.year, period.month);

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['transactions', 'list', start, typeFilter, categoryId],
    queryFn: async () => {
      const query = { date: { $gte: start, $lte: end } };
      if (typeFilter !== 'all') query.type = typeFilter;
      if (categoryId) query.category_id = categoryId;
      const page = await base44.entities.Transaction.filter(query, { sort: '-date', limit: 300 });
      return page.items || [];
    },
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return transactions;
    return transactions.filter(txn =>
      [txn.description, txn.location, txn.place_name, txn.category_name]
        .some(value => (value || '').toLowerCase().includes(term)),
    );
  }, [transactions, search]);

  const totals = useMemo(() => ({
    expense: sumAmounts(filtered.filter(txn => !isIncome(txn)).map(txn => txn.amount)),
    income: sumAmounts(filtered.filter(isIncome).map(txn => txn.amount)),
  }), [filtered]);

  const groups = useMemo(() => {
    const map = new Map();
    filtered.forEach(txn => {
      const key = txn.date;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(txn);
    });
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const shiftMonth = (delta) => {
    const date = new Date(period.year, period.month + delta, 1);
    setPeriod({ year: date.getFullYear(), month: date.getMonth() });
  };

  const refreshAll = useCallback(() => queryClient.invalidateQueries(), [queryClient]);

  const handleDelete = async (txn) => {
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
  };

  if (catLoading) return <LoadingState />;

  return (
    <PullToRefresh onRefresh={refreshAll}>
    <div className="px-4 pt-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Lançamentos</h1>
        <Link
          to="/adicionar"
          aria-label="Novo lançamento"
          className="flex items-center justify-center w-11 h-11 bg-primary text-white rounded-xl"
        >
          <Plus size={18} />
        </Link>
      </div>

      <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-100 px-3 py-2">
        <button
          onClick={() => shiftMonth(-1)}
          aria-label="Mês anterior"
          className="flex items-center justify-center w-11 h-11 text-slate-500"
        >
          <ChevronLeft size={20} />
        </button>
        <span className="text-sm font-semibold text-slate-800">
          {getMonthNameFull(period.month)} {period.year}
        </span>
        <button
          onClick={() => shiftMonth(1)}
          aria-label="Próximo mês"
          className="flex items-center justify-center w-11 h-11 text-slate-500"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="bg-white rounded-2xl border border-slate-100 p-3">
          <p className="text-xs text-slate-500">Despesas</p>
          <p className="text-sm font-semibold text-red-500 truncate">{formatCurrency(totals.expense)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-3">
          <p className="text-xs text-slate-500">Receitas</p>
          <p className="text-sm font-semibold text-green-600 truncate">{formatCurrency(totals.income)}</p>
        </div>
      </div>

      <TransactionFilters
        categories={categories}
        typeFilter={typeFilter}
        onTypeChange={setTypeFilter}
        categoryId={categoryId}
        onCategoryChange={setCategoryId}
        search={search}
        onSearchChange={setSearch}
      />

      {isLoading ? (
        <div className="flex justify-center py-10">
          <div className="w-7 h-7 border-4 border-slate-200 border-t-primary rounded-full animate-spin" />
        </div>
      ) : groups.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
          <Wallet size={30} className="mx-auto text-slate-300 mb-2" />
          <p className="text-sm text-slate-400">Nenhum lançamento encontrado</p>
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map(([date, items]) => {
            const dayTotal = sumAmounts(items.filter(txn => !isIncome(txn)).map(txn => txn.amount));
            return (
              <div key={date} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-slate-500 uppercase">{formatDate(date)}</span>
                  <span className="text-xs text-slate-400">{formatCurrency(dayTotal)}</span>
                </div>
                {items.map(txn => (
                  <TransactionCard
                    key={txn.id}
                    transaction={txn}
                    categories={categories}
                    hideDate
                    onEdit={setEditing}
                    onChangeCategory={txn.source === 'open_finance' ? setQuickCategory : undefined}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <EditTransactionDialog
          transaction={editing}
          categories={categories}
          places={places}
          onClose={() => setEditing(null)}
        />
      )}

      {quickCategory && (
        <QuickCategoryDialog
          transaction={quickCategory}
          categories={categories}
          onClose={() => setQuickCategory(null)}
        />
      )}
    </div>
    </PullToRefresh>
  );
}