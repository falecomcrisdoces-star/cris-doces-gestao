import { esc, icon, card, pageHead, btn, pill, empty, notice, openModal, closeModal, confirmDialog, toast } from './kit.js';
import { ctx, actions, S, run } from './ctx.js';
import { money } from '../domain/format.js';
import { formatBR } from '../domain/dates.js';
import { SUB_STATES, PLAN_CONFIG, annualPrice, annualPerMonth, chargeFor, can } from '../domain/billing.js';

const tone = (st) => SUB_STATES[st].tone;
export function render() {
  const s = S(); const sub = s.settings.subscription; const info = SUB_STATES[sub.state]; const pays = [...s.payments].sort((a, b) => b.date.localeCompare(a.date));
  const paid = s.payments.filter((p) => p.status === 'Pago').length; const active = sub.state === 'ativa' || sub.state === 'reativada';
  const planCard = (id) => {
    const sel = sub.plan === id; const mensal = id === 'mensal';
    return `<div class="plan ${sel ? 'sel' : ''}">${!mensal ? `<span class="ribbon">20% de desconto</span>` : ''}<h3 class="serif" style="font-size:20px;color:var(--brown)">${mensal ? 'Plano mensal' : 'Plano anual'}</h3>
    ${mensal ? `<div class="big">${money(PLAN_CONFIG.mensal.firstMonth)}<small class="muted" style="font:500 14px var(--sans)"> no 1º mês</small></div><div class="muted small">depois ${money(PLAN_CONFIG.mensal.monthly)} por mês</div>` : `<div class="big">${money(annualPrice())}<small class="muted" style="font:500 14px var(--sans)"> por ano</small></div><div class="muted small"><s>${money(PLAN_CONFIG.anual.list)}</s> · equivale a ${money(annualPerMonth())} por mês</div>`}
    <ul><li>Todos os módulos de gestão</li><li>Cardápio, receitas e precificação</li><li>Comunidade de confeiteiras</li><li>${mensal ? 'Renovação mensal automática (com sua autorização)' : 'Pagamento antecipado de 12 meses · renovação manual'}</li></ul>
    ${sel ? `<button class="btn" disabled>${icon('check')} Plano escolhido</button>` : btn('Escolher este plano', 'plan-choose', { cls: 'primary', data: `data-plan="${id}"` })}</div>`;
  };
  return `${pageHead({ eyebrow: 'Assinatura', title: 'Minha assinatura', sub: 'Plano, situação e histórico de pagamentos.' })}
  ${notice('<b>Ambiente de demonstração.</b> Nenhuma cobrança real é feita. Os pagamentos desta tela são simulados para mostrar como será a experiência comercial.', 'info')}
  <div style="height:16px"></div><div class="grid g2" style="margin-bottom:16px">
   ${card('Situação atual', '', pill(info.label, tone(sub.state)), `<p style="margin:0 0 10px">${esc(info.banner || 'Tudo certo com sua assinatura. Você tem acesso completo a todos os recursos.')}</p><div class="small muted">${sub.plan ? `Plano: <b>${sub.plan === 'anual' ? 'Anual' : 'Mensal'}</b>` : 'Nenhum plano escolhido'}${sub.startedAt ? ` · desde ${formatBR(sub.startedAt)}` : ''}</div><div class="row" style="margin-top:14px">${!active && sub.plan ? btn(sub.state === 'suspenso' || sub.state === 'cancelado' ? 'Reativar assinatura' : 'Pagar agora', 'checkout', { cls: 'primary', ic: 'card' }) : ''}${active ? btn('Cancelar assinatura', 'sub-cancel', { cls: 'sm danger' }) : ''}</div>`)}
   ${card('O que muda em cada situação', 'Como o acesso se comporta na versão comercial', '', `<div class="list" style="gap:7px">${Object.entries(SUB_STATES).map(([k, v]) => `<div class="row between small"><span>${pill(v.label, v.tone)}</span><span class="muted">${can(k, 'write') ? 'Acesso completo' : 'Somente leitura'}</span></div>`).join('')}</div>`)}</div>
  ${card('Escolha seu plano', 'Sem fidelidade. Você pode mudar ou cancelar quando quiser.', '', `<div class="plans">${planCard('mensal')}${planCard('anual')}</div>`)}
  <div style="height:16px"></div>${card('Histórico de pagamentos', '', '', pays.length ? `<div class="tablewrap"><table><thead><tr><th>Data</th><th>Descrição</th><th class="num">Valor</th><th>Situação</th></tr></thead><tbody>${pays.map((p) => `<tr><td>${formatBR(p.date)}</td><td>${esc(p.desc)} ${p.simulated ? pill('simulado', 'muted') : ''}</td><td class="num">${money(p.amount)}</td><td>${pill(p.status, p.status === 'Pago' ? 'ok' : p.status === 'Pendente' ? 'warn' : 'bad')}</td></tr>`).join('')}</tbody></table></div>` : empty({ icon: 'card', title: 'Nenhum pagamento ainda', text: 'Quando você assinar, as cobranças aparecem aqui.' }))}`;
}
export function openCheckout() {
  const sub = S().settings.subscription; const paid = S().payments.filter((p) => p.status === 'Pago').length; const amount = chargeFor(sub.plan, paid);
  const o = openModal({ title: 'Pagamento de demonstração', size: 'narrow', body: `<div class="notice warn">${icon('alert')}<div><b>SIMULAÇÃO</b> — nenhum valor será cobrado e isto não é uma confirmação de pagamento real.</div></div><div style="margin:16px 0"><div class="muted small">${sub.plan === 'anual' ? 'Plano anual' : 'Plano mensal'}</div><div class="serif" style="font-size:30px;color:var(--brown)">${money(amount)}</div></div><div class="list"><button class="btn primary" data-pay="approved">${icon('check')} Simular pagamento aprovado</button><button class="btn" data-pay="pending">Simular pagamento pendente (Pix gerado)</button><button class="btn danger" data-pay="refused">Simular pagamento recusado</button></div>` });
  o.querySelectorAll('[data-pay]').forEach((b) => b.addEventListener('click', async () => { const k = b.dataset.pay; closeModal(); await run(() => ctx.svc.simulatePayment(k), { approved: 'Pagamento simulado aprovado. Acesso liberado.', pending: 'Pagamento simulado como pendente.', refused: 'Pagamento simulado como recusado.' }[k]); }));
}
export function simPanel() {
  const s = S(); const cur = s.settings.subscription.state;
  return `<aside class="sim" role="dialog" aria-label="Painel de demonstração"><div class="row between"><div><div class="eyebrow">Painel de demonstração</div><h3 class="serif" style="font-size:20px;color:var(--brown)">Situação da assinatura</h3></div><button class="iconbtn" data-act="sim-close" aria-label="Fechar">${icon('x')}</button></div>
  <div class="notice warn" style="margin:14px 0">${icon('alert')}<div><b>Simulação administrativa.</b> Estes controles apenas mostram como a interface e as permissões reagem. Não representam pagamentos reais.</div></div>
  <div class="steps">${Object.entries(SUB_STATES).map(([k, v]) => `<button class="${k === cur ? 'on' : ''}" data-act="sim-state" data-state="${k}"><span><b>${v.label}</b><div class="small muted">${can(k, 'write') ? 'Acesso completo' : 'Somente leitura'}${can(k, 'community') ? '' : ' · sem comunidade'}</div></span>${k === cur ? icon('check') : ''}</button>`).join('')}</div>
  <hr style="border:0;border-top:1px solid var(--line);margin:18px 0"><div class="small" style="margin-bottom:8px"><b>Visão da comunidade</b></div><div class="row" style="margin-bottom:14px">${btn(s.settings.communityRole === 'admin' ? 'Administradora ✓' : 'Administradora', 'comm-role-set', { cls: 'sm', data: 'data-r="admin"' })}${btn(s.settings.communityRole !== 'admin' ? 'Aluna ✓' : 'Aluna', 'comm-role-set', { cls: 'sm', data: 'data-r="aluna"' })}</div><div class="row" style="flex-direction:column;align-items:stretch">${btn('Restaurar demonstração', 'restore-demo', { ic: 'spark' })}${btn('Começar com dados vazios', 'start-empty', { ic: 'trash' })}</div></aside>`;
}
Object.assign(actions, {
  'plan-choose': (el) => run(() => ctx.svc.choosePlan(el.dataset.plan), 'Plano escolhido. Agora é só simular o pagamento.').then((ok) => ok && openCheckout()),
  checkout: () => openCheckout(),
  'sub-cancel': async () => { if (await confirmDialog({ title: 'Cancelar assinatura?', text: 'Na versão comercial você manteria acesso de leitura aos seus dados. Esta é uma simulação.', confirmLabel: 'Cancelar assinatura', danger: true })) run(() => ctx.svc.cancelSubscription(), 'Assinatura cancelada (simulação).'); },
  'comm-role-set': (el) => run(() => ctx.svc.setCommunityRole(el.dataset.r), 'Visão da comunidade alterada.'),
  'sim-state': (el) => run(() => ctx.svc.simSetState(el.dataset.state), `Situação alterada: ${SUB_STATES[el.dataset.state].label}.`),
});
export default { id: 'assinatura', label: 'Minha assinatura', icon: 'card', group: null, render };
