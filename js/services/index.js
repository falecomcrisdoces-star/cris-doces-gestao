// Camada de serviços: regras de negócio + persistência via repositório. A interface só conversa com esta camada.
import { iso, addMonths } from '../domain/dates.js';
import { round2, parseNumber } from '../domain/format.js';
import { validateOrder, balance, STATUSES } from '../domain/orders.js';
import { validateRecipe, duplicateRecipe } from '../domain/recipes.js';
import { validateItem, validateMove, applyMove } from '../domain/stock.js';
import { validateTransaction } from '../domain/finance.js';
import { validateGoal } from '../domain/goals.js';
import { can, isKnownState, READONLY_MESSAGE, validateSignup, chargeFor, SUB_STATES } from '../domain/billing.js';
import { validatePlan, planSummary, consumeQty } from '../domain/production.js';
import { validateAnnouncement, validatePost } from '../domain/community.js';
import { buildDemo, buildEmpty, defaultSettings, DEMO_EMAIL } from '../demo/seed.js';

export class ValidationError extends Error { constructor(errors, message = 'Confira os campos destacados.') { super(message); this.name = 'ValidationError'; this.errors = errors; } }
export class AccessError extends Error { constructor(message = READONLY_MESSAGE) { super(message); this.name = 'AccessError'; } }
const fail = (errors) => { if (Object.keys(errors).length) throw new ValidationError(errors); };

