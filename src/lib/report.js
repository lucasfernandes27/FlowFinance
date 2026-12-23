import { formatCurrency, roundMoney, sumAmounts } from '@/lib/format';

const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

// Linhas do relatório: lançamentos do mês + parcelas de fatura com vencimento no mês.
export function buildReportRows({ transactions = [], cardExpenses = [] }) {
  return [...transactions, ...cardExpenses]
    .map(item => ({
      id: item.id,
      date: item.date || '',
      description: item.description || item.category_name || 'Sem descrição',
      category: item.category_name || 'Sem categoria',
      type: item.type === 'receita' ? 'receita' : 'despesa',
      amount: roundMoney(Number(item.amount) || 0),
      source: item.source === 'card' ? 'cartao' : 'lancamento',
    }))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export function filterReportRows(rows = [], { type = 'despesas', category = 'todas', term = '' } = {}) {
  const search = normalize(term);
  return rows.filter(row => {
    if (type === 'despesas' && row.type !== 'despesa') return false;
    if (type === 'receitas' && row.type !== 'receita') return false;
    if (category !== 'todas' && row.category !== category) return false;
    if (search) {
      const haystack = normalize(`${row.description} ${row.category}`);
      if (!haystack.includes(search)) return false;
    }
    return true;
  });
}

export function categoryTotals(rows = []) {
  const groups = new Map();
  rows.forEach(row => {
    groups.set(row.category, roundMoney((groups.get(row.category) || 0) + row.amount));
  });
  return [...groups.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function reportTotals(rows = []) {
  const expenses = rows.filter(row => row.type === 'despesa');
  const incomes = rows.filter(row => row.type === 'receita');
  return {
    count: rows.length,
    expenseTotal: sumAmounts(expenses.map(row => row.amount)),
    incomeTotal: sumAmounts(incomes.map(row => row.amount)),
    balance: sumAmounts([...incomes.map(r => r.amount), ...expenses.map(r => -r.amount)]),
  };
}

export function formatReportSummary(totals) {
  return [
    { label: 'Lançamentos', value: String(totals.count) },
    { label: 'Despesas', value: formatCurrency(totals.expenseTotal) },
    { label: 'Receitas', value: formatCurrency(totals.incomeTotal) },
    { label: 'Saldo do período', value: formatCurrency(totals.balance) },
  ];
}