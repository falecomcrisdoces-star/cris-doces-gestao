import test from 'node:test';
import assert from 'node:assert/strict';
import { money, parseMoney, parseNumber } from '../js/domain/format.js';
import { formatBR, addDays, weekRange, monthRange, addMonths, isIso } from '../js/domain/dates.js';
import { validateOrder, balance, filterOrders, receivable } from '../js/domain/orders.js';
import { calcPricing, validatePricing, simulate } from '../js/domain/pricing.js';
import { recipeCost, validateRecipe } from '../js/domain/recipes.js';
import { applyMove, shoppingList, validateMove } from '../js/domain/stock.js';
import { summarize, overview } from '../js/domain/finance.js';
import { progress, validateGoal } from '../js/domain/goals.js';
import { annualPrice, annualPerMonth, chargeFor, can, SUB_STATES } from '../js/domain/billing.js';
const norm = (s) => s.replace(/ /g, ' ');

test('moeda brasileira', () => { assert.equal(norm(money(1234.5)), 'R$ 1.234,50'); assert.equal(norm(money(0)), 'R$ 0,00'); assert.equal(norm(money(NaN)), 'R$ 0,00'); });
test('leitura de números', () => {
  assert.equal(parseMoney('1.234,56'), 1234.56); assert.equal(parseMoney('R$ 185'), 185); assert.equal(parseMoney('12,5'), 12.5);
  assert.equal(parseMoney('1.250'), 1250); assert.equal(parseNumber('0.125'), 0.125); assert.ok(Number.isNaN(parseMoney('abc'))); assert.ok(Number.isNaN(parseMoney('')));
});
test('datas no padrão BR', () => { assert.equal(formatBR('2026-12-06'), '06/12/2026'); assert.equal(addDays('2026-12-31', 1), '2027-01-01'); assert.equal(addMonths('2026-12', 1), '2027-01'); assert.equal(monthRange('2026-02').to, '2026-02-28'); assert.ok(!isIso('2026-02-30')); assert.deepEqual(weekRange('2026-12-06'), { from: '2026-11-30', to: '2026-12-06' }); });
test('encomenda: validações e saldo', () => {
  const ok = validateOrder({ client: 'Ana', product: 'Bolo', date: '2026-12-10', total: '185,00', deposit: '90' });
  assert.deepEqual(ok.errors, {}); assert.equal(balance(ok.value), 95);
  const bad = validateOrder({ client: '', product: '', date: '', total: '-1', deposit: '5', quantity: '0' });
  for (const k of ['client', 'product', 'date', 'total', 'quantity']) assert.ok(bad.errors[k], k);
  assert.ok(validateOrder({ client: 'a', product: 'b', date: '2026-12-10', total: '100', deposit: '150' }).errors.deposit);
  assert.ok(validateOrder({ client: 'a', product: 'b', date: '2026-12-10', total: '100', phone: '123' }).errors.phone);
});
test('filtros e a receber', () => {
  const os = [{ client: 'Ana', product: 'Bolo', status: 'Confirmado', date: '2026-12-10', total: 100, deposit: 40 }, { client: 'Bia', product: 'Doces', status: 'Entregue', date: '2026-12-01', total: 50, deposit: 50 }, { client: 'Cris', product: 'Torta', status: 'Cancelado', date: '2026-12-02', total: 80, deposit: 0 }];
  assert.equal(filterOrders(os, { q: 'ana' }).length, 1); assert.equal(filterOrders(os, { status: 'Entregue' }).length, 1); assert.equal(filterOrders(os, { from: '2026-12-05' }).length, 1);
  assert.equal(receivable(os), 60);
});
test('precificação: fórmula e validações', () => {
  const { value } = validatePricing({ recipeUnit: '8,50', packaging: '0', variable: '0', fees: '8', margin: '30', current: '18' });
  const r = calcPricing(value);
  assert.equal(r.suggested, 13.71); assert.equal(r.atCurrent.profit, 8.06); assert.ok(Math.abs(r.atCurrent.marginPct - 44.78) < 0.1);
  assert.ok(Math.abs(r.suggestedDetail.marginPct - 30) < 0.8, 'margem do preço sugerido ≈ alvo');
  assert.ok(validatePricing({ recipeUnit: '5', fees: '60', margin: '40' }).errors.margin);
  assert.ok(validatePricing({ recipeUnit: 'x' }).errors.recipeUnit);
  const sim = simulate(value); assert.equal(sim.length, 5); assert.ok(sim[4].price > sim[0].price);
});
test('custo da receita', () => {
  const items = { a: { unitCost: 10, kind: 'Ingrediente' }, b: { unitCost: 2, kind: 'Embalagem' } };
  const c = recipeCost({ lines: [{ itemId: 'a', qty: 0.5 }, { itemId: 'b', qty: 3 }], yieldQty: 10, price: 5 }, items);
  assert.equal(c.ingredients, 5); assert.equal(c.packaging, 6); assert.equal(c.total, 11); assert.equal(c.perUnit, 1.1); assert.ok(Math.abs(c.margin - 78) < 1e-9);
  assert.ok(validateRecipe({ name: 'x', yieldQty: '0' }, []).errors.yieldQty);
  assert.ok(validateRecipe({ name: 'x', yieldQty: '2', lines: [{ itemId: 'zz', qty: '1' }] }, ['a']).errors.lines);
});
test('estoque: movimentos', () => {
  const it = { qty: 5, min: 8, unit: 'un', unitCost: 2 };
  assert.deepEqual(applyMove(it, { type: 'entrada', qty: 3 }), { qty: 8, delta: 3 });
  assert.deepEqual(applyMove(it, { type: 'saida', qty: 2 }), { qty: 3, delta: -2 });
  assert.deepEqual(applyMove(it, { type: 'ajuste', qty: 9 }), { qty: 9, delta: 4 });
  assert.ok(validateMove({ type: 'saida', qty: '9' }, it).errors.qty);
  assert.equal(shoppingList([it, { qty: 9, min: 8, unitCost: 1 }]).total, 6);
});
test('financeiro separa caixa, faturamento e lucro estimado', () => {
  const tx = [{ date: '2026-12-02', type: 'Entrada', amount: 500, category: 'Vendas' }, { date: '2026-12-03', type: 'Saída', amount: 200, category: 'Ingredientes' }, { date: '2026-11-30', type: 'Entrada', amount: 99, category: 'Vendas' }];
  const orders = [{ date: '2026-12-10', total: 300, status: 'Confirmado' }, { date: '2026-12-11', total: 999, status: 'Cancelado' }];
  const r = { from: '2026-12-01', to: '2026-12-31' };
  assert.deepEqual(summarize(tx, r), { entradas: 500, saidas: 200, saldo: 300, count: 2 });
  const o = overview(tx, orders, r); assert.equal(o.faturamentoEncomendas, 300); assert.equal(o.vendasAvulsas, 500); assert.equal(o.custos, 200); assert.equal(o.lucroEstimado, 300);
});
test('metas', () => { const p = progress(5440, 8000); assert.equal(p.pct, 68); assert.equal(p.remaining, 2560); assert.equal(progress(9000, 8000).bar, 100); assert.ok(validateGoal({ monthly: '0', weekly: '10' }).errors.monthly); assert.ok(validateGoal({ monthly: '100', weekly: '500' }).errors.weekly); });
test('planos e permissões', () => {
  assert.equal(annualPrice(), 134.4); assert.equal(annualPerMonth(), 11.2); assert.equal(chargeFor('mensal', 0), 7.99); assert.equal(chargeFor('mensal', 1), 14); assert.equal(chargeFor('anual', 0), 134.4);
  for (const s of ['ativa', 'reativada', 'pendente', 'recusado', 'tolerancia']) assert.ok(can(s, 'write'), s);
  for (const s of ['suspenso', 'cancelado']) { assert.ok(!can(s, 'write')); assert.ok(can(s, 'read')); assert.ok(!can(s, 'community')); }
  assert.equal(Object.keys(SUB_STATES).length, 7);
});
