import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function BottomSheetSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Selecione',
  title,
  className = '',
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find(option => String(option.value) === String(value));

  useEffect(() => {
    if (!open) return;
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    const previousPointerEvents = document.body.style.pointerEvents;
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    // Permite interagir com a folha mesmo quando ela abre sobre um diálogo.
    document.body.style.pointerEvents = 'auto';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      document.body.style.pointerEvents = previousPointerEvents;
    };
  }, [open]);

  const pick = (next) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn('flex items-center justify-between gap-2 text-left disabled:opacity-50', className)}
      >
        <span className={cn('truncate', !selected && 'text-slate-400')}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown size={15} className="text-slate-400 flex-shrink-0" />
      </button>

      {createPortal(
        <AnimatePresence>
          {open && (
            <div className="fixed inset-0 z-[100]">
              <motion.div
                className="absolute inset-0 bg-black/40"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setOpen(false)}
              />
              <motion.div
                role="listbox"
                aria-label={title || placeholder}
                className="absolute bottom-0 left-0 right-0 max-w-md md:max-w-2xl mx-auto bg-white rounded-t-3xl border-t border-slate-100 overflow-hidden"
                style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'tween', duration: 0.22, ease: 'easeOut' }}
              >
                <div className="flex items-center justify-between px-4 pt-3 pb-1">
                  <p className="text-sm font-semibold text-slate-900">{title || placeholder}</p>
                  <button
                    onClick={() => setOpen(false)}
                    aria-label="Fechar"
                    className="flex items-center justify-center w-11 h-11 -mr-2 text-slate-400"
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="max-h-[60vh] overflow-y-auto pb-2">
                  {options.map(option => {
                    const active = String(option.value) === String(value);
                    return (
                      <button
                        key={option.value}
                        role="option"
                        aria-selected={active}
                        onClick={() => pick(option.value)}
                        className={cn(
                          'w-full flex items-center gap-3 px-4 min-h-[48px] text-left text-sm border-t border-slate-100',
                          active ? 'text-primary font-medium' : 'text-slate-700',
                        )}
                      >
                        <span className="flex-1 truncate">{option.label}</span>
                        {active && <Check size={16} className="flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}