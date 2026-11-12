import { Link } from 'react-router-dom';
import { ChevronRight, RefreshCw } from 'lucide-react';
import { usePendingBankTransactions } from '@/hooks/useBankData';

export default function PendingBankNotice() {
  const { data: pending = [] } = usePendingBankTransactions();

  if (pending.length === 0) return null;

  return (
    <Link
      to="/contas"
      className="flex items-center gap-3 p-3.5 bg-blue-50 border border-blue-100 rounded-2xl"
    >
      <RefreshCw size={18} className="text-primary flex-shrink-0" />
      <p className="flex-1 text-sm text-slate-700">
        {pending.length} {pending.length === 1 ? 'lançamento do banco aguarda' : 'lançamentos do banco aguardam'} revisão
      </p>
      <ChevronRight size={16} className="text-primary flex-shrink-0" />
    </Link>
  );
}