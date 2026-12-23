import { formatCurrency, getMonthNameFull, todayStr } from '@/lib/format';
import { dueDateFor } from '@/lib/recurring';

export const MAX_INSTALLMENTS = 24;

// Valores do usuário ("1.234,56") → centavos inteiros.
export function parseAmountToCents(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? Math.round(value * 100) : 0;
  }
  const raw = String(value ?? '').trim().replace(/[R$\s]/g, '');
  if (!raw) return 0;
  const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw;
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
}

export function centsToInput(cents) {
  return ((Number(cents) || 0) / 100).toFixed(2).replace('.', ',');
}

export function formatCents(cents) {
  return formatCurrency((Number(cents) || 0) / 100);
}

// Divide o total em centavos; o resto vai para as primeiras parcelas.
export function splitInstallments(totalCents, count) {
  const total = Math.max(Math.round(Number(totalCents) || 0), 0);
  const parts = Math.min(Math.max(Math.round(Number(count) || 1), 1), MAX_INSTALLMENTS);
  const base = Math.floor(total / parts);
  const remainder = total - base * parts;
  return Array.from({ length: parts }, (_, index) => base + (index < remainder ? 1 : 0));
}

export function monthKeyOf(dateStr) {
  return String(dateStr || '').slice(0, 7);
}

