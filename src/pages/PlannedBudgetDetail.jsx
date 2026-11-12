import { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import { usePlannedBudget, useBudgetItems, useTransactionsByBudget, useCategories } from '@/hooks/useFinanceData';
import { formatCurrency, formatDate } from '@/lib/format';
import { buildCategoryMap, resolveCategory } from '@/lib/categoryUtils';
import CategoryIcon from '@/components/categories/CategoryIcon';
import { LoadingState, ErrorState } from '@/components/ui/PageState';
import { ChevronLeft, FileDown, TrendingUp, TrendingDown } from 'lucide-react';

export default function PlannedBudgetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: budget, isLoading: budgetLoading, isError } = usePlannedBudget(id);
  const { data: items = [], isLoading: itemsLoading } = useBudgetItems(id);
  const { data: transactions = [] } = useTransactionsByBudget(id);
  const { data: categories = [] } = useCategories();

  const itemKey = (item) => item.category_id || item.category_name;

  const actualByCategory = useMemo(() => {
    const byId = buildCategoryMap(categories);
    const map = {};
    transactions.forEach(t => {
      const cat = resolveCategory(t, byId);
      map[cat.id] = (map[cat.id] || 0) + (Number(t.amount) || 0);
    });
    return map;
  }, [transactions, categories]);

  const totalPlanned = items.reduce((s, item) => s + (item.planned_value || 0), 0);
  const totalActual = items.reduce((s, item) => s + (actualByCategory[itemKey(item)] || 0), 0);
  const totalBalance = totalPlanned - totalActual;
  const totalPct = totalPlanned > 0 ? (totalActual / totalPlanned) * 100 : 0;

  const handlePDF = () => {
    const doc = new jsPDF();
    const primary = [59, 130, 246];
    const slate700 = [51, 65, 85];
    const slate400 = [148, 163, 184];

    doc.setFontSize(20);
    doc.setTextColor(...primary);
    doc.text(budget.name, 14, 22);

    doc.setFontSize(11);
    doc.setTextColor(...slate400);
    doc.text(`Período: ${formatDate(budget.period_start)} - ${formatDate(budget.period_end)}`, 14, 30);

    let y = 42;
    doc.setFontSize(9);
    doc.setTextColor(...slate700);
    doc.text('Item', 14, y);
    doc.text('Categoria', 80, y);
    doc.text('Previsto', 130, y, { align: 'right' });
    doc.text('Gasto', 160, y, { align: 'right' });
    doc.text('Saldo', 196, y, { align: 'right' });

    y += 3;
    doc.setDrawColor(...slate400);
    doc.line(14, y, 196, y);
    y += 6;

    items.forEach(item => {
      const actual = actualByCategory[itemKey(item)] || 0;
      const balance = item.planned_value - actual;
      doc.setFontSize(9);
      doc.text(item.description.substring(0, 30), 14, y);
      doc.text(item.category_name.substring(0, 20), 80, y);
      doc.text(formatCurrency(item.planned_value), 130, y, { align: 'right' });
      doc.text(formatCurrency(actual), 160, y, { align: 'right' });
      doc.text(formatCurrency(balance), 196, y, { align: 'right' });
      y += 7;
    });

    y += 3;
    doc.line(14, y, 196, y);
    y += 7;

    doc.setFontSize(11);
    doc.setTextColor(...primary);
    doc.text('Total', 14, y);
    doc.text(formatCurrency(totalPlanned), 130, y, { align: 'right' });
    doc.text(formatCurrency(totalActual), 160, y, { align: 'right' });
    doc.text(formatCurrency(totalBalance), 196, y, { align: 'right' });

    doc.save(`${budget.name}.pdf`);
  };

  if (budgetLoading || itemsLoading) return <LoadingState />;
  if (isError || !budget) return <ErrorState onRetry={() => navigate('/orcamento-planejado')} />;

  return (
    <div className="px-4 pt-6 pb-24 space-y-5">
      <button onClick={() => navigate('/orcamento-planejado')} className="text-sm text-primary flex items-center gap-1">
        <ChevronLeft size={18} /> Voltar
      </button>

      <div>
        <h1 className="text-xl font-bold text-slate-900">{budget.name}</h1>
        <p className="text-sm text-slate-400">{formatDate(budget.period_start)} - {formatDate(budget.period_end)}</p>
      </div>

      <div className="bg-gradient-to-br from-primary to-blue-600 rounded-3xl p-5 text-white shadow-lg shadow-primary/20">
        <div className="flex justify-between items-center mb-3">
          <div>
            <p className="text-sm text-white/80">Total previsto</p>
            <p className="text-2xl font-bold">{formatCurrency(totalPlanned)}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-white/80">Total gasto</p>
            <p className="text-2xl font-bold">{formatCurrency(totalActual)}</p>
          </div>
        </div>
        <div className="flex justify-between items-center pt-3 border-t border-white/20">
          <div>
            <p className="text-sm text-white/80">Saldo restante</p>
            <p className="text-lg font-bold">{formatCurrency(totalBalance)}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-white/80">Utilizado</p>
            <p className="text-lg font-bold">{totalPct.toFixed(0)}%</p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-700">Itens do orçamento</h2>
        {items.map((item, i) => {
          const actual = actualByCategory[itemKey(item)] || 0;
          const balance = item.planned_value - actual;
          const pct = item.planned_value > 0 ? (actual / item.planned_value) * 100 : 0;
          const isOver = pct >= 100;
          const isWarning = pct >= 80 && !isOver;
          const barColor = isOver ? 'bg-red-500' : isWarning ? 'bg-amber-500' : 'bg-green-500';
          const textColor = isOver ? 'text-red-500' : isWarning ? 'text-amber-500' : 'text-green-500';

          return (
            <div key={i} className="bg-white rounded-2xl p-4 border border-slate-100">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${item.category_color}1A` }}>
                  <CategoryIcon name={item.category_icon} size={18} style={{ color: item.category_color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 truncate">{item.description}</p>
                  <p className="text-xs text-slate-400">{item.category_name}</p>
                </div>
              </div>
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-xs text-slate-400">Previsto: {formatCurrency(item.planned_value)}</span>
                <span className={`text-xs font-medium ${textColor}`}>{pct.toFixed(0)}% usado</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-2">
                <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(pct, 100)}%` }} />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-400">Gasto: {formatCurrency(actual)}</span>
                <span className={`text-xs font-medium ${textColor}`}>
                  Saldo: {formatCurrency(balance)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <button onClick={handlePDF}
        className="w-full py-3 bg-slate-900 text-white rounded-2xl font-medium flex items-center justify-center gap-2">
        <FileDown size={20} /> Gerar PDF
      </button>
    </div>
  );
}