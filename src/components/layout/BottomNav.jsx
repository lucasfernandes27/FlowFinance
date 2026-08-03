import { Link, useLocation } from 'react-router-dom';
import { Home, BarChart3, Wallet, CalendarClock, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { path: '/', label: 'Início', icon: Home },
  { path: '/analise', label: 'Análise', icon: BarChart3 },
  { path: '/orcamento', label: 'Orçamento', icon: Wallet },
  { path: '/resumo', label: 'Resumo', icon: CalendarClock },
];

export default function BottomNav() {
  const location = useLocation();
  const left = navItems.slice(0, 2);
  const right = navItems.slice(2);

  return (
    <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/95 backdrop-blur-sm border-t border-slate-200 z-50">
      <div className="flex items-center justify-around px-2 py-2">
        {left.map(item => <NavItem key={item.path} {...item} active={location.pathname === item.path} />)}
        <Link
          to="/adicionar"
          className="flex items-center justify-center w-12 h-12 bg-primary text-primary-foreground rounded-2xl shadow-lg shadow-primary/30 -mt-6"
        >
          <Plus size={24} />
        </Link>
        {right.map(item => <NavItem key={item.path} {...item} active={location.pathname === item.path} />)}
      </div>
    </nav>
  );
}

function NavItem({ path, label, icon: Icon, active }) {
  return (
    <Link to={path} className="flex flex-col items-center gap-1 px-3 py-1">
      <Icon size={22} className={cn(active ? 'text-primary' : 'text-slate-400')} />
      <span className={cn('text-xs', active ? 'text-primary font-medium' : 'text-slate-400')}>{label}</span>
    </Link>
  );
}