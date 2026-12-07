import { parseNumber, parseMoney, round2, isBlank } from './format.js';
import { isIso, isTime, inRange } from './dates.js';

export const STATUSES = ['Orçamento', 'Confirmado', 'Em produção', 'Pronto', 'Entregue', 'Cancelado'];
export const KINDS = ['Encomenda', 'Evento', 'Retirada', 'Produção', 'Reunião'];
export const CLOSED = ['Entregue', 'Cancelado'];
export const isActive = (o) => !CLOSED.includes(o.status);
export const balance = (o) => round2(Math.max(0, (o.total || 0) - (o.deposit || 0)));

export function validateOrder(raw) {
  const errors = {};
  const client = String(raw.client ?? '').trim();
  const product = String(raw.product ?? '').trim();
  if (!client) errors.client = 'Informe o nome do cliente.';
  if (!product) errors.product = 'Informe o produto da encomenda.';
  const quantity = isBlank(raw.quantity) ? 1 : parseNumber(raw.quantity);
  if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isInteger(quantity)) errors.quantity = 'Use um número inteiro maior que zero.';
  if (!isIso(raw.date)) errors.date = 'Escolha uma data válida.';
  const time = isBlank(raw.time) ? '09:00' : raw.time;
  if (!isTime(time)) errors.time = 'Horário inválido.';
  const total = parseMoney(raw.total);
  if (!Number.isFinite(total) || total < 0) errors.total = 'Informe o valor total (ex.: 185,00).';
  const deposit = isBlank(raw.deposit) ? 0 : parseMoney(raw.deposit);
  if (!Number.isFinite(deposit) || deposit < 0) errors.deposit = 'Informe um sinal válido ou deixe 0.';
  else if (Number.isFinite(total) && deposit > total) errors.deposit = 'O sinal não pode ser maior que o valor total.';
  const status = raw.status || 'Confirmado';
  if (!STATUSES.includes(status)) errors.status = 'Situação inválida.';
  const kind = raw.kind || 'Encomenda';
  if (!KINDS.includes(kind)) errors.kind = 'Tipo inválido.';
  const phone = String(raw.phone ?? '').trim();
  if (phone && phone.replace(/\D/g, '').length < 10) errors.phone = 'Telefone incompleto. Use DDD + número.';
  return {
    errors,
    value: { client, phone, product, quantity, date: raw.date, time, total: round2(total), deposit: round2(deposit), status, kind, notes: String(raw.notes ?? '').trim() },
  };
}

export const receivable = (orders) => round2(orders.filter(isActive).reduce((s, o) => s + balance(o), 0));
export const sortByDate = (orders) => [...orders].sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''));
export const upcoming = (orders, today, n = 4) => sortByDate(orders.filter((o) => isActive(o) && o.date >= today)).slice(0, n);

export function filterOrders(orders, { q = '', status = '', from = '', to = '' } = {}) {
  const t = q.trim().toLowerCase();
  return orders.filter((o) =>
    (!t || `${o.client} ${o.product} ${o.phone || ''}`.toLowerCase().includes(t)) &&
    (!status || o.status === status) &&
    inRange(o.date, { from, to }));
}
/** Faturamento por data de entrega (competência), ignorando cancelados. */
export const revenueByDelivery = (orders, range) => round2(orders.filter((o) => o.status !== 'Cancelado' && inRange(o.date, range)).reduce((s, o) => s + o.total, 0));
export const whatsappLink = (phone) => {
  const d = String(phone || '').replace(/\D/g, '');
  return d.length >= 10 ? `https://wa.me/${d.startsWith('55') ? d : '55' + d}` : null;
};
