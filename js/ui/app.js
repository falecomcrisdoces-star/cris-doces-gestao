import { createRepository } from '../repositories/index.js';
import { createServices } from '../services/index.js';
import { can, SUB_STATES, READONLY_MESSAGE } from '../domain/billing.js';
import { isActive } from '../domain/orders.js';
import { lowStock } from '../domain/stock.js';
import { ctx, actions, inputs, changes, canWrite } from './ctx.js';
import { esc, icon, brand, toast, confirmDialog, openForm, closeModal, describeError } from './kit.js';
import dashboard from './dashboard.js'; import agenda from './agenda.js'; import recipes from './recipes.js'; import menu from './menu.js'; import pricing from './pricing.js';
import stock from './stock.js'; import production from './production.js'; import finance from './finance.js'; import goals from './goals.js'; import community from './community.js'; import subscription, { simPanel } from './subscription.js';
import { render as renderAuth, handleAuthSubmit } from './auth.js';
import './orders-ui.js';

const modules = [dashboard, agenda, recipes, menu, pricing, stock, production, finance, goals, community, subscription];
const byId = Object.fromEntries(modules.map((m) => [m.id, m]));
const GROUPS = ['Visão geral', 'Minha confeitaria', 'Comunidade'];
const route = () => (byId[ctx.ui.route] ? ctx.ui.route : 'inicio');

function topbar(mod) {
  const s = ctx.snap; const name = s.settings.account?.name || s.settings.ownerName;
  return `<header class="topbar"><button class="burger" data-act="nav-toggle" aria-label="Abrir menu">${icon('menu')}</button><span class="crumb">${esc(s.settings.businessName)} / <b>${esc(mod.label)}</b></span><div class="grow"></div>
  <div class="searchbox">${icon('search')}<input id="gsearch" data-input="search" placeholder="Buscar pedidos, produtos, estoque…" aria-label="Busca geral" autocomplete="off"><div class="results" id="sresults" hidden></div></div>
  <div style="position:relative"><button class="avatar" data-act="acct" aria-label="Minha conta" aria-haspopup="true">${esc((name || 'C').trim().slice(0, 1).toUpperCase())}</button>${ctx.ui.acct ? `<div class="menu" role="menu"><div class="who"><b>${esc(name)}</b><small>${esc(s.settings.account?.email || '')}</small>${s.settings.mode === 'demo' ? `<span class="pill info" style="margin-top:6px">Conta de demonstração</span>` : ''}</div>
  <button data-act="go" data-to="assinatura">${icon('card')} Minha assinatura</button><button data-act="settings">${icon('sliders')} Dados da confeitaria</button><button data-act="restore-demo">${icon('spark')} Restaurar demonstração</button><button data-act="start-empty">${icon('trash')} Começar com dados vazios</button><button data-act="sim-open">${icon('lock')} Painel de demonstração</button><button data-act="logout">${icon('logout')} Sair</button></div>` : ''}</div></header>`;
}
function renderApp() {
  const s = ctx.snap; const r = route(); const mod = byId[r]; const info = SUB_STATES[s.settings.subscription.state];
  const badge = { agenda: s.orders.filter((o) => isActive(o) && o.date === s.today).length, estoque: lowStock(s.stockItems).length };
  const nav = GROUPS.map((g) => `<div><div class="nav-label">${g}</div><nav class="nav">${modules.filter((m) => m.group === g).map((m) => `<a href="#${m.id}" data-act="go" data-to="${m.id}" class="${m.id === r ? 'active' : ''}" ${m.id === r ? 'aria-current="page"' : ''}>${icon(m.icon)}<span>${m.label}</span>${badge[m.id] ? `<span class="badge">${badge[m.id]}</span>` : ''}</a>`).join('')}</nav></div>`).join('');
  const lockedCommunity = r === 'comunidade' && !can(s.settings.subscription.state, 'community');
  document.getElementById('root').innerHTML = `<div class="app"><aside class="sidebar ${ctx.ui.nav ? 'open' : ''}">${brand()}${nav}<div class="side-foot"><b>${s.settings.mode === 'demo' ? 'Dados demonstrativos' : 'Seu espaço'}</b><p>${esc(info.label)}</p><a href="#assinatura" data-act="go" data-to="assinatura" class="small">Ver assinatura →</a></div></aside><div class="scrim ${ctx.ui.nav ? 'show' : ''}" data-act="nav-toggle"></div>
  <main>${topbar(mod)}${info.banner ? `<div class="banner ${info.tone === 'bad' ? 'bad' : info.tone === 'muted' ? 'muted' : 'warn'}"><span>${icon('alert')} ${esc(info.banner)}</span><button class="btn sm" data-act="go" data-to="assinatura">Ver assinatura</button></div>` : ''}${ctx.repoKind === 'memory' ? `<div class="banner muted"><span>Seu navegador não permite guardar dados nesta janela: o que você cadastrar será perdido ao fechar.</span></div>` : ''}<div class="content" id="page">${lockedCommunity ? '' : ''}${mod.render()}</div></main></div>
  <button class="simfab no-print" data-act="sim-open" title="Painel de demonstração" aria-label="Painel de demonstração">${icon('sliders')}</button>${ctx.ui.sim ? simPanel() : ''}`;
  mod.after?.();
}
function render() { const y = window.scrollY; if (!ctx.snap.settings.session) { document.getElementById('root').innerHTML = renderAuth(); return; } renderApp(); window.scrollTo(0, y); }
async function refresh() { ctx.snap = await ctx.svc.snapshot(); render(); }
function go(r) { ctx.ui.route = r; ctx.ui.nav = false; ctx.ui.acct = false; try { if (location.hash !== `#${r}`) location.hash = r; } catch {} render(); window.scrollTo(0, 0); }
ctx.refresh = refresh; ctx.go = go;

