import { can, READONLY_MESSAGE } from '../domain/billing.js';
import { toast, describeError } from './kit.js';
export const ctx = { svc: null, snap: null, ui: {}, repoKind: '', refresh: async () => {}, go: () => {} };
export const actions = {};      // data-act="nome"  → (el, event)
export const inputs = {};       // data-input="nome" → (el, event)
export const changes = {};      // data-change="nome" → (el, event)
export const canWrite = () => can(ctx.snap.settings.subscription.state, 'write');
export const S = () => ctx.snap;
/** Executa uma operação de serviço, atualiza a tela e mostra o resultado. Retorna true se deu certo. */
export async function run(fn, okMsg) {
  try { const r = await fn(); await ctx.refresh(); if (okMsg) toast(typeof okMsg === 'function' ? okMsg(r) : okMsg); return true; }
  catch (e) { toast(describeError(e), 'err'); if (e && e.errors) throw e; return false; }
}
export { READONLY_MESSAGE };
