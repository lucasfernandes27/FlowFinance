import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCategories, usePlannedBudgets } from '@/hooks/useFinanceData';
import { formatCurrency, formatDate, todayStr } from '@/lib/format';
import CategoryIcon from '@/components/categories/CategoryIcon';
import { LoadingState, ErrorState } from '@/components/ui/PageState';
import BottomSheetSelect from '@/components/ui/BottomSheetSelect';
import { ChevronLeft, Plus, X, Check, FileText, Trash2, ChevronRight } from 'lucide-react';

export default function PlannedBudgets() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: categories = [], isLoading: catLoading } = useCategories();
  const { data: budgets = [], isLoading: budgetLoading, isError, refetch } = usePlannedBudgets();
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [periodStart, setPeriodStart] = useState(todayStr());
  const [periodEnd, setPeriodEnd] = useState(todayStr());
  const [items, setItems] = useState([{ description: '', category_name: '', category_color: '', category_icon: '', planned_value: '' }]);

  const totalPlanned = items.reduce((s, item) => s + (parseFloat(item.planned_value) || 0), 0);

  const addItem = () => {
    setItems([...items, { description: '', category_name: '', category_color: '', category_icon: '', planned_value: '' }]);
  };

  const removeItem = (index) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index, field, value) => {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    if (field === 'category_name') {
      const cat = categories.find(c => c.name === value);
      if (cat) {
        updated[index].category_id = cat.id;
        updated[index].category_color = cat.color;
        updated[index].category_icon = cat.icon;
      }
    }
    setItems(updated);
  };

  const handleSave = async () => {
    if (!name || !periodStart || !periodEnd) return;
    const validItems = items.filter(i => i.description && i.category_name && i.planned_value);
    if (validItems.length === 0) return;
    setSaving(true);
    try {
      const budget = await base44.entities.PlannedBudget.create({
        name, period_start: periodStart, period_end: periodEnd,
      });
      await base44.entities.BudgetItem.bulkCreate(
        validItems.map(item => ({
          budget_id: budget.id,
          description: item.description,
          category_id: item.category_id || undefined,
          category_name: item.category_name,
          category_color: item.category_color,
          category_icon: item.category_icon,
          planned_value: parseFloat(item.planned_value),
        }))
      );
      queryClient.invalidateQueries({ queryKey: ['plannedBudgets'] });
      queryClient.invalidateQueries({ queryKey: ['budgetItems', budget.id] });
      navigate(`/orcamento-planejado/${budget.id}`);
    } catch (error) {
      console.error(error);
      setSaving(false);
    }
  };

  if (catLoading || budgetLoading) return <LoadingState />;
  if (isError && budgets.length === 0) return <ErrorState onRetry={refetch} />;

  if (showForm) {
    return (
      <div className="px-4 pt-6 pb-24">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => setShowForm(false)}
            aria-label="Voltar"
            className="flex items-center justify-center w-11 h-11 -ml-2"
          >
            <ChevronLeft size={24} className="text-slate-600" />
          </button>
          <h1 className="text-lg font-semibold text-slate-900">Novo orçamento</h1>
          <div className="w-8" />
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-100 space-y-3 mb-4">
          <input type="text" placeholder="Nome (ex: Orçamento de Agosto)" value={name}
            onChange={e => setName(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-xs text-slate-400 mb-1 block">Início</label>
              <input type="date" value={periodStart} onChange={e => setPeriodStart(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
            </div>
            <div className="flex-1">
              <label className="text-xs text-slate-400 mb-1 block">Fim</label>
              <input type="date" value={periodEnd} onChange={e => setPeriodEnd(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
            </div>
          </div>
        </div>

        <div className="space-y-3 mb-4">
          <h2 className="text-sm font-semibold text-slate-700">Itens do orçamento</h2>
          {items.map((item, i) => (
            <div key={i} className="bg-white rounded-2xl p-4 border border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Item {i + 1}</span>
                {items.length > 1 && (
                  <button
                    onClick={() => removeItem(i)}
                    aria-label={`Remover item ${i + 1}`}
                    className="flex items-center justify-center w-11 h-11 -mr-2 text-slate-300 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
              <input type="text" placeholder="Descrição" value={item.description}
                onChange={e => updateItem(i, 'description', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
              <BottomSheetSelect
                value={item.category_name}
                onChange={(next) => updateItem(i, 'category_name', next)}
                placeholder="Selecionar categoria"
                title="Categoria"
                options={categories
                  .filter(cat => (cat.kind || 'despesa') === 'despesa')
                  .map(cat => ({ value: cat.name, label: cat.name }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              />
              <div className="flex items-center gap-1">
                <span className="text-sm text-slate-400">R$</span>
                <input type="number" inputMode="decimal" placeholder="0,00" value={item.planned_value}
                  onChange={e => updateItem(i, 'planned_value', e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
              </div>
            </div>
          ))}
          <button onClick={addItem}
            className="w-full py-2.5 border border-dashed border-slate-300 rounded-2xl text-sm text-slate-500 flex items-center justify-center gap-1.5">
            <Plus size={18} /> Adicionar item
          </button>
        </div>

        <div className="bg-primary/5 rounded-2xl p-4 flex items-center justify-between mb-4">
          <span className="text-sm font-medium text-slate-700">Total previsto</span>
          <span className="text-lg font-bold text-primary">{formatCurrency(totalPlanned)}</span>
        </div>

        <button onClick={handleSave} disabled={!name || saving || items.filter(i => i.description && i.category_name && i.planned_value).length === 0}
          className="w-full py-3.5 bg-primary text-white rounded-2xl font-medium disabled:opacity-40 flex items-center justify-center gap-2">
          <Check size={20} /> {saving ? 'Salvando...' : 'Criar orçamento'}
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-24 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Orçamentos</h1>
          <p className="text-sm text-slate-400">Orçamentos planejados</p>
        </div>
        <button onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium">
          <Plus size={18} /> Novo
        </button>
      </div>

      {budgets.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-100">
          <FileText size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="text-sm text-slate-400 mb-4">Nenhum orçamento planejado ainda</p>
          <button onClick={() => setShowForm(true)}
            className="text-sm text-primary font-medium">Criar primeiro orçamento</button>
        </div>
      ) : (
        <div className="space-y-2">
          {budgets.map(b => (
            <button key={b.id} onClick={() => navigate(`/orcamento-planejado/${b.id}`)}
              className="w-full flex items-center gap-3 p-4 bg-white rounded-2xl border border-slate-100 hover:border-slate-200 transition-colors text-left">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <FileText size={20} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-900 truncate">{b.name}</p>
                <p className="text-xs text-slate-400">{formatDate(b.period_start)} - {formatDate(b.period_end)}</p>
              </div>
              <ChevronRight size={18} className="text-slate-300" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}