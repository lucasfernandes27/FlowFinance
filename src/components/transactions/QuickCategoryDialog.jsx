import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import CategoryIcon from '@/components/categories/CategoryIcon';
import { isIncome, kindOf } from '@/lib/categoryUtils';
import { optimisticUpdateList, patchById } from '@/lib/optimistic';
import { Check } from 'lucide-react';

export default function QuickCategoryDialog({ transaction, categories = [], onClose }) {
  const queryClient = useQueryClient();
  const [savingId, setSavingId] = useState('');
  const type = isIncome(transaction) ? 'receita' : 'despesa';
  const options = categories.filter(cat => kindOf(cat) === type);

  const handlePick = async (category) => {
    if (savingId || category.id === transaction.category_id) {
      onClose();
      return;
    }
    setSavingId(category.id);
    const patch = {
      category_id: category.id,
      category_name: category.name,
      category_color: category.color || '',
      category_icon: category.icon || '',
    };
    try {
      await optimisticUpdateList(
        queryClient,
        ['transactions'],
        patchById(transaction.id, patch),
        () => base44.entities.Transaction.update(transaction.id, patch),
      );
    } finally {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      setSavingId('');
    }
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Trocar categoria</DialogTitle>
        </DialogHeader>

        <p className="text-xs text-slate-400 -mt-1 truncate">{transaction.description || transaction.location}</p>

        <div className="space-y-1.5 mt-1">
          {options.map(cat => {
            const active = cat.id === transaction.category_id;
            return (
              <button
                key={cat.id}
                onClick={() => handlePick(cat)}
                disabled={Boolean(savingId)}
                className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors disabled:opacity-60 ${
                  active ? 'border-primary bg-primary/5' : 'border-slate-100 hover:bg-slate-50'
                }`}
              >
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${cat.color || '#94a3b8'}1A` }}
                >
                  <CategoryIcon name={cat.icon} size={18} style={{ color: cat.color || '#94a3b8' }} />
                </div>
                <span className="flex-1 text-sm font-medium text-slate-800 truncate">{cat.name}</span>
                {savingId === cat.id ? (
                  <span className="w-4 h-4 border-2 border-slate-200 border-t-primary rounded-full animate-spin" />
                ) : active ? (
                  <Check size={16} className="text-primary flex-shrink-0" />
                ) : null}
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}