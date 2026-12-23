import { formatCurrency, roundMoney, sumAmounts } from '@/lib/format';
import { invoiceDueDate } from '@/lib/cards';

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

const within = (date, start, end) => {
  const value = String(date || '').slice(0, 10);
  return Boolean(value) && value >= start && value <= end;
};

// Visão de caixa realizado: lançamentos + contas quitadas (paid_date) + faturas pagas (paid_at).
// As parcelas de competência não entram aqui, então nada é somado duas vezes.
export function buildCashRows({ transactions = [], bills = [], cards = [], periodStart = '', periodEnd = '' } = {}) {
  const rows = [];

  transactions.forEach(txn => {
    if (!within(txn.date, periodStart, periodEnd)) return;
    rows.push({
      id: txn.id,
      date: txn.date || '',
      description: txn.description || txn.category_name || 'Sem descrição',
      category: txn.category_name || 'Sem categoria',
      type: txn.type === 'receita' ? 'receita' : 'despesa',
      amount: roundMoney(Number(txn.amount) || 0),
      source: 'lancamento',
    });
  });

  bills
    .filter(bill => (bill.status || 'aberta') === 'quitada')
    .forEach(bill => {
      const date = bill.paid_date || bill.due_date;
      if (!within(date, periodStart, periodEnd)) return;
      rows.push({
        id: `bill-${bill.id}`,
        date,
        description: bill.description || 'Conta quitada',
        category: bill.category_name || (bill.type === 'receber' ? 'Contas a receber' : 'Contas a pagar'),
        type: bill.type === 'receber' ? 'receita' : 'despesa',
        amount: roundMoney((Number(bill.amount_cents) || 0) / 100),
        source: 'conta',
      });
    });

  cards.forEach(card => {
    (card.paid_invoices || []).forEach(entry => {
      const date = entry.paid_at || invoiceDueDate(card, entry.month);
      if (!within(date, periodStart, periodEnd)) return;
      rows.push({
        id: `fatura-${card.id}-${entry.month}`,
        date,
        description: `Fatura ${card.name}`,
        category: 'Fatura de cartão',
        type: 'despesa',
        amount: roundMoney((Number(entry.amount_cents) || 0) / 100),
        source: 'fatura',
      });
    });
  });

  return rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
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