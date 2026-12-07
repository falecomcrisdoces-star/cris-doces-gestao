import { parseMoney, round2 } from './format.js';
import { monthRange, daysInMonth, weekRange, fromIso, addMonths } from './dates.js';
import { salesIn } from './finance.js';

export function validateGoal(raw) {
  const errors = {};
  const monthly = parseMoney(raw.monthly);
  const weekly = parseMoney(raw.weekly);
  if (!Number.isFinite(monthly) || monthly <= 0) errors.monthly = 'Informe a meta mensal (ex.: 8.000,00).';
  if (!Number.isFinite(weekly) || weekly <= 0) errors.weekly = 'Informe a meta semanal (ex.: 2.000,00).';
  if (!errors.monthly && !errors.weekly && weekly > monthly) errors.weekly = 'A meta semanal não pode ser maior que a mensal.';
  return { errors, value: { monthly: round2(monthly), weekly: round2(weekly) } };
}
export const progress = (realized, target) => ({ pct: target > 0 ? (realized / target) * 100 : 0, bar: target > 0 ? Math.min(100, (realized / target) * 100) : 0, remaining: round2(Math.max(0, target - realized)), reached: target > 0 && realized >= target });

export function goalStatus(txs, goals, today) {
  const key = today.slice(0, 7);
  const g = goals.find((x) => x.month === key) || null;
  const monthRealized = salesIn(txs, monthRange(key));
  const week = weekRange(today);
  const weekRealized = salesIn(txs, week);
  const day = fromIso(today).getDate(), dim = daysInMonth(key);
  const prevKey = addMonths(key, -1);
  const prevGoal = goals.find((x) => x.month === prevKey) || null;
  const prevRealized = salesIn(txs, monthRange(prevKey));
  const projection = day > 0 ? round2((monthRealized / day) * dim) : 0;
  // semanas (segunda a domingo) que tocam o mês
  const weeks = [];
  let cursor = monthRange(key).from;
  while (cursor <= monthRange(key).to) {
    const w = weekRange(cursor);
    weeks.push({ ...w, realized: salesIn(txs, { from: w.from < monthRange(key).from ? monthRange(key).from : w.from, to: w.to > monthRange(key).to ? monthRange(key).to : w.to }) });
    const next = fromIso(w.to); next.setDate(next.getDate() + 1);
    cursor = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
  }
  return { key, goal: g, monthRealized, weekRealized, week, month: g ? progress(monthRealized, g.monthly) : null, weekProg: g ? progress(weekRealized, g.weekly) : null, projection, prevKey, prevGoal, prevRealized, weeks, day, dim };
}
