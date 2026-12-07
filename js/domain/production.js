import { round2, parseNumber } from './format.js';
import { recipeCost } from './recipes.js';
import { isIso } from './dates.js';

// ---------- Leitura do texto livre ("1 bolo grande de chocolate, 100 bombons…") ----------
export const normalize = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const NUM_WORDS = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, meia: 0.5, meio: 0.5 };
const STOP = new Set(['de', 'do', 'da', 'dos', 'das', 'sabor', 'e', 'o', 'a', 'os', 'as', 'um', 'uma', 'para', 'pra', 'mais', 'com_']);
const stem = (w) => (w.length <= 3 ? w : w.replace(/oes$/, 'ao').replace(/ais$/, 'al').replace(/ns$/, 'm').replace(/eis$/, 'el').replace(/s$/, ''));
export const tokens = (s) => normalize(s).split(' ').filter((w) => w && !STOP.has(w)).map(stem);

/** Divide o texto em itens e extrai a quantidade de cada um. */
export function parsePlanText(text) {
  const t = String(text ?? '').replace(/\s+e\s+mais\s+/gi, ',').replace(/\s+mais\s+/gi, ',').replace(/\s+e\s+(?=(\d|um\b|uma\b|dois\b|duas\b|tr[eê]s\b|quatro\b|cinco\b|seis\b|meia\b|meio\b))/gi, ',');
  return t.split(/[,;\n+]|\.\s/).map((c) => c.trim().replace(/^(e|mais|tambem|também)\s+/i, '').replace(/\.$/, '').trim()).filter(Boolean).map((chunk) => {
    let qty = 1, rest = chunk; const m = chunk.match(/^(\d+(?:[.,]\d+)?)\s*(x|un\.?|unidades?|und)?\s*(.*)$/i);
    if (m) { qty = parseNumber(m[1]); rest = m[3]; }
    else { const w = normalize(chunk).split(' ')[0]; if (w in NUM_WORDS) { qty = NUM_WORDS[w]; rest = chunk.replace(/^\S+\s*/, ''); } }
    rest = rest.replace(/^(de|do|da)\s+/i, '').trim();
    return { text: chunk, name: rest || chunk, qty: Number.isFinite(qty) && qty > 0 ? qty : 1 };
  }).filter((r) => tokens(r.name).length > 0);
}

/** Procura a receita mais parecida. Retorna {recipe, score, candidates}. */
export function matchRecipe(name, recipes) {
  const q = new Set(tokens(name)); if (!q.size) return { recipe: null, score: 0, candidates: [] };
  const scored = recipes.map((r) => { const t = new Set(tokens(r.name)); const inter = [...q].filter((x) => t.has(x)).length; const uni = new Set([...q, ...t]).size; return { recipe: r, score: uni ? inter / uni : 0, inter }; }).filter((x) => x.inter > 0).sort((a, b) => b.score - a.score);
  const best = scored[0]; const tie = best && scored[1] && Math.abs(best.score - scored[1].score) < 0.01 && best.score < 1;
  return { recipe: best && best.score >= 0.6 && !tie ? best.recipe : null, score: best?.score || 0, candidates: scored.slice(0, 3).map((x) => x.recipe) };
}

// ---------- Cálculos ----------
const COUNTABLE = new Set(['un', 'pacote', 'caixa', 'dúzia', 'bandeja']);
export const buyQty = (unit, missing) => (COUNTABLE.has(unit) ? Math.ceil(missing - 1e-9) : Math.round(missing * 1000) / 1000);

export function validatePlan(raw, recipeIds = []) {
  const errors = {};
  const name = String(raw.name ?? '').trim(); if (!name) errors.name = 'Dê um nome ao plano (ex.: Semana de 8 a 14).';
  const date = raw.date || ''; if (date && !isIso(date)) errors.date = 'Data inválida.';
  const lines = [];
  for (const l of raw.lines || []) {
    const qty = parseNumber(l.qty);
    if (!recipeIds.includes(l.recipeId)) { errors.lines = 'Há um produto que não existe mais no catálogo.'; continue; }
    if (!Number.isFinite(qty) || qty <= 0) { errors.lines = 'Toda quantidade precisa ser maior que zero.'; continue; }
    lines.push({ recipeId: l.recipeId, qty });
  }
  return { errors, value: { name, date, note: String(raw.note ?? '').trim(), lines } };
}
export function mergeLines(lines, adds) {
  const m = new Map(lines.map((l) => [l.recipeId, { ...l }]));
  for (const a of adds) m.has(a.recipeId) ? (m.get(a.recipeId).qty = round2(m.get(a.recipeId).qty + a.qty)) : m.set(a.recipeId, { ...a });
  return [...m.values()];
}

/** Soma os ingredientes de todas as linhas e compara com o estoque. */
export function planSummary(plan, recipes, stockItems) {
  const byRecipe = Object.fromEntries(recipes.map((r) => [r.id, r])); const byItem = Object.fromEntries(stockItems.map((i) => [i.id, i]));
  const need = new Map(); const lines = []; let totalCost = 0, revenue = 0;
  for (const l of plan.lines || []) {
    const r = byRecipe[l.recipeId]; if (!r) { lines.push({ ...l, recipe: null }); continue; }
    const f = l.qty / (r.yieldQty || 1); const c = recipeCost(r, byItem);
    const cost = round2(c.total * f); const rev = round2((r.price || 0) * l.qty); totalCost += cost; revenue += rev;
    lines.push({ ...l, recipe: r, cost, revenue: rev, profit: round2(rev - cost), noPrice: !(r.price > 0), noIngredients: !r.lines?.length });
    for (const rl of r.lines || []) need.set(rl.itemId, (need.get(rl.itemId) || 0) + rl.qty * f);
  }
  const rows = [...need.entries()].map(([id, n]) => {
    const item = byItem[id]; const needQ = Math.round(n * 1000) / 1000;
    if (!item) return { itemId: id, item: null, need: needQ, have: 0, missing: needQ, buy: needQ, cost: 0, status: 'removido' };
    const missing = Math.max(0, Math.round((needQ - item.qty) * 1000) / 1000); const buy = missing > 0 ? buyQty(item.unit, missing) : 0;
    return { itemId: id, item, need: needQ, have: item.qty, missing, buy, cost: round2(buy * item.unitCost), status: missing <= 0 ? 'ok' : item.qty <= 0 ? 'sem-estoque' : 'falta' };
  }).sort((a, b) => (a.status === 'ok') - (b.status === 'ok') || (a.item?.name || '').localeCompare(b.item?.name || ''));
  const buyCost = round2(rows.reduce((s, r) => s + r.cost, 0)); totalCost = round2(totalCost); revenue = round2(revenue);
  return { lines, rows, totals: { cost: totalCost, buyCost, revenue, profit: round2(revenue - totalCost), marginPct: revenue > 0 ? ((revenue - totalCost) / revenue) * 100 : 0, missingCount: rows.filter((r) => r.status !== 'ok').length }, canProduce: rows.length > 0 && rows.every((r) => r.status === 'ok') };
}
/** Quantidade a descontar do estoque ao produzir (itens contáveis arredondados para cima). */
export const consumeQty = (unit, n) => (COUNTABLE.has(unit) ? Math.ceil(n - 1e-9) : n);
