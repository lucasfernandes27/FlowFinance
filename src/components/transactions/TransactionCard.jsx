import CategoryIcon from '@/components/categories/CategoryIcon';
import { formatCurrency, formatDate, formatPaymentMethod } from '@/lib/format';
import { buildCategoryMap, resolveCategory, isIncome } from '@/lib/categoryUtils';
import { Trash2, Pencil, ChevronDown } from 'lucide-react';

export default function TransactionCard({
  transaction,
  categories = [],
  onDelete,
  onEdit,
  onChangeCategory,
  hideDate = false,
}) {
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
        <div className="flex items-center gap-1.5 min-w-0">
          {onChangeCategory ? (
            <button
              onClick={() => onChangeCategory(transaction)}
              aria-label={`Trocar categoria de ${category.name}`}
              className="flex items-center gap-1 min-w-0 text-left"
            >
              <p className="font-medium text-slate-900 truncate">{category.name}</p>
              <ChevronDown size={13} className="text-slate-400 flex-shrink-0" />
            </button>
          ) : (
            <p className="font-medium text-slate-900 truncate">{category.name}</p>
          )}
          {transaction.source === 'open_finance' && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 flex-shrink-0">
              banco
            </span>
          )}
        </div>
        <p className="text-sm text-slate-400 truncate">{transaction.bank_account_name || subtitle}</p>
      </div>
      <div className="text-right flex items-center gap-2">
        <div>
          <p className={`font-semibold ${income ? 'text-green-600' : 'text-slate-900'}`}>
            {income ? '+' : ''}{formatCurrency(transaction.amount)}
          </p>
          {!hideDate && <p className="text-xs text-slate-400">{formatDate(transaction.date)}</p>}
        </div>
        {onEdit && (
          <button
            onClick={() => onEdit(transaction)}
            aria-label="Editar lançamento"
            className="flex items-center justify-center w-11 h-11 -my-2 text-slate-300 hover:text-primary transition-colors"
          >
            <Pencil size={16} />
          </button>
        )}
        {onDelete && (
          <button
            onClick={() => onDelete(transaction)}
            aria-label="Excluir lançamento"
            className="flex items-center justify-center w-11 h-11 -my-2 -mr-2 text-slate-300 hover:text-red-500 transition-colors"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </div>
  );
}