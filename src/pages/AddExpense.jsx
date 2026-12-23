import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCategories, usePlannedBudgets, usePlaces, useRecentTransactions } from '@/hooks/useFinanceData';
import { suggestCategories } from '@/lib/suggestCategory';
import { PAYMENT_METHODS, COLOR_PALETTE, ICON_OPTIONS, EXPENSE_KIND, INCOME_KIND } from '@/lib/categories';
import { kindOf } from '@/lib/categoryUtils';
import { todayStr, roundMoney } from '@/lib/format';
import CategoryIcon from '@/components/categories/CategoryIcon';
import { LoadingState } from '@/components/ui/PageState';
import BottomSheetSelect from '@/components/ui/BottomSheetSelect';
import { ChevronLeft, Check, X, FileText, Sparkles } from 'lucide-react';

const TYPE_OPTIONS = [
  { value: EXPENSE_KIND, label: 'Despesa' },
  { value: INCOME_KIND, label: 'Receita' },
];

export default function AddExpense() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: categories = [], isLoading: loading } = useCategories();
  const { data: plannedBudgets = [] } = usePlannedBudgets();
  const { data: places = [] } = usePlaces();
  const { data: history = [] } = useRecentTransactions(100);

  const [txnType, setTxnType] = useState(EXPENSE_KIND);
  const [saving, setSaving] = useState(false);
  const [showNewCat, setShowNewCat] = useState(false);
  const [selectedBudget, setSelectedBudget] = useState('');
  const [selectedPlace, setSelectedPlace] = useState('');
  const [showNewPlace, setShowNewPlace] = useState(false);
  const [newPlaceName, setNewPlaceName] = useState('');

  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayStr());
  const [selectedCat, setSelectedCat] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(COLOR_PALETTE[1]);
  const [newCatIcon, setNewCatIcon] = useState('ShoppingBag');

  const isIncome = txnType === INCOME_KIND;
  const typeCategories = categories.filter(cat => kindOf(cat) === txnType);

  // Sugestão local a partir do histórico; só entra na categoria após o toque do usuário.
  const suggestions = useMemo(
    () => suggestCategories({ description, location, history, categories, type: txnType }),
    [description, location, history, categories, txnType],
  );

  const handleTypeChange = (value) => {
    setTxnType(value);
    setSelectedCat(null);
    setShowNewCat(false);
  };

  const handleSave = async () => {
    if (!amount || !selectedCat) return;
    setSaving(true);
    try {
      const payload = {
        amount: roundMoney(parseFloat(amount)),
        date,
        type: txnType,
        category_id: selectedCat.id,
        category_name: selectedCat.name,
        category_color: selectedCat.color,
        category_icon: selectedCat.icon,
        description: description || undefined,
      };
      if (!isIncome) {
        payload.location = location || undefined;
        payload.payment_method = paymentMethod;
        payload.budget_id = selectedBudget || undefined;
        payload.place_id = selectedPlace || undefined;
        payload.place_name = places.find(p => p.id === selectedPlace)?.name || undefined;
      }

      await base44.entities.Transaction.create(payload);
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      navigate('/');
    } catch (error) {
      console.error(error);
      setSaving(false);
    }
  };

  const handleCreateCategory = async () => {
    if (!newCatName) return;
    try {
      const created = await base44.entities.Category.create({
        name: newCatName, color: newCatColor, icon: newCatIcon, is_default: false, kind: txnType,
      });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setSelectedCat(created);
      setShowNewCat(false);
      setNewCatName('');
    } catch (error) {
      console.error(error);
    }
  };

  const handleCreatePlace = async () => {
    if (!newPlaceName) return;
    try {
      const created = await base44.entities.Place.create({ name: newPlaceName });
      queryClient.invalidateQueries({ queryKey: ['places'] });
      setSelectedPlace(created.id);
      setShowNewPlace(false);
      setNewPlaceName('');
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="px-4 pt-6 pb-24">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate(-1)}
          aria-label="Voltar"
          className="flex items-center justify-center w-11 h-11 -ml-2"
        >
          <ChevronLeft size={24} className="text-slate-600" />
        </button>
        <h1 className="text-lg font-semibold text-slate-900">{isIncome ? 'Nova receita' : 'Nova despesa'}</h1>
        <div className="w-8" />
      </div>

      <div className="flex bg-slate-100 rounded-xl p-1 mb-6">
        {TYPE_OPTIONS.map(option => (
          <button
            key={option.value}
            onClick={() => handleTypeChange(option.value)}
            className={`flex-1 min-h-[44px] py-2.5 rounded-lg text-sm font-medium transition-all ${
              txnType === option.value ? 'bg-white text-primary shadow-sm' : 'text-slate-500'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="text-center mb-6">
        <div className="flex items-center justify-center gap-1">
          <span className="text-2xl text-slate-400 font-medium">R$</span>
          <input
            type="number" inputMode="decimal" placeholder="0,00" value={amount}
            onChange={e => setAmount(e.target.value)} autoFocus
            className="text-4xl font-bold text-center bg-transparent border-none outline-none w-48 text-slate-900 placeholder:text-slate-300"
          />
        </div>
      </div>

      <Section label="Categoria">
        <div className="grid grid-cols-4 gap-2">
          {typeCategories.map(cat => (
            <button key={cat.id} onClick={() => setSelectedCat(cat)}
              className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border transition-all ${selectedCat?.id === cat.id ? 'border-primary bg-primary/5' : 'border-slate-100 bg-white'}`}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${cat.color}1A` }}>
                <CategoryIcon name={cat.icon} size={18} style={{ color: cat.color }} />
              </div>
              <span className="text-xs text-slate-600 truncate w-full text-center">{cat.name}</span>
            </button>
          ))}
          <button onClick={() => setShowNewCat(!showNewCat)}
            className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border border-dashed border-slate-300 bg-slate-50">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-100">
              {showNewCat ? <X size={18} className="text-slate-400" /> : <span className="text-slate-400 text-lg font-light">+</span>}
            </div>
            <span className="text-xs text-slate-400">Nova</span>
          </button>
        </div>
      </Section>

      {suggestions.length > 0 && (
        <div className="-mt-2 mb-4">
          <p className="text-xs text-slate-400 mb-1.5">Sugestões pelo seu histórico</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map(suggestion => (
              <button
                key={suggestion.category.id}
                onClick={() => setSelectedCat(suggestion.category)}
                aria-label={`Usar categoria ${suggestion.category.name}`}
                className={`flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl border text-xs ${
                  selectedCat?.id === suggestion.category.id
                    ? 'border-primary bg-primary/5 text-primary font-medium'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <Sparkles size={13} />
                {suggestion.category.name}
                <span className="text-slate-400">· {suggestion.reason}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {showNewCat && (
        <div className="mb-4 p-4 bg-white rounded-2xl border border-slate-100 space-y-3">
          <input type="text" placeholder="Nome da categoria" value={newCatName}
            onChange={e => setNewCatName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
          <div className="flex gap-2 flex-wrap">
            {COLOR_PALETTE.map(color => (
              <button key={color} onClick={() => setNewCatColor(color)}
                className={`w-7 h-7 rounded-full ${newCatColor === color ? 'ring-2 ring-offset-2 ring-slate-400' : ''}`}
                style={{ backgroundColor: color }} />
            ))}
          </div>
          <div className="flex gap-2 flex-wrap">
            {ICON_OPTIONS.map(iconName => (
              <button key={iconName} onClick={() => setNewCatIcon(iconName)}
                className={`w-9 h-9 rounded-xl flex items-center justify-center border ${newCatIcon === iconName ? 'border-primary bg-primary/5' : 'border-slate-100'}`}>
                <CategoryIcon name={iconName} size={16} style={{ color: newCatColor }} />
              </button>
            ))}
          </div>
          <button onClick={handleCreateCategory} disabled={!newCatName}
            className="w-full py-2.5 bg-primary text-white rounded-xl text-sm font-medium disabled:opacity-40">
            Criar categoria
          </button>
        </div>
      )}

      {!isIncome && (
        <Section label="Pagamento">
          <div className="grid grid-cols-4 gap-2">
            {PAYMENT_METHODS.map(method => (
              <button key={method.value} onClick={() => setPaymentMethod(method.value)}
                className={`flex flex-col items-center gap-1 py-2.5 rounded-xl border text-xs ${paymentMethod === method.value ? 'border-primary bg-primary/5 text-primary font-medium' : 'border-slate-100 text-slate-500'}`}>
                <CategoryIcon name={method.icon} size={18} />
                {method.label}
              </button>
            ))}
          </div>
        </Section>
      )}

      <Section label="Data">
        <input type="date" value={date} onChange={e => setDate(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
      </Section>

      {!isIncome && (
        <Section label="Local (onde gastou)">
          <input type="text" placeholder="Ex: Supermercado, Restaurante..." value={location}
            onChange={e => setLocation(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
        </Section>
      )}

      {!isIncome && (
        <Section label="Lugar (opcional)">
          <div className="space-y-2">
            <BottomSheetSelect
              value={selectedPlace}
              onChange={setSelectedPlace}
              placeholder="Sem lugar"
              title="Lugar"
              options={places.map(p => ({ value: p.id, label: p.name }))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            />
            {showNewPlace ? (
              <div className="flex gap-2">
                <input type="text" placeholder="Nome do novo lugar" value={newPlaceName}
                  onChange={e => setNewPlaceName(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
                <button onClick={handleCreatePlace} disabled={!newPlaceName}
                  className="px-3 py-2 bg-primary text-white rounded-xl text-sm disabled:opacity-40">OK</button>
                <button onClick={() => setShowNewPlace(false)}
                  className="px-3 py-2 bg-slate-100 text-slate-500 rounded-xl text-sm">X</button>
              </div>
            ) : (
              <button onClick={() => setShowNewPlace(true)}
                className="text-sm text-primary font-medium">+ Novo lugar</button>
            )}
          </div>
        </Section>
      )}

      <Section label="Descrição (opcional)">
        <input type="text" placeholder={isIncome ? 'Ex: Salário de novembro' : 'Ex: Almoço com amigos'} value={description}
          onChange={e => setDescription(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
      </Section>

      {!isIncome && plannedBudgets.length > 0 && (
        <Section label="Vincular ao orçamento (opcional)">
          <BottomSheetSelect
            value={selectedBudget}
            onChange={setSelectedBudget}
            placeholder="Sem orçamento"
            title="Orçamento"
            options={plannedBudgets.map(b => ({ value: b.id, label: b.name }))}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
          />
        </Section>
      )}

      <button onClick={handleSave} disabled={!amount || !selectedCat || saving}
        className="w-full py-3.5 bg-primary text-white rounded-2xl font-medium disabled:opacity-40 flex items-center justify-center gap-2 mt-2">
        <Check size={20} />
        {saving ? 'Salvando...' : isIncome ? 'Salvar receita' : 'Salvar despesa'}
      </button>

      {!isIncome && (
        <button onClick={() => navigate('/orcamento-planejado')}
          className="w-full py-3 bg-slate-100 text-slate-700 rounded-2xl font-medium flex items-center justify-center gap-2 mt-2">
          <FileText size={20} /> Gerar Orçamento
        </button>
      )}
    </div>
  );
}

function Section({ label, children }) {
  return (
    <div className="mb-5">
      <label className="text-sm font-medium text-slate-700 mb-2 block">{label}</label>
      {children}
    </div>
  );
}