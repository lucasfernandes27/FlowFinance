import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { formatCurrency, getMonthNameFull } from '@/lib/format';
import { DEFAULT_CATEGORIES } from '@/lib/categories';
import TransactionCard from '@/components/transactions/TransactionCard';
import BudgetProgress from '@/components/budget/BudgetProgress';
import CategoryDonut from '@/components/charts/CategoryDonut';
import CategoryIcon from '@/components/categories/CategoryIcon';
import { Link } from 'react-router-dom';
import { AlertTriangle, TrendingUp, ChevronRight, Wallet } from 'lucide-react';

export default function Dashboard() {
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [budget, setBudget] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      let cats = await base44.entities.Category.list();
      if (cats.length === 0) cats = await base44.entities.Category.bulkCreate(DEFAULT_CATEGORIES);
      setCategories(cats);

      const txns = await base44.entities.Transaction.list('-date', 200);
      setTransactions(txns);

      const now = new Date();
      const budgets = await base44.entities.Budget.filter({ month: now.getMonth() + 1, year: now.getFullYear() });
      setBudget(budgets[0] || null);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const now = new Date();
  const monthTxns = transactions.filter(t => {
    const d = new Date(t.date + 'T00:00:00');
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const totalSpent = monthTxns.reduce((sum, t) => sum + t.amount, 0);

  const categoryBreakdown = categories.map(cat => {
    const catTxns = monthTxns.filter(t => t.category_name === cat.name);
    return {
      name: cat.name, value: catTxns.reduce((s, t) => s + t.amount, 0),
      color: cat.color, icon: cat.icon, limit: cat.monthly_limit,
    };
  }).filter(c => c.value > 0).sort((a, b) => b.value - a.value);

  const recentTxns = transactions.slice(0, 6);
  const percentage = budget ? (totalSpent / budget.monthly_limit) * 100 : 0;
  const showAlert = budget && percentage >= (budget.alert_threshold || 80);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 space-y-5">
      <div>
        <p className="text-sm text-slate-400">Gastos em</p>
        <h1 className="text-xl font-bold text-slate-900">{getMonthNameFull(now.getMonth())} {now.getFullYear()}</h1>
      </div>

      <div className="bg-gradient-to-br from-primary to-blue-600 rounded-3xl p-5 text-white shadow-lg shadow-primary/20">
        <p className="text-sm text-white/80">Total gasto no mês</p>
        <p className="text-3xl font-bold mt-1">{formatCurrency(totalSpent)}</p>
        {budget ? (
          <p className="text-sm text-white/80 mt-2">
            Resta {formatCurrency(Math.max(budget.monthly_limit - totalSpent, 0))} de {formatCurrency(budget.monthly_limit)}
          </p>
        ) : (
          <Link to="/orcamento" className="text-sm text-white/80 mt-2 underline">Definir orçamento</Link>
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

      {categoryBreakdown.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700">Por categoria</h2>
          <div className="flex items-center gap-4 bg-white rounded-2xl p-4 border border-slate-100">
            <CategoryDonut data={categoryBreakdown} size={130} />
            <div className="flex-1 space-y-2">
              {categoryBreakdown.slice(0, 4).map(cat => (
                <div key={cat.name} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                  <span className="text-xs text-slate-600 flex-1 truncate">{cat.name}</span>
                  <span className="text-xs font-medium text-slate-900">{formatCurrency(cat.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Transações recentes</h2>
          <Link to="/analise" className="text-xs text-primary flex items-center gap-0.5">
            Ver tudo <ChevronRight size={14} />
          </Link>
        </div>
        {recentTxns.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-2xl border border-slate-100">
            <Wallet size={32} className="mx-auto text-slate-300 mb-2" />
            <p className="text-sm text-slate-400">Nenhum gasto registrado ainda</p>
            <Link to="/adicionar" className="text-sm text-primary mt-2 inline-block font-medium">Registrar primeiro gasto</Link>
          </div>
        ) : (
          <div className="space-y-2">
            {recentTxns.map(t => (
              <TransactionCard key={t.id} transaction={t} onDelete={async (txn) => {
                await base44.entities.Transaction.delete(txn.id);
                setTransactions(transactions.filter(t => t.id !== txn.id));
              }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}