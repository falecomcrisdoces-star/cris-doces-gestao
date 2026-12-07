// Regras da comunidade: aviso da administradora e publicações com fotos.
export const POST_TYPES = { texto: 'Mensagem', conquista: 'Conquista', 'antes-depois': 'Antes e depois' };
export const CONSENT_TEXT = 'Autorizo a divulgação das imagens e do depoimento nesta comunidade.';
export const MAX_PHOTO_CHARS = 700000; // ~500 KB por foto (já reduzida pelo app)
export const MAX_GALLERY = 3;

export const safeUrl = (u) => { try { const x = new URL(String(u ?? '').trim()); return x.protocol === 'https:' ? x.href : null; } catch { return null; } };
export function isYoutube(u) {
  const s = safeUrl(u); if (!s) return false; const h = new URL(s).hostname.replace(/^(www|m)\./, ''); return h === 'youtube.com' || h === 'youtu.be';
}
export const whatsappUrl = (phone) => { const d = String(phone ?? '').replace(/\D/g, ''); return d.length >= 10 && d.length <= 13 ? `https://wa.me/${d.startsWith('55') ? d : '55' + d}` : null; };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateAnnouncement(raw) {
  const errors = {}; const title = String(raw.title ?? '').trim(); const text = String(raw.text ?? '').trim();
  if (!title) errors.title = 'Escreva um título para o aviso.'; else if (title.length > 80) errors.title = 'Use até 80 caracteres no título.';
  if (text.length > 500) errors.text = 'Use até 500 caracteres no texto.';
  const youtubeUrl = String(raw.youtubeUrl ?? '').trim();
  if (youtubeUrl && !isYoutube(youtubeUrl)) errors.youtubeUrl = 'Cole um link do YouTube que comece com https:// (youtube.com ou youtu.be).';
  const contactKind = ['whatsapp', 'email', 'none'].includes(raw.contactKind) ? raw.contactKind : 'none'; const contact = String(raw.contact ?? '').trim();
  if (contactKind === 'whatsapp' && !whatsappUrl(contact)) errors.contact = 'Informe o WhatsApp com DDD (ex.: (11) 91234-5678).';
  if (contactKind === 'email' && !EMAIL.test(contact)) errors.contact = 'Informe um e-mail válido.';
  return { errors, value: { on: raw.on !== false && raw.on !== 'false', title, text, youtubeUrl: youtubeUrl ? safeUrl(youtubeUrl) : '', contactKind, contact: contactKind === 'none' ? '' : contact } };
}
export function contactLink(a) {
  if (!a || a.contactKind === 'none' || !a.contact) return null;
  return a.contactKind === 'whatsapp' ? { label: 'Falar no WhatsApp', href: whatsappUrl(a.contact), text: a.contact } : { label: 'Enviar e-mail', href: `mailto:${a.contact}`, text: a.contact };
}
const isImg = (s) => typeof s === 'string' && /^data:image\/(jpeg|png|webp|gif|svg\+xml)[;,]/.test(s) && s.length <= MAX_PHOTO_CHARS;

export function validatePost(raw) {
  const errors = {}; const type = raw.type in POST_TYPES ? raw.type : 'texto'; const text = String(raw.text ?? '').trim(); const photos = (raw.photos || []).filter(Boolean);
  if (text.length < 3) errors.text = type === 'texto' ? 'Escreva algo para publicar.' : 'Conte um pouco sobre sua conquista (mín. 3 letras).'; else if (text.length > 600) errors.text = 'Use até 600 caracteres.';
  if (type === 'antes-depois' && photos.length !== 2) errors.photos = 'Envie a foto do “antes” e a do “depois”.';
  if (type === 'conquista' && (photos.length < 1 || photos.length > MAX_GALLERY)) errors.photos = `Envie de 1 a ${MAX_GALLERY} fotos.`;
  if (type === 'texto' && photos.length) errors.photos = 'Mensagens simples não levam fotos.';
  if (photos.some((p) => !isImg(p))) errors.photos = 'Alguma imagem é inválida ou muito grande. Tente outra foto.';
  if (photos.length && !raw.consent) errors.consent = 'É preciso autorizar a divulgação das imagens para publicar.';
  return { errors, value: { type, text, photos: type === 'texto' ? [] : photos, consent: !!raw.consent && photos.length > 0 } };
}
