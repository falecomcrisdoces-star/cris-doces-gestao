import { parseNumber, parseMoney, round2, isBlank } from './format.js';

export const UNITS = ['un', 'kg', 'g', 'L', 'ml', 'bandeja', 'pacote', 'caixa', 'dúzia'];
export const KINDS = ['Ingrediente', 'Embalagem'];
export const isLow = (i) => i.qty < i.min;
export const lowStock = (items) => items.filter(isLow);

export function validateItem(raw, { isNew = true } = {}) {
  const errors = {};
  const name = String(raw.name ?? '').trim();
  if (!name) errors.name = 'Informe o nome do item.';
  const kind = raw.kind || 'Ingrediente';
  if (!KINDS.includes(kind)) errors.kind = 'Tipo inválido.';
  const unit = String(raw.unit ?? '').trim();
  if (!unit) errors.unit = 'Informe a unidade (kg, un, ...).';
  const qty = isNew ? (isBlank(raw.qty) ? 0 : parseNumber(raw.qty)) : undefined;
  if (isNew && (!Number.isFinite(qty) || qty < 0)) errors.qty = 'Quantidade inválida.';
  const min = isBlank(raw.min) ? 0 : parseNumber(raw.min);
  if (!Number.isFinite(min) || min < 0) errors.min = 'Estoque mínimo inválido.';
  const unitCost = isBlank(raw.unitCost) ? 0 : parseMoney(raw.unitCost);
  if (!Number.isFinite(unitCost) || unitCost < 0) errors.unitCost = 'Custo inválido (ex.: 42,00).';
  const value = { name, kind, unit, min, unitCost: round2(unitCost) };
  if (isNew) value.qty = qty;
  return { errors, value };
}

export function validateMove(raw, item) {
  const errors = {};
  const type = raw.type;
  if (!['entrada', 'saida', 'ajuste'].includes(type)) errors.type = 'Escolha o tipo de movimento.';
  const qty = parseNumber(raw.qty);
  if (!Number.isFinite(qty) || qty < 0 || (type !== 'ajuste' && qty === 0)) errors.qty = type === 'ajuste' ? 'Informe a quantidade contada.' : 'Informe uma quantidade maior que zero.';
  if (type === 'saida' && Number.isFinite(qty) && qty > item.qty) errors.qty = `Você só tem ${item.qty} ${item.unit} em estoque.`;
  const paid = isBlank(raw.paid) ? 0 : parseMoney(raw.paid);
  if (!Number.isFinite(paid) || paid < 0) errors.paid = 'Valor pago inválido.';
  return { errors, value: { type, qty, paid: round2(paid || 0), registerCash: !!raw.registerCash, note: String(raw.note ?? '').trim() } };
}

/** Aplica o movimento e devolve nova quantidade + variação (delta). */
export function applyMove(item, { type, qty }) {
  const newQty = type === 'entrada' ? item.qty + qty : type === 'saida' ? item.qty - qty : qty;
  const q = Math.round(newQty * 1000) / 1000;
  return { qty: q, delta: Math.round((q - item.qty) * 1000) / 1000 };
}

/** Lista de compras: o que falta para chegar ao mínimo (com folga opcional). */
export function shoppingList(items, buffer = 0) {
  const rows = lowStock(items).map((i) => {
    const buy = Math.round((i.min - i.qty) * (1 + buffer) * 1000) / 1000;
    return { item: i, buy, cost: round2(buy * (i.unitCost || 0)) };
  });
  return { rows, total: round2(rows.reduce((s, r) => s + r.cost, 0)) };
}
