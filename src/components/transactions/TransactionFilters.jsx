import { Search } from 'lucide-react';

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
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              typeFilter === option.value
                ? 'bg-primary text-white border-primary'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            {option.label}
          </button>
        ))}
        <select
          value={categoryId}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="flex-1 min-w-0 px-2 py-1.5 rounded-full border border-slate-200 text-xs bg-white text-slate-600 outline-none"
        >
          <option value="">Todas as categorias</option>
          {categories.map(cat => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>
      </div>
    </div>
  );
}