// Checks without a loudspeaker: renders through the real mixing desk into memory and returns numbers.
import { Engine, Lib } from './engine.js';
import { bake, jobs } from './bake.js';
let lib; export const library = () => { if (!lib) { lib = new Lib(); for (const j of jobs()) lib.put({ j, ...bake(j) }); } return lib; };
const dB = x => +(20 * Math.log10(Math.max(x, 1e-7))).toFixed(1);
/** kind: 'sfx' | 'music' | 'ambience' | 'stinger' | 'mix'. o: { fight:[on,off], boss:[[t,phase]], hits:[[t,name,opt]], pause, duck, vol, data } */
export async function renderOffline(kind, name, seconds = 4, o = {}) {
  const sr = o.sr ?? 48000, c = new OfflineAudioContext(2, Math.ceil(seconds * sr), sr), e = new Engine(c, library(), o.seed ?? 1), Q = 128 / sr, at = [];
  if (o.vol) for (const k in o.vol) e.vol(k, o.vol[k]); if (kind === 'stinger') { e.key = o.key ?? 62; e.stinger(name); } if (kind === 'sfx') at.push([.01, () => e.sfx(name, o.opt)]); if (kind === 'music' || kind === 'mix') e.play(name); if (kind === 'ambience' || (kind === 'mix' && o.air)) e.ambience(o.air || name);
  if (o.fight) at.push([o.fight[0], () => e.fight(true)], [o.fight[1] ?? 1e9, () => e.fight(false)]); for (const [t, p] of o.boss || []) at.push([t, () => e.boss(p)]); for (const [t, n, q] of o.hits || []) at.push([t, () => e.sfx(n, q)]); for (const [t, f] of o.calls || []) at.push([t, () => f(e)]);
  e.tick(.45); let maxV = 0, maxN = 0; const step = async t => { for (const a of at) if (!a[2] && a[0] <= t + .002) { a[2] = 1; a[1](); } e.tick(t + .45); maxV = Math.max(maxV, e.voices.length); maxN = Math.max(maxN, e.notes); }; const ts = new Set(); for (let t = .05; t < seconds - .02; t += .1) ts.add(Math.round(t / Q)); for (const a of at) if (a[0] < seconds - .02) ts.add(Math.max(1, Math.round(a[0] / Q)));
  for (const k of ts) c.suspend(k * Q).then(async () => { try { await step(k * Q); } catch (x) { console.error('audio offline', x); } c.resume(); });
  const b = await c.startRendering(), m = measure(b.getChannelData(0), b.getChannelData(1), sr); m.voices = maxV; m.notes = maxN; if (o.data) m.data = b; return m;
}
export function measure(l, r, sr) {
  let e = 0, pk = 0, nan = 0, last = 0, first = -1; const n = l.length, m = new Float32Array(n); for (let i = 0; i < n; i++) { const a = Math.max(Math.abs(l[i]), Math.abs(r[i])); if (!(a <= 4)) nan++; if (a > pk) pk = a; if (a > .001) { last = i; if (first < 0) first = i; } m[i] = (l[i] + r[i]) * .5; e += (l[i] * l[i] + r[i] * r[i]) / 2; }
  // energy per band by simple one-pole splits, and the loudest 50 ms and 1 s
  const cuts = [120, 350, 1000, 3000, 8000], z = new Float64Array(5), B = new Float64Array(6), w = cuts.map(f => 1 - Math.exp(-2 * Math.PI * f / sr)); for (let i = 0; i < n; i++) { let x = m[i], p = 0; for (let k = 0; k < 5; k++) { z[k] += (x - z[k]) * w[k]; const d = z[k] - p; B[k] += d * d; p = z[k]; } B[5] += (x - p) ** 2; } const S = B.reduce((a, b) => a + b, 1e-12);
  const win = q => { const k = Math.floor(q * sr), o = []; for (let i = 0; i + k <= n; i += k) { let s = 0; for (let j = i; j < i + k; j++) s += (l[j] * l[j] + r[j] * r[j]) / 2; o.push(dB(Math.sqrt(s / k))); } return o; }, w50 = win(.05), w1 = win(1);
  return { rms: dB(Math.sqrt(e / n)), peak: dB(pk), nan, dur: +(last / sr).toFixed(2), on: +(first / sr).toFixed(3), max50: Math.max(...w50), sec: w1, bands: [...B].map(x => Math.round(x / S * 100)) };
}
