import { round2 } from './format.js';

// Preços planejados (fase comercial). Nada aqui cobra de verdade.
export const PLAN_CONFIG = {
  mensal: { id: 'mensal', name: 'Plano mensal', firstMonth: 7.99, monthly: 14.0, autoRenew: true },
  anual: { id: 'anual', name: 'Plano anual', list: 168.0, discount: 0.2, autoRenew: false },
};
export const annualPrice = () => round2(PLAN_CONFIG.anual.list * (1 - PLAN_CONFIG.anual.discount)); // 134,40
export const annualPerMonth = () => round2(annualPrice() / 12); // 11,20
/** Valor da próxima cobrança simulada. */
export const chargeFor = (plan, paidCount) => (plan === 'anual' ? annualPrice() : paidCount === 0 ? PLAN_CONFIG.mensal.firstMonth : PLAN_CONFIG.mensal.monthly);

export const SUB_STATES = {
  ativa: { label: 'Assinatura ativa', tone: 'ok', can: { read: 1, write: 1, community: 1, export: 1 }, banner: null },
  reativada: { label: 'Assinatura reativada', tone: 'ok', can: { read: 1, write: 1, community: 1, export: 1 }, banner: null },
  pendente: { label: 'Pagamento pendente', tone: 'warn', can: { read: 1, write: 1, community: 1, export: 1 }, banner: 'Seu pagamento ainda não foi confirmado. Você continua com acesso completo enquanto aguardamos.' },
  recusado: { label: 'Pagamento recusado', tone: 'bad', can: { read: 1, write: 1, community: 1, export: 1 }, banner: 'Não conseguimos processar seu pagamento. Atualize a forma de pagamento para evitar a suspensão.' },
  tolerancia: { label: 'Período de tolerância', tone: 'warn', can: { read: 1, write: 1, community: 1, export: 1 }, banner: 'Sua assinatura venceu. Regularize em até 3 dias para manter o acesso completo.' },
  suspenso: { label: 'Acesso suspenso', tone: 'bad', can: { read: 1, write: 0, community: 0, export: 1 }, banner: 'Acesso suspenso: você pode consultar e exportar seus dados, mas não editar. Regularize para voltar a editar.' },
  cancelado: { label: 'Assinatura cancelada', tone: 'muted', can: { read: 1, write: 0, community: 0, export: 1 }, banner: 'Assinatura cancelada. Seus dados continuam guardados para consulta. Reative quando quiser.' },
};
export const can = (state, perm) => !!SUB_STATES[state]?.can?.[perm];
export const isKnownState = (s) => s in SUB_STATES;
export const READONLY_MESSAGE = 'Seu acesso está em modo leitura. Regularize a assinatura para editar.';

export function validateSignup(raw) {
  const errors = {};
  if (!String(raw.name ?? '').trim()) errors.name = 'Informe seu nome.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(raw.email ?? '').trim())) errors.email = 'Informe um e-mail válido.';
  if (String(raw.password ?? '').length < 8) errors.password = 'A senha precisa ter pelo menos 8 caracteres.';
  if (raw.confirm !== undefined && raw.confirm !== raw.password) errors.confirm = 'As senhas não conferem.';
  return { errors };
}
