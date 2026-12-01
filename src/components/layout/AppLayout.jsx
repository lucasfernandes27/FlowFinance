import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import BottomNav from './BottomNav';
import useBankWebhookSync from '@/hooks/useBankWebhookSync';

export default function AppLayout() {
  useBankWebhookSync();
  const location = useLocation();

  return (
    <div
      className="min-h-screen bg-slate-50 max-w-md md:max-w-2xl mx-auto relative overscroll-none"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <main className="pb-24">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
      <BottomNav />
    </div>
  );
}