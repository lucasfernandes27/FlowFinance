import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useBankConnections, usePendingBankTransactions } from '@/hooks/useBankData';
import { useCategories } from '@/hooks/useFinanceData';
import ConnectionCard from '@/components/accounts/ConnectionCard';
import PendingTransactionRow from '@/components/accounts/PendingTransactionRow';
import AutoSyncCard from '@/components/accounts/AutoSyncCard';
import { openConnectWidget } from '@/lib/pluggyConnect';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  ChevronLeft, Landmark, ShieldCheck, Plus, Loader2, KeyRound, CheckCircle2, X,
} from 'lucide-react';

const errorText = (error, fallback) => error?.response?.data?.error || error?.message || fallback;

export default function ConnectedAccounts() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: connections = [], isLoading } = useBankConnections();
  const { data: pending = [] } = usePendingBankTransactions();
  const { data: categories = [] } = useCategories();

  const [tab, setTab] = useState('contas');
  const [providerState, setProviderState] = useState('loading');
  const [connecting, setConnecting] = useState(false);
  const [syncingId, setSyncingId] = useState(null);
  const [disconnecting, setDisconnecting] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let active = true;
    base44.functions
      .invoke('bankConnectToken', { check: true })
      .then(({ data }) => {
        if (active) setProviderState(data?.configured ? 'ready' : 'missing');
      })
      .catch(() => {
        if (active) setProviderState('missing');
      });
    return () => {
      active = false;
    };
  }, []);

  const startConnect = async (replaceConnection = null) => {
    if (providerState !== 'ready') return;
    setNotice(null);
    setConnecting(true);
    try {
      const { data } = await base44.functions.invoke('bankConnectToken', {});
      if (!data?.accessToken) {
        setProviderState('missing');
        setConnecting(false);
        setNotice('O provedor de Open Finance não está configurado.');
        return;
      }

      await openConnectWidget({
        accessToken: data.accessToken,
        onSuccess: async ({ item }) => {
          try {
            const registered = await base44.functions.invoke('bankRegisterItem', { itemId: item.id });
            const connectionId = registered?.data?.connection?.id;
            if (connectionId) await base44.functions.invoke('bankSync', { connectionId });
            if (replaceConnection) {
              await base44.functions.invoke('bankDisconnect', { connectionId: replaceConnection.id });
            }
            queryClient.invalidateQueries({ queryKey: ['bank'] });
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
            setTab('contas');
          } catch (error) {
            queryClient.invalidateQueries({ queryKey: ['bank'] });
            setNotice(errorText(error, 'A conta foi autorizada, mas a sincronização falhou.'));
          }
          setConnecting(false);
        },
        onError: (error) => {
          setConnecting(false);
          setNotice(errorText(error, 'Não foi possível concluir a autorização no banco.'));
        },
        onClose: () => setConnecting(false),
      });
    } catch (error) {
      setConnecting(false);
      setNotice(errorText(error, 'Não foi possível abrir a conexão.'));
    }
  };

  const handleConnect = () => startConnect();
  const handleReconnect = (connection) => startConnect(connection);

  const handleSync = async (connection) => {
    setSyncingId(connection.id);
    setNotice(null);
    try {
      const { data } = await base44.functions.invoke('bankSync', { connectionId: connection.id });
      queryClient.invalidateQueries({ queryKey: ['bank'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      setNotice(
        data?.created > 0
          ? `${data.created} movimentação(ões) somada(s) aos seus gastos.`
          : 'Sincronizado. Nenhuma movimentação nova.',
      );
    } catch (error) {
      queryClient.invalidateQueries({ queryKey: ['bank'] });
      setNotice(errorText(error, 'Não foi possível sincronizar agora.'));
    } finally {
      setSyncingId(null);
    }
  };

  const confirmDisconnect = async () => {
    const target = disconnecting;
    setDisconnecting(null);
    try {
      await base44.functions.invoke('bankDisconnect', { connectionId: target.id });
      queryClient.invalidateQueries({ queryKey: ['bank'] });
      setNotice('Banco desconectado. Os lançamentos já importados foram mantidos.');
    } catch (error) {
      setNotice(errorText(error, 'Não foi possível desconectar agora.'));
    }
  };

  const handleConfirm = async (item, { categoryId, type }) => {
    const category = categories.find((cat) => cat.id === categoryId);
    const payload = {
      amount: item.amount,
      date: item.date,
      type,
      category_id: categoryId,
      category_name: category?.name || '',
      category_color: category?.color || '',
      category_icon: category?.icon || '',
      description: item.description,
      source: 'open_finance',
      bank_connection_id: item.connection_id,
      bank_account_name: item.account_name,
      external_id: item.external_id,
    };

    let transactionId = item.transaction_id;
    if (transactionId) {
      await base44.entities.Transaction.update(transactionId, payload);
    } else {
      const created = await base44.entities.Transaction.create(payload);
      transactionId = created.id;
    }

    await base44.entities.BankTransaction.update(item.id, {
      status: 'importado',
      category_id: categoryId,
      type,
      transaction_id: transactionId,
    });
    queryClient.invalidateQueries({ queryKey: ['bank'] });
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
  };

  const handleIgnore = async (item) => {
    if (item.transaction_id) {
      await base44.entities.Transaction.delete(item.transaction_id);
    }
    await base44.entities.BankTransaction.update(item.id, { status: 'ignorado' });
    queryClient.invalidateQueries({ queryKey: ['bank'] });
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
  };

  const activeConnections = connections.filter((item) => item.status !== 'desconectado');

  return (
    <div className="px-4 pt-6 pb-8 space-y-4">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          aria-label="Voltar"
          className="flex items-center justify-center w-11 h-11 -ml-2"
        >
          <ChevronLeft size={24} className="text-slate-600" />
        </button>
        <h1 className="text-lg font-semibold text-slate-900">Contas conectadas</h1>
        <div className="w-8" />
      </div>

      <div className="bg-gradient-to-br from-primary to-blue-600 rounded-3xl p-5 text-white shadow-lg shadow-primary/20">
        <div className="flex items-center gap-2 text-white/80 text-xs font-medium">
          <Landmark size={14} /> Open Finance
        </div>
        <p className="text-lg font-semibold mt-2 leading-snug">Todos os seus bancos em um só lugar</p>
        <p className="text-xs text-white/80 mt-1">
          Conecte as contas dos seus bancos principais e o app importa entradas e saídas automaticamente.
        </p>
        <button
          onClick={handleConnect}
          disabled={providerState !== 'ready' || connecting}
          className="mt-4 w-full py-2.5 bg-white text-primary rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {connecting ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
          {connecting ? 'Abrindo conexão...' : 'Conectar banco'}
        </button>
        <p className="flex items-start gap-1.5 text-xs text-white/90 mt-3">
          <ShieldCheck size={12} className="mt-0.5 flex-shrink-0" />
          <span>
            Sua senha é digitada no ambiente do banco, nunca no app. Cada pessoa conecta e vê apenas as
            próprias contas.
          </span>
        </p>
      </div>

      {activeConnections.length > 0 && <AutoSyncCard />}

      {providerState === 'missing' && (
        <div className="flex items-start gap-2.5 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl">
          <KeyRound size={18} className="text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-amber-800">Provedor ainda não configurado</p>
            <p className="text-xs text-amber-700 mt-0.5">
              Cadastre as credenciais da integração de Open Finance em Secrets do app para liberar a conexão
              automática dos bancos.
            </p>
          </div>
        </div>
      )}

      {notice && (
        <div className="flex items-start gap-2 p-3 bg-white border border-slate-100 rounded-2xl">
          <CheckCircle2 size={16} className="text-primary flex-shrink-0 mt-0.5" />
          <p className="flex-1 text-xs text-slate-600">{notice}</p>
          <button onClick={() => setNotice(null)} className="text-slate-300">
            <X size={14} />
          </button>
        </div>
      )}

      <div className="flex bg-slate-100 rounded-xl p-1">
        <button
          onClick={() => setTab('contas')}
          className={`flex-1 min-h-[44px] py-2.5 rounded-lg text-xs font-medium transition-all ${
            tab === 'contas' ? 'bg-white text-primary shadow-sm' : 'text-slate-500'
          }`}
        >
          Contas {activeConnections.length > 0 ? `(${activeConnections.length})` : ''}
        </button>
        <button
          onClick={() => setTab('revisar')}
          className={`flex-1 min-h-[44px] py-2.5 rounded-lg text-xs font-medium transition-all ${
            tab === 'revisar' ? 'bg-white text-primary shadow-sm' : 'text-slate-500'
          }`}
        >
          A revisar {pending.length > 0 ? `(${pending.length})` : ''}
        </button>
      </div>

      {tab === 'contas' ? (
        isLoading ? (
          <div className="flex justify-center py-10">
            <div className="w-7 h-7 border-4 border-slate-200 border-t-primary rounded-full animate-spin" />
          </div>
        ) : activeConnections.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
            <Landmark size={30} className="mx-auto text-slate-300 mb-2" />
            <p className="text-sm text-slate-400">Nenhum banco conectado ainda</p>
            <p className="text-xs text-slate-400 mt-1 px-8">
              Conecte sua primeira conta para começar a importar os gastos.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeConnections.map((connection) => (
              <ConnectionCard
                key={connection.id}
                connection={connection}
                syncing={syncingId === connection.id}
                reconnecting={connecting}
                onSync={handleSync}
                onReconnect={handleReconnect}
                onDisconnect={setDisconnecting}
              />
            ))}
          </div>
        )
      ) : pending.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
          <CheckCircle2 size={30} className="mx-auto text-green-500 mb-2" />
          <p className="text-sm text-slate-500">Tudo revisado</p>
          <p className="text-xs text-slate-400 mt-1 px-8">
            As movimentações dos bancos entram sozinhas nos seus gastos. Só aparece aqui o que precisa de
            uma categoria melhor.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pending.map((item) => (
            <PendingTransactionRow
              key={item.id}
              item={item}
              categories={categories}
              onConfirm={handleConfirm}
              onIgnore={handleIgnore}
            />
          ))}
        </div>
      )}

      {disconnecting && (
        <Dialog open onOpenChange={(open) => !open && setDisconnecting(null)}>
          <DialogContent className="max-w-sm rounded-2xl">
            <DialogHeader>
              <DialogTitle>Desconectar {disconnecting.institution_name}?</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-slate-500">
              O acesso do app à sua conta será revogado. Os lançamentos já importados continuam no seu histórico.
            </p>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => setDisconnecting(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={confirmDisconnect}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-medium"
              >
                Desconectar
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}