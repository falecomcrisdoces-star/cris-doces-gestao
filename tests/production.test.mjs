import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePlanText, matchRecipe, planSummary, mergeLines, validatePlan, buyQty, normalize } from '../js/domain/production.js';

const TEXT = 'nesse evento desejo fazer 1 bolo grande sabor chocolatudo, 1 bolo grande sabor de morango com ninho, 1 bolo grande sabor abacaxi com coco, 1 bolo slice de café com caramelo e mais 100 bombons de morango vermelho e 100 bombons tradicionais de morango.';
test('leitura do texto livre do usuário', () => {
  const r = parsePlanText(TEXT.replace(/^nesse evento desejo fazer /, ''));
  assert.deepEqual(r.map((x) => x.qty), [1, 1, 1, 1, 100, 100]);
  assert.match(r[1].name, /morango com ninho/); assert.match(r[3].name, /slice de café com caramelo/); assert.match(r[5].name, /tradicionais de morango/);
  assert.equal(parsePlanText('duas fatias de bolo e 3 tortas').length, 2); assert.equal(parsePlanText('')?.length, 0);
  assert.equal(parsePlanText('bolo de cenoura')[0].qty, 1); assert.equal(normalize('Café'), 'cafe');
});
const R = (id, name, extra = {}) => ({ id, name, yieldQty: 1, yieldUnit: 'un', price: 100, lines: [], ...extra });
const recipes = [R('a', 'Bolo grande chocolatudo'), R('b', 'Bolo grande morango com ninho'), R('c', 'Bolo grande abacaxi com coco'), R('d', 'Bolo slice café com caramelo'), R('e', 'Bombom de morango vermelho'), R('f', 'Bombom tradicional de morango'), R('g', 'Bombom de morango'), R('h', 'Fatia Chocolatudo')];
test('reconhece cada produto da lista do exemplo', () => {
  const m = parsePlanText(TEXT.replace(/^nesse evento desejo fazer /, '')).map((x) => matchRecipe(x.name, recipes).recipe?.id);
  assert.deepEqual(m, ['a', 'b', 'c', 'd', 'e', 'f']);
});
test('item sem receita fica sem correspondência, com sugestões', () => {
  const r = matchRecipe('torta de limão siciliano', recipes); assert.equal(r.recipe, null);
  assert.equal(matchRecipe('bolo de cenoura', recipes).recipe, null);
});
test('necessidades × estoque e projeção', () => {
  const items = [{ id: 'i1', name: 'Chocolate', unit: 'kg', qty: 1, unitCost: 40, kind: 'Ingrediente' }, { id: 'i2', name: 'Ovos', unit: 'un', qty: 0, unitCost: 1, kind: 'Ingrediente' }, { id: 'i3', name: 'Caixa', unit: 'un', qty: 10, unitCost: 2, kind: 'Embalagem' }];
  const rec = [{ id: 'r', name: 'Bombom', yieldQty: 20, yieldUnit: 'un', price: 5, lines: [{ itemId: 'i1', qty: 0.5 }, { itemId: 'i2', qty: 2 }, { itemId: 'i3', qty: 4 }] }];
  const s = planSummary({ lines: [{ recipeId: 'r', qty: 100 }] }, rec, items); // fator 5
  const by = Object.fromEntries(s.rows.map((r) => [r.item.name, r]));
  assert.equal(by.Chocolate.need, 2.5); assert.equal(by.Chocolate.missing, 1.5); assert.equal(by.Chocolate.buy, 1.5); assert.equal(by.Chocolate.cost, 60); assert.equal(by.Chocolate.status, 'falta');
  assert.equal(by.Ovos.status, 'sem-estoque'); assert.equal(by.Ovos.buy, 10); assert.equal(by.Caixa.need, 20); assert.equal(by.Caixa.missing, 10);
  assert.equal(s.totals.cost, 2.5 * 40 + 10 + 40); assert.equal(s.totals.revenue, 500); assert.equal(s.totals.profit, 500 - 150); assert.equal(s.totals.buyCost, 60 + 10 + 20); assert.equal(s.canProduce, false);
  const ok = planSummary({ lines: [{ recipeId: 'r', qty: 2 }] }, rec, items.map((i) => ({ ...i, qty: 99 }))); assert.equal(ok.canProduce, true); assert.equal(ok.totals.buyCost, 0);
});
test('arredondamento de compra e mescla de linhas', () => {
  assert.equal(buyQty('un', 2.1), 3); assert.equal(buyQty('kg', 2.1004), 2.1);
  assert.deepEqual(mergeLines([{ recipeId: 'a', qty: 1 }], [{ recipeId: 'a', qty: 2 }, { recipeId: 'b', qty: 1 }]), [{ recipeId: 'a', qty: 3 }, { recipeId: 'b', qty: 1 }]);
  assert.ok(validatePlan({ name: '', lines: [{ recipeId: 'zz', qty: '1' }] }, ['a']).errors.name); assert.ok(validatePlan({ name: 'x', lines: [{ recipeId: 'a', qty: '0' }] }, ['a']).errors.lines);
});
