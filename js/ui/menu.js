import { esc, icon, card, pageHead, btn, iconBtn, pill, empty, openForm, closeModal, confirmDialog, notice, resizeImage, toast } from './kit.js';
import { ctx, actions, S, run, canWrite } from './ctx.js';
import { money } from '../domain/format.js';

const st = () => (ctx.ui.menu ||= { client: false });
export function render() {
  const s = S(); const set = s.settings; const clientView = st().client;
  const shown = s.menuItems.filter((m) => (clientView ? m.available : true)); const cats = [...new Set(shown.map((m) => m.category || 'Outros'))];
  return `<div class="no-print">${pageHead({ eyebrow: 'Vitrine da sua confeitaria', title: 'Cardápio para clientes', sub: 'Monte as opções, veja como o cliente enxerga e imprima ou salve em PDF para enviar no WhatsApp.', actions: `${btn('Editar apresentação', 'menu-head', { ic: 'edit', write: true })}${btn('Imprimir / PDF', 'menu-print', { ic: 'print' })}${btn('Adicionar opção', 'menu-new', { cls: 'primary', ic: 'plus', write: true })}` })}
  <div class="row between" style="margin-bottom:14px"><div class="tabs" role="tablist"><button class="${clientView ? '' : 'on'}" data-act="menu-view" data-v="edit">Edição</button><button class="${clientView ? 'on' : ''}" data-act="menu-view" data-v="client">${icon('eye')} Visualizar como cliente</button></div><div class="row">${pill(`${s.menuItems.filter((m) => m.available).length} disponíveis`, 'ok')}${s.recipes.length ? btn('Trazer das receitas', 'menu-import', { cls: 'sm', ic: 'book', write: true }) : ''}</div></div></div>
  <section class="card menu-paper"><div style="text-align:center;padding:14px 8px 8px"><div class="eyebrow">${esc(set.businessName)}</div><h1 class="serif" style="font-weight:500;font-size:36px;color:var(--brown);margin:6px 0 8px">${esc(set.menuTitle)}</h1><p class="muted" style="max-width:560px;margin:0 auto">${esc(set.menuSubtitle)}</p></div>
  ${cats.length ? cats.map((cat) => `<div class="menu-cat"><h2>${esc(cat)}</h2><div class="mgrid">${shown.filter((m) => (m.category || 'Outros') === cat).map((m) => `<article class="mitem" style="${!m.available ? 'opacity:.55' : ''}">${m.photo ? `<img src="${m.photo}" alt="${esc(m.name)}">` : `<div class="ph">${icon('image')}</div>`}<div style="flex:1;min-width:0"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start"><h4>${esc(m.name)}</h4><span class="price">${money(m.price)}</span></div><p>${esc(m.description)}</p>${!clientView ? `<div class="row no-print" style="margin-top:8px;gap:2px">${m.available ? pill('Disponível', 'ok') : pill('Oculto', 'muted')}${iconBtn('edit', 'menu-edit', 'Editar', { data: `data-id="${m.id}"` })}${iconBtn(m.available ? 'eyeoff' : 'eye', 'menu-toggle', m.available ? 'Ocultar' : 'Exibir', { data: `data-id="${m.id}"` })}${iconBtn('trash', 'menu-delete', 'Excluir', { data: `data-id="${m.id}"`, cls: 'danger' })}</div>` : ''}</div></article>`).join('')}</div></div>`).join('') : empty({ icon: 'list', title: 'Seu cardápio está vazio', text: 'Adicione sua primeira opção ou traga seus produtos já cadastrados em Receitas.', action: `<div class="row" style="justify-content:center">${btn('Adicionar opção', 'menu-new', { cls: 'primary', ic: 'plus', write: true })}${s.recipes.length ? btn('Trazer das receitas', 'menu-import', { ic: 'book', write: true }) : ''}</div>` })}
  <div style="text-align:center;border-top:1px solid var(--line);padding:16px 8px 4px;color:var(--terra-d);font-size:13px">${esc(set.menuNote)}</div></section>
  <div class="no-print" style="margin-top:14px">${notice('O link público para compartilhar o cardápio será ativado na versão online. Por enquanto, use <b>Imprimir / PDF</b> e envie o arquivo pelo WhatsApp.', 'info')}</div>`;
}
const fields = [
  { name: 'name', label: 'Nome do produto', required: true, full: true }, { name: 'category', label: 'Categoria', placeholder: 'Bolos, Fatias, Bombons…' }, { name: 'price', label: 'Preço (R$)', type: 'money', required: true, placeholder: '0,00' },
  { name: 'description', label: 'Descrição para o cliente', type: 'textarea', full: true }, { name: 'photoFile', label: 'Foto do produto', type: 'file', full: true, hint: 'Opcional. A imagem é reduzida automaticamente.' }, { name: 'available', label: 'Disponível no cardápio', type: 'checkbox', value: true, full: true },
];
function openItem(m = null) {
  openForm({ title: m ? 'Editar opção' : 'Nova opção', fields, values: m ? { ...m, price: String(m.price).replace('.', ',') } : { available: true, category: 'Bolos' }, extra: m?.photo ? `<div class="field full"><label class="check"><input type="checkbox" name="removePhoto"> Remover foto atual</label></div>` : '',
    onSubmit: async (raw) => {
      let photo = m?.photo || null; if (raw.removePhoto) photo = null;
      if (raw.photoFile) { try { photo = await resizeImage(raw.photoFile); } catch (e) { toast(e.message, 'err'); return; } }
      await run(() => ctx.svc.saveMenuItem({ ...raw, photo }, m?.id), m ? 'Cardápio atualizado.' : 'Opção adicionada ao cardápio.'); closeModal();
    } });
}
Object.assign(actions, {
  'menu-new': () => openItem(), 'menu-edit': (el) => openItem(S().menuItems.find((m) => m.id === el.dataset.id)),
  'menu-view': (el) => { st().client = el.dataset.v === 'client'; ctx.refresh(); },
  'menu-toggle': (el) => run(() => ctx.svc.toggleMenuItem(el.dataset.id), 'Disponibilidade atualizada.'),
  'menu-delete': async (el) => { const m = S().menuItems.find((x) => x.id === el.dataset.id); if (await confirmDialog({ title: 'Excluir do cardápio?', text: `“${m.name}” será removido do cardápio.`, confirmLabel: 'Excluir', danger: true })) run(() => ctx.svc.deleteMenuItem(m.id), 'Opção removida.'); },
  'menu-import': () => run(() => ctx.svc.importMenuFromRecipes(), (n) => (n ? `${n} produto(s) adicionados ao cardápio.` : 'Todos os seus produtos já estão no cardápio.')),
  'menu-head': () => { const set = S().settings; openForm({ title: 'Apresentação do cardápio', fields: [{ name: 'menuTitle', label: 'Título', full: true, value: set.menuTitle }, { name: 'menuSubtitle', label: 'Texto de apresentação', type: 'textarea', full: true, value: set.menuSubtitle }, { name: 'menuNote', label: 'Rodapé', type: 'textarea', full: true, value: set.menuNote }], values: set, onSubmit: async (raw) => { await run(() => ctx.svc.updateSettings({ menuTitle: raw.menuTitle.trim() || 'Nosso cardápio', menuSubtitle: raw.menuSubtitle, menuNote: raw.menuNote }), 'Apresentação atualizada.'); closeModal(); } }); },
  'menu-print': () => { st().client = true; ctx.refresh(); setTimeout(() => { try { window.print(); } catch (e) { toast('A impressão não está disponível nesta janela. Abra o aplicativo em uma aba própria do navegador e use Imprimir → Salvar como PDF.', 'err'); } }, 150); },
});
export default { id: 'cardapio', label: 'Cardápio para clientes', icon: 'list', group: 'Minha confeitaria', render };
