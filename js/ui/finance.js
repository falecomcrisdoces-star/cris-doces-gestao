import { esc, icon, stat, card, pageHead, btn, iconBtn, pill, empty, openForm, closeModal, confirmDialog, notice, barChart, donut } from './kit.js';
import { ctx, actions, inputs, changes, S, run } from './ctx.js';
import { money } from '../domain/format.js';
import { monthRange, monthShort, formatBR, addDays, weekRange, monthLabel } from '../domain/dates.js';
import { summarize, byCategory, monthlySeries, overview, IN_CATS, OUT_CATS } from '../domain/finance.js';
import { receivable } from '../domain/orders.js';

const st = () => (ctx.ui.fin ||= { period: 'mes', type: '', q: '', from: '', to: '' });
function range() {
  const f = st(); const t = S().today;
  if (f.period === 'semana') return weekRange(t); if (f.period === '30') return { from: addDays(t, -29), to: t }; if (f.period === 'tudo') return {}; if (f.period === 'custom') return { from: f.from || undefined, to: f.to || undefined };
  return monthRange(t.slice(0, 7));
}
const list = () => { const f = st(); const r = range(); return S().transactions.filter((t) => (!r.from || t.date >= r.from) && (!r.to || t.date <= r.to) && (!f.type || t.type === f.type) && (!f.q || `${t.desc} ${t.category}`.toLowerCase().includes(f.q.toLowerCase()))).sort((a, b) => b.date.localeCompare(a.date)); };
function tableHtml() {
  const l = list(); if (!S().transactions.length) return empty({ icon: 'wallet', title: 'Nenhuma movimentação ainda', text: 'Lance suas entradas e saídas para acompanhar o caixa. Sinais de encomendas entram sozinhos.', action: btn('Lançar movimentação', 'tx-new', { cls: 'primary', ic: 'plus', write: true }) });
  if (!l.length) return empty({ icon: 'search', title: 'Nada neste período', text: 'Mude o período ou os filtros.' });
  return `<div class="tablewrap"><table><thead><tr><th>Descrição</th><th>Data</th><th>Categoria</th><th class="num">Valor</th><th></th></tr></thead><tbody>${l.map((t) => `<tr><td><b>${esc(t.desc)}</b>${t.orderId ? ' ' + pill('encomenda', 'info') : ''}</td><td>${formatBR(t.date)}</td><td>${pill(t.category)}</td><td class="num ${t.type === 'Entrada' ? 'pos' : 'neg'}">${t.type === 'Saída' ? '−' : '+'}${money(t.amount)}</td><td style="text-align:right;white-space:nowrap">${iconBtn('edit', 'tx-edit', 'Editar', { data: `data-id="${t.id}"` })}${iconBtn('trash', 'tx-delete', 'Excluir', { data: `data-id="${t.id}"`, cls: 'danger' })}</td></tr>`).join('')}</tbody></table></div>`;
}
export function render() {
  const s = S(); const r = range(); const sum = summarize(s.transactions, r); const f = st(); const ov = overview(s.transactions, s.orders, r.from ? { from: r.from, to: r.to || '9999-12-31' } : { from: '0000-01-01', to: '9999-12-31' });
  const ser = monthlySeries(s.transactions, s.today.slice(0, 7), 6); const cats = byCategory(s.transactions, 'Saída', r);
  const lbl = { mes: 'Este mês', semana: 'Esta semana', 30: 'Últimos 30 dias', tudo: 'Todo o período', custom: 'Período escolhido' }[f.period];
  return `${pageHead({ eyebrow: 'Números mais claros', title: 'Caixa & financeiro', sub: 'Registre o que entrou e saiu — e veja a diferença entre faturamento, caixa e lucro estimado.', actions: btn('Lançar movimentação', 'tx-new', { cls: 'primary', ic: 'plus', write: true }) })}
  <div class="row between" style="margin-bottom:14px"><div class="tabs">${[['mes', 'Mês'], ['semana', 'Semana'], ['30', '30 dias'], ['tudo', 'Tudo']].map(([k, l]) => `<button class="${f.period === k ? 'on' : ''}" data-act="fin-period" data-p="${k}">${l}</button>`).join('')}</div><span class="muted small">Período: <b>${lbl}</b>${r.from ? ` (${formatBR(r.from)} a ${formatBR(r.to || s.today)})` : ''}</span></div>
  <div class="grid g4" style="margin-bottom:16px">${stat({ label: 'Entradas', value: money(sum.entradas), icon: 'trend', foot: 'Dinheiro que entrou', tone: 'green' })}${stat({ label: 'Saídas', value: money(sum.saidas), icon: 'cart', foot: 'Dinheiro que saiu' })}${stat({ label: 'Saldo do período', value: `<span class="${sum.saldo >= 0 ? 'pos' : 'neg'}">${money(sum.saldo)}</span>`, icon: 'wallet', foot: 'Entradas − saídas' })}${stat({ label: 'A receber', value: money(receivable(s.orders)), icon: 'clock', foot: 'Saldo de encomendas abertas', tone: 'amber' })}</div>
  ${card('Faturamento × caixa × custos × lucro estimado', 'Quatro números diferentes — não os confunda.', '', `<div class="grid g4 small"><div><b>${money(ov.faturamentoEncomendas)}</b><div class="muted">Faturamento de encomendas<br>(valor dos pedidos com entrega no período)</div></div><div><b>${money(sum.saldo)}</b><div class="muted">Movimento de caixa<br>(entradas − saídas)</div></div><div><b>${money(sum.saidas)}</b><div class="muted">Custos e despesas lançados</div></div><div><b>${money(ov.lucroEstimado)}</b><div class="muted">Lucro estimado<br>(caixa do período)</div></div></div><div style="margin-top:12px">${notice('<b>Lucro estimado</b> considera só o que foi lançado. Despesas fixas não lançadas, seu pró-labore e impostos reduzem o resultado real. Saldo de caixa não é lucro.', 'warn', 'alert')}</div>`)}
  <div style="height:16px"></div><div class="grid g2">${card('Entradas × saídas', 'Últimos 6 meses', '', barChart(ser.map((x) => monthShort(x.key)), [{ name: 'Entradas', values: ser.map((x) => x.entradas), cls: 'in', color: 'var(--green)' }, { name: 'Saídas', values: ser.map((x) => x.saidas), cls: 'out', color: 'var(--terra)' }], { money }))}${card('Para onde foi o dinheiro', 'Saídas por categoria no período', '', cats.length ? donut(cats, money) : '<p class="muted">Sem saídas no período.</p>')}</div>
  <div style="height:16px"></div>${card('Movimentações', 'Histórico com filtros', '', `<div class="filters"><input data-input="fin-q" placeholder="Buscar descrição ou categoria…" value="${esc(f.q)}" aria-label="Buscar"><select data-change="fin-type" aria-label="Tipo"><option value="">Entradas e saídas</option><option ${f.type === 'Entrada' ? 'selected' : ''}>Entrada</option><option ${f.type === 'Saída' ? 'selected' : ''}>Saída</option></select><label class="row small muted">De <input type="date" data-change="fin-from" value="${f.from}"></label><label class="row small muted">até <input type="date" data-change="fin-to" value="${f.to}"></label></div><div id="fin-table">${tableHtml()}</div>`)}`;
}
function openTx(t = null) {
  const o = openForm({ title: t ? 'Editar movimentação' : 'Lançar movimentação', values: t ? { ...t, amount: String(t.amount).replace('.', ',') } : { type: 'Entrada', date: S().today, category: 'Vendas' },
    fields: [{ name: 'type', label: 'Tipo', type: 'select', options: ['Entrada', 'Saída'] }, { name: 'date', label: 'Data', type: 'date', required: true }, { name: 'desc', label: 'Descrição', required: true, full: true, placeholder: 'Ex.: Venda na feira' }, { name: 'amount', label: 'Valor (R$)', type: 'money', required: true, placeholder: '0,00' }, { name: 'category', label: 'Categoria', type: 'select', options: t?.type === 'Saída' ? OUT_CATS : IN_CATS }],
    onMount: (m, form) => { form.type.addEventListener('change', () => { const c = form.category; c.innerHTML = (form.type.value === 'Entrada' ? IN_CATS : OUT_CATS).map((x) => `<option>${x}</option>`).join(''); }); if (t) form.category.value = t.category; },
    onSubmit: async (raw) => { await run(() => ctx.svc.saveTransaction(raw, t?.id), t ? 'Movimentação atualizada.' : 'Movimentação registrada.'); closeModal(); } });
}
const refreshTable = () => { const el = document.getElementById('fin-table'); if (el) el.innerHTML = tableHtml(); };
Object.assign(actions, {
  'tx-new': () => openTx(), 'tx-edit': (el) => openTx(S().transactions.find((t) => t.id === el.dataset.id)),
  'tx-delete': async (el) => { const t = S().transactions.find((x) => x.id === el.dataset.id); if (await confirmDialog({ title: 'Excluir movimentação?', text: `“${t.desc}” (${money(t.amount)}) será removida do caixa.`, confirmLabel: 'Excluir', danger: true })) run(() => ctx.svc.deleteTransaction(t.id), 'Movimentação excluída.'); },
  'fin-period': (el) => { st().period = el.dataset.p; st().from = st().to = ''; ctx.refresh(); },
});
Object.assign(inputs, { 'fin-q': (el) => { st().q = el.value; refreshTable(); } });
Object.assign(changes, { 'fin-type': (el) => { st().type = el.value; refreshTable(); }, 'fin-from': (el) => { st().from = el.value; st().period = 'custom'; ctx.refresh(); }, 'fin-to': (el) => { st().to = el.value; st().period = 'custom'; ctx.refresh(); } });
export default { id: 'financeiro', label: 'Caixa & financeiro', icon: 'wallet', group: 'Minha confeitaria', render };
