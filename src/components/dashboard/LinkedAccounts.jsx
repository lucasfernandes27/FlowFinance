import { Link } from 'react-router-dom';
import { Building2, ChevronRight, Landmark } from 'lucide-react';
import { useBankConnections } from '@/hooks/useBankData';
import { formatCurrency, sumAmounts } from '@/lib/format';

export default function LinkedAccounts() {
  const { data: connections = [] } = useBankConnections();

  const active = connections.filter(c => c.status !== 'desconectado');
  const rows = active.flatMap(connection =>
    (connection.accounts || []).map(account => ({
      key: `${connection.id}-${account.account_id}`,
      name: account.name || connection.institution_name,
      institution: connection.institution_name,
      logo: connection.institution_logo,
      balance: account.balance ?? 0,
    })),
  );

  if (rows.length === 0) return null;

  const total = sumAmounts(rows.map(r => r.balance));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700">Minhas contas</h2>
        <Link to="/contas" className="text-xs text-primary flex items-center gap-0.5">
          Gerenciar <ChevronRight size={14} />
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-50">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="flex items-center gap-2 text-xs text-slate-400">
            <Landmark size={14} /> Saldo em contas
          </span>
          <span className="text-sm font-semibold text-slate-900">{formatCurrency(total)}</span>
        </div>

        {rows.map(row => (
          <div key={row.key} className="flex items-center gap-3 px-4 py-3">
            <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center flex-shrink-0 overflow-hidden">
              {row.logo ? (
                <img src={row.logo} alt="" className="w-6 h-6 object-contain" />
              ) : (
                <Building2 size={16} className="text-slate-400" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{row.name}</p>
              <p className="text-xs text-slate-400 truncate">{row.institution}</p>
            </div>
            <p className="text-sm font-semibold text-slate-900 flex-shrink-0">{formatCurrency(row.balance)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}