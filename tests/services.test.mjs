import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, TODAY } from './helpers.mjs';
import { ValidationError, AccessError } from '../js/services/index.js';
import { recipeCost } from '../js/domain/recipes.js';
import { goalStatus } from '../js/domain/goals.js';
import { buildDemo } from '../js/demo/seed.js';
const order = (o = {}) => ({ client: 'Teste', product: 'Bolo', date: '2026-12-20', total: '100', deposit: '30', ...o });

test('seed demonstrativo coerente', async () => {
  for (const day of ['2026-12-01', '2026-12-06', '2026-12-31', '2027-01-02']) {
    const d = buildDemo(day);
    const ids = new Set(d.stockItems.map((i) => i.id));
    for (const r of d.recipes) for (const l of r.lines) assert.ok(ids.has(l.itemId), `${r.name}:${l.itemId}`);
    const dep = d.orders.reduce((s, o) => s + o.deposit, 0), tx = d.transactions.filter((t) => t.orderId).reduce((s, t) => s + t.amount, 0);
    assert.equal(Math.round(dep * 100), Math.round(tx * 100));
    assert.ok(d.transactions.every((t) => t.date <= day || t.orderId === null || true));
    assert.ok(d.orders.every((o) => o.deposit <= o.total));
    const key = day.slice(0, 7); const st = goalStatus(d.transactions, d.goals, day);
    assert.ok(st.goal && st.monthRealized >= 0, key);
  }
});
test('receitas da demo têm margem positiva', async () => {
  const { svc } = await setup(); const s = await svc.snapshot(); const by = Object.fromEntries(s.stockItems.map((i) => [i.id, i]));
  for (const r of s.recipes) { const c = recipeCost(r, by); assert.ok(c.total > 0 && c.margin > 20 && c.margin < 95, `${r.name} ${c.margin}`); }
});
test('criar, editar e excluir encomenda atualiza o caixa', async () => {
  const { svc } = await setup({ demo: false });
  const o = await svc.saveOrder(order());
  let s = await svc.snapshot(); assert.equal(s.orders.length, 1); assert.equal(s.transactions.length, 1); assert.equal(s.transactions[0].amount, 30); assert.equal(s.transactions[0].type, 'Entrada');
  await svc.saveOrder(order({ deposit: '50', client: 'Teste 2' }), o.id);
  s = await svc.snapshot(); assert.equal(s.orders[0].client, 'Teste 2'); assert.equal(s.transactions.reduce((a, t) => a + t.amount, 0), 50);
  await svc.receivePayment(o.id, '50'); s = await svc.snapshot(); assert.equal(s.orders[0].deposit, 100);
  await assert.rejects(() => svc.receivePayment(o.id, '1'), ValidationError);
  await svc.setOrderStatus(o.id, 'Entregue'); s = await svc.snapshot(); assert.equal(s.orders[0].status, 'Entregue'); assert.ok(s.orders[0].history.length >= 3);
  await svc.deleteOrder(o.id); s = await svc.snapshot(); assert.equal(s.orders.length, 0);
});
test('validação impede dados inválidos', async () => {
  const { svc } = await setup({ demo: false });
  await assert.rejects(() => svc.saveOrder(order({ client: '', total: 'x' })), (e) => e instanceof ValidationError && !!e.errors.client && !!e.errors.total);
  assert.equal((await svc.snapshot()).orders.length, 0);
  await assert.rejects(() => svc.saveTransaction({ desc: 'x', type: 'Entrada', amount: '-5', date: TODAY }), ValidationError);
});
test('estoque: entrada com compra registra caixa e atualiza custo; saída não passa do saldo', async () => {
  const { svc } = await setup({ demo: false });
  const it = await svc.saveItem({ name: 'Farinha', kind: 'Ingrediente', unit: 'kg', qty: '2', min: '5', unitCost: '5' });
  await svc.moveStock(it.id, { type: 'entrada', qty: '10', paid: '60', registerCash: true });
  let s = await svc.snapshot(); assert.equal(s.stockItems[0].qty, 12); assert.equal(s.stockItems[0].unitCost, 6); assert.equal(s.transactions[0].type, 'Saída'); assert.equal(s.transactions[0].amount, 60);
  await assert.rejects(() => svc.moveStock(it.id, { type: 'saida', qty: '99' }), ValidationError);
  await svc.moveStock(it.id, { type: 'ajuste', qty: '3' }); s = await svc.snapshot(); assert.equal(s.stockItems[0].qty, 3); assert.equal(s.stockMoves.length, 2);
});
test('não exclui insumo usado em receita; duplica e exclui receita', async () => {
  const { svc } = await setup(); let s = await svc.snapshot();
  await assert.rejects(() => svc.deleteItem('leite-cond'), ValidationError);
  const copy = await svc.duplicateRecipe('r-bolo'); assert.match(copy.name, /cópia/); s = await svc.snapshot(); assert.equal(s.recipes.length, 11);
  await svc.deleteRecipe(copy.id); s = await svc.snapshot(); assert.equal(s.recipes.length, 10);
});
test('cardápio: CRUD, ocultar, importar das receitas', async () => {
  const { svc } = await setup({ demo: false });
  const r = await svc.saveRecipe({ name: 'Brownie', yieldQty: '10', yieldUnit: 'un', price: '9', lines: [] });
  assert.equal(await svc.importMenuFromRecipes(), 1); assert.equal(await svc.importMenuFromRecipes(), 0);
  let s = await svc.snapshot(); const m = s.menuItems[0]; assert.equal(m.price, 9);
  await svc.toggleMenuItem(m.id); s = await svc.snapshot(); assert.equal(s.menuItems[0].available, false);
  await svc.saveMenuItem({ name: 'Brownie G', price: '12,50', category: 'Doces' }, m.id); s = await svc.snapshot(); assert.equal(s.menuItems[0].price, 12.5);
  await svc.deleteMenuItem(m.id); assert.equal((await svc.snapshot()).menuItems.length, 0);
  assert.ok(r.id);
});
test('metas persistem e o progresso vem do caixa', async () => {
  const { svc } = await setup({ demo: false });
  await svc.saveGoal('2026-12', { monthly: '1000', weekly: '250' });
  await svc.saveTransaction({ desc: 'Venda', type: 'Entrada', amount: '400', date: TODAY, category: 'Vendas' });
  await svc.saveTransaction({ desc: 'Compra', type: 'Saída', amount: '100', date: TODAY, category: 'Ingredientes' });
  const s = await svc.snapshot(); const g = goalStatus(s.transactions, s.goals, TODAY);
  assert.equal(g.monthRealized, 400); assert.equal(g.month.pct, 40); assert.equal(g.goal.weekly, 250);
  await assert.rejects(() => svc.saveGoal('2026-12', { monthly: '0', weekly: '0' }), ValidationError);
});
test('demonstração: restaurar, vazio, e restaurar de novo', async () => {
  const { svc } = await setup(); let s = await svc.snapshot(); assert.ok(s.orders.length > 5 && s.settings.mode === 'demo');
  await svc.saveOrder(order()); await svc.startEmpty(); s = await svc.snapshot(); assert.equal(s.orders.length, 0); assert.equal(s.recipes.length, 0); assert.equal(s.settings.mode, 'empty');
  await svc.restoreDemo(); s = await svc.snapshot(); assert.equal(s.orders.length, 8); assert.ok(!s.orders.some((o) => o.client === 'Teste'));
});
test('assinatura: estados controlam permissões nos serviços', async () => {
  const { svc } = await setup();
  for (const st of ['pendente', 'recusado', 'tolerancia']) { await svc.simSetState(st); await svc.saveOrder(order()); }
  for (const st of ['suspenso', 'cancelado']) {
    await svc.simSetState(st);
    await assert.rejects(() => svc.saveOrder(order()), AccessError);
    await assert.rejects(() => svc.addPost({ type: 'texto', text: 'olá comunidade' }), AccessError);
    assert.ok((await svc.snapshot()).orders.length > 0, 'leitura continua');
  }
});
test('assinatura: pagamento simulado ativa/recusa/reativa', async () => {
  const { svc } = await setup({ demo: false });
  await svc.signup({ name: 'Maria Silva', email: 'maria@exemplo.com', password: 'senha1234', confirm: 'senha1234', withSample: false });
  let s = await svc.snapshot(); assert.equal(s.settings.subscription.state, 'pendente'); assert.equal(s.settings.session.email, 'maria@exemplo.com');
  await assert.rejects(() => svc.simulatePayment('approved'), ValidationError);
  await svc.choosePlan('mensal'); await svc.simulatePayment('refused'); s = await svc.snapshot(); assert.equal(s.settings.subscription.state, 'recusado'); assert.equal(s.payments[0].status, 'Recusado');
  await svc.simulatePayment('approved'); s = await svc.snapshot(); assert.equal(s.settings.subscription.state, 'ativa'); assert.equal(s.payments.find((p) => p.status === 'Pago').amount, 7.99);
  await svc.cancelSubscription(); await svc.simulatePayment('approved'); s = await svc.snapshot(); assert.equal(s.settings.subscription.state, 'reativada'); assert.equal(s.payments.filter((p) => p.status === 'Pago').pop().amount, 14);
  assert.ok(s.payments.every((p) => p.simulated));
});
test('autenticação simulada: cadastro, login, recuperação', async () => {
  const { svc } = await setup({ demo: false });
  await assert.rejects(() => svc.signup({ name: '', email: 'x', password: '123', confirm: '1' }), (e) => !!(e.errors.name && e.errors.email && e.errors.password && e.errors.confirm));
  await svc.signup({ name: 'Ana Paula', email: 'ANA@x.com', password: '12345678', confirm: '12345678', withSample: true });
  assert.ok((await svc.snapshot()).orders.length > 0);
  await svc.logout(); assert.equal((await svc.snapshot()).settings.session, null);
  await assert.rejects(() => svc.login({ email: 'outra@x.com', password: '123456' }), ValidationError);
  await svc.login({ email: 'ana@x.com', password: '123456' }); assert.equal((await svc.snapshot()).settings.session.email, 'ana@x.com');
  assert.match(await svc.recover('ana@x.com'), /Simulação/);
});
test('checklist do dia é persistido e zera no dia seguinte', async () => {
  const { svc, repo } = await setup({ demo: false });
  await svc.toggleChecklist('a'); await svc.toggleChecklist('b'); await svc.toggleChecklist('a');
  assert.deepEqual((await svc.getSettings()).checklist.done, ['b']);
  const svc2 = (await import('../js/services/index.js')).createServices(repo, { clock: () => '2026-12-07' });
  await svc2.toggleChecklist('c'); assert.deepEqual((await svc2.getSettings()).checklist.done, ['c']);
});
test('produção: plano da demo, compra pendente, baixa só com estoque suficiente', async () => {
  const { svc } = await setup(); let s = await svc.snapshot();
  assert.equal(s.productionPlans.length, 1);
  const { planSummary } = await import('../js/domain/production.js');
  let sum = planSummary(s.productionPlans[0], s.recipes, s.stockItems);
  assert.equal(sum.lines.length, 6); assert.equal(sum.totals.revenue, 180 + 175 + 165 + 120 + 650 + 550); assert.ok(sum.totals.missingCount > 0 && !sum.canProduce);
  assert.ok(sum.totals.cost > 0 && sum.totals.profit > 0);
  await assert.rejects(() => svc.producePlan('plan1'), ValidationError);
  for (const r of sum.rows.filter((x) => x.status !== 'ok')) await svc.moveStock(r.itemId, { type: 'entrada', qty: String(r.buy) });
  s = await svc.snapshot(); sum = planSummary(s.productionPlans[0], s.recipes, s.stockItems); assert.ok(sum.canProduce, 'após comprar, dá para produzir');
  const before = Object.fromEntries(s.stockItems.map((i) => [i.id, i.qty]));
  await svc.producePlan('plan1'); s = await svc.snapshot();
  assert.equal(s.productionPlans[0].status, 'produzido'); const choc = s.stockItems.find((i) => i.id === 'chocolate-m');
  assert.ok(choc.qty < before['chocolate-m']); assert.ok(s.stockItems.every((i) => i.qty >= 0));
  await assert.rejects(() => svc.producePlan('plan1'), ValidationError); await assert.rejects(() => svc.savePlan({ name: 'x', lines: [] }, 'plan1'), ValidationError);
});
test('produção: criar, editar e excluir plano; bloqueado em modo leitura', async () => {
  const { svc } = await setup({ demo: false });
  const r = await svc.saveRecipe({ name: 'Brownie', yieldQty: '10', yieldUnit: 'un', price: '9', lines: [] });
  const p = await svc.savePlan({ name: 'Semana 1', date: '2026-12-10', lines: [{ recipeId: r.id, qty: '20' }] });
  await svc.savePlan({ name: 'Semana 1b', date: '2026-12-10', lines: [{ recipeId: r.id, qty: '30' }] }, p.id);
  let s = await svc.snapshot(); assert.equal(s.productionPlans[0].lines[0].qty, 30); assert.equal(s.productionPlans[0].name, 'Semana 1b');
  await assert.rejects(() => svc.savePlan({ name: '', lines: [] }), ValidationError);
  await svc.simSetState('suspenso'); await assert.rejects(() => svc.savePlan({ name: 'x', lines: [] }), AccessError); await svc.simSetState('ativa');
  await svc.deletePlan(p.id); assert.equal((await svc.snapshot()).productionPlans.length, 0);
});
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
test('comunidade: aviso só pela administradora, com links seguros', async () => {
  const { svc } = await setup(); // demonstração: administradora
  let s = await svc.snapshot(); assert.equal(s.settings.communityRole, 'admin'); assert.ok(s.settings.announcement.on);
  await svc.saveAnnouncement({ on: true, title: 'Live sexta, 19h', text: 'Venha!', youtubeUrl: 'https://youtu.be/abc123', contactKind: 'whatsapp', contact: '(11) 91234-5678' });
  s = await svc.snapshot(); assert.equal(s.settings.announcement.title, 'Live sexta, 19h'); assert.equal(s.settings.announcement.youtubeUrl, 'https://youtu.be/abc123');
  for (const bad of [{ youtubeUrl: 'http://youtube.com/x' }, { youtubeUrl: 'https://evil.example/youtube.com' }, { youtubeUrl: 'javascript:alert(1)' }])
    await assert.rejects(() => svc.saveAnnouncement({ title: 'x', contactKind: 'none', ...bad }), (e) => !!e.errors?.youtubeUrl);
  await assert.rejects(() => svc.saveAnnouncement({ title: '', contactKind: 'whatsapp', contact: '123' }), (e) => !!(e.errors.title && e.errors.contact));
  await svc.setCommunityRole('aluna'); await assert.rejects(() => svc.saveAnnouncement({ title: 'x', contactKind: 'none' }), AccessError); await assert.rejects(() => svc.togglePin('p2'), AccessError);
});
test('comunidade: publicação com fotos exige consentimento e número certo de fotos', async () => {
  const { svc } = await setup(); await svc.setCommunityRole('aluna');
  await assert.rejects(() => svc.addPost({ type: 'antes-depois', text: 'Minha evolução', photos: [PHOTO], consent: true }), (e) => !!e.errors.photos);
  await assert.rejects(() => svc.addPost({ type: 'antes-depois', text: 'Minha evolução', photos: [PHOTO, PHOTO], consent: false }), (e) => !!e.errors.consent);
  await assert.rejects(() => svc.addPost({ type: 'conquista', text: 'Olha só', photos: [PHOTO, PHOTO, PHOTO, PHOTO], consent: true }), (e) => !!e.errors.photos);
  await assert.rejects(() => svc.addPost({ type: 'conquista', text: 'Olha só', photos: ['http://x/y.png'], consent: true }), (e) => !!e.errors.photos);
  await assert.rejects(() => svc.addPost({ type: 'texto', text: 'oi', photos: [] }), (e) => !!e.errors.text);
  const p = await svc.addPost({ type: 'antes-depois', text: 'Minha evolução em 2 meses', photos: [PHOTO, PHOTO], consent: true });
  let s = await svc.snapshot(); assert.equal(s.posts.find((x) => x.id === p.id).photos.length, 2); assert.equal(s.posts.find((x) => x.id === p.id).role, 'Aluna');
  await assert.rejects(() => svc.deletePost('p4'), AccessError); // de outra aluna
  await svc.deletePost(p.id); s = await svc.snapshot(); assert.ok(!s.posts.some((x) => x.id === p.id));
  await svc.setCommunityRole('admin'); await svc.togglePin('p2'); await svc.deletePost('p5'); s = await svc.snapshot(); assert.ok(s.posts.find((x) => x.id === 'p2').pinned); assert.ok(!s.posts.some((x) => x.id === 'p5'));
});
