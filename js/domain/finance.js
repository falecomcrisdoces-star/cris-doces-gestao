import { parseMoney, round2 } from './format.js';
import { isIso, inRange, monthRange, addMonths, monthKey } from './dates.js';
import { revenueByDelivery } from './orders.js';

export const IN_CATS = ['Vendas', 'Encomendas', 'Outras entradas'];
export const OUT_CATS = ['Ingredientes', 'Embalagens', 'Contas e taxas', 'Transporte', 'Marketing', 'Retirada pessoal', 'Outras saídas'];
export const SALES_CATS = ['Vendas', 'Encomendas']; // contam para a meta de faturamento

export function validateTransaction(raw) {
  const errors = {};
  const desc = String(raw.desc ?? '').trim();
  if (!desc) errors.desc = 'Descreva a movimentação.';
  const type = raw.type;
  if (!['Entrada', 'Saída'].includes(type)) errors.type = 'Escolha entrada ou saída.';
  const amount = parseMoney(raw.amount);
  if (!Number.isFinite(amount) || amount <= 0) errors.amount = 'Informe um valor maior que zero.';
  if (!isIso(raw.date)) errors.date = 'Escolha uma data válida.';
  const cats = type === 'Entrada' ? IN_CATS : OUT_CATS;
  const category = raw.category || cats[cats.length - 1];
  if (!cats.includes(category)) errors.category = 'Categoria inválida para este tipo.';
  return { errors, value: { desc, type, amount: round2(amount), date: raw.date, category } };
}

export function summarize(txs, range = {}) {
  const list = txs.filter((t) => inRange(t.date, range));
  const entradas = round2(list.filter((t) => t.type === 'Entrada').reduce((s, t) => s + t.amount, 0));
  const saidas = round2(list.filter((t) => t.type === 'Saída').reduce((s, t) => s + t.amount, 0));
  return { entradas, saidas, saldo: round2(entradas - saidas), count: list.length };
}
export const salesIn = (txs, range) => round2(txs.filter((t) => t.type === 'Entrada' && SALES_CATS.includes(t.category) && inRange(t.date, range)).reduce((s, t) => s + t.amount, 0));
export function byCategory(txs, type, range = {}) {
  const m = {};
  txs.filter((t) => t.type === type && inRange(t.date, range)).forEach((t) => { m[t.category] = round2((m[t.category] || 0) + t.amount); });
  return Object.entries(m).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}
export function monthlySeries(txs, endKey, n = 6) {
  return Array.from({ length: n }, (_, i) => { const key = addMonths(endKey, i - (n - 1)); const s = summarize(txs, monthRange(key)); return { key, ...s }; });
}
/**
 * Quatro números que NÃO devem ser confundidos:
 *  - faturamento: valor das encomendas (por data de entrega, sem canceladas) + vendas avulsas
 *  - caixa: o que realmente entrou e saiu
 *  - custos: saídas do período
 *  - lucro estimado: caixa do período (entradas − saídas). Não inclui custos fixos não lançados.
 */
export function overview(txs, orders, range) {
  const s = summarize(txs, range);
  const pedidos = revenueByDelivery(orders, range);
  const vendasAvulsas = round2(txs.filter((t) => t.type === 'Entrada' && t.category === 'Vendas' && inRange(t.date, range)).reduce((a, t) => a + t.amount, 0));
  return { faturamentoEncomendas: pedidos, vendasAvulsas, entradas: s.entradas, custos: s.saidas, saldo: s.saldo, lucroEstimado: s.saldo };
}
export const monthOf = (today) => monthKey(today);
