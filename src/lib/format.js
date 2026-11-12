// Ponto único de arredondamento monetário: valores continuam em `number`,
// mas todo total passa por aqui para evitar resíduos de ponto flutuante.
export function roundMoney(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function sumAmounts(values = []) {
  return roundMoney(values.reduce((sum, value) => sum + (Number(value) || 0), 0));
}

export function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(roundMoney(value || 0));
}

export function formatCurrencyShort(value) {
  if (Math.abs(value) >= 1000) return `R$ ${(value / 1000).toFixed(1)}k`;
  return formatCurrency(value);
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr + 'T00:00:00');
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(date);
}

export function getMonthName(month) {
  const names = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return names[month] || '';
}

export function getMonthNameFull(month) {
  const names = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  return names[month] || '';
}

export function formatPaymentMethod(method) {
  const map = { dinheiro: 'Dinheiro', cartao_credito: 'Crédito', cartao_debito: 'Débito', pix: 'Pix' };
  return map[method] || method || '';
}

export function todayStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function dateToStr(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// `month` é 0-based (igual a Date.getMonth()).
export function monthRange(year, month) {
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0);
  return { start: dateToStr(start), end: dateToStr(end) };
}

// Intervalo cobrindo `span` meses terminando no mês informado (inclusive).
export function monthsRange(year, month, span) {
  const start = new Date(year, month - (span - 1), 1);
  const end = new Date(year, month + 1, 0);
  return { start: dateToStr(start), end: dateToStr(end) };
}