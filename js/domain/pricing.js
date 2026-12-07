import { parseNumber, round2, isBlank } from './format.js';

/**
 * Preço de venda por unidade.
 *   custo unitário = custo da receita por unidade + embalagem extra + despesas variáveis (R$)
 *   preço = custo unitário / (1 − taxas% − margem%)
 * Taxas e margem incidem sobre o PREÇO de venda.
 * Atenção: é margem de contribuição (antes de despesas fixas, salário, impostos não informados).
 */
export function validatePricing(raw) {
  const errors = {};
  const f = (k, { min = 0, max = Infinity, def = 0, msg }) => {
    const v = isBlank(raw[k]) ? def : parseNumber(raw[k]);
    if (!Number.isFinite(v) || v < min || v > max) errors[k] = msg;
    return v;
  };
  const recipeUnit = f('recipeUnit', { msg: 'Informe o custo por unidade da receita (ou escolha uma receita).' });
  const packaging = f('packaging', { msg: 'Valor inválido.' });
  const variable = f('variable', { msg: 'Valor inválido.' });
  const fees = f('fees', { max: 99, msg: 'Use um percentual entre 0 e 99.' });
  const margin = f('margin', { max: 99, msg: 'Use um percentual entre 0 e 99.' });
  const current = f('current', { msg: 'Preço inválido.' });
  if (!errors.fees && !errors.margin && fees + margin >= 100) errors.margin = 'Taxas + margem precisam somar menos de 100%.';
  return { errors, value: { recipeUnit, packaging, variable, fees, margin, current } };
}

export function calcPricing(v) {
  const unitCost = round2(v.recipeUnit + v.packaging + v.variable);
  const denom = 1 - v.fees / 100 - v.margin / 100;
  const suggested = denom > 0 ? round2(unitCost / denom) : NaN;
  const atPrice = (price) => {
    const feesValue = round2(price * (v.fees / 100));
    const profit = round2(price - feesValue - unitCost);
    return { price: round2(price), feesValue, profit, marginPct: price > 0 ? (profit / price) * 100 : 0 };
  };
  return { unitCost, suggested, suggestedDetail: Number.isFinite(suggested) ? atPrice(suggested) : null, atCurrent: v.current > 0 ? atPrice(v.current) : null, atPrice };
}
/** Tabela de simulação para várias margens. */
export const simulate = (v, margins = [20, 30, 40, 50, 60]) =>
  margins.map((m) => ({ margin: m, ...(() => { const d = 1 - v.fees / 100 - m / 100; const price = d > 0 ? round2((v.recipeUnit + v.packaging + v.variable) / d) : NaN; return Number.isFinite(price) ? calcPricing({ ...v, margin: m }).atPrice(price) : { price: NaN, profit: NaN, marginPct: m }; })() }));
