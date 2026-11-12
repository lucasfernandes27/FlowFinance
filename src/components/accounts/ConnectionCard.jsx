import { RefreshCw, Unplug, Building2, Loader2, AlertCircle, RotateCcw } from 'lucide-react';

const STATUS_STYLES = {
  conectado: { label: 'Conectado', className: 'bg-green-50 text-green-700' },
  atualizando: { label: 'Sincronizando', className: 'bg-blue-50 text-blue-700' },
  erro: { label: 'Atenção', className: 'bg-red-50 text-red-600' },
  desconectado: { label: 'Desconectado', className: 'bg-slate-100 text-slate-500' },
};

function syncLabel(value) {
  if (!value) return 'Nunca sincronizada';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Nunca sincronizada';
  return `Atualizada ${date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

export default function ConnectionCard({ connection, syncing, reconnecting, onSync, onReconnect, onDisconnect }) {
  const needsReconnect = connection.status === 'erro';
  const status = STATUS_STYLES[connection.status] || STATUS_STYLES.conectado;
  const accounts = connection.accounts || [];

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center flex-shrink-0 overflow-hidden">
          {connection.institution_logo ? (
            <img src={connection.institution_logo} alt="" className="w-7 h-7 object-contain" />
          ) : (
            <Building2 size={18} className="text-slate-400" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-slate-900 truncate">{connection.institution_name}</p>
          <p className="text-xs text-slate-400">{syncLabel(connection.last_sync_at)}</p>
        </div>
        <span className={`text-[11px] font-medium px-2 py-1 rounded-full ${status.className}`}>
          {connection.status === 'atualizando' ? <Loader2 size={11} className="animate-spin" /> : status.label}
        </span>
      </div>

      {accounts.length > 0 && (
        <div className="space-y-1.5 pl-1">
          {accounts.map(account => (
            <div key={account.account_id} className="flex items-center justify-between text-xs">
              <span className="text-slate-500 truncate">{account.name}</span>
              <span className="text-slate-700 font-medium">
                {(account.balance ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </span>
            </div>
          ))}
        </div>
      )}

      {connection.status === 'erro' && connection.status_message && (
        <p className="flex items-start gap-1.5 text-xs text-red-600 bg-red-50 rounded-xl px-3 py-2">
          <AlertCircle size={13} className="mt-0.5 flex-shrink-0" />
          {connection.status_message}
        </p>
      )}

      <div className="flex gap-2 pt-1">
        {needsReconnect ? (
          <button
            onClick={() => onReconnect(connection)}
            disabled={reconnecting}
            className="flex-1 py-2 rounded-xl bg-primary text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <RotateCcw size={14} className={reconnecting ? 'animate-spin' : ''} />
            {reconnecting ? 'Abrindo...' : 'Reconectar'}
          </button>
        ) : (
          <button
            onClick={() => onSync(connection)}
            disabled={syncing}
            className="flex-1 py-2 rounded-xl bg-slate-50 text-primary text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
            {syncing ? 'Sincronizando...' : 'Sincronizar'}
          </button>
        )}
        <button
          onClick={() => onDisconnect(connection)}
          className="flex-1 py-2 rounded-xl bg-slate-50 text-slate-500 text-xs font-medium flex items-center justify-center gap-1.5"
        >
          <Unplug size={14} /> Desconectar
        </button>
      </div>
    </div>
  );
}