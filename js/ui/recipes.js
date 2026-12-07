import { esc, icon, stat, card, pageHead, btn, iconBtn, pill, empty, openForm, openModal, closeModal, confirmDialog, fieldHtml, notice } from './kit.js';
import { ctx, actions, S, run } from './ctx.js';
import { money, num, pct } from '../domain/format.js';
import { recipeCost, CATEGORIES } from '../domain/recipes.js';

const byId = () => Object.fromEntries(S().stockItems.map((i) => [i.id, i]));
const costOf = (r) => recipeCost(r, byId());
const tone = (m) => (m >= 50 ? 'ok' : m >= 30 ? 'warn' : 'bad');
export function render() {
  const s = S(); const rows = s.recipes.map((r) => ({ r, c: costOf(r) }));
  const best = rows.length ? rows.reduce((a, b) => (b.c.margin > a.c.margin ? b : a)) : null; const avg = rows.length ? rows.reduce((t, x) => t + x.c.margin, 0) / rows.length : 0;
  return `${pageHead({ eyebrow: 'Seu catálogo', title: 'Produtos & receitas', sub: 'Fichas técnicas ligadas ao estoque: o custo se atualiza quando o preço dos ingredientes muda.', actions: btn('Novo produto', 'recipe-new', { cls: 'primary', ic: 'plus', write: true }) })}
  <div class="grid g3" style="margin-bottom:16px">${stat({ label: 'Produtos cadastrados', value: rows.length, icon: 'book', foot: 'Receitas no seu catálogo' })}${stat({ label: 'Margem média', value: rows.length ? pct(avg, 0) : '—', icon: 'percent', foot: 'Preço menos custo, sobre o preço', tone: 'green' })}${stat({ label: 'Maior margem', value: best ? pct(best.c.margin, 0) : '—', icon: 'trend', foot: best ? esc(best.r.name) : 'Cadastre uma receita', tone: 'amber' })}</div>
  ${card('Meu catálogo', 'Margem bruta = (preço − custo) ÷ preço. Não inclui despesas fixas.', '', rows.length ? `<div class="tablewrap"><table><thead><tr><th>Produto</th><th>Categoria</th><th>Rendimento</th><th class="num">Custo/un.</th><th class="num">Preço</th><th class="num">Margem</th><th></th></tr></thead><tbody>${rows.map(({ r, c }) => `<tr><td><b>${esc(r.name)}</b><div class="muted small">${esc(r.description || '')}</div></td><td>${esc(r.category)}</td><td>${num(r.yieldQty)} ${esc(r.yieldUnit)}</td><td class="num">${money(c.perUnit)}</td><td class="num"><b>${money(r.price)}</b></td><td class="num">${pill(pct(c.margin, 0), tone(c.margin))}</td><td style="white-space:nowrap;text-align:right">${iconBtn('eye', 'recipe-view', 'Ficha técnica', { data: `data-id="${r.id}"`, write: false })}${iconBtn('edit', 'recipe-edit', 'Editar', { data: `data-id="${r.id}"` })}${iconBtn('copy', 'recipe-dup', 'Duplicar', { data: `data-id="${r.id}"` })}${iconBtn('trash', 'recipe-delete', 'Excluir', { data: `data-id="${r.id}"`, cls: 'danger' })}</td></tr>`).join('')}</tbody></table></div>` : empty({ icon: 'book', title: 'Nenhum produto ainda', text: s.stockItems.length ? 'Crie sua primeira receita escolhendo os ingredientes do estoque.' : 'Comece cadastrando seus ingredientes e embalagens no Estoque; depois monte a receita.', action: s.stockItems.length ? btn('Criar receita', 'recipe-new', { cls: 'primary', ic: 'plus', write: true }) : btn('Ir para o estoque', 'go', { cls: 'primary', data: 'data-to="estoque"' }) }))}`;
}
const lineRow = (l = {}) => `<div class="ln"><select data-item aria-label="Ingrediente"><option value="">Escolher…</option>${S().stockItems.map((i) => `<option value="${i.id}" ${i.id === l.itemId ? 'selected' : ''}>${esc(i.name)} (${esc(i.unit)})</option>`).join('')}</select><input data-qty inputmode="decimal" placeholder="Qtd." value="${esc(l.qty ?? '')}" aria-label="Quantidade"><span class="lc small muted" data-cost>—</span><button type="button" class="iconbtn danger" data-rm aria-label="Remover">${icon('x')}</button></div>`;
export function openRecipe(r = null, preset = null) {
  if (!S().stockItems.length) { ctx.go('estoque'); return import('./kit.js').then((k) => k.toast('Cadastre ao menos um ingrediente no estoque antes de criar receitas.', 'err')); }
  const lines = r?.lines?.length ? r.lines : [{}];
  const fields = [
    { name: 'name', label: 'Nome do produto', required: true, full: true }, { name: 'category', label: 'Categoria', type: 'select', options: CATEGORIES },
    { name: 'price', label: 'Preço de venda por unidade (R$)', type: 'money', placeholder: '0,00' }, { name: 'yieldQty', label: 'Rendimento da receita', type: 'number', required: true, placeholder: '12' },
    { name: 'yieldUnit', label: 'Unidade do rendimento', placeholder: 'fatias, un, bolo…', value: 'un' }, { name: 'description', label: 'Descrição', full: true }, { name: 'notes', label: 'Modo de preparo / observações', type: 'textarea', full: true },
  ];
  const extra = `<div class="field full" data-field="lines"><label>Ingredientes e embalagens da receita *</label><div class="lines" id="lines">${lines.map(lineRow).join('')}</div><button type="button" class="btn sm" id="addline" style="justify-self:start">${icon('plus')} Adicionar ingrediente</button><span class="hint">As quantidades usam a unidade do item no estoque. O custo vem do estoque.</span><span class="err"></span></div><div class="field full"><div class="notice info" id="preview">${icon('info')}<div>Custo total: <b>—</b></div></div></div>`;
  openForm({ title: r ? 'Editar produto' : 'Novo produto', size: 'wide', fields, values: r ? { ...r, price: String(r.price).replace('.', ','), yieldQty: String(r.yieldQty) } : { category: 'Bolos', yieldUnit: 'un', ...(preset || {}) }, extra, submitLabel: r ? 'Salvar alterações' : 'Salvar produto',
    onMount: (o, form) => {
      const box = o.querySelector('#lines');
      const readLines = () => [...box.querySelectorAll('.ln')].map((ln) => ({ itemId: ln.querySelector('[data-item]').value, qty: ln.querySelector('[data-qty]').value }));
      const upd = () => {
        const by = byId(); const parsed = readLines().map((l) => ({ itemId: l.itemId, qty: Number(String(l.qty).replace(',', '.')) || 0 }));
        box.querySelectorAll('.ln').forEach((ln, i) => { const it = by[parsed[i].itemId]; ln.querySelector('[data-cost]').textContent = it ? money(it.unitCost * parsed[i].qty) : '—'; });
        const y = Number(String(form.yieldQty.value).replace(',', '.')) || 0; const price = Number(String(form.price.value).replace(/\./g, '').replace(',', '.')) || 0;
        const c = recipeCost({ lines: parsed.filter((l) => l.itemId), yieldQty: y, price }, by);
        o.querySelector('#preview div').innerHTML = `Custo total: <b>${money(c.total)}</b> (ingredientes ${money(c.ingredients)} + embalagens ${money(c.packaging)}) · Custo por unidade: <b>${y ? money(c.perUnit) : '—'}</b>${price && y ? ` · Margem: <b>${pct(c.margin, 0)}</b>` : ''}`;
      };
      o.addEventListener('input', upd); o.addEventListener('change', upd);
      o.querySelector('#addline').addEventListener('click', () => { box.insertAdjacentHTML('beforeend', lineRow()); upd(); });
      box.addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) { if (box.children.length > 1) b.closest('.ln').remove(); else { b.closest('.ln').querySelector('[data-qty]').value = ''; b.closest('.ln').querySelector('[data-item]').value = ''; } upd(); } });
      form._readLines = readLines; upd();
    },
    onSubmit: async (raw, form) => { await run(() => ctx.svc.saveRecipe({ ...raw, lines: form._readLines() }, r?.id), r ? 'Produto atualizado.' : 'Produto criado.'); closeModal(); } });
}
function openSheet(r) {
  const c = costOf(r);
  openModal({ title: `Ficha técnica · ${r.name}`, size: 'wide', body: `<p class="muted" style="margin-top:0">${esc(r.description || '')}</p><div class="tablewrap"><table><thead><tr><th>Ingrediente / embalagem</th><th class="num">Quantidade</th><th class="num">Custo unit.</th><th class="num">Custo</th></tr></thead><tbody>${c.lines.map((l) => `<tr><td>${esc(l.item?.name || 'Item removido')}${l.item?.kind === 'Embalagem' ? ' ' + pill('embalagem') : ''}</td><td class="num">${num(l.qty, 3)} ${esc(l.item?.unit || '')}</td><td class="num">${money(l.item?.unitCost || 0)}</td><td class="num">${money(l.cost)}</td></tr>`).join('')}</tbody></table></div>
  <div class="grid g3" style="margin-top:14px"><div class="card"><div class="muted small">Custo total</div><b class="serif" style="font-size:20px">${money(c.total)}</b></div><div class="card"><div class="muted small">Custo por ${esc(r.yieldUnit)}</div><b class="serif" style="font-size:20px">${money(c.perUnit)}</b></div><div class="card"><div class="muted small">Margem bruta</div><b class="serif" style="font-size:20px">${pct(c.margin, 0)}</b></div></div>
  ${r.notes ? `<h4 class="serif">Modo de preparo</h4><p style="white-space:pre-wrap">${esc(r.notes)}</p>` : ''}<div class="actions-end"><button class="btn" data-act="go" data-to="precificacao" data-recipe="${r.id}">${icon('percent')} Simular preço</button></div>` });
}
Object.assign(actions, {
  'recipe-new': () => openRecipe(), 'recipe-edit': (el) => openRecipe(S().recipes.find((r) => r.id === el.dataset.id)), 'recipe-view': (el) => openSheet(S().recipes.find((r) => r.id === el.dataset.id)),
  'recipe-dup': (el) => run(() => ctx.svc.duplicateRecipe(el.dataset.id), 'Receita duplicada. Edite o nome e os ajustes.'),
  'recipe-delete': async (el) => { const r = S().recipes.find((x) => x.id === el.dataset.id); if (await confirmDialog({ title: 'Excluir produto?', text: `“${r.name}” e sua ficha técnica serão removidos.`, confirmLabel: 'Excluir', danger: true })) run(() => ctx.svc.deleteRecipe(r.id), 'Produto excluído.'); },
});
export default { id: 'receitas', label: 'Produtos & receitas', icon: 'book', group: 'Minha confeitaria', render };