export function createServices(repo, { clock = () => iso(new Date()) } = {}) {
  const today = () => clock();
  const getSettings = async () => (await repo.get('settings', 'main')) || defaultSettings();
  const saveSettings = (s) => repo.put('settings', { ...s, id: 'main' });
  async function guard() { const s = await getSettings(); if (!can(s.subscription.state, 'write')) throw new AccessError(); return s; }
  const addTx = (t) => repo.put('transactions', t);

  return {
    today, getSettings,
    async snapshot() {
      const names = ['orders', 'recipes', 'stockItems', 'stockMoves', 'menuItems', 'transactions', 'goals', 'posts', 'payments', 'productionPlans'];
      const out = {}; for (const n of names) out[n] = await repo.list(n);
      out.settings = await getSettings(); out.today = today();
      return out;
    },
    async init() { const s = await repo.get('settings', 'main'); if (!s) await saveSettings(defaultSettings()); },

    // ---------- Encomendas ----------
    async saveOrder(raw, id = null) {
      await guard();
      const { errors, value } = validateOrder(raw); fail(errors);
      const existing = id ? await repo.get('orders', id) : null;
      if (id && !existing) throw new Error('Encomenda não encontrada.');
      const history = existing?.history ? [...existing.history] : [];
      if (!existing) history.push({ at: today(), text: 'Encomenda criada' });
      else if (existing.status !== value.status) history.push({ at: today(), text: `Situação: ${existing.status} → ${value.status}` });
      else history.push({ at: today(), text: 'Encomenda editada' });
      const saved = await repo.put('orders', { ...(existing || { createdAt: today() }), ...value, id: existing?.id, history });
      const diff = round2(value.deposit - (existing?.deposit || 0));
      if (diff !== 0) await addTx({ date: today(), desc: `${diff > 0 ? 'Sinal/recebimento' : 'Ajuste de sinal'} · ${value.client}`, type: diff > 0 ? 'Entrada' : 'Saída', amount: Math.abs(diff), category: diff > 0 ? 'Encomendas' : 'Outras saídas', orderId: saved.id });
      return saved;
    },
    async setOrderStatus(id, status) {
      await guard();
      if (!STATUSES.includes(status)) throw new ValidationError({ status: 'Situação inválida.' });
      const o = await repo.get('orders', id); if (!o) throw new Error('Encomenda não encontrada.');
      if (o.status === status) return o;
      return repo.put('orders', { ...o, status, history: [...(o.history || []), { at: today(), text: `Situação: ${o.status} → ${status}` }] });
    },
    async receivePayment(id, rawAmount) {
      await guard();
      const o = await repo.get('orders', id); if (!o) throw new Error('Encomenda não encontrada.');
      const amount = parseNumber(rawAmount ?? balance(o));
      if (!Number.isFinite(amount) || amount <= 0) throw new ValidationError({ amount: 'Informe um valor maior que zero.' });
      if (amount > balance(o) + 1e-9) throw new ValidationError({ amount: 'O valor é maior que o saldo pendente.' });
      const saved = await repo.put('orders', { ...o, deposit: round2(o.deposit + amount), history: [...(o.history || []), { at: today(), text: `Recebimento registrado: R$ ${amount.toFixed(2).replace('.', ',')}` }] });
      await addTx({ date: today(), desc: `Recebimento · ${o.client}`, type: 'Entrada', amount: round2(amount), category: 'Encomendas', orderId: id });
      return saved;
    },
    async deleteOrder(id) { await guard(); await repo.remove('orders', id); }, // lançamentos do caixa são mantidos

    // ---------- Receitas / produtos ----------
    async saveRecipe(raw, id = null) {
      await guard();
      const items = await repo.list('stockItems');
      const { errors, value } = validateRecipe(raw, items.map((i) => i.id)); fail(errors);
      const existing = id ? await repo.get('recipes', id) : null;
      return repo.put('recipes', { ...(existing || {}), ...value, id: existing?.id });
    },
    async duplicateRecipe(id) { await guard(); const r = await repo.get('recipes', id); if (!r) throw new Error('Receita não encontrada.'); return repo.put('recipes', duplicateRecipe(r)); },
    async deleteRecipe(id) { await guard(); await repo.remove('recipes', id); },

    // ---------- Estoque ----------
    async saveItem(raw, id = null) {
      await guard();
      const existing = id ? await repo.get('stockItems', id) : null;
      const { errors, value } = validateItem(raw, { isNew: !existing }); fail(errors);
      return repo.put('stockItems', { ...(existing || {}), ...value, id: existing?.id });
    },
    async deleteItem(id) {
      await guard();
      const used = (await repo.list('recipes')).filter((r) => r.lines.some((l) => l.itemId === id));
      if (used.length) throw new ValidationError({}, `Este item é usado em: ${used.map((r) => r.name).join(', ')}. Remova-o das receitas antes de excluir.`);
      await repo.remove('stockItems', id);
    },
    async moveStock(itemId, raw) {
      await guard();
      const item = await repo.get('stockItems', itemId); if (!item) throw new Error('Item não encontrado.');
      const { errors, value } = validateMove(raw, item); fail(errors);
      const { qty, delta } = applyMove(item, value);
      let unitCost = item.unitCost;
      if (value.type === 'entrada' && value.paid > 0) unitCost = round2(value.paid / value.qty); // último custo pago
      await repo.put('stockItems', { ...item, qty, unitCost });
      await repo.put('stockMoves', { itemId, type: value.type, qty: delta, date: today(), note: value.note, paid: value.paid });
      if (value.type === 'entrada' && value.paid > 0 && value.registerCash)
        await addTx({ date: today(), desc: `Compra · ${item.name}`, type: 'Saída', amount: value.paid, category: item.kind === 'Embalagem' ? 'Embalagens' : 'Ingredientes' });
      return qty;
    },

    // ---------- Cardápio ----------
    async saveMenuItem(raw, id = null) {
      await guard();
      const errors = {};
      const name = String(raw.name ?? '').trim(); if (!name) errors.name = 'Informe o nome.';
      const price = parseNumber(raw.price); if (!Number.isFinite(price) || price < 0) errors.price = 'Preço inválido (ex.: 145,00).';
      const photo = raw.photo || null; if (photo && photo.length > 900000) errors.photo = 'Imagem muito grande. Use uma foto menor.';
      fail(errors);
      const existing = id ? await repo.get('menuItems', id) : null;
      return repo.put('menuItems', { ...(existing || { recipeId: null }), name, category: String(raw.category || 'Outros').trim() || 'Outros', description: String(raw.description ?? '').trim(), price: round2(price), available: raw.available !== false && raw.available !== 'false', photo, id: existing?.id });
    },
    async toggleMenuItem(id) { await guard(); const m = await repo.get('menuItems', id); if (m) await repo.put('menuItems', { ...m, available: !m.available }); },
    async deleteMenuItem(id) { await guard(); await repo.remove('menuItems', id); },
    async importMenuFromRecipes() {
      await guard();
      const [recipes, menu] = await Promise.all([repo.list('recipes'), repo.list('menuItems')]);
      const have = new Set(menu.map((m) => m.recipeId).filter(Boolean)); let n = 0;
      for (const r of recipes) if (!have.has(r.id)) { await repo.put('menuItems', { name: r.name, category: r.category, description: r.description, price: r.price, available: true, recipeId: r.id, photo: null }); n++; }
      return n;
    },

    // ---------- Financeiro ----------
    async saveTransaction(raw, id = null) {
      await guard();
      const { errors, value } = validateTransaction(raw); fail(errors);
      const existing = id ? await repo.get('transactions', id) : null;
      return repo.put('transactions', { ...(existing || {}), ...value, id: existing?.id });
    },
    async deleteTransaction(id) { await guard(); await repo.remove('transactions', id); },

    // ---------- Produção ----------
    async savePlan(raw, id = null) {
      await guard();
      const recipes = await repo.list('recipes'); const { errors, value } = validatePlan(raw, recipes.map((r) => r.id)); fail(errors);
      const existing = id ? await repo.get('productionPlans', id) : null;
      if (existing?.status === 'produzido') throw new ValidationError({}, 'Este plano já foi produzido. Crie um novo plano para a próxima produção.');
      return repo.put('productionPlans', { status: 'planejado', producedAt: null, ...(existing || {}), ...value, id: existing?.id });
    },
    async deletePlan(id) { await guard(); await repo.remove('productionPlans', id); },
    /** Dá baixa dos ingredientes no estoque. Só executa se houver estoque suficiente para tudo. */
    async producePlan(id) {
      await guard();
      const plan = await repo.get('productionPlans', id); if (!plan) throw new Error('Plano não encontrado.');
      if (plan.status === 'produzido') throw new ValidationError({}, 'Este plano já foi produzido.');
      const [recipes, items] = await Promise.all([repo.list('recipes'), repo.list('stockItems')]);
      const sum = planSummary(plan, recipes, items);
      if (!plan.lines.length) throw new ValidationError({}, 'Adicione produtos ao plano antes de produzir.');
      if (!sum.canProduce) throw new ValidationError({}, `Ainda faltam ${sum.totals.missingCount} item(ns) no estoque. Faça as compras e dê entrada antes de iniciar a produção.`);
      for (const r of sum.rows) {
        const used = consumeQty(r.item.unit, r.need); const { qty, delta } = applyMove(r.item, { type: 'saida', qty: used });
        await repo.put('stockItems', { ...r.item, qty }); await repo.put('stockMoves', { itemId: r.item.id, type: 'saida', qty: delta, date: today(), note: `Produção: ${plan.name}`, paid: 0 });
      }
      return repo.put('productionPlans', { ...plan, status: 'produzido', producedAt: today() });
    },

    // ---------- Metas ----------
    async saveGoal(month, raw) {
      await guard();
      const { errors, value } = validateGoal(raw); fail(errors);
      return repo.put('goals', { id: `g-${month}`, month, ...value });
    },

    // ---------- Comunidade (demonstrativa) ----------
    async addPost(raw) {
      const s = await getSettings(); if (!can(s.subscription.state, 'community')) throw new AccessError('A comunidade está disponível apenas com assinatura ativa.');
      const { errors, value } = validatePost(typeof raw === 'string' ? { type: 'texto', text: raw } : raw); fail(errors);
      return repo.put('posts', { ...value, author: s.ownerName, role: s.communityRole === 'admin' ? 'Administradora' : 'Aluna', createdAt: today(), likes: 0, liked: false, pinned: false, comments: [], demo: false, mine: true });
    },
    async deletePost(id) {
      const s = await getSettings(); const p = await repo.get('posts', id); if (!p) return;
      if (!can(s.subscription.state, 'community')) throw new AccessError('A comunidade está disponível apenas com assinatura ativa.');
      if (s.communityRole !== 'admin' && !p.mine) throw new AccessError('Você só pode excluir as suas próprias publicações.');
      await repo.remove('posts', id);
    },
    async togglePin(id) {
      const s = await getSettings(); if (s.communityRole !== 'admin') throw new AccessError('Somente a administradora pode fixar publicações.');
      const p = await repo.get('posts', id); if (p) await repo.put('posts', { ...p, pinned: !p.pinned });
    },
    async saveAnnouncement(raw) {
      const s = await getSettings(); if (s.communityRole !== 'admin') throw new AccessError('Somente a administradora pode editar o aviso.');
      await guard(); const { errors, value } = validateAnnouncement(raw); fail(errors);
      return saveSettings({ ...s, announcement: { ...value, updatedAt: today() } });
    },
    async setCommunityRole(role) { if (!['admin', 'aluna'].includes(role)) throw new Error('Papel inválido'); const s = await getSettings(); return saveSettings({ ...s, communityRole: role }); },
    async addComment(postId, text) {
      const s = await getSettings(); if (!can(s.subscription.state, 'community')) throw new AccessError('A comunidade está disponível apenas com assinatura ativa.');
      const t = String(text ?? '').trim(); if (!t) throw new ValidationError({ text: 'Escreva um comentário.' });
      const p = await repo.get('posts', postId); if (!p) throw new Error('Publicação não encontrada.');
      return repo.put('posts', { ...p, comments: [...p.comments, { author: s.ownerName, text: t.slice(0, 400), createdAt: today() }] });
    },
    async toggleLike(postId) { const p = await repo.get('posts', postId); if (p) await repo.put('posts', { ...p, liked: !p.liked, likes: Math.max(0, p.likes + (p.liked ? -1 : 1)) }); },

    // ---------- Configurações / checklist ----------
    async updateSettings(patch) {
      const s = await getSettings();
      const errors = {};
      if ('businessName' in patch && !String(patch.businessName).trim()) errors.businessName = 'Informe o nome da confeitaria.';
      fail(errors);
      return saveSettings({ ...s, ...patch });
    },
    async toggleChecklist(key) {
      const s = await getSettings(); const t = today();
      const done = s.checklist.date === t ? new Set(s.checklist.done) : new Set();
      done.has(key) ? done.delete(key) : done.add(key);
      return saveSettings({ ...s, checklist: { date: t, done: [...done] } });
    },

    // ---------- Demonstração ----------
    async restoreDemo() { const keep = await getSettings(); const d = buildDemo(today()); d.settings[0].session = keep.session || { name: d.settings[0].account.name, email: DEMO_EMAIL }; await repo.replaceAll(d); },
    async startEmpty() {
      const keep = await getSettings(); const d = buildEmpty();
      d.settings = [defaultSettings({ mode: 'empty', session: keep.session, account: keep.account, ownerName: keep.account?.name?.split(' ')[0] || 'Confeiteira', businessName: keep.mode === 'demo' ? 'Minha Confeitaria' : keep.businessName, communityRole: keep.communityRole })];
      await repo.replaceAll(d);
    },

    // ---------- Autenticação SIMULADA (não é segurança real) ----------
    async enterDemo() { await this.restoreDemo(); },
    async signup(raw) {
      const { errors } = validateSignup(raw); fail(errors);
      const account = { name: raw.name.trim(), email: raw.email.trim().toLowerCase() };
      const d = raw.withSample ? buildDemo(today()) : buildEmpty();
      const base = raw.withSample ? d.settings[0] : defaultSettings();
      d.settings = [{ ...base, mode: raw.withSample ? 'demo' : 'empty', communityRole: 'aluna', account, session: account, ownerName: account.name.split(' ')[0], businessName: String(raw.business || '').trim() || 'Minha Confeitaria', subscription: { state: 'pendente', plan: null, startedAt: null } }];
      if (!raw.withSample) d.payments = []; else d.payments = [];
      await repo.replaceAll(d);
    },
    async login(raw) {
      const email = String(raw.email ?? '').trim().toLowerCase(); const errors = {};
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'Informe um e-mail válido.';
      if (String(raw.password ?? '').length < 6) errors.password = 'Informe sua senha (mínimo 6 caracteres).';
      fail(errors);
      const s = await getSettings();
      if (!s.account || s.account.email !== email) throw new ValidationError({ email: 'E-mail não encontrado neste ambiente de demonstração.' });
      await saveSettings({ ...s, session: s.account });
    },
    async recover(email) {
      const e = String(email ?? '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) throw new ValidationError({ email: 'Informe um e-mail válido.' });
      return `Simulação: se existir uma conta para ${e}, enviaríamos o link de redefinição na versão comercial.`;
    },
    async logout() { const s = await getSettings(); await saveSettings({ ...s, session: null }); },

    // ---------- Assinatura SIMULADA ----------
    async simSetState(state) { if (!isKnownState(state)) throw new Error('Estado desconhecido'); const s = await getSettings(); return saveSettings({ ...s, subscription: { ...s.subscription, state } }); },
    async choosePlan(plan) { const s = await getSettings(); return saveSettings({ ...s, subscription: { ...s.subscription, plan, state: s.subscription.state === 'ativa' ? 'ativa' : 'pendente' } }); },
    async simulatePayment(outcome) {
      const s = await getSettings(); const plan = s.subscription.plan; if (!plan) throw new ValidationError({}, 'Escolha um plano antes de pagar.');
      const paid = (await repo.list('payments')).filter((p) => p.status === 'Pago').length;
      const amount = chargeFor(plan, paid);
      const map = { approved: ['Pago', s.subscription.state === 'cancelado' || s.subscription.state === 'suspenso' ? 'reativada' : 'ativa'], refused: ['Recusado', 'recusado'], pending: ['Pendente', 'pendente'] };
      const [status, state] = map[outcome]; if (!status) throw new Error('Resultado desconhecido');
      await repo.put('payments', { date: today(), desc: `${plan === 'anual' ? 'Plano anual' : 'Plano mensal'} · ${paid === 0 && plan === 'mensal' ? 'primeiro mês' : 'cobrança'}`, amount, status, simulated: true });
      return saveSettings({ ...s, subscription: { ...s.subscription, state, startedAt: s.subscription.startedAt || today() } });
    },
    async cancelSubscription() { return this.simSetState('cancelado'); },
    stateLabel: (st) => SUB_STATES[st]?.label,
  };
}
export { addMonths };
