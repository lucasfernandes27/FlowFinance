import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { DEFAULT_CATEGORIES, PAYMENT_METHODS, COLOR_PALETTE, ICON_OPTIONS } from '@/lib/categories';
import { todayStr } from '@/lib/format';
import CategoryIcon from '@/components/categories/CategoryIcon';
import { ChevronLeft, Check, X } from 'lucide-react';

export default function AddExpense() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showNewCat, setShowNewCat] = useState(false);

  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayStr());
  const [selectedCat, setSelectedCat] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(COLOR_PALETTE[1]);
  const [newCatIcon, setNewCatIcon] = useState('ShoppingBag');

  useEffect(() => { loadCategories(); }, []);

  const loadCategories = async () => {
    try {
      let cats = await base44.entities.Category.list();
      if (cats.length === 0) cats = await base44.entities.Category.bulkCreate(DEFAULT_CATEGORIES);
      setCategories(cats);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!amount || !selectedCat) return;
    setSaving(true);
    try {
      await base44.entities.Transaction.create({
        amount: parseFloat(amount), date,
        category_name: selectedCat.name, category_color: selectedCat.color, category_icon: selectedCat.icon,
        location: location || undefined, payment_method: paymentMethod, description: description || undefined,
      });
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
        name: newCatName, color: newCatColor, icon: newCatIcon, is_default: false,
      });
      setCategories([...categories, created]);
      setSelectedCat(created);
      setShowNewCat(false);
      setNewCatName('');
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-24">
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => navigate(-1)} className="p-1 -ml-1">
          <ChevronLeft size={24} className="text-slate-600" />
        </button>
        <h1 className="text-lg font-semibold text-slate-900">Novo gasto</h1>
        <div className="w-8" />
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
          {categories.map(cat => (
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

      <Section label="Data">
        <input type="date" value={date} onChange={e => setDate(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
      </Section>

      <Section label="Local (onde gastou)">
        <input type="text" placeholder="Ex: Supermercado, Restaurante..." value={location}
          onChange={e => setLocation(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
      </Section>

      <Section label="Descrição (opcional)">
        <input type="text" placeholder="Ex: Almoço com amigos" value={description}
          onChange={e => setDescription(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary" />
      </Section>

      <button onClick={handleSave} disabled={!amount || !selectedCat || saving}
        className="w-full py-3.5 bg-primary text-white rounded-2xl font-medium disabled:opacity-40 flex items-center justify-center gap-2 mt-2">
        <Check size={20} />
        {saving ? 'Salvando...' : 'Salvar gasto'}
      </button>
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