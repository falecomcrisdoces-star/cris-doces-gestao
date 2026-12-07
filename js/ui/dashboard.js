import { esc, icon, stat, card, pill, btn, empty, progress, notice, closeModal } from './kit.js';
import { ctx, actions, S, changes } from './ctx.js';
import { money, pct } from '../domain/format.js';
import { weekdayName, monthRange, formatBR, formatShort } from '../domain/dates.js';
import { isActive, balance, upcoming, receivable } from '../domain/orders.js';
import { summarize } from '../domain/finance.js';
import { lowStock } from '../domain/stock.js';
import { goalStatus } from '../domain/goals.js';
import { orderRow } from './orders-ui.js';

export function checklistItems(s) {
  const t = s.today; const todays = s.orders.filter((o) => o.date === t && isActive(o)).length; const low = lowStock(s.stockItems).length;
  const near = s.orders.filter((o) => isActive(o) && balance(o) > 0 && o.date <= t.slice(0, 8) + '31' && o.date >= t).length;
  return [
    ['pedidos', 'Conferir pedidos e horários', todays ? `${todays} entrega(s) hoje` : 'Nenhuma entrega hoje'],
    ['estoque', 'Checar ingredientes em falta', low ? `${low} item(ns) abaixo do mínimo` : 'Estoque em dia'],
    ['saldos', 'Confirmar sinais e saldos', near ? `${near} pedido(s) com saldo a receber` : 'Sem saldos pendentes'],
    ['embalagens', 'Separar embalagens da produção', 'Preparação do dia'],
  ];
}
export function render() {
  const s = S(); const st = s.settings; const t = s.today;
  const month = summarize(s.transactions, monthRange(t.slice(0, 7)));
  const open = s.orders.filter(isActive); const dueToday = open.filter((o) => o.date === t).length; const low = lowStock(s.stockItems);
  const g = goalStatus(s.transactions, s.goals, t); const done = new Set(st.checklist.date === t ? st.checklist.done : []);
  const isEmpty = !s.orders.length && !s.recipes.length && !s.stockItems.length && !s.transactions.length;
  const recent = [...s.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  return `<div class="page-head"><div><div class="eyebrow">${esc(weekdayName(t))}, ${formatBR(t)}</div><h1>Bom trabalho${st.ownerName ? ', ' + esc(st.ownerName) : ''}!</h1><p>Um olhar claro sobre os pedidos, o caixa e os próximos passos de ${esc(st.businessName)}.</p></div>${btn('Nova encomenda', 'order-new', { cls: 'primary', ic: 'plus', write: true })}</div>
  ${isEmpty ? card('Primeiros passos', 'Sua confeitaria está vazia — comece por aqui.', '', `<div class="grid g3">${[['box', 'Cadastre seus ingredientes', 'Com o custo de cada um, o app calcula suas receitas.', 'estoque'], ['book', 'Monte sua primeira receita', 'Descubra o custo e a margem de cada produto.', 'receitas'], ['calendar', 'Registre uma encomenda', 'Agenda, caixa e metas se atualizam juntos.', 'agenda']].map(([ic, t1, t2, r]) => `<div class="item" style="grid-template-columns:44px 1fr"><div class="datebox">${icon(ic)}</div><div><strong>${t1}</strong><small>${t2}</small><button class="btn ghost sm" data-act="go" data-to="${r}" style="padding-left:0">Ir agora →</button></div></div>`).join('')}</div>`) + '<div style="height:16px"></div>' : ''}
  <div class="grid g4" style="margin-bottom:16px">
   ${stat({ label: 'Pedidos em aberto', value: open.length, icon: 'calendar', foot: `${dueToday} para hoje` })}
   ${stat({ label: 'A receber', value: money(receivable(s.orders)), icon: 'wallet', foot: 'Saldo dos pedidos ativos', tone: 'amber' })}
   ${stat({ label: 'Entradas do mês', value: money(month.entradas), icon: 'trend', foot: `Saídas ${money(month.saidas)} · saldo ${money(month.saldo)}`, tone: 'green' })}
   ${stat({ label: 'Alertas de estoque', value: low.length, icon: 'box', foot: low.length ? 'Itens abaixo do mínimo' : 'Tudo dentro do mínimo' })}
  </div>
  <div class="grid g-main"><div class="stack">
   ${card('Próximas entregas', 'O que vem pela frente', btn('Ver agenda', 'go', { cls: 'ghost sm', data: 'data-to="agenda"' }), upcoming(s.orders, t, 4).length ? `<div class="list">${upcoming(s.orders, t, 4).map((o) => orderRow(o, { actionsOn: false })).join('')}</div>` : empty({ icon: 'calendar', title: 'Nenhuma entrega agendada', text: 'Cadastre uma encomenda para vê-la aqui.', action: btn('Nova encomenda', 'order-new', { cls: 'primary', ic: 'plus', write: true }) }))}
   ${card('Resumo financeiro', 'Movimentações recentes', btn('Ver caixa', 'go', { cls: 'ghost sm', data: 'data-to="financeiro"' }), recent.length ? `<div class="tablewrap"><table><tbody>${recent.map((x) => `<tr><td><b>${esc(x.desc)}</b><div class="muted small">${formatShort(x.date)} · ${esc(x.category)}</div></td><td class="num ${x.type === 'Entrada' ? 'pos' : 'neg'}">${x.type === 'Saída' ? '−' : '+'}${money(x.amount)}</td></tr>`).join('')}</tbody></table></div>` : empty({ icon: 'wallet', title: 'Caixa sem movimentações', text: 'Registre entradas e saídas para acompanhar seu dinheiro.' }))}
  </div><div class="stack">
   ${card('Checklist de hoje', 'Pequenas ações, sem esquecer o essencial', '', `<div class="list" style="gap:12px">${checklistItems(s).map(([k, a, b]) => `<label class="check" style="align-items:flex-start"><input type="checkbox" data-change="check" data-key="${k}" ${done.has(k) ? 'checked' : ''} style="margin-top:4px"><span style="${done.has(k) ? 'text-decoration:line-through;color:var(--muted)' : ''}">${a}<small class="muted" style="display:block">${b}</small></span></label>`).join('')}</div>`)}
   ${card('Meta do mês', 'Acompanhe seu progresso', '', g.goal ? `<div class="row between"><span class="muted small">Faturamento realizado</span><b>${money(g.goal.monthly)}</b></div><div style="margin:10px 0 8px">${progress(g.month.bar, 'green')}</div><div class="muted small">${money(g.monthRealized)} de ${money(g.goal.monthly)} · ${pct(g.month.pct, 0)} da meta</div><div style="margin-top:14px">${btn('Ver metas', 'go', { cls: 'sm', data: 'data-to="metas"' })}</div>` : `<p class="muted">Você ainda não definiu a meta deste mês.</p>${btn('Definir meta', 'go', { cls: 'primary sm', data: 'data-to="metas"' })}`)}
   ${st.verseOn && st.verse ? `<section class="card" style="background:var(--terra-l);border:0"><div class="serif" style="font-size:18px;font-style:italic;color:var(--brown)">“${esc(st.verse)}”</div>${st.verseRef ? `<div class="small" style="margin-top:8px;font-weight:700;color:var(--terra-d)">${esc(st.verseRef)}</div>` : ''}</section>` : ''}
  </div></div>`;
}
Object.assign(actions, { go: (el) => { if (el.dataset.recipe) ctx.ui.pricingRecipe = el.dataset.recipe; closeModal(); ctx.go(el.dataset.to); } });
Object.assign(changes, { check: (el) => ctx.svc.toggleChecklist(el.dataset.key).then(() => ctx.refresh()) });
export default { id: 'inicio', label: 'Início', icon: 'home', group: 'Visão geral', render };
