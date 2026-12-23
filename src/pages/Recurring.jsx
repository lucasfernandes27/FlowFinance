import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCategories, useRecurringItems } from '@/hooks/useFinanceData';
import useRecurringRunner from '@/hooks/useRecurringRunner';
import { formatCurrency } from '@/lib/format';
import { buildCategoryMap, resolveCategory, isIncome } from '@/lib/categoryUtils';
import CategoryIcon from '@/components/categories/CategoryIcon';
import RecurringFormDialog from '@/components/recurring/RecurringFormDialog';
import { LoadingState } from '@/components/ui/PageState';
import { ChevronLeft, Plus, Repeat, Pencil, Trash2 } from 'lucide-react';

export default function Recurring() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: categories = [], isLoading: catLoading } = useCategories();
  const { data: items = [], isLoading } = useRecurringItems();
  const [formItem, setFormItem] = useState(null);

  useRecurringRunner();

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['recurring'] });
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
  };

  const toggleActive = async (item) => {
    await base44.entities.Recurring.update(item.id, { active: item.active === false });
    refresh();
  };

  const handleDelete = async (item) => {
    await base44.entities.Recurring.delete(item.id);
    refresh();
  };

  if (catLoading || isLoading) return <LoadingState />;

  const byId = buildCategoryMap(categories);

  return (
    <div className="px-4 pt-6 pb-6 space-y-4">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          aria-label="Voltar"
          className="flex items-center justify-center w-11 h-11 -ml-2"
        >
          <ChevronLeft size={24} className="text-slate-600" />
        </button>
        <h1 className="text-lg font-semibold text-slate-900">Contas recorrentes</h1>
        <button
          onClick={() => setFormItem({})}
          aria-label="Nova conta recorrente"
          className="flex items-center justify-center w-11 h-11 bg-primary text-white rounded-xl"
        >
          <Plus size={18} />
        </button>
      </div>

      <p className="text-xs text-slate-400">
        Lançamentos fixos são criados automaticamente todo mês, no dia escolhido.
      </p>

      {items.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-slate-100">
          <Repeat size={32} className="mx-auto text-slate-300 mb-2" />
          <p className="text-sm text-slate-400">Nenhuma conta recorrente cadastrada</p>
          <button onClick={() => setFormItem({})} className="text-sm text-primary mt-2 font-medium">
            Cadastrar primeira
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map(item => {
            const category = resolveCategory(item, byId);
            const inactive = item.active === false;
            return (
              <div key={item.id} className={`flex items-center gap-3 p-3.5 bg-white rounded-2xl border border-slate-100 ${inactive ? 'opacity-50' : ''}`}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${category.color}1A` }}>
                  <CategoryIcon name={category.icon} size={18} style={{ color: category.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 truncate">{item.description}</p>
                  <p className="text-xs text-slate-400">Dia {item.day} · {category.name}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold ${isIncome(item) ? 'text-green-600' : 'text-slate-900'}`}>
                    {formatCurrency(item.amount)}
                  </p>
                  <button
                    onClick={() => toggleActive(item)}
                    className="inline-flex items-center justify-end min-h-[44px] px-2 -mr-2 text-xs text-primary"
                  >
                    {inactive ? 'Ativar' : 'Pausar'}
                  </button>
                </div>
                <div className="flex flex-col gap-1">
                  <button
                    onClick={() => setFormItem(item)}
                    aria-label={`Editar ${item.description}`}
                    className="flex items-center justify-center w-11 h-11 text-slate-300 hover:text-primary"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => handleDelete(item)}
                    aria-label={`Excluir ${item.description}`}
                    className="flex items-center justify-center w-11 h-11 text-slate-300 hover:text-red-500"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {formItem && (
        <RecurringFormDialog
          item={formItem.id ? formItem : null}
          categories={categories}
          onClose={() => setFormItem(null)}
        />
      )}
    </div>
  );
}