// ----- ações do shell -----
Object.assign(actions, {
  'nav-toggle': () => { ctx.ui.nav = !ctx.ui.nav; render(); },
  acct: () => { ctx.ui.acct = !ctx.ui.acct; render(); },
  'sim-open': () => { ctx.ui.sim = true; ctx.ui.acct = false; render(); }, 'sim-close': () => { ctx.ui.sim = false; render(); },
  logout: async () => { ctx.ui.acct = false; await ctx.svc.logout(); ctx.ui.authMode = 'login'; await refresh(); },
  settings: () => { ctx.ui.acct = false; render(); const s = ctx.snap.settings; openForm({ title: 'Dados da confeitaria', values: s, fields: [{ name: 'businessName', label: 'Nome da confeitaria', required: true, full: true }, { name: 'ownerName', label: 'Seu nome (para a saudação)', full: true }, { name: 'verseOn', label: 'Mostrar uma mensagem de inspiração no painel inicial', type: 'checkbox', full: true }, { name: 'verse', label: 'Mensagem ou versículo', type: 'textarea', full: true, placeholder: 'Opcional' }, { name: 'verseRef', label: 'Referência', placeholder: 'Ex.: Salmos 37:5', full: true }], onSubmit: async (raw) => { await ctx.svc.updateSettings({ businessName: raw.businessName.trim(), ownerName: raw.ownerName.trim(), verseOn: raw.verseOn, verse: raw.verse.trim(), verseRef: raw.verseRef.trim() }); await refresh(); closeModal(); toast('Dados atualizados.'); } }); },
  'restore-demo': async () => { ctx.ui.acct = false; if (await confirmDialog({ title: 'Restaurar demonstração?', text: 'Todos os dados atuais serão substituídos pelos dados de exemplo originais.', confirmLabel: 'Restaurar' })) { await ctx.svc.restoreDemo(); ctx.ui.agenda = ctx.ui.fin = ctx.ui.stock = ctx.ui.menu = null; await refresh(); toast('Demonstração restaurada.'); } else render(); },
  'start-empty': async () => { ctx.ui.acct = false; if (await confirmDialog({ title: 'Começar com dados vazios?', text: 'Isso apaga todos os dados atuais (pedidos, receitas, estoque, caixa e metas) para você testar uma confeitaria nova. Dá para voltar à demonstração depois.', confirmLabel: 'Apagar e começar', danger: true })) { await ctx.svc.startEmpty(); ctx.ui.agenda = ctx.ui.fin = ctx.ui.stock = ctx.ui.menu = null; ctx.ui.route = 'inicio'; await refresh(); toast('Tudo limpo. Boa sorte com a nova confeitaria!'); } else render(); },
});
// busca global
const SEARCH_MAX = 5;
Object.assign(inputs, { search: (el) => {
  const q = el.value.trim().toLowerCase(); const box = document.getElementById('sresults'); const s = ctx.snap;
  if (q.length < 2) { box.hidden = true; return; }
  const hit = (t) => t.toLowerCase().includes(q);
  const res = [...s.orders.filter((o) => hit(`${o.client} ${o.product}`)).slice(0, SEARCH_MAX).map((o) => ({ ic: 'calendar', t: `${o.client} · ${o.product}`, sub: 'Encomenda', to: 'agenda', q: o.client })),
    ...s.recipes.filter((r) => hit(r.name)).slice(0, SEARCH_MAX).map((r) => ({ ic: 'book', t: r.name, sub: 'Produto/receita', to: 'receitas' })), ...s.menuItems.filter((r) => hit(r.name)).slice(0, 3).map((r) => ({ ic: 'list', t: r.name, sub: 'Cardápio', to: 'cardapio' })),
    ...s.stockItems.filter((r) => hit(r.name)).slice(0, SEARCH_MAX).map((r) => ({ ic: 'box', t: r.name, sub: 'Estoque', to: 'estoque' }))];
  box.hidden = false; box.innerHTML = res.length ? res.map((r) => `<a data-act="search-go" data-to="${r.to}" data-q="${esc(r.q || '')}">${icon(r.ic)}<span><b>${esc(r.t)}</b><br><small>${r.sub}</small></span></a>`).join('') : '<div class="muted small" style="padding:10px">Nada encontrado para essa busca.</div>';
} });
actions['search-go'] = (el) => { if (el.dataset.to === 'agenda') (ctx.ui.agenda ||= { month: ctx.snap.today.slice(0, 7), q: '', status: '', from: '', to: '' }).q = el.dataset.q; go(el.dataset.to); };

