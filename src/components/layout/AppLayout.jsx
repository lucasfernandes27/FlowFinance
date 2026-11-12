import { Outlet } from 'react-router-dom';
import BottomNav from './BottomNav';
import useBankWebhookSync from '@/hooks/useBankWebhookSync';

export default function AppLayout() {
  useBankWebhookSync();

  return (
    <div className="min-h-screen bg-slate-50 max-w-md mx-auto relative">
      <main className="pb-24">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}