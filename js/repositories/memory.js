// Interface de repositório (contrato único para todas as implementações):
//   list(col) · get(col,id) · put(col,obj) · remove(col,id) · clear(col) · replaceAll({col:[...]})
// Fase 1: IndexedDB/memória. Fase 2: criar SupabaseRepository com os mesmos métodos.
export const COLLECTIONS = ['orders', 'recipes', 'stockItems', 'stockMoves', 'menuItems', 'transactions', 'goals', 'posts', 'payments', 'productionPlans', 'settings'];
const clone = (v) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)));
export const newId = () => (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

export class MemoryRepository {
  kind = 'memory';
  constructor() { this.data = Object.fromEntries(COLLECTIONS.map((c) => [c, new Map()])); }
  #col(c) { const m = this.data[c]; if (!m) throw new Error(`Coleção desconhecida: ${c}`); return m; }
  async list(c) { return [...this.#col(c).values()].map(clone); }
  async get(c, id) { const v = this.#col(c).get(id); return v ? clone(v) : null; }
  async put(c, obj) { const o = clone(obj); if (!o.id) o.id = newId(); this.#col(c).set(o.id, o); await this._persist(); return clone(o); }
  async remove(c, id) { this.#col(c).delete(id); await this._persist(); }
  async clear(c) { this.#col(c).clear(); await this._persist(); }
  async replaceAll(map) {
    for (const c of COLLECTIONS) this.data[c].clear();
    for (const [c, arr] of Object.entries(map)) for (const o of arr) { const x = clone(o); if (!x.id) x.id = newId(); this.#col(c).set(x.id, x); }
    await this._persist();
  }
  async _persist() {}
}

export class LocalStorageRepository extends MemoryRepository {
  kind = 'localStorage';
  constructor(key = 'cris-doces-gestao-v1') {
    super(); this.key = key;
    const raw = globalThis.localStorage.getItem(key);
    if (raw) { const parsed = JSON.parse(raw); for (const c of COLLECTIONS) for (const o of parsed[c] || []) this.data[c].set(o.id, o); }
  }
  async _persist() {
    const out = Object.fromEntries(COLLECTIONS.map((c) => [c, [...this.data[c].values()]]));
    globalThis.localStorage.setItem(this.key, JSON.stringify(out));
  }
}
