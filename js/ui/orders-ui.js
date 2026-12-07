import { esc, icon, pill, btn, iconBtn, empty, openForm, openModal, closeModal, confirmDialog, toast, notice } from './kit.js';
import { ctx, actions, S, run } from './ctx.js';
import { money, num } from '../domain/format.js';
import { formatBR, fromIso } from '../domain/dates.js';
import { balance, isActive, STATUSES, KINDS, whatsappLink } from '../domain/orders.js';

export const statusTone = (s) => ({ Orçamento: 'info', Confirmado: 'ok', 'Em produção': 'warn', Pronto: 'info', Entregue: 'muted', Cancelado: 'bad' }[s] || '');
export function dateBox(d) { const x = fromIso(d); return `<div class="datebox"><b>${x.getDate()}</b><span>${x.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span></div>`; }
export function orderRow(o, { actionsOn = true } = {}) {
  const bal = balance(o); const wa = whatsappLink(o.phone);
  return `<div class="item">${dateBox(o.date)}<div><strong>${esc(o.client)} · ${esc(o.product)}</strong><small>${esc(o.time)} · ${esc(o.kind)}${o.quantity > 1 ? ` · ${num(o.quantity, 0)} un.` : ''} · ${money(o.total)} · ${o.status === 'Cancelado' ? 'cancelada' : bal > 0 ? `<b style="color:var(--amber)">falta ${money(bal)}</b>` : 'quitado'}</small>${o.notes ? `<small>${esc(o.notes)}</small>` : ''}</div>
  <div class="actions">${actionsOn ? `<select class="pill ${statusTone(o.status)}" data-change="order-status" data-write="1" data-id="${o.id}" aria-label="Situação do pedido" style="border:0;padding:5px 8px">${STATUSES.map((s) => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
  ${wa ? `<a class="iconbtn" href="${wa}" target="_blank" rel="noopener" title="Chamar no WhatsApp" aria-label="Chamar no WhatsApp">${icon('phone')}</a>` : ''}
  ${bal > 0 && isActive(o) ? iconBtn('wallet', 'order-receive', 'Registrar recebimento', { data: `data-id="${o.id}"` }) : ''}
  ${iconBtn('clock', 'order-view', 'Ver histórico', { data: `data-id="${o.id}"`, write: false })}${iconBtn('edit', 'order-edit', 'Editar', { data: `data-id="${o.id}"` })}${iconBtn('trash', 'order-delete', 'Excluir', { data: `data-id="${o.id}"`, cls: 'danger' })}` : pill(o.status, statusTone(o.status))}</div></div>`;
}
const fields = () => [
  { name: 'client', label: 'Nome do cliente', required: true, placeholder: 'Ex.: Mariana Souza', autocomplete: 'off' },
  { name: 'phone', label: 'WhatsApp / telefone', type: 'tel', placeholder: '(11) 99999-9999' },
  { name: 'product', label: 'Produto / encomenda', required: true, placeholder: 'Ex.: Bolo de aniversário', full: true },
  { name: 'quantity', label: 'Quantidade', type: 'number', value: 1 }, { name: 'kind', label: 'Tipo de compromisso', type: 'select', options: KINDS },
  { name: 'date', label: 'Data de entrega', type: 'date', required: true }, { name: 'time', label: 'Horário', type: 'time', value: '15:00' },
  { name: 'total', label: 'Valor total (R$)', type: 'money', required: true, placeholder: '0,00' }, { name: 'deposit', label: 'Sinal recebido (R$)', type: 'money', value: '0', hint: 'O sinal entra automaticamente no caixa.' },
  { name: 'status', label: 'Situação do pedido', type: 'select', options: STATUSES.filter((s) => s !== 'Cancelado').concat('Cancelado'), value: 'Confirmado' },
  { name: 'notes', label: 'Detalhes / observações', type: 'textarea', full: true, placeholder: 'Sabor, decoração, endereço, alergias informadas pelo cliente…' },
];
export function openOrderForm(order = null, date = '') {
  const v = order ? { ...order, total: String(order.total).replace('.', ','), deposit: String(order.deposit).replace('.', ',') } : { date: date || '', deposit: '0' };
  openForm({ title: order ? 'Editar encomenda' : 'Nova encomenda', fields: fields(), values: v, submitLabel: order ? 'Salvar alterações' : 'Salvar encomenda',
    intro: `<p class="muted small" style="margin:0 0 14px">Cadastre uma vez: agenda, painel e caixa se atualizam sozinhos.</p>`,
    onSubmit: async (raw) => { await run(() => ctx.svc.saveOrder(raw, order?.id), order ? 'Encomenda atualizada.' : 'Encomenda salva e adicionada à agenda.'); closeModal(); } });
}
export function openOrderView(o) {
  openModal({ title: 'Encomenda', body: `<div class="list"><div class="row between"><div><strong style="font-size:17px">${esc(o.client)}</strong><div class="muted">${esc(o.product)}</div></div>${pill(o.status, statusTone(o.status))}</div>
  <div class="grid g2 small"><div>📅 ${formatBR(o.date)} às ${esc(o.time)}</div><div>${esc(o.kind)}${o.phone ? ' · ' + esc(o.phone) : ''}</div><div>Total: <b>${money(o.total)}</b></div><div>Recebido: <b>${money(o.deposit)}</b> · Saldo: <b>${money(balance(o))}</b></div></div>
  ${o.notes ? notice(esc(o.notes)) : ''}<h4 style="margin:6px 0 0;font-family:var(--serif)">Histórico</h4>${(o.history || []).slice().reverse().map((h) => `<div class="small"><span class="muted">${formatBR(h.at)}</span> · ${esc(h.text)}</div>`).join('') || '<div class="muted small">Sem registros.</div>'}</div>` });
}
Object.assign(actions, {
  'order-new': (el) => openOrderForm(null, el.dataset.date || ''),
  'order-edit': (el) => openOrderForm(S().orders.find((o) => o.id === el.dataset.id)),
  'order-view': (el) => openOrderView(S().orders.find((o) => o.id === el.dataset.id)),
  'order-delete': async (el) => { const o = S().orders.find((x) => x.id === el.dataset.id); if (o && await confirmDialog({ title: 'Excluir encomenda?', text: `A encomenda de ${o.client} será removida. Os lançamentos já feitos no caixa continuam registrados.`, confirmLabel: 'Excluir', danger: true })) run(() => ctx.svc.deleteOrder(o.id), 'Encomenda excluída.'); },
  'order-receive': (el) => {
    const o = S().orders.find((x) => x.id === el.dataset.id);
    openForm({ title: 'Registrar recebimento', size: 'narrow', fields: [{ name: 'amount', label: `Valor recebido de ${o.client} (R$)`, type: 'money', value: String(balance(o)).replace('.', ','), hint: `Saldo pendente: ${money(balance(o))}` }], submitLabel: 'Registrar',
      onSubmit: async (raw) => { await run(() => ctx.svc.receivePayment(o.id, raw.amount), 'Recebimento registrado e lançado no caixa.'); closeModal(); } });
  },
});
