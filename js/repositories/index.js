import { MemoryRepository, LocalStorageRepository } from './memory.js';
import { IndexedDbRepository } from './indexeddb.js';
/** Escolhe a melhor persistência disponível: IndexedDB → localStorage → memória. */
export async function createRepository() {
  try {
    if (typeof indexedDB !== 'undefined') {
      const repo = await IndexedDbRepository.open();
      const probe = await repo.put('settings', { id: '__probe' }); await repo.remove('settings', probe.id);
      return repo;
    }
  } catch (e) { /* tenta a próxima */ }
  try {
    const repo = new LocalStorageRepository();
    await repo._persist();
    return repo;
  } catch (e) { /* tenta a próxima */ }
  return new MemoryRepository();
}
export { MemoryRepository };
