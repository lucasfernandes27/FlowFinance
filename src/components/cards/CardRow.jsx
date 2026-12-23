import { CreditCard, Pencil } from 'lucide-react';
import { cardAvailableCents, formatCents } from '@/lib/cards';

export default function CardRow({ card, purchases, active, onSelect, onEdit }) {
  const available = cardAvailableCents(card, purchases);
  const limit = Number(card.limit_cents) || 0;
  const usedPercent = limit > 0 ? Math.min(Math.max(((limit - available) / limit) * 100, 0), 100) : 0;

  return (
    <div
      className={`rounded-2xl border p-4 transition-colors ${active ? 'border-primary bg-primary/5' : 'border-slate-100 bg-white'}`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onSelect(card.id)}
          aria-pressed={active}
          className="flex-1 flex items-start gap-3 text-left min-h-[44px]"
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${card.color || '#2463EB'}1A` }}
          >
            <CreditCard size={18} style={{ color: card.color || '#2463EB' }} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 truncate">{card.name}</p>
            <p className="text-xs text-slate-400">
              Fecha dia {card.closing_day} · vence dia {card.due_day}
              {card.brand ? ` · ${card.brand}` : ''}
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: `${usedPercent}%`, backgroundColor: card.color || '#2463EB' }}
              />
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Disponível <span className="font-medium text-slate-900">{formatCents(available)}</span>
              {limit > 0 ? ` de ${formatCents(limit)}` : ' (sem limite definido)'}
            </p>
          </div>
        </button>
        <button
          onClick={() => onEdit(card)}
          aria-label={`Editar ${card.name}`}
          className="flex items-center justify-center min-w-11 min-h-11 text-slate-400"
        >
          <Pencil size={16} />
        </button>
      </div>
    </div>
  );
}