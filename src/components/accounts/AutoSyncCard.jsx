import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Zap, Loader2, Check } from 'lucide-react';

export default function AutoSyncCard() {
  const [active, setActive] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    base44.functions
      .invoke('bankWebhookSetup', { check: true })
      .then(({ data }) => {
        if (alive) setActive(Boolean(data?.active));
      })
      .catch(() => {
        if (alive) setActive(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const handleActivate = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const { data } = await base44.functions.invoke('bankWebhookSetup', {});
      setActive(Boolean(data?.active));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
          <Zap size={17} className="text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-900">Atualização automática</p>
          <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
            O banco avisa o app quando chega movimentação nova e os lançamentos entram sozinhos na
            próxima vez que você abrir.
          </p>
        </div>
      </div>

      {active === null ? (
        <div className="mt-3 h-9 rounded-xl bg-slate-50 flex items-center justify-center">
          <Loader2 size={14} className="animate-spin text-slate-300" />
        </div>
      ) : active ? (
        <p className="mt-3 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-green-50 text-green-700 text-xs font-medium">
          <Check size={14} /> Ativada
        </p>
      ) : (
        <>
          <button
            onClick={handleActivate}
            disabled={busy}
            className="mt-3 w-full py-2 rounded-xl bg-primary text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
            {busy ? 'Ativando...' : 'Ativar atualização automática'}
          </button>
          {failed && (
            <p className="text-[11px] text-red-500 mt-2 text-center">
              Não foi possível ativar agora. Tente novamente.
            </p>
          )}
        </>
      )}
    </div>
  );
}