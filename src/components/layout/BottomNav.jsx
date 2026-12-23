import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, BarChart3, Wallet, Menu, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

const MORE_PATHS = ['/perfil', '/contas', '/orcamento', '/resumo', '/metas', '/recorrentes', '/cartoes', '/contas-a-pagar', '/assistente'];

function tabForPath(pathname) {
  if (pathname === '/') return '/';
  if (pathname.startsWith('/transacoes')) return '/transacoes';
  if (pathname.startsWith('/analise')) return '/analise';
  if (MORE_PATHS.includes(pathname) || pathname.startsWith('/orcamento-planejado')) return '/perfil';
  return null;
}

const navItems = [
  { path: '/', label: 'Início', icon: Home },
  { path: '/transacoes', label: 'Lançamentos', icon: Wallet },
  { path: '/analise', label: 'Análise', icon: BarChart3 },
  { path: '/perfil', label: 'Mais', icon: Menu },
];

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  // Pilha de navegação própria de cada aba.
  const stacks = useRef({});
  const left = navItems.slice(0, 2);
  const right = navItems.slice(2);
  const activeTab = tabForPath(location.pathname);

  useEffect(() => {
    const tab = tabForPath(location.pathname);
    if (!tab) return;
    const stack = stacks.current[tab] || [];
    const existing = stack.indexOf(location.pathname);
    const next = existing >= 0 ? stack.slice(0, existing + 1) : [...stack, location.pathname];
    stacks.current[tab] = next.slice(-10);
  }, [location.pathname]);

  const handleTabClick = (root) => (event) => {
    event.preventDefault();
    // Tocar na aba já ativa volta para a raiz daquela aba.
    if (activeTab === root) {
      stacks.current[root] = [root];
      if (location.pathname !== root) navigate(root);
      return;
    }
    const stack = stacks.current[root] || [];
    navigate(stack[stack.length - 1] || root);
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 max-w-md md:max-w-2xl mx-auto bg-white/95 backdrop-blur-sm border-t border-slate-200 z-50"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-center justify-around px-2 py-2">
        {left.map(item => (
          <NavItem
            key={item.path}
            {...item}
            active={activeTab === item.path}
            onClick={handleTabClick(item.path)}
          />
        ))}
        <Link
          to="/adicionar"
          aria-label="Novo lançamento"
          className="flex items-center justify-center w-12 h-12 bg-primary text-primary-foreground rounded-2xl shadow-lg shadow-primary/30 -mt-6"
        >
          <Plus size={24} />
        </Link>
        {right.map(item => (
          <NavItem
            key={item.path}
            {...item}
            active={activeTab === item.path}
            onClick={handleTabClick(item.path)}
          />
        ))}
      </div>
    </nav>
  );
}

function NavItem({ path, label, icon: Icon, active, onClick }) {
  return (
    <Link
      to={path}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className="flex flex-col items-center justify-center gap-1 min-w-[44px] min-h-[44px] px-2 py-1"
    >
      <Icon size={22} className={cn(active ? 'text-primary' : 'text-slate-400')} />
      <span className={cn('text-xs', active ? 'text-primary font-medium' : 'text-slate-400')}>{label}</span>
    </Link>
  );
}