import { COLLECTIONS, newId } from './memory.js';
// Repositório IndexedDB (sem dependências; equivalente ao uso do Dexie).
export class IndexedDbRepository {
  kind = 'indexedDB';
  constructor(db) { this.db = db; }
  static open(name = 'cris-doces-gestao') {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(name, 2);
      req.onupgradeneeded = () => { for (const c of COLLECTIONS) if (!req.result.objectStoreNames.contains(c)) req.result.createObjectStore(c, { keyPath: 'id' }); };
      req.onsuccess = () => resolve(new IndexedDbRepository(req.result));
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('IndexedDB bloqueado'));
    });
  }
  #run(stores, mode, fn) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(stores, mode); let out;
      tx.oncomplete = () => resolve(out); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
      out = fn(tx);
    });
  }
  #req(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  async list(c) { return this.#run([c], 'readonly', (tx) => this.#req(tx.objectStore(c).getAll())).then((p) => p); }
  async get(c, id) { return (await this.#run([c], 'readonly', (tx) => this.#req(tx.objectStore(c).get(id)))) || null; }
  async put(c, obj) { const o = { ...obj, id: obj.id || newId() }; await this.#run([c], 'readwrite', (tx) => { tx.objectStore(c).put(o); }); return o; }
  async remove(c, id) { await this.#run([c], 'readwrite', (tx) => { tx.objectStore(c).delete(id); }); }
  async clear(c) { await this.#run([c], 'readwrite', (tx) => { tx.objectStore(c).clear(); }); }
  async replaceAll(map) {
    await this.#run(COLLECTIONS, 'readwrite', (tx) => {
      for (const c of COLLECTIONS) { const s = tx.objectStore(c); s.clear(); for (const o of map[c] || []) s.put({ ...o, id: o.id || newId() }); }
    });
  }
}
