import { esc, icon, brand, fieldHtml, showErrors, readForm, toast, describeError } from './kit.js';
import { ctx, actions } from './ctx.js';
import { DEMO_EMAIL } from '../demo/seed.js';
import { ValidationError } from '../services/index.js';

const mode = () => (ctx.ui.authMode ||= 'login');
export function render() {
  const m = mode(); const acc = ctx.snap.settings.account;
  const forms = {
    login: { title: 'Bem-vinda de volta', sub: 'Entre para continuar organizando sua confeitaria.', fields: [{ name: 'email', label: 'E-mail', type: 'email', value: acc?.email || '', autocomplete: 'email' }, { name: 'password', label: 'Senha', type: 'password', autocomplete: 'current-password' }], submit: 'Entrar' },
    signup: { title: 'Crie sua conta', sub: 'Comece a organizar encomendas, receitas e finanças em minutos.', fields: [{ name: 'name', label: 'Seu nome', full: true, autocomplete: 'name' }, { name: 'business', label: 'Nome da confeitaria', full: true }, { name: 'email', label: 'E-mail', type: 'email', full: true, autocomplete: 'email' }, { name: 'password', label: 'Senha (mín. 8 caracteres)', type: 'password', autocomplete: 'new-password' }, { name: 'confirm', label: 'Confirmar senha', type: 'password', autocomplete: 'new-password' }, { name: 'withSample', label: 'Começar com dados de exemplo para explorar', type: 'checkbox', value: true, full: true }], submit: 'Criar conta' },
    recover: { title: 'Recuperar senha', sub: 'Informe seu e-mail para receber o link de redefinição.', fields: [{ name: 'email', label: 'E-mail', type: 'email', autocomplete: 'email' }], submit: 'Enviar link' },
  }[m];
  return `<div class="auth"><div class="hero"><div>${brand()}<h1>Sua confeitaria<br>mais leve e organizada.</h1><p style="max-width:430px;font-size:16px;opacity:.85">Encomendas, receitas, estoque, preços e caixa em um só lugar — feito para quem vive de doces.</p></div><ul>${['Agenda de encomendas com saldo a receber', 'Receitas com custo real e margem', 'Precificação explicada passo a passo', 'Metas e caixa que você entende'].map((x) => `<li>${icon('check')} ${x}</li>`).join('')}</ul></div>
  <div class="panel"><div class="box"><div class="serif" style="font-size:12px;letter-spacing:1.6px;text-transform:uppercase;color:var(--terra)">${m === 'login' ? 'Entrar' : m === 'signup' ? 'Cadastro' : 'Senha'}</div><h2>${forms.title}</h2><p class="muted" style="margin:0 0 18px">${forms.sub}</p>
  <form class="form" data-form="auth-${m}" novalidate>${forms.fields.map((f) => fieldHtml({ ...f, full: f.full ?? true }, f.value !== undefined ? { [f.name]: f.value } : {})).join('')}<button class="btn primary" style="grid-column:1/-1;justify-content:center" type="submit">${forms.submit}</button></form><div id="authmsg" role="status" class="small" style="margin-top:10px;color:var(--green)"></div>
  <div class="row between small" style="margin-top:16px">${m !== 'login' ? `<a href="#" data-act="auth-mode" data-m="login">Já tenho conta</a>` : `<a href="#" data-act="auth-mode" data-m="recover">Esqueci minha senha</a>`}${m !== 'signup' ? `<a href="#" data-act="auth-mode" data-m="signup">Criar conta</a>` : ''}</div>
  <hr style="border:0;border-top:1px solid var(--line);margin:20px 0"><button class="btn" style="width:100%;justify-content:center" data-act="auth-demo">${icon('spark')} Entrar na conta de demonstração</button>
  <p class="muted small" style="text-align:center;margin:14px 0 0">Ambiente de demonstração · autenticação simulada.<br>Conta de teste: ${DEMO_EMAIL}</p></div></div></div>`;
}
export const forms = {
  'auth-login': async (form) => ctx.svc.login(readForm(form)).then(() => ctx.refresh()),
  'auth-signup': async (form) => { await ctx.svc.signup(readForm(form)); ctx.ui.route = 'assinatura'; await ctx.refresh(); toast('Conta criada. Escolha seu plano para continuar.'); },
  'auth-recover': async (form) => { form.closest('.box').querySelector('#authmsg').textContent = await ctx.svc.recover(readForm(form).email); },
};
Object.assign(actions, {
  'auth-mode': (el, e) => { e.preventDefault(); ctx.ui.authMode = el.dataset.m; ctx.refresh(); },
  'auth-demo': async () => { await ctx.svc.enterDemo(); ctx.ui.route = 'inicio'; await ctx.refresh(); toast('Bem-vinda à demonstração!'); },
});
export const handleAuthSubmit = async (form, name) => {
  try { showErrors(form); await forms[name](form); } catch (e) { if (e instanceof ValidationError) showErrors(form, e.errors); else toast(describeError(e), 'err'); }
};
