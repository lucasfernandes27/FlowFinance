import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import {
  Wallet, BarChart3, PiggyBank, FileText, Sparkles,
  Target, Repeat, LogOut, ChevronRight, User as UserIcon, Landmark, Palette,
  Trash2, AlertTriangle, CreditCard, CalendarClock,
} from 'lucide-react';
import ThemeOptions from '@/components/theme/ThemeOptions';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const LINKS = [
  { to: '/contas', label: 'Contas conectadas', icon: Landmark },
  { to: '/transacoes', label: 'Lançamentos', icon: Wallet },
  { to: '/cartoes', label: 'Cartões', icon: CreditCard },
  { to: '/contas-a-pagar', label: 'Contas a pagar e receber', icon: CalendarClock },
  { to: '/assistente', label: 'Assistente financeiro', icon: Sparkles },
  { to: '/analise', label: 'Análise mensal', icon: BarChart3 },
  { to: '/orcamento', label: 'Orçamento e limites', icon: PiggyBank },
  { to: '/orcamento-planejado', label: 'Orçamentos planejados', icon: FileText },
  { to: '/resumo', label: 'Resumos com IA', icon: Sparkles },
  { to: '/metas', label: 'Metas', icon: Target },
  { to: '/recorrentes', label: 'Contas recorrentes', icon: Repeat },
];

export default function Profile() {
  const [user, setUser] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  const handleDeleteAccount = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await base44.functions.invoke('deleteAccount', {});
      await base44.auth.logout();
    } catch (error) {
      setDeleteError(
        error?.response?.data?.error || error?.message || 'Não foi possível excluir a conta agora.',
      );
      setDeleting(false);
    }
  };

  return (
    <div className="px-4 pt-6 pb-8 space-y-5">
      <h1 className="text-xl font-bold text-slate-900">Mais</h1>

      <div className="flex items-center gap-3 bg-white rounded-2xl border border-slate-100 p-4">
        <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center">
          <UserIcon size={20} className="text-primary" />
        </div>
        <div className="min-w-0">
          <p className="font-medium text-slate-900 truncate">{user?.full_name || 'Minha conta'}</p>
          <p className="text-xs text-slate-400 truncate">{user?.email || ''}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Palette size={16} className="text-slate-400" />
          <p className="text-sm font-medium text-slate-700">Aparência</p>
        </div>
        <ThemeOptions />
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
        {LINKS.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className="flex items-center gap-3 px-4 py-3.5">
            <Icon size={18} className="text-slate-400" />
            <span className="flex-1 text-sm text-slate-700">{label}</span>
            <ChevronRight size={16} className="text-slate-300" />
          </Link>
        ))}
      </div>

      <button
        onClick={() => base44.auth.logout()}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-white border border-slate-100 text-sm font-medium text-red-500"
      >
        <LogOut size={16} /> Sair da conta
      </button>

      <div className="bg-white rounded-2xl border border-slate-100 p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Trash2 size={16} className="text-red-500" />
          <p className="text-sm font-medium text-slate-700">Excluir conta</p>
        </div>
        <p className="text-xs text-slate-400">
          Apaga permanentemente sua conta e todos os seus dados financeiros.
        </p>
        <button
          onClick={() => setConfirmDelete(true)}
          className="w-full py-3 rounded-xl border border-red-100 text-sm font-medium text-red-500"
        >
          Excluir minha conta
        </button>
      </div>

      {confirmDelete && (
        <Dialog open onOpenChange={(open) => !open && !deleting && setConfirmDelete(false)}>
          <DialogContent className="max-w-sm rounded-2xl">
            <DialogHeader>
              <DialogTitle>Excluir sua conta?</DialogTitle>
            </DialogHeader>

            <div className="flex items-start gap-2.5 p-3 bg-red-50 border border-red-100 rounded-xl">
              <AlertTriangle size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-slate-600">
                Esta ação é permanente e não pode ser desfeita.
              </p>
            </div>

            <ul className="text-xs text-slate-500 space-y-1.5 list-disc pl-4">
              <li>Todos os lançamentos, categorias e orçamentos serão apagados.</li>
              <li>Metas, recorrências e resumos gerados serão removidos.</li>
              <li>Suas conexões bancárias serão desconectadas e o acesso revogado.</li>
              <li>Você será desconectado e não poderá recuperar esses dados depois.</li>
            </ul>

            {deleteError && <p className="text-xs text-red-500">{deleteError}</p>}

            <div className="flex gap-2 mt-1">
              <button
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="flex-1 py-3 rounded-xl bg-slate-100 text-slate-600 text-sm font-medium disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="flex-1 py-3 rounded-xl bg-red-500 text-white text-sm font-medium disabled:opacity-60"
              >
                {deleting ? 'Excluindo…' : 'Excluir conta'}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}