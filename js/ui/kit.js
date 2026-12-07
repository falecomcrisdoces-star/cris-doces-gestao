// Componentes compartilhados da interface (sem regras de negócio).
import { ValidationError, AccessError } from '../services/index.js';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = {
  home: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10', calendar: 'M3 5h18v16H3z M16 3v4 M8 3v4 M3 11h18', book: 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
  list: 'M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01', percent: 'M19 5L5 19 M6.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M17.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  box: 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z M3.27 6.96L12 12.01l8.73-5.05 M12 22.08V12', wallet: 'M12 1v22 M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  target: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', heart: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z',
  plus: 'M12 5v14 M5 12h14', edit: 'M12 20h9 M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z', trash: 'M3 6h18 M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6 M10 11v6 M14 11v6 M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2',
  copy: 'M9 9h13v13H9z M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1', search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M21 21l-4.35-4.35', check: 'M20 6L9 17l-5-5',
  alert: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z M12 9v4 M12 17h.01', print: 'M6 9V2h12v7 M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2 M6 14h12v8H6z',
  image: 'M3 3h18v18H3z M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M21 15l-5-5L5 21', x: 'M18 6L6 18 M6 6l12 12', left: 'M15 18l-6-6 6-6', right: 'M9 18l6-6-6-6',
  sliders: 'M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M1 14h6 M9 8h6 M17 16h6', logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9', card: 'M1 4h22v16H1z M1 10h22',
  menu: 'M3 12h18 M3 6h18 M3 18h18', eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', eyeoff: 'M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94 M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19 M1 1l22 22',
  cart: 'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z M3 6h18 M16 10a4 4 0 0 1-8 0', trend: 'M23 6l-9.5 9.5-5-5L1 18 M17 6h6v6', spark: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z',
  phone: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2', user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 16v-4 M12 8h.01', cake: 'M4 21h16 M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7 M12 12V8 M12 4c-1 1.2-1 2.2 0 3 1-.8 1-1.8 0-3z M5 17c2 1.5 3.5 1.5 7 0s5-1.5 7 0',
  lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4', dl: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3',
};
export const icon = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${(P[n] || P.info).split(' M').map((d, i) => `<path d="${i ? 'M' : ''}${d}"/>`).join('')}</svg>`;
export const logoMark = () => `<svg class="ico" viewBox="0 0 24 24" style="width:22px;height:22px;stroke-width:1.9" aria-hidden="true"><path d="M4 20h16"/><path d="M5 20v-6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6"/><path d="M5 16c2 1.4 3.5 1.4 7 0s5-1.4 7 0"/><path d="M12 12V8"/><path d="M12 4c-1 1.2-1 2.2 0 3 1-.8 1-1.8 0-3z"/></svg>`;
export const brand = () => `<div class="brand"><div class="mark">${logoMark()}</div><div><b>Cris Doces</b><small>Gestão</small></div></div>`;
export const pill = (t, tone = '') => `<span class="pill ${tone}">${esc(t)}</span>`;
export const stat = ({ label, value, icon: ic, foot = '', tone = '' }) => `<div class="card stat ${tone}"><div class="top"><span>${esc(label)}</span><span class="ic">${icon(ic)}</span></div><div class="v">${value}</div><div class="f">${foot}</div></div>`;
export const card = (title, sub, action, body) => `<section class="card"><div class="card-head"><div><h3>${esc(title)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${action || ''}</div>${body}</section>`;
export const empty = ({ icon: ic = 'spark', title, text, action = '' }) => `<div class="empty"><div class="eic">${icon(ic, '')}</div><h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;
export const pageHead = ({ eyebrow, title, sub, actions = '' }) => `<div class="page-head"><div><div class="eyebrow">${esc(eyebrow)}</div><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div><div class="row">${actions}</div></div>`;
export const btn = (label, act, { cls = '', ic = '', data = '', write = false } = {}) => `<button class="btn ${cls}" data-act="${act}" ${write ? 'data-write="1"' : ''} ${data}>${ic ? icon(ic) : ''}${esc(label)}</button>`;
export const iconBtn = (ic, act, title, { data = '', cls = '', write = true } = {}) => `<button class="iconbtn ${cls}" data-act="${act}" ${write ? 'data-write="1"' : ''} ${data} title="${esc(title)}" aria-label="${esc(title)}">${icon(ic)}</button>`;
export const notice = (html, tone = '', ic = 'info') => `<div class="notice ${tone}">${icon(ic)}<div>${html}</div></div>`;
export const progress = (pct, tone = '') => `<div class="progress ${tone}" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;

// ----- gráficos SVG/CSS simples -----
export function barChart(labels, series, { money: fmt } = {}) {
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  return `<div class="bars" role="img" aria-label="Gráfico de barras">${labels.map((l, i) => `<div class="col"><div class="pair">${series.map((s) => `<div class="b ${s.cls}" style="height:${Math.max(1.5, (s.values[i] / max) * 100)}%" title="${esc(s.name)}: ${esc(fmt ? fmt(s.values[i]) : s.values[i])}"></div>`).join('')}</div><small>${esc(l)}</small></div>`).join('')}</div>
  <div class="legend">${series.map((s) => `<span><span class="dot" style="background:${s.color}"></span>${esc(s.name)}</span>`).join('')}</div>`;
}
const PALETTE = ['#b8603f', '#5c7f63', '#c99a4b', '#8a6a5a', '#7d9aa5', '#c98b8b', '#a8a08f'];
export function donut(items, fmt) {
  const total = items.reduce((s, i) => s + i.value, 0);
  if (!total) return '<p class="muted">Sem dados no período.</p>';
  let acc = 0; const R = 15.9155;
  const arcs = items.map((it, i) => { const p = (it.value / total) * 100; const s = `<circle r="${R}" cx="21" cy="21" fill="none" stroke="${PALETTE[i % PALETTE.length]}" stroke-width="6" stroke-dasharray="${p} ${100 - p}" stroke-dashoffset="${25 - acc}"/>`; acc += p; return s; }).join('');
  return `<div class="donutwrap"><svg viewBox="0 0 42 42" role="img" aria-label="Gráfico de rosca">${arcs}</svg><div class="list" style="gap:6px;flex:1;min-width:150px">${items.map((it, i) => `<div class="row between small"><span><span class="dot" style="background:${PALETTE[i % PALETTE.length]}"></span>${esc(it.name)}</span><b>${esc(fmt(it.value))}</b></div>`).join('')}</div></div>`;
}

// ----- feedback -----
export function toast(msg, kind = 'ok') {
  const el = document.createElement('div'); el.className = `toast ${kind}`; el.innerHTML = `${icon(kind === 'err' ? 'alert' : 'check')}<span>${esc(msg)}</span>`;
  document.getElementById('toasts').append(el); setTimeout(() => el.remove(), kind === 'err' ? 5200 : 3000);
}
export function describeError(e) {
  if (e instanceof ValidationError || e instanceof AccessError) return e.message;
  console.error(e); return 'Não foi possível concluir. Tente novamente.';
}

// ----- modais -----
const layer = () => document.getElementById('layer');
export function openModal({ title, body, size = '', onMount }) {
  closeModal();
  const o = document.createElement('div'); o.className = 'overlay'; o.dataset.overlay = '1';
  o.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><h2>${esc(title)}</h2><button class="iconbtn" data-close aria-label="Fechar">${icon('x')}</button></div>${body}</div>`;
  o.addEventListener('mousedown', (e) => { if (e.target === o) closeModal(); });
  o.querySelector('[data-close]').addEventListener('click', closeModal);
  layer().append(o); const f = o.querySelector('input:not([type=hidden]),select,textarea'); if (f && !f.disabled) f.focus();
  onMount?.(o); return o;
}
export const closeModal = () => { layer().querySelectorAll('[data-overlay]').forEach((n) => n.remove()); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
export function confirmDialog({ title, text, confirmLabel = 'Confirmar', danger = false }) {
  return new Promise((resolve) => {
    const o = openModal({ title, size: 'narrow', body: `<p style="margin:0 0 4px;color:#6d5a4e">${esc(text)}</p><div class="actions-end"><button class="btn" data-no>Cancelar</button><button class="btn ${danger ? 'primary' : 'primary'}" data-yes style="${danger ? 'background:var(--red);border-color:var(--red)' : ''}">${esc(confirmLabel)}</button></div>` });
    const done = (v) => { closeModal(); resolve(v); };
    o.querySelector('[data-yes]').addEventListener('click', () => done(true)); o.querySelector('[data-no]').addEventListener('click', () => done(false));
    o.querySelector('[data-close]').addEventListener('click', () => resolve(false));
  });
}

// ----- formulários -----
export function fieldHtml(f, v = {}) {
  const val = v[f.name] ?? f.value ?? '';
  const id = `f_${f.name}`;
  let input;
  if (f.type === 'select') input = `<select id="${id}" name="${f.name}">${f.options.map((o) => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${String(ov) === String(val) ? 'selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`;
  else if (f.type === 'textarea') input = `<textarea id="${id}" name="${f.name}" placeholder="${esc(f.placeholder || '')}">${esc(val)}</textarea>`;
  else if (f.type === 'checkbox') return `<div class="field ${f.full ? 'full' : ''}"><label class="check"><input type="checkbox" name="${f.name}" ${val ? 'checked' : ''}> ${esc(f.label)}</label>${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}</div>`;
  else if (f.type === 'file') input = `<input id="${id}" name="${f.name}" type="file" accept="image/*">`;
  else { const t = ['date', 'time', 'email', 'password', 'tel'].includes(f.type) ? f.type : 'text'; input = `<input id="${id}" name="${f.name}" type="${t}" value="${esc(val)}" placeholder="${esc(f.placeholder || '')}" ${f.type === 'money' || f.type === 'number' ? 'inputmode="decimal"' : ''} ${f.autocomplete ? `autocomplete="${f.autocomplete}"` : ''} ${f.disabled ? 'disabled' : ''}>`; }
  return `<div class="field ${f.full ? 'full' : ''}" data-field="${f.name}"><label for="${id}">${esc(f.label)}${f.required ? ' *' : ''}</label>${input}${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}<span class="err" role="alert"></span></div>`;
}
export const showErrors = (root, errors = {}) => {
  root.querySelectorAll('.field').forEach((f) => { f.classList.remove('invalid'); const e = f.querySelector('.err'); if (e) e.textContent = ''; });
  let first = true;
  for (const [k, m] of Object.entries(errors)) { const f = root.querySelector(`[data-field="${k}"]`); if (f) { f.classList.add('invalid'); f.querySelector('.err').textContent = m; if (first) { f.querySelector('input,select,textarea')?.focus(); first = false; } } }
};
export const readForm = (form) => {
  const out = {};
  for (const el of form.elements) { if (!el.name) continue; if (el.type === 'checkbox') out[el.name] = el.checked; else if (el.type === 'file') out[el.name] = el.files?.[0] || null; else out[el.name] = el.value; }
  return out;
};
/** Modal de formulário genérico. onSubmit(values) pode lançar ValidationError (campos) — o modal fica aberto. */
export function openForm({ title, fields, values = {}, submitLabel = 'Salvar', onSubmit, size = '', intro = '', extra = '', onMount }) {
  const body = `${intro}<form class="form" novalidate>${fields.map((f) => fieldHtml(f, values)).join('')}${extra}<div class="actions-end full" style="grid-column:1/-1"><button type="button" class="btn" data-close2>Cancelar</button><button class="btn primary" type="submit">${esc(submitLabel)}</button></div></form><div class="err" id="formerr" style="color:var(--red);margin-top:8px"></div>`;
  const o = openModal({ title, body, size });
  const form = o.querySelector('form'); o.querySelector('[data-close2]').addEventListener('click', closeModal);
  onMount?.(o, form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const sb = form.querySelector('[type=submit]'); sb.disabled = true; o.querySelector('#formerr').textContent = '';
    try { showErrors(form); await onSubmit(readForm(form), form); }
    catch (err) { if (err instanceof ValidationError) { showErrors(form, err.errors); if (!Object.keys(err.errors).length || err.message !== 'Confira os campos destacados.') o.querySelector('#formerr').textContent = err.message; } else toast(describeError(err), 'err'); }
    finally { sb.disabled = false; }
  });
  return o;
}
export function resizeImage(file, max = 640) {
  return new Promise((resolve, reject) => {
    const r = new FileReader(); r.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    r.onload = () => { const img = new Image(); img.onerror = () => reject(new Error('Arquivo de imagem inválido.')); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); resolve(c.toDataURL('image/jpeg', 0.8)); }; img.src = r.result; };
    r.readAsDataURL(file);
  });
}
