import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import {
  Wallet, BarChart3, PiggyBank, FileText, Sparkles,
  Target, Repeat, LogOut, ChevronRight, User as UserIcon, Landmark, Palette,
} from 'lucide-react';
import ThemeOptions from '@/components/theme/ThemeOptions';

const LINKS = [
  { to: '/contas', label: 'Contas conectadas', icon: Landmark },
  { to: '/transacoes', label: 'Lançamentos', icon: Wallet },
  { to: '/analise', label: 'Análise mensal', icon: BarChart3 },
  { to: '/orcamento', label: 'Orçamento e limites', icon: PiggyBank },
  { to: '/orcamento-planejado', label: 'Orçamentos planejados', icon: FileText },
  { to: '/resumo', label: 'Resumos com IA', icon: Sparkles },
  { to: '/metas', label: 'Metas', icon: Target },
  { to: '/recorrentes', label: 'Contas recorrentes', icon: Repeat },
];

export default function Profile() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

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
    </div>
  );
}