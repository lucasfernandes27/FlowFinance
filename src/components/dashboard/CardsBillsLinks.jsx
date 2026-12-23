import { Link } from 'react-router-dom';
import { CreditCard, CalendarClock, ChevronRight } from 'lucide-react';
import { formatCents } from '@/lib/cards';

export default function CardsBillsLinks({ cardCents, billsOpenCents, alertCount }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Link to="/cartoes" className="bg-white rounded-2xl border border-slate-100 p-3.5">
        <div className="flex items-center gap-1.5 text-slate-400">
          <CreditCard size={14} />
          <span className="text-xs">Fatura do mês</span>
        </div>
        <p className="text-sm font-semibold text-slate-900 mt-1">{formatCents(cardCents)}</p>
        <span className="text-xs text-primary inline-flex items-center gap-0.5 mt-0.5">
          Ver cartões <ChevronRight size={11} />
        </span>
      </Link>

      <Link to="/contas-a-pagar" className="bg-white rounded-2xl border border-slate-100 p-3.5">
        <div className="flex items-center gap-1.5 text-slate-400">
          <CalendarClock size={14} />
          <span className="text-xs">Contas abertas</span>
        </div>
        <p className="text-sm font-semibold text-slate-900 mt-1">{formatCents(billsOpenCents)}</p>
        <span className="text-xs text-primary inline-flex items-center gap-0.5 mt-0.5">
          {alertCount > 0 ? `${alertCount} vencendo` : 'Ver contas'} <ChevronRight size={11} />
        </span>
      </Link>
    </div>
  );
}