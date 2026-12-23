import { formatCurrency, roundMoney, sumAmounts } from '@/lib/format';

const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

export const ASSISTANT_SUGGESTIONS = [
  'Quanto gastei este mês?',
  'Qual minha maior categoria?',
  'Como está meu orçamento?',
  'Qual a projeção até o fim do mês?',
];

function categoryUsage(expenses, categories) {
  const byId = new Map(categories.map(cat => [cat.id, cat]));
  const groups = new Map();
  expenses.forEach(txn => {
    const key = txn.category_id || txn.category_name || 'sem';
    const current = groups.get(key) || {
      name: byId.get(key)?.name || txn.category_name || 'Sem categoria',
      total: 0,
      count: 0,
    };
    current.total = roundMoney(current.total + (Number(txn.amount) || 0));
    current.count += 1;
    groups.set(key, current);
  });
  return [...groups.values()].sort((a, b) => b.total - a.total);
}

// Assistente local: interpreta a pergunta e calcula com os dados já carregados.
export function answerQuestion(question, context = {}) {
  const {
    transactions = [],
    categories = [],
    budget = null,
    forecast = null,
    monthLabel = 'este mês',
  } = context;

  const text = normalize(question);
  if (!text) {
    return {
      answer: 'Escreva uma pergunta sobre gastos, categorias, orçamento ou projeção do mês.',
      details: [],
    };
  }

  const expenses = transactions.filter(txn => txn.type !== 'receita');
  const incomes = transactions.filter(txn => txn.type === 'receita');
  const expenseTotal = sumAmounts(expenses.map(txn => txn.amount));
  const incomeTotal = sumAmounts(incomes.map(txn => txn.amount));
  const usage = categoryUsage(expenses, categories);
  const top = usage[0];

  const askedCategory = categories
    .filter(cat => normalize(cat.name).length > 2)
    .find(cat => text.includes(normalize(cat.name)));

  if (askedCategory) {
    const found = usage.find(item => normalize(item.name) === normalize(askedCategory.name));
    const total = found?.total || 0;
    const share = expenseTotal > 0 ? (total / expenseTotal) * 100 : 0;
    return {
      answer: found
        ? `Em ${monthLabel} você gastou ${formatCurrency(total)} em ${found.name}, em ${found.count} lançamento(s) — ${share.toFixed(0)}% das suas despesas.`
        : `Não encontrei gastos em ${askedCategory.name} em ${monthLabel}.`,
      details: [
        { label: 'Total da categoria', value: formatCurrency(total) },
        { label: 'Participação nas despesas', value: `${share.toFixed(0)}%` },
        { label: 'Despesas do mês', value: formatCurrency(expenseTotal) },
      ],
    };
  }

  if (/(orcamento|limite|estourou|resta)/.test(text)) {
    if (!budget || !budget.monthly_limit) {
      return {
        answer: 'Você ainda não definiu um orçamento para este mês.',
        details: [{ label: 'Despesas do mês', value: formatCurrency(expenseTotal) }],
      };
    }
    const used = (expenseTotal / budget.monthly_limit) * 100;
    const remaining = roundMoney(budget.monthly_limit - expenseTotal);
    return {
      answer: used >= 100
        ? `Você passou do orçamento: usou ${used.toFixed(0)}% de ${formatCurrency(budget.monthly_limit)}.`
        : `Você usou ${used.toFixed(0)}% do orçamento e ainda restam ${formatCurrency(remaining)}.`,
      details: [
        { label: 'Orçamento do mês', value: formatCurrency(budget.monthly_limit) },
        { label: 'Gasto', value: formatCurrency(expenseTotal) },
        { label: 'Restante', value: formatCurrency(Math.max(remaining, 0)) },
      ],
    };
  }

  if (/(projecao|previsao|fim do mes|vai sobrar|vou ter)/.test(text)) {
    if (!forecast) {
      return { answer: 'Ainda não consegui calcular a projeção do mês.', details: [] };
    }
    const overdue = forecast.overdueCount || 0;
    const overdueNote = overdue > 0 ? `, já incluindo ${overdue} compromisso(s) em atraso` : '';
    return {
      answer: forecast.deficit
        ? `A projeção de caixa até o fim do mês é negativa em ${formatCurrency(Math.abs(forecast.projectedCents) / 100)}${overdueNote}. Vale revisar as contas a pagar.`
        : `A projeção de caixa até o fim do mês é de ${formatCurrency(forecast.projectedCents / 100)}${overdueNote}.`,
      details: [
        { label: 'Caixa realizado', value: formatCurrency(forecast.realizedCents / 100) },
        { label: 'Entradas previstas', value: formatCurrency(forecast.inflowCents / 100) },
        { label: 'Saídas previstas', value: formatCurrency(forecast.outflowCents / 100) },
        { label: 'Em atraso', value: String(overdue) },
      ],
    };
  }

  if (/(maior|mais gastei|top categoria|onde mais)/.test(text)) {
    if (!top) return { answer: `Não há despesas registradas em ${monthLabel}.`, details: [] };
    return {
      answer: `Sua maior categoria em ${monthLabel} é ${top.name}, com ${formatCurrency(top.total)}.`,
      details: usage.slice(0, 3).map(item => ({ label: item.name, value: formatCurrency(item.total) })),
    };
  }

  if (/(recebi|receita|ganhei|entrou)/.test(text)) {
    return {
      answer: `Você recebeu ${formatCurrency(incomeTotal)} em ${monthLabel}, em ${incomes.length} lançamento(s).`,
      details: [{ label: 'Receitas', value: formatCurrency(incomeTotal) }],
    };
  }

  if (/(saldo|sobra|sobrou)/.test(text)) {
    return {
      answer: `O saldo dos lançamentos de ${monthLabel} é ${formatCurrency(roundMoney(incomeTotal - expenseTotal))} (sem faturas de cartão).`,
      details: [
        { label: 'Receitas', value: formatCurrency(incomeTotal) },
        { label: 'Despesas', value: formatCurrency(expenseTotal) },
      ],
    };
  }

  if (/(quanto|gastei|gasto|despesa|despesas)/.test(text)) {
    return {
      answer: `Em ${monthLabel} você gastou ${formatCurrency(expenseTotal)} em ${expenses.length} lançamento(s).`,
      details: usage.slice(0, 3).map(item => ({ label: item.name, value: formatCurrency(item.total) })),
    };
  }

  return {
    answer: 'Posso responder sobre gastos do mês, categorias, orçamento, saldo e projeção até o fim do mês. Tente uma das sugestões abaixo.',
    details: [],
  };
}