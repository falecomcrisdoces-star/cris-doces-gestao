import { MemoryRepository } from '../js/repositories/memory.js';
import { createServices } from '../js/services/index.js';
export const TODAY = '2026-12-06';
export async function setup({ demo = true, today = TODAY } = {}) {
  const repo = new MemoryRepository(); const svc = createServices(repo, { clock: () => today });
  await svc.init(); if (demo) await svc.restoreDemo(); else await svc.startEmpty();
  return { repo, svc };
}
