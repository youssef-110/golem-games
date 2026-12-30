// Everything the game remembers, in one place.
const KEY = 'thumbprint.save', SET = 'thumbprint.settings';
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window: play on without saving */ } };
export class Save {
  constructor() { this.settings = { music: .7, sfx: .8, sens: 1, shake: 1, ...read(SET) }; this.load(); }
  load() { const d = read(KEY); this.exists = !!(d && [1, 2, 3, 4].includes(d.place) && Array.isArray(d.done)); if (this.exists) for (const k of ['time', 'deaths']) if (!Number.isFinite(d[k])) d[k] = 0; this.d = { place: 1, cp: null, done: [], time: 0, deaths: 0, beaten: 0, won: false, ...(this.exists ? d : {}) }; this.s = new Set(this.d.done); }
  fresh() { this.d = { place: 1, cp: null, done: [], time: 0, deaths: 0, beaten: 0, won: false }; this.s = new Set(); this.store(); }
  has(k) { return this.s.has(k); }
  add(k) { this.s.add(k); this.store(); }
  del(p) { for (const k of [...this.s]) if (p(k)) this.s.delete(k); }
  store() { if (this.mute) return; this.d.done = [...this.s]; this.exists = true; write(KEY, this.d); }
  setting(k, v) { this.settings[k] = v; write(SET, this.settings); }
  get kilns() { return [1, 2, 3].filter(n => this.s.has('kiln' + n)).length; }
  get gold() { return [...this.s].filter(k => k.includes(':gold')).length; }
  get plates() { return [...this.s].filter(k => k.startsWith('plate')).length; }
}
