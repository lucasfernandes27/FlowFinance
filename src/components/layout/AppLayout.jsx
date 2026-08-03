import { Outlet } from 'react-router-dom';
import BottomNav from './BottomNav';

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-slate-50 max-w-md mx-auto relative">
      <main className="pb-24">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}