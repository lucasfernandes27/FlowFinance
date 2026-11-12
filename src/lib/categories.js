export const EXPENSE_KIND = 'despesa';
export const INCOME_KIND = 'receita';

export const DEFAULT_CATEGORIES = [
  { name: 'Alimentação', color: '#F97316', icon: 'Utensils', is_default: true, kind: EXPENSE_KIND },
  { name: 'Transporte', color: '#3B82F6', icon: 'Car', is_default: true, kind: EXPENSE_KIND },
  { name: 'Moradia', color: '#8B5CF6', icon: 'Home', is_default: true, kind: EXPENSE_KIND },
  { name: 'Lazer', color: '#EC4899', icon: 'Gamepad2', is_default: true, kind: EXPENSE_KIND },
  { name: 'Saúde', color: '#EF4444', icon: 'Heart', is_default: true, kind: EXPENSE_KIND },
  { name: 'Contas Fixas', color: '#F59E0B', icon: 'Receipt', is_default: true, kind: EXPENSE_KIND },
  { name: 'Compras', color: '#10B981', icon: 'ShoppingBag', is_default: true, kind: EXPENSE_KIND },
  { name: 'Outros', color: '#64748B', icon: 'MoreHorizontal', is_default: true, kind: EXPENSE_KIND },
];

export const DEFAULT_INCOME_CATEGORIES = [
  { name: 'Salário', color: '#10B981', icon: 'Briefcase', is_default: true, kind: INCOME_KIND },
  { name: 'Freelas', color: '#06B6D4', icon: 'Coffee', is_default: true, kind: INCOME_KIND },
  { name: 'Rendimentos', color: '#84CC16', icon: 'PiggyBank', is_default: true, kind: INCOME_KIND },
  { name: 'Presentes', color: '#EC4899', icon: 'Gift', is_default: true, kind: INCOME_KIND },
  { name: 'Outros', color: '#64748B', icon: 'MoreHorizontal', is_default: true, kind: INCOME_KIND },
];

export const PAYMENT_METHODS = [
  { value: 'dinheiro', label: 'Dinheiro', icon: 'Banknote' },
  { value: 'cartao_credito', label: 'Crédito', icon: 'CreditCard' },
  { value: 'cartao_debito', label: 'Débito', icon: 'CreditCard' },
  { value: 'pix', label: 'Pix', icon: 'Smartphone' },
];

export const COLOR_PALETTE = [
  '#F97316', '#3B82F6', '#8B5CF6', '#EC4899', '#EF4444',
  '#6B7280', '#10B981', '#64748B', '#F59E0B', '#06B6D4',
  '#84CC16', '#A855F7',
];

export const ICON_OPTIONS = [
  'Utensils', 'Car', 'Home', 'Gamepad2', 'Heart', 'Receipt',
  'ShoppingBag', 'Coffee', 'Plane', 'Dumbbell', 'Gift', 'Briefcase',
];