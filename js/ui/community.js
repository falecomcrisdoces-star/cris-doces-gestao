import { esc, icon, card, pageHead, btn, iconBtn, pill, empty, notice, toast, openForm, openModal, closeModal, confirmDialog, resizeImage } from './kit.js';
import { ctx, actions, inputs, changes, S, run } from './ctx.js';
import { can } from '../domain/billing.js';
import { formatBR } from '../domain/dates.js';
import { POST_TYPES, CONSENT_TEXT, contactLink, MAX_GALLERY } from '../domain/community.js';

const st = () => (ctx.ui.comm ||= { type: 'texto', text: '', photos: [], consent: false });
const slots = (type) => (type === 'antes-depois' ? ['Antes', 'Depois'] : type === 'conquista' ? Array.from({ length: MAX_GALLERY }, (_, i) => `Foto ${i + 1}`) : []);
const isAdmin = () => S().settings.communityRole === 'admin';

function announcement() {
  const a = S().settings.announcement; const admin = isAdmin();
  if (!a || !a.on) return admin ? `<section class="card" style="border:2px dashed var(--line);box-shadow:none;text-align:center"><b>Aviso para a comunidade</b><p class="muted" style="margin:6px 0 12px">Avise sobre lives, vídeos e novidades. Ele fica fixo no topo para todas as alunas.</p>${btn('Criar aviso', 'ann-edit', { cls: 'primary', ic: 'plus', write: true })}</section>` : '';
  const c = contactLink(a);
  return `<section class="card" style="background:linear-gradient(135deg,#f6e4da,#f3d2bf);border:0"><div class="row between" style="align-items:flex-start"><div style="min-width:0"><div class="eyebrow">${icon('spark')} Aviso importante</div><h2 class="serif" style="font-weight:500;font-size:26px;color:var(--brown);margin:2px 0 6px">${esc(a.title)}</h2>${a.text ? `<p style="margin:0 0 14px;max-width:640px;white-space:pre-wrap">${esc(a.text)}</p>` : ''}<div class="row">${a.youtubeUrl ? `<a class="btn primary" href="${esc(a.youtubeUrl)}" target="_blank" rel="noopener noreferrer">${icon('eye')} Assistir no YouTube</a>` : ''}${c ? `<a class="btn" href="${esc(c.href)}" target="_blank" rel="noopener noreferrer">${icon('phone')} ${esc(c.label)}</a><span class="small muted">${esc(c.text)}</span>` : ''}</div></div>${admin ? btn('Editar aviso', 'ann-edit', { cls: 'sm', ic: 'edit', write: true }) : ''}</div></section>`;
}
function composer() {
  const c = st(); const sl = slots(c.type);
  return card('Compartilhe sua conquista', 'Mostre seu antes e depois, comemore uma encomenda ou conte uma novidade.', '', `<div class="tabs" style="margin-bottom:12px">${Object.entries(POST_TYPES).map(([k, l]) => `<button type="button" class="${c.type === k ? 'on' : ''}" data-act="comm-type" data-v="${k}">${l}</button>`).join('')}</div>
  <form data-form="post" novalidate><textarea name="text" data-input="comm-text" placeholder="${c.type === 'antes-depois' ? 'Conte sua evolução: o que mudou do antes para o depois?' : 'O que você quer compartilhar hoje?'}" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px 12px;min-height:72px;resize:vertical;background:#fffdfa" aria-label="Texto da publicação">${esc(c.text)}</textarea>
  ${sl.length ? `<div class="grid ${sl.length === 2 ? 'g2' : 'g3'}" style="margin-top:12px">${sl.map((label, i) => `<div class="field"><label>${label}${c.type === 'antes-depois' || i === 0 ? ' *' : ''}</label>${c.photos[i] ? `<div style="position:relative"><img src="${c.photos[i]}" alt="${label}" style="width:100%;height:130px;object-fit:cover;border-radius:12px;border:1px solid var(--line)"><button type="button" class="iconbtn" data-act="comm-photo-rm" data-i="${i}" aria-label="Remover foto" style="position:absolute;top:6px;right:6px;background:#fff">${icon('x')}</button></div>` : `<label style="display:grid;place-items:center;height:130px;border:1.5px dashed var(--line);border-radius:12px;cursor:pointer;color:var(--muted);text-align:center;font-size:13px;background:#fffdfa">${icon('image')}<span>Escolher foto</span><input type="file" accept="image/*" data-change="comm-file" data-i="${i}" style="display:none" aria-label="${label}"></label>`}</div>`).join('')}</div>
  <label class="check" style="margin-top:12px;align-items:flex-start"><input type="checkbox" data-change="comm-consent" ${c.consent ? 'checked' : ''} style="margin-top:3px"><span class="small">${CONSENT_TEXT}</span></label>` : ''}
  <div class="row between" style="margin-top:12px"><span class="muted small">Publicado na hora. Sua foto é reduzida automaticamente.</span><button class="btn primary" type="submit">Publicar</button></div><div class="err" id="posterr" style="color:var(--red);margin-top:6px;font-size:13px" role="alert"></div></form>`);
}
function photos(p) {
  if (!p.photos?.length) return '';
  const labels = p.type === 'antes-depois' ? ['Antes', 'Depois'] : [];
  return `<div class="grid ${p.photos.length === 1 ? '' : p.photos.length === 2 ? 'g2' : 'g3'}" style="margin:10px 0;max-width:560px">${p.photos.map((src, i) => `<figure style="margin:0;position:relative"><img src="${src}" alt="${labels[i] || 'Foto da publicação'}" data-act="photo-open" data-id="${p.id}" data-i="${i}" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:13px;border:1px solid var(--line);cursor:zoom-in">${labels[i] ? `<figcaption class="pill ${i ? 'ok' : ''}" style="position:absolute;left:8px;top:8px;background:rgba(255,255,255,.92)">${labels[i]}</figcaption>` : ''}</figure>`).join('')}</div>`;
}
export function render() {
  const s = S(); const allowed = can(s.settings.subscription.state, 'community'); const admin = isAdmin();
  const posts = [...s.posts].sort((a, b) => (b.pinned - a.pinned) || b.createdAt.localeCompare(a.createdAt));
  return `${pageHead({ eyebrow: 'Aprender e crescer junto', title: 'Comunidade', sub: 'Compartilhe conquistas, mostre seu antes e depois e acompanhe os avisos da Cris.', actions: `<span class="pill ${admin ? 'info' : ''}">${admin ? 'Visão: Administradora' : 'Visão: Aluna'}</span>${btn('Trocar visão', 'comm-role', { cls: 'sm', ic: 'user' })}` })}
  ${notice('<b>Comunidade demonstrativa.</b> Nesta versão as publicações e fotos ficam apenas neste navegador — não há conversa entre usuárias reais. Na versão online, tudo será compartilhado entre as assinantes. “Trocar visão” serve só para a demonstração.', 'info')}
  <div class="stack" style="margin-top:16px">${announcement()}
  ${allowed ? composer() : notice('O acesso à comunidade está bloqueado enquanto a assinatura não estiver regular.', 'warn', 'lock')}
  ${posts.length ? posts.map((p) => `<section class="card"><div class="post"><div class="av">${esc(p.author.slice(0, 1))}</div><div style="flex:1;min-width:0"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start"><div class="row"><b>${esc(p.author)}</b>${p.role ? pill(p.role, p.pinned ? 'info' : '') : ''}${p.type && p.type !== 'texto' ? pill(POST_TYPES[p.type], 'ok') : ''}${p.pinned ? pill('Fixada', 'info') : ''}${p.demo ? pill('exemplo', 'muted') : ''}<span class="muted small">${formatBR(p.createdAt)}</span></div><div class="row" style="gap:0;flex-wrap:nowrap">${admin ? iconBtn('target', 'post-pin', p.pinned ? 'Desafixar' : 'Fixar no topo', { data: `data-id="${p.id}"`, write: false }) : ''}${allowed && (admin || p.mine) ? iconBtn('trash', 'post-delete', 'Excluir publicação', { data: `data-id="${p.id}"`, cls: 'danger', write: false }) : ''}</div></div><p style="margin:8px 0;white-space:pre-wrap">${esc(p.text)}</p>${photos(p)}<div class="row"><button class="btn sm ${p.liked ? 'primary' : ''}" data-act="post-like" data-id="${p.id}">${icon('heart')} ${p.likes}</button><span class="muted small">${p.comments.length} comentário(s)</span></div>${p.comments.map((c) => `<div class="comment"><b>${esc(c.author)}</b> · <span class="muted">${formatBR(c.createdAt)}</span><div>${esc(c.text)}</div></div>`).join('')}${allowed ? `<form data-form="comment" data-id="${p.id}" class="row" style="margin-top:10px;flex-wrap:nowrap"><input name="text" placeholder="Escreva um comentário…" aria-label="Comentário" style="flex:1;border:1px solid var(--line);border-radius:11px;padding:8px 11px;background:#fffdfa"><button class="btn sm" type="submit">Comentar</button></form>` : ''}</div></div></section>`).join('') : card('', '', '', empty({ icon: 'heart', title: 'Nenhuma publicação ainda', text: 'Seja a primeira a compartilhar uma conquista.' }))}
  <section class="card" style="background:var(--green-l);border:0"><b>Desafio da semana</b><p style="margin:6px 0 12px">Escolha um produto, calcule o custo real e confira se seu preço paga o trabalho e os custos do negócio.</p>${btn('Abrir calculadora de preço', 'go', { data: 'data-to="precificacao"' })}</section></div>`;
}
function openAnnouncement() {
  const a = S().settings.announcement || { on: true, contactKind: 'whatsapp' };
  openForm({ title: 'Aviso da comunidade', values: a, size: '', fields: [{ name: 'on', label: 'Mostrar o aviso no topo da comunidade', type: 'checkbox', full: true }, { name: 'title', label: 'Título', required: true, full: true, placeholder: 'Ex.: Live toda quinta-feira, às 20h' }, { name: 'text', label: 'Texto do aviso', type: 'textarea', full: true, placeholder: 'Dia, horário, assunto da live…' }, { name: 'youtubeUrl', label: 'Link do YouTube (live ou vídeo)', full: true, placeholder: 'https://www.youtube.com/…', hint: 'Opcional. Precisa começar com https://' }, { name: 'contactKind', label: 'Contato', type: 'select', options: [['whatsapp', 'WhatsApp'], ['email', 'E-mail'], ['none', 'Sem contato']] }, { name: 'contact', label: 'WhatsApp ou e-mail', placeholder: '(11) 91234-5678' }],
    onSubmit: async (raw) => { await run(() => ctx.svc.saveAnnouncement(raw), 'Aviso atualizado.'); closeModal(); } });
}
const redraw = () => ctx.refresh();
Object.assign(actions, {
  'post-like': (el) => ctx.svc.toggleLike(el.dataset.id).then(redraw),
  'post-delete': async (el) => { if (await confirmDialog({ title: 'Excluir publicação?', text: 'A publicação e as fotos serão removidas.', confirmLabel: 'Excluir', danger: true })) run(() => ctx.svc.deletePost(el.dataset.id), 'Publicação excluída.'); },
  'post-pin': (el) => run(() => ctx.svc.togglePin(el.dataset.id), 'Publicação atualizada.'),
  'ann-edit': openAnnouncement,
  'comm-role': () => run(() => ctx.svc.setCommunityRole(isAdmin() ? 'aluna' : 'admin'), () => (isAdmin() ? 'Agora você vê como aluna.' : 'Agora você vê como administradora.')),
  'comm-type': (el) => { const c = st(); c.type = el.dataset.v; c.photos = []; c.consent = false; redraw(); },
  'comm-photo-rm': (el) => { st().photos[Number(el.dataset.i)] = null; redraw(); },
  'photo-open': (el) => { const p = S().posts.find((x) => x.id === el.dataset.id); openModal({ title: p.type === 'antes-depois' ? (el.dataset.i === '0' ? 'Antes' : 'Depois') : 'Foto', size: 'wide', body: `<img src="${p.photos[Number(el.dataset.i)]}" alt="Foto ampliada" style="width:100%;border-radius:14px">` }); },
});
Object.assign(inputs, { 'comm-text': (el) => { st().text = el.value; } });
Object.assign(changes, {
  'comm-consent': (el) => { st().consent = el.checked; },
  'comm-file': async (el) => { const f = el.files?.[0]; if (!f) return; try { st().photos[Number(el.dataset.i)] = await resizeImage(f, 900); redraw(); } catch (e) { toast(e.message, 'err'); } },
});
export const forms = {
  post: async (form) => {
    const c = st(); const err = form.querySelector('#posterr'); err.textContent = '';
    try {
      await ctx.svc.addPost({ type: c.type, text: form.text.value, photos: slots(c.type).map((_, i) => c.photos[i]).filter(Boolean), consent: c.consent });
      ctx.ui.comm = null; await ctx.refresh(); toast('Publicado!');
    } catch (e) { if (e.errors) err.textContent = Object.values(e.errors).join(' '); else toast(e.message || 'Não foi possível publicar.', 'err'); }
  },
  comment: async (form) => { await run(() => ctx.svc.addComment(form.dataset.id, form.text.value), 'Comentário enviado.').catch(() => false); },
};
export default { id: 'comunidade', label: 'Comunidade', icon: 'heart', group: 'Comunidade', render, forms };
