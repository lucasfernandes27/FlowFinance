import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

const TRIGGER = 60;

export default function PullToRefresh({ onRefresh, children }) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const pullRef = useRef(0);
  const startY = useRef(null);
  const refreshingRef = useRef(false);

  const setPullValue = (value) => {
    pullRef.current = value;
    setPull(value);
  };

  useEffect(() => {
    const onStart = (event) => {
      if (refreshingRef.current || window.scrollY > 0) return;
      startY.current = event.touches[0].clientY;
    };

    const onMove = (event) => {
      if (startY.current === null || refreshingRef.current) return;
      const delta = event.touches[0].clientY - startY.current;
      if (delta <= 0) {
        startY.current = null;
        setPullValue(0);
        return;
      }
      setPullValue(Math.min(delta * 0.5, 80));
    };

    const onEnd = async () => {
      if (startY.current === null) return;
      startY.current = null;
      if (pullRef.current < TRIGGER) {
        setPullValue(0);
        return;
      }
      refreshingRef.current = true;
      setRefreshing(true);
      setPullValue(56);
      try {
        await onRefresh();
      } finally {
        refreshingRef.current = false;
        setRefreshing(false);
        setPullValue(0);
      }
    };

    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [onRefresh]);

  return (
    <div className="relative">
      <div
        className="flex items-center justify-center overflow-hidden text-slate-400"
        style={{ height: pull, transition: startY.current === null ? 'height 0.2s ease-out' : 'none' }}
      >
        <Loader2 size={18} className={refreshing ? 'animate-spin' : ''} />
      </div>
      <div style={{ transform: `translateY(${refreshing ? 4 : 0}px)` }}>{children}</div>
    </div>
  );
}