import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { formatCurrency, getMonthNameFull } from '@/lib/format';
import { DEFAULT_CATEGORIES } from '@/lib/categories';
import BudgetProgress from '@/components/budget/BudgetProgress';
import { Check, Wallet } from 'lucide-react';

export default function BudgetSettings() {
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budget, setBudget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const now = new Date();
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [alertThreshold, setAlertThreshold] = useState(80);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      let cats = await base44.entities.Category.list();
      if (cats.length === 0) cats = await base44.entities.Category.bulkCreate(DEFAULT_CATEGORIES);
      setCategories(cats);

      const txns = await base44.entities.Transaction.list('-date', 500);
      setTransactions(txns);

      const budgets = await base44.entities.Budget.filter({ month: now.getMonth() + 1, year: now.getFullYear() });
      if (budgets[0]) {
        setBudget(budgets[0]);
        setMonthlyLimit(String(budgets[0].monthly_limit));
        setAlertThreshold(budgets[0].alert_threshold || 80);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!monthlyLimit) return;
    setSaving(true);
    try {
      const data = {
        monthly_limit: parseFloat(monthlyLimit),
        alert_threshold: alertThreshold,
        month: now.getMonth() + 1,
        year: now.getFullYear(),
      };
      if (budget) {
        const updated = await base44.entities.Budget.update(budget.id, data);
        setBudget(updated);
      } else {
        const created = await base44.entities.Budget.create(data);
        setBudget(created);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  const handleCategoryLimit = async (catId, limit) => {
    try {
      const updated = await base44.entities.Category.update(catId, { monthly_limit: limit ? parseFloat(limit) : null });
      setCategories(categories.map(c => c.id === catId ? updated : c));
    } catch (error) {
      console.error(error);
    }
  };

  const monthTxns = transactions.filter(t => {
    const d = new Date(t.date + 'T00:00:00');
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-24 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Orçamento</h1>
        <p className="text-sm text-slate-400">{getMonthNameFull(now.getMonth())} {now.getFullYear()}</p>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-slate-100 space-y-4">
        <div className="flex items-center gap-2">
          <Wallet size={18} className="text-primary" />
          <h2 className="text-sm font-semibold text-slate-700">Limite mensal geral</h2>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-lg text-slate-400">R$</span>
          <input type="number" inputMode="decimal" placeholder="0,00" value={monthlyLimit}
            onChange={e => setMonthlyLimit(e.target.value)}
            className="text-2xl font-bold bg-transparent border-none outline-none w-full text-slate-900 placeholder:text-slate-300" />
        </div>
        <div>
          <div className="flex justify-between mb-2">
            <label className="text-sm text-slate-600">Alertar em</label>
            <span className="text-sm font-medium text-primary">{alertThreshold}%</span>
          </div>
          <input type="range" min="50" max="100" step="5" value={alertThreshold}
            onChange={e => setAlertThreshold(Number(e.target.value))}
            className="w-full accent-primary" />
        </div>
        <button onClick={handleSave} disabled={!monthlyLimit || saving}
          className="w-full py-3 bg-primary text-white rounded-2xl font-medium disabled:opacity-40 flex items-center justify-center gap-2">
          <Check size={18} /> {saving ? 'Salvando...' : 'Salvar orçamento'}
        </button>
      </div>

      {budget && (
        <div className="bg-white rounded-2xl p-5 border border-slate-100">
          <BudgetProgress
            spent={monthTxns.reduce((s, t) => s + t.amount, 0)}
            limit={budget.monthly_limit}
            threshold={budget.alert_threshold || 80}
          />
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-700">Limites por categoria</h2>
        <div className="space-y-2">
          {categories.map(cat => {
            const catSpent = monthTxns.filter(t => t.category_name === cat.name).reduce((s, t) => s + t.amount, 0);
            const limit = cat.monthly_limit || 0;
            const pct = limit > 0 ? (catSpent / limit) * 100 : 0;
            return (
              <div key={cat.id} className="bg-white rounded-2xl p-4 border border-slate-100">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${cat.color}1A` }}>
                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color }} />
                  </div>
                  <span className="text-sm font-medium text-slate-700 flex-1">{cat.name}</span>
                  <span className="text-xs text-slate-400">{formatCurrency(catSpent)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Limite:</span>
                  <input type="number" placeholder="Sem limite" defaultValue={cat.monthly_limit || ''}
                    onBlur={e => handleCategoryLimit(cat.id, e.target.value)}
                    className="flex-1 px-2 py-1.5 rounded-lg border border-slate-200 text-sm outline-none focus:border-primary" />
                </div>
                {limit > 0 && (
                  <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${pct >= 100 ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-primary'}`}
                      style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}