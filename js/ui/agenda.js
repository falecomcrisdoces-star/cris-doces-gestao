import { esc, icon, card, pageHead, btn, empty, pill } from './kit.js';
import { ctx, actions, inputs, changes, S, run } from './ctx.js';
import { monthLabel, monthRange, addMonths, fromIso, addDays, pad, formatBR } from '../domain/dates.js';
import { STATUSES, filterOrders, sortByDate } from '../domain/orders.js';
import { orderRow } from './orders-ui.js';

const st = () => (ctx.ui.agenda ||= { month: S().today.slice(0, 7), q: '', status: '', from: '', to: '' });
function listHtml() {
  const f = st(); const list = sortByDate(filterOrders(S().orders, f));
  if (!S().orders.length) return empty({ icon: 'calendar', title: 'Sua agenda está vazia', text: 'Cadastre sua primeira encomenda para organizar entregas e valores a receber.', action: btn('Nova encomenda', 'order-new', { cls: 'primary', ic: 'plus', write: true }) });
  if (!list.length) return empty({ icon: 'search', title: 'Nenhum pedido encontrado', text: 'Ajuste a busca ou os filtros para ver outros pedidos.' });
  return `<div class="list">${list.map((o) => orderRow(o)).join('')}</div>`;
}
function calendar() {
  const f = st(); const { from, to } = monthRange(f.month); const first = fromIso(from); const offset = (first.getDay() + 6) % 7; const days = Number(to.slice(8)); const t = S().today;
  let cells = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((d) => `<div class="dn">${d}</div>`).join('');
  for (let i = 0; i < offset; i++) cells += '<div class="day out"></div>';
  for (let d = 1; d <= days; d++) {
    const date = `${f.month}-${pad(d)}`; const os = sortByDate(S().orders.filter((o) => o.date === date && o.status !== 'Cancelado'));
    cells += `<div class="day ${date === t ? 'today' : ''}" role="button" tabindex="0" data-act="order-new" data-write="1" data-date="${date}" aria-label="Dia ${d}. ${os.length} compromissos"><span class="num">${d}</span>${os.slice(0, 2).map((o) => `<button class="ev ${o.status === 'Entregue' ? 'done' : o.status === 'Orçamento' ? 'quote' : ''}" data-act="order-view" data-id="${o.id}" title="${esc(o.client)} — ${esc(o.product)}">${esc(o.time)} ${esc(o.client.split(' ')[0])}</button>`).join('')}${os.length > 2 ? `<small class="muted">+${os.length - 2} pedidos</small>` : ''}</div>`;
  }
  for (let i = 0; i < (7 - ((offset + days) % 7)) % 7; i++) cells += '<div class="day out"></div>';
  return `<div class="cal">${cells}</div>`;
}
export function render() {
  const f = st();
  return `${pageHead({ eyebrow: 'Organização sem estresse', title: 'Agenda & encomendas', sub: 'Pedidos, eventos e compromissos em um só lugar.', actions: btn('Nova encomenda', 'order-new', { cls: 'primary', ic: 'plus', write: true }) })}
  ${card(monthLabel(f.month).replace(/^./, (c) => c.toUpperCase()), 'Toque em um dia para criar uma encomenda nessa data.', `<div class="row"><button class="btn sm" data-act="agenda-month" data-n="-1" aria-label="Mês anterior">${icon('left')}</button><button class="btn sm" data-act="agenda-month" data-n="0">Hoje</button><button class="btn sm" data-act="agenda-month" data-n="1" aria-label="Próximo mês">${icon('right')}</button></div>`, calendar())}
  <div style="height:16px"></div>
  ${card('Lista de encomendas', 'Pesquise, filtre e atualize a situação de cada pedido', `<span class="pill">${S().orders.length} registros</span>`, `<div class="filters"><input data-input="agenda-q" placeholder="Buscar cliente, produto ou telefone…" value="${esc(f.q)}" style="min-width:240px" aria-label="Buscar"><select data-change="agenda-status" aria-label="Situação"><option value="">Todas as situações</option>${STATUSES.map((s) => `<option ${f.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select><label class="row small muted">De <input type="date" data-change="agenda-from" value="${f.from}"></label><label class="row small muted">até <input type="date" data-change="agenda-to" value="${f.to}"></label>${f.q || f.status || f.from || f.to ? btn('Limpar filtros', 'agenda-clear', { cls: 'sm ghost' }) : ''}</div><div id="orders-list">${listHtml()}</div>`)}`;
}
const refreshList = () => { const el = document.getElementById('orders-list'); if (el) el.innerHTML = listHtml(); };
Object.assign(actions, {
  'agenda-month': (el) => { const n = Number(el.dataset.n); st().month = n === 0 ? S().today.slice(0, 7) : addMonths(st().month, n); ctx.refresh(); },
  'agenda-clear': () => { Object.assign(st(), { q: '', status: '', from: '', to: '' }); ctx.refresh(); },
});
Object.assign(inputs, { 'agenda-q': (el) => { st().q = el.value; refreshList(); } });
Object.assign(changes, {
  'agenda-status': (el) => { st().status = el.value; refreshList(); }, 'agenda-from': (el) => { st().from = el.value; refreshList(); }, 'agenda-to': (el) => { st().to = el.value; refreshList(); },
  'order-status': (el) => run(() => ctx.svc.setOrderStatus(el.dataset.id, el.value), 'Situação do pedido atualizada.'),
});
export default { id: 'agenda', label: 'Agenda & encomendas', icon: 'calendar', group: 'Visão geral', render };
