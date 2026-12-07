// Formatação e leitura de números/moeda no padrão brasileiro.
export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export const money = (n) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(round2(Number.isFinite(Number(n)) ? Number(n) : 0));
export const num = (n, max = 2) =>
  new Intl.NumberFormat('pt-BR', { maximumFractionDigits: max }).format(Number.isFinite(Number(n)) ? Number(n) : 0);
export const pct = (n, d = 1) => `${num(n, d)}%`;

/** Lê "1.234,56", "12,5", "R$ 10" ou número. Retorna NaN se inválido. */
export function parseNumber(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  let s = String(v ?? '').trim().replace(/R\$|%|\s/g, '');
  if (s === '') return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s) && !/^0\./.test(s)) s = s.replace(/\./g, ''); // 1.250 => 1250
  if (!/^-?\d*\.?\d+$/.test(s)) return NaN;
  return Number(s);
}
export const parseMoney = parseNumber;
export const isBlank = (v) => String(v ?? '').trim() === '';
