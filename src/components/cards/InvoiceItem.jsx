import { Pencil, Undo2 } from 'lucide-react';
import CategoryIcon from '@/components/categories/CategoryIcon';
import { formatCents } from '@/lib/cards';
import { formatDate } from '@/lib/format';

export default function InvoiceItem({ item, onEdit, onRefund, busy }) {
  const purchase = item.purchase;
  const color = purchase.category_color || '#94A3B8';

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${color}1A` }}>
        <CategoryIcon name={purchase.category_icon} size={16} style={{ color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900 truncate">{purchase.description}</p>
        <p className="text-xs text-slate-400 truncate">
          {(purchase.installments || 1) > 1 ? `Parcela ${item.number}/${purchase.installments} · ` : ''}
          {formatDate(purchase.purchase_date)}
        </p>
      </div>
      <div className="text-right">
        <p className="text-sm font-semibold text-slate-900">{formatCents(item.cents)}</p>
        <div className="flex items-center justify-end -mr-2">
          <button
            onClick={() => onEdit(purchase)}
            aria-label={`Editar ${purchase.description}`}
            className="flex items-center justify-center min-w-11 min-h-11 text-slate-400"
          >
            <Pencil size={15} />
          </button>
          <button
            onClick={() => onRefund(purchase)}
            disabled={busy}
            aria-label={`Estornar ${purchase.description}`}
            className="flex items-center justify-center min-w-11 min-h-11 text-slate-400 disabled:opacity-40"
          >
            <Undo2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}