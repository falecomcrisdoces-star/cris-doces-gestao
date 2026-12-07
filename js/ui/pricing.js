import { esc, icon, card, pageHead, btn, notice, pill } from './kit.js';
import { ctx, actions, inputs, changes, S } from './ctx.js';
import { money, pct, num } from '../domain/format.js';
import { validatePricing, calcPricing, simulate } from '../domain/pricing.js';
import { recipeCost } from '../domain/recipes.js';

const st = () => (ctx.ui.pricing ||= { recipeId: '', recipeUnit: '8,50', packaging: '0', variable: '0', fees: '8', margin: '30', current: '18' });
const f = (id, label, hint, extra = '') => `<div class="field" data-field="${id}"><label for="p_${id}">${label}</label><input id="p_${id}" data-input="price-calc" data-k="${id}" inputmode="decimal" value="${esc(st()[id])}" ${extra}><span class="hint">${hint}</span><span class="err" role="alert"></span></div>`;
export function render() {
  const s = S(); const p = st();
  if (ctx.ui.pricingRecipe) { applyRecipe(ctx.ui.pricingRecipe); ctx.ui.pricingRecipe = null; }
  return `${pageHead({ eyebrow: 'Preço com consciência', title: 'Precificação', sub: 'Descubra quanto cobrar para cobrir custos, taxas e ainda sobrar a margem que você quer.' })}
  <div class="grid g-main"><div class="stack">${card('Dados do produto', 'Escolha uma receita para puxar o custo, ou digite os valores.', '', `
   <div class="field full" style="margin-bottom:14px"><label for="p_recipe">Receita cadastrada (opcional)</label><select id="p_recipe" data-change="price-recipe"><option value="">— digitar manualmente —</option>${s.recipes.map((r) => `<option value="${r.id}" ${p.recipeId === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></div>
   <div class="form">${f('recipeUnit', 'Custo da receita por unidade (R$)', 'Custo dos ingredientes ÷ rendimento.')}${f('packaging', 'Embalagem extra por unidade (R$)', 'Caixa, fita, etiqueta que não estão na receita.')}${f('variable', 'Outras despesas variáveis por unidade (R$)', 'Entrega, gás proporcional etc.')}${f('fees', 'Taxas sobre a venda (%)', 'Cartão, plataforma, impostos sobre a venda.')}${f('margin', 'Margem desejada (%)', 'Quanto do preço deve sobrar.')}${f('current', 'Preço que você cobra hoje (R$)', 'Para comparar com o sugerido.')}</div>`)}
   ${card('Simulador de margens', 'Veja como o preço muda conforme a margem escolhida.', '', '<div id="sim"></div>')}</div>
  <div class="stack"><div id="result"></div>${card('Como o cálculo funciona', '', '', `<ol class="small" style="margin:0;padding-left:18px;display:grid;gap:7px;color:#6d5a4e"><li><b>Custo unitário</b> = receita + embalagem extra + despesas variáveis.</li><li><b>Preço</b> = custo unitário ÷ (1 − taxas% − margem%). As taxas e a margem são calculadas <i>sobre o preço de venda</i>.</li><li><b>Sobra por unidade</b> = preço − taxas − custo unitário.</li></ol>`)}
   ${notice('<b>Atenção:</b> a sobra calculada aqui é uma <b>margem de contribuição</b>. Ela ainda não desconta despesas fixas (aluguel, energia, seu pró-labore) nem impostos não informados. Não é lucro líquido.', 'warn', 'alert')}</div></div>`;
}
function applyRecipe(id) {
  const r = S().recipes.find((x) => x.id === id); const p = st(); p.recipeId = id || '';
  if (r) { const by = Object.fromEntries(S().stockItems.map((i) => [i.id, i])); const c = recipeCost(r, by); p.recipeUnit = String(c.perUnit).replace('.', ','); p.current = String(r.price).replace('.', ','); }
}
export function update() {
  const root = document.getElementById('result'); if (!root) return;
  const { errors, value } = validatePricing(st());
  document.querySelectorAll('.field[data-field]').forEach((el) => { const k = el.dataset.field; if (!(k in st())) return; el.classList.toggle('invalid', !!errors[k]); el.querySelector('.err').textContent = errors[k] || ''; });
  if (Object.keys(errors).length) { root.innerHTML = card('Resultado', '', '', notice('Corrija os campos destacados para ver o resultado.', 'warn', 'alert')); document.getElementById('sim').innerHTML = ''; return; }
  const r = calcPricing(value); const cur = r.atCurrent;
  root.innerHTML = card('Resultado', 'Atualiza enquanto você digita', '', `<div class="grid g2"><div class="card" style="background:var(--terra-l);border:0"><div class="small muted">Preço sugerido</div><div class="serif" style="font-size:30px;color:var(--terra-d)">${money(r.suggested)}</div><div class="small muted">para ${pct(value.margin, 0)} de margem</div></div><div class="card"><div class="small muted">Custo unitário</div><div class="serif" style="font-size:30px">${money(r.unitCost)}</div><div class="small muted">receita + embalagem + variáveis</div></div></div>
   <div class="list" style="margin-top:14px;gap:8px"><div class="row between"><span>Taxas no preço sugerido</span><b>${money(r.suggestedDetail.feesValue)}</b></div><div class="row between"><span>Sobra por unidade (sugerido)</span><b class="pos">${money(r.suggestedDetail.profit)}</b></div>
   ${cur ? `<hr style="border:0;border-top:1px solid var(--line);width:100%"><div class="row between"><span>Seu preço atual (${money(cur.price)})</span>${pill(`margem ${pct(cur.marginPct, 1)}`, cur.marginPct >= value.margin ? 'ok' : cur.marginPct > 0 ? 'warn' : 'bad')}</div><div class="row between"><span>Sobra por unidade (atual)</span><b class="${cur.profit >= 0 ? 'pos' : 'neg'}">${money(cur.profit)}</b></div>${cur.price < r.suggested ? `<div class="notice warn">${icon('alert')}<div>Seu preço atual está <b>${money(r.suggested - cur.price)}</b> abaixo do sugerido para a margem escolhida.</div></div>` : ''}` : ''}</div>`);
  document.getElementById('sim').innerHTML = `<div class="tablewrap"><table><thead><tr><th>Margem</th><th class="num">Preço</th><th class="num">Sobra/un.</th></tr></thead><tbody>${simulate(value).map((x) => `<tr><td>${x.margin}%</td><td class="num"><b>${Number.isFinite(x.price) ? money(x.price) : '—'}</b></td><td class="num pos">${Number.isFinite(x.profit) ? money(x.profit) : '—'}</td></tr>`).join('')}</tbody></table></div>`;
}
Object.assign(inputs, { 'price-calc': (el) => { st()[el.dataset.k] = el.value; update(); } });
Object.assign(changes, { 'price-recipe': (el) => { applyRecipe(el.value); ctx.refresh(); } });
export const after = update;
export default { id: 'precificacao', label: 'Precificação', icon: 'percent', group: 'Minha confeitaria', render, after };
