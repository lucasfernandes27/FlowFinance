import { Search } from 'lucide-react';
import BottomSheetSelect from '@/components/ui/BottomSheetSelect';

const TYPE_OPTIONS = [
  { value: 'all', label: 'Todas' },
  { value: 'despesa', label: 'Despesas' },
  { value: 'receita', label: 'Receitas' },
];

export default function TransactionFilters({
  categories = [],
  typeFilter,
  onTypeChange,
  categoryId,
  onCategoryChange,
  search,
  onSearchChange,
}) {
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar descrição ou local"
          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary bg-white"
        />
      </div>
      <div className="flex gap-2">
        {TYPE_OPTIONS.map(option => (
          <button
            key={option.value}
            onClick={() => onTypeChange(option.value)}
            className={`inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-full text-xs font-medium border transition-colors ${
              typeFilter === option.value
                ? 'bg-primary text-white border-primary'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            {option.label}
          </button>
        ))}
        <BottomSheetSelect
          value={categoryId}
          onChange={onCategoryChange}
          placeholder="Todas as categorias"
          title="Filtrar por categoria"
          options={categories.map(cat => ({ value: cat.id, label: cat.name }))}
          className="flex-1 min-w-0 min-h-[44px] px-3 py-2 rounded-full border border-slate-200 text-xs bg-white text-slate-600"
        />
      </div>
    </div>
  );
}