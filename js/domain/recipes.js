import { parseNumber, parseMoney, round2, isBlank } from './format.js';

export const CATEGORIES = ['Bolos', 'Fatias', 'Bombons', 'Doces finos', 'Tortas', 'Salgados', 'Kits e festas', 'Outros'];

/** Custo da receita a partir das linhas (itemId + quantidade) e dos custos do estoque. */
export function recipeCost(recipe, itemsById) {
  let ingredients = 0, packaging = 0;
  const lines = (recipe.lines || []).map((l) => {
    const item = itemsById[l.itemId];
    const cost = round2((item?.unitCost || 0) * l.qty);
    if (item?.kind === 'Embalagem') packaging += cost; else ingredients += cost;
    return { ...l, item, cost, missing: !item };
  });
  const total = round2(ingredients + packaging);
  const y = recipe.yieldQty > 0 ? recipe.yieldQty : 1;
  const perUnit = round2(total / y);
  const price = recipe.price || 0;
  return { lines, ingredients: round2(ingredients), packaging: round2(packaging), total, perUnit, margin: price > 0 ? ((price - perUnit) / price) * 100 : 0, profitPerUnit: round2(price - perUnit) };
}

export function validateRecipe(raw, itemIds = []) {
  const errors = {};
  const name = String(raw.name ?? '').trim();
  if (!name) errors.name = 'Dê um nome ao produto.';
  const yieldQty = parseNumber(raw.yieldQty);
  if (!Number.isFinite(yieldQty) || yieldQty <= 0) errors.yieldQty = 'Informe o rendimento (ex.: 12).';
  const yieldUnit = String(raw.yieldUnit ?? '').trim() || 'un';
  const price = isBlank(raw.price) ? 0 : parseMoney(raw.price);
  if (!Number.isFinite(price) || price < 0) errors.price = 'Preço inválido (ex.: 145,00).';
  const lines = [];
  for (const l of raw.lines || []) {
    if (isBlank(l.itemId) && isBlank(l.qty)) continue;
    const qty = parseNumber(l.qty);
    if (!itemIds.includes(l.itemId)) errors.lines = 'Há ingrediente não escolhido ou que não existe mais no estoque.';
    else if (!Number.isFinite(qty) || qty <= 0) errors.lines = 'Cada ingrediente precisa de uma quantidade maior que zero.';
    else lines.push({ itemId: l.itemId, qty });
  }
  return {
    errors,
    value: { name, category: raw.category || 'Outros', description: String(raw.description ?? '').trim(), yieldQty, yieldUnit, price: round2(price), lines, notes: String(raw.notes ?? '').trim() },
  };
}
export const duplicateRecipe = (r) => { const { id, ...rest } = r; return { ...rest, name: `${r.name} (cópia)`, demo: false }; };
