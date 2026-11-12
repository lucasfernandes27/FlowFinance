import CategoryIcon from '@/components/categories/CategoryIcon';
import { formatCurrency, formatDate, formatPaymentMethod } from '@/lib/format';
import { buildCategoryMap, resolveCategory, isIncome } from '@/lib/categoryUtils';
import { Trash2 } from 'lucide-react';

export default function TransactionCard({ transaction, categories = [], onDelete }) {
  const category = resolveCategory(transaction, buildCategoryMap(categories));
  const income = isIncome(transaction);
  const subtitle = transaction.location || transaction.description || formatPaymentMethod(transaction.payment_method);

  return (
    <div className="flex items-center gap-3 p-3.5 bg-white rounded-2xl border border-slate-100 shadow-sm">
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: `${category.color}1A` }}
      >
        <CategoryIcon name={category.icon} size={20} style={{ color: category.color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-slate-900 truncate">{category.name}</p>
        <p className="text-sm text-slate-400 truncate">{subtitle}</p>
      </div>
      <div className="text-right flex items-center gap-2">
        <div>
          <p className={`font-semibold ${income ? 'text-green-600' : 'text-slate-900'}`}>
            {income ? '+' : ''}{formatCurrency(transaction.amount)}
          </p>
          <p className="text-xs text-slate-400">{formatDate(transaction.date)}</p>
        </div>
        {onDelete && (
          <button onClick={() => onDelete(transaction)} className="text-slate-300 hover:text-red-500 transition-colors">
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </div>
  );
}