import { Check, Loader2, Pencil, Trash2, ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
import { BILL_STATUS_LABEL, billStatus, isBillSettled } from '@/lib/bills';
import { formatCents } from '@/lib/cards';
import { formatDate, todayStr } from '@/lib/format';

const STATUS_STYLE = {
  quitada: 'bg-green-50 text-green-700 border-green-100',
  atrasada: 'bg-red-50 text-red-600 border-red-100',
  hoje: 'bg-amber-50 text-amber-700 border-amber-200',
  pendente: 'bg-slate-100 text-slate-500 border-slate-200',
};

export default function BillRow({ bill, busy, onToggle, onEdit, onDelete }) {
  const status = billStatus(bill, todayStr());
  const settled = isBillSettled(bill);
  const isIncome = bill.type === 'receber';

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${isIncome ? 'bg-green-50' : 'bg-red-50'}`}>
        {isIncome ? (
          <ArrowUpCircle size={17} className="text-green-600" />
        ) : (
          <ArrowDownCircle size={17} className="text-red-500" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium truncate ${settled ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
          {bill.description}
        </p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-xs text-slate-400">{formatDate(bill.due_date)}</span>
          <span className={`text-xs px-1.5 py-0.5 rounded-md border ${STATUS_STYLE[status]}`}>
            {BILL_STATUS_LABEL[status]}
          </span>
        </div>
      </div>

      <div className="text-right">
        <p className={`text-sm font-semibold ${isIncome ? 'text-green-600' : 'text-slate-900'}`}>
          {formatCents(bill.amount_cents)}
        </p>
        <div className="flex items-center justify-end -mr-2">
          <button
            onClick={() => onToggle(bill)}
            disabled={busy}
            aria-label={settled ? `Desfazer quitação de ${bill.description}` : `Marcar ${bill.description} como quitada`}
            className={`flex items-center justify-center min-w-11 min-h-11 ${settled ? 'text-green-600' : 'text-slate-400'} disabled:opacity-40`}
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={17} />}
          </button>
          <button
            onClick={() => onEdit(bill)}
            aria-label={`Editar ${bill.description}`}
            className="flex items-center justify-center min-w-11 min-h-11 text-slate-400"
          >
            <Pencil size={15} />
          </button>
          <button
            onClick={() => onDelete(bill)}
            disabled={busy}
            aria-label={`Excluir ${bill.description}`}
            className="flex items-center justify-center min-w-11 min-h-11 text-slate-400 disabled:opacity-40"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}