// ----- eventos globais -----
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!e.target.closest('.menu,[data-act=acct]') && ctx.ui.acct && ctx.snap) { ctx.ui.acct = false; if (!el) render(); }
  if (!e.target.closest('.searchbox')) { const b = document.getElementById('sresults'); if (b) b.hidden = true; }
  if (!el) return;
  const name = el.dataset.act; if (name === 'auth-mode') e.preventDefault();
  if (el.dataset.write && ctx.snap && !canWrite()) { e.preventDefault(); toast(READONLY_MESSAGE, 'err'); return; }
  const fn = actions[name]; if (!fn) { console.warn('ação sem handler', name); return; }
  Promise.resolve(fn(el, e)).catch((err) => toast(describeError(err), 'err'));
});
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.day[role=button]')) { e.preventDefault(); e.target.click(); } });
document.addEventListener('input', (e) => { const el = e.target.closest?.('[data-input]'); if (el && inputs[el.dataset.input]) inputs[el.dataset.input](el, e); });
document.addEventListener('change', (e) => {
  const el = e.target.closest?.('[data-change]'); if (!el || !changes[el.dataset.change]) return;
  if (el.dataset.write && !canWrite()) { toast(READONLY_MESSAGE, 'err'); refresh(); return; }
  Promise.resolve(changes[el.dataset.change](el, e)).catch((err) => toast(describeError(err), 'err'));
});
document.addEventListener('submit', async (e) => {
  const form = e.target.closest?.('form[data-form]'); if (!form) return; e.preventDefault();
  const name = form.dataset.form;
  if (name.startsWith('auth-')) return handleAuthSubmit(form, name);
  try { await community.forms[name]?.(form); } catch (err) { toast(describeError(err), 'err'); }
});
// erros de validação já são mostrados ao usuário (toast); evita ruído no console
window.addEventListener('unhandledrejection', (e) => { if (e.reason && (e.reason.name === 'ValidationError' || e.reason.name === 'AccessError')) e.preventDefault(); });
window.addEventListener('hashchange', () => { const r = location.hash.slice(1); if (ctx.snap && byId[r] && r !== ctx.ui.route) { ctx.ui.route = r; render(); } });

(async function boot() {
  try {
    const repo = await createRepository(); ctx.repoKind = repo.kind; ctx.svc = createServices(repo); await ctx.svc.init();
    const h = location.hash.slice(1); ctx.ui.route = byId[h] ? h : 'inicio';
    await refresh();
    window.__cdg = { ctx, go, refresh }; // facilita testes automatizados
  } catch (e) {
    console.error(e);
    document.getElementById('root').innerHTML = `<div class="loading"><b>Não foi possível iniciar o aplicativo.</b><span>Atualize a página. Se continuar, tente outro navegador.</span></div>`;
  }
})();
