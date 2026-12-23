import { roundMoney, todayStr } from '@/lib/format';

const pad = (value) => String(value).padStart(2, '0');

export function addMonths(dateStr, months) {
  const date = new Date(`${dateStr}T00:00:00`);
  const day = date.getDate();
  date.setMonth(date.getMonth() + months);
  if (date.getDate() < day) date.setDate(0);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Meses inteiros (arredondando para cima) entre duas datas locais.
export function monthsBetween(startStr, endStr) {
  const start = new Date(`${startStr}T00:00:00`);
  const end = new Date(`${endStr}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  let months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  if (end.getDate() > start.getDate()) months += 1;
  return months;
}

// Aportes mensais cujas datas (addMonths) não ultrapassam o prazo.
export function contributionsUntil(today, deadline, max = 1200) {
  if (!deadline) return 0;
  let count = 0;
  while (count < max && addMonths(today, count + 1) <= deadline) count += 1;
  return count;
}

// Simulador local de aporte mensal (nada é salvo nem enviado).
export function simulateGoal({ target = 0, saved = 0, monthly = 0, deadline = '', today = todayStr() } = {}) {
  const targetValue = roundMoney(Number(target) || 0);
  const savedValue = roundMoney(Number(saved) || 0);
  const monthlyValue = roundMoney(Number(monthly) || 0);
  const remaining = roundMoney(Math.max(targetValue - savedValue, 0));
  const result = {
    remaining,
    reached: remaining <= 0 && targetValue > 0,
    months: 0,
    estimatedDate: '',
    requiredMonthly: 0,
    deadlineMonths: 0,
    onTrack: null,
    errors: [],
  };

  if (targetValue <= 0) {
    result.errors.push('Defina o valor da meta para simular.');
    return result;
  }
  if (result.reached) return result;

  // Cálculo em centavos inteiros para não arrastar resíduo de ponto flutuante.
  const remainingCents = Math.round(remaining * 100);
  const monthlyCents = Math.round(monthlyValue * 100);

  if (monthlyValue <= 0 || monthlyCents <= 0) {
    result.errors.push('Informe um aporte mensal maior que zero.');
    return result;
  }

  result.months = Math.ceil(remainingCents / monthlyCents);
  result.estimatedDate = addMonths(today, result.months);

  if (deadline) {
    result.deadlineMonths = contributionsUntil(today, deadline);
    if (result.deadlineMonths <= 0) {
      result.errors.push('O prazo não comporta nenhum aporte mensal. Escolha uma data mais distante.');
    } else {
      result.requiredMonthly = Math.ceil(remainingCents / result.deadlineMonths) / 100;
      result.onTrack = result.months <= result.deadlineMonths;
    }
  }

  return result;
}