export function shiftMonthKey(monthKey, delta) {
  const [year, month] = String(monthKey).split('-').map(Number);
  const date = new Date(year, (month || 1) - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function monthKeyLabel(monthKey) {
  const [year, month] = String(monthKey).split('-').map(Number);
  return `${getMonthNameFull((month || 1) - 1)} ${year}`;
}

function clampDay(value, fallback = 1) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(Math.max(Math.round(num), 1), 31);
}

export function isActivePurchase(purchase) {
  return (purchase?.status || 'ativa') === 'ativa';
}

// Compra após o fechamento entra na fatura do mês seguinte.
export function invoiceMonthFor(purchaseDate, closingDay) {
  const monthKey = monthKeyOf(purchaseDate);
  const day = Number(String(purchaseDate || '').slice(8, 10)) || 1;
  return day > clampDay(closingDay) ? shiftMonthKey(monthKey, 1) : monthKey;
}

export function installmentsOf(purchase, closingDay) {
  const amounts = splitInstallments(purchase?.total_cents, purchase?.installments || 1);
  const start = invoiceMonthFor(purchase?.purchase_date, closingDay);
  return amounts.map((cents, index) => ({
    number: index + 1,
    cents,
    monthKey: shiftMonthKey(start, index),
  }));
}

// Meses de fatura gerados pelas parcelas das compras ativas (inclui faturas antigas).
export function invoiceMonthsFor(purchases = [], closingDay) {
  const months = new Set();
  purchases
    .filter(isActivePurchase)
    .forEach(purchase => {
      installmentsOf(purchase, closingDay).forEach(installment => months.add(installment.monthKey));
    });
  return [...months].sort();
}

export function invoiceItemsFor(purchases = [], closingDay, monthKey) {
  const items = [];
  purchases.filter(isActivePurchase).forEach(purchase => {
    installmentsOf(purchase, closingDay).forEach(installment => {
      if (installment.monthKey === monthKey) items.push({ ...installment, purchase });
    });
  });
  return items.sort((a, b) => String(b.purchase.purchase_date).localeCompare(String(a.purchase.purchase_date)));
}

export function invoiceTotalCents(items = []) {
  return items.reduce((sum, item) => sum + (Number(item.cents) || 0), 0);
}

// Vencimento cai no mês seguinte quando o dia de vencimento é antes do fechamento.
export function invoiceDueMonth(card, monthKey) {
  const closing = clampDay(card?.closing_day);
  const due = clampDay(card?.due_day, 10);
  return due <= closing ? shiftMonthKey(monthKey, 1) : monthKey;
}

export function invoiceDueDate(card, monthKey) {
  return dueDateFor(invoiceDueMonth(card, monthKey), card?.due_day);
}

export function isInvoicePaid(card, monthKey) {
  return (card?.paid_invoices || []).some(entry => entry.month === monthKey);
}

// Compra com alguma parcela em fatura já quitada: parcelas não podem mais mudar.
export function purchaseHasPaidInstallments(card, purchase) {
  if (!card || !purchase) return false;
  const paidMonths = new Set((card.paid_invoices || []).map(entry => entry.month));
  if (paidMonths.size === 0) return false;
  return installmentsOf(purchase, card.closing_day).some(installment => paidMonths.has(installment.monthKey));
}

// O ciclo já foi usado por faturas passadas ou quitadas: mudar o fechamento remapearia o histórico.
export function hasClosedCycleHistory(card, purchases = [], today = todayStr()) {
  if (!card) return false;
  if ((card.paid_invoices || []).length > 0) return true;
  const currentMonth = monthKeyOf(today);
  return cardPurchases(purchases, card.id)
    .filter(isActivePurchase)
    .some(purchase => installmentsOf(purchase, card.closing_day)
      .some(installment => installment.monthKey < currentMonth));
}

export function cardPurchases(purchases = [], cardId) {
  return purchases.filter(purchase => purchase.card_id === cardId);
}

export function cardCommittedCents(purchases = []) {
  return purchases
    .filter(isActivePurchase)
    .reduce((sum, purchase) => sum + (Number(purchase.total_cents) || 0), 0);
}

// Parcelas ainda em aberto: compras ativas com fatura não quitada.
export function openInstallmentsCents(card, purchases = []) {
  const paidMonths = new Set((card?.paid_invoices || []).map(entry => entry.month));
  return cardPurchases(purchases, card?.id)
    .filter(isActivePurchase)
    .reduce((sum, purchase) => sum + installmentsOf(purchase, card?.closing_day)
      .filter(installment => !paidMonths.has(installment.monthKey))
      .reduce((subtotal, installment) => subtotal + installment.cents, 0), 0);
}

// Limite disponível: desconta apenas parcelas ativas e ainda não quitadas.
export function cardAvailableCents(card, purchases = []) {
  const limit = Number(card?.limit_cents) || 0;
  return limit - openInstallmentsCents(card, purchases);
}

// Faturas cujo vencimento cai no mês informado.
export function invoicesDueInMonth(cards = [], purchases = [], monthKey) {
  const invoices = [];
  cards.forEach(card => {
    const items = cardPurchases(purchases, card.id);
    [shiftMonthKey(monthKey, -2), shiftMonthKey(monthKey, -1), monthKey].forEach(invoiceMonth => {
      const due = invoiceDueDate(card, invoiceMonth);
      if (monthKeyOf(due) !== monthKey) return;
      const invoiceItems = invoiceItemsFor(items, card.closing_day, invoiceMonth);
      const cents = invoiceTotalCents(invoiceItems);
      if (!cents) return;
      invoices.push({
        card,
        invoiceMonth,
        due,
        items: invoiceItems,
        cents,
        paid: isInvoicePaid(card, invoiceMonth),
      });
    });
  });
  return invoices.sort((a, b) => a.due.localeCompare(b.due));
}

// Parcelas do mês no formato dos lançamentos, para somar na análise.
export function invoicesAsExpenses(cards = [], purchases = [], monthKey) {
  const expenses = [];
  invoicesDueInMonth(cards, purchases, monthKey).forEach(invoice => {
    invoice.items.forEach(item => {
      const purchase = item.purchase;
      expenses.push({
        id: `card-${purchase.id}-${item.number}`,
        amount: item.cents / 100,
        type: 'despesa',
        date: invoice.due,
        category_id: purchase.category_id,
        category_name: purchase.category_name,
        category_color: purchase.category_color,
        category_icon: purchase.category_icon,
        description: purchase.description,
        card_name: invoice.card.name,
        source: 'card',
      });
    });
  });
  return expenses;
}

export function cardsExpensesCentsForMonth(cards = [], purchases = [], monthKey) {
  return invoicesDueInMonth(cards, purchases, monthKey).reduce((sum, invoice) => sum + invoice.cents, 0);
}