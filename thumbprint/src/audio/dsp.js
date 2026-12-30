// Small synthesiser in plain numbers: everything here writes into Float32Arrays (runs in a worker, no Web Audio needed).
export const SR = 44100, TAU = Math.PI * 2;
export const rng = s => { let a = (s * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return h >>> 0; };
export const buf = (sec, sr = SR) => new Float32Array(Math.ceil(sec * sr));
export const mtof = m => 440 * 2 ** ((m - 69) / 12);
// envelopes: functions of time in seconds
export const ad = (a, d) => t => t < a ? t / a : Math.exp(-(t - a) / d);
export const hump = (len, p = .5, c = 1.6) => t => { const u = t / len; if (u <= 0 || u >= 1) return 0; return Math.pow(u < p ? Math.sin(u / p * Math.PI / 2) : Math.cos((u - p) / (1 - p) * Math.PI / 2), c); };
export const pts = (...a) => t => { if (t <= a[0]) return a[1]; for (let i = 2; i < a.length; i += 2) if (t < a[i]) return a[i - 1] + (a[i + 1] - a[i - 1]) * (t - a[i - 2]) / (a[i] - a[i - 2]); return a[a.length - 1]; };
const fn = f => typeof f === 'function' ? f : () => f;
const CR = 16; // slow values are refreshed every 16 samples
export const SIN = x => Math.sin(x * TAU), TRI = x => 1 - 4 * Math.abs(x - .5), PUL = x => Math.exp(-28 * x) * 1.6 - .057, SAW = x => 2 * x - 1;
/** oscillator with gliding pitch f(t) and envelope e(t) */
export function tone(b, t0, dur, f, e, g = 1, sh = SIN, sr = SR) {
  f = fn(f); e = fn(e); let n0 = Math.floor(t0 * sr), n = Math.min(Math.floor(dur * sr), b.length - n0), ph = 0, a = e(0), k = f(0) / sr;
  for (let i = 0; i < n; i += CR) { const t = (i + CR) / sr, a2 = e(t), k2 = f(t) / sr, m = Math.min(CR, n - i), da = (a2 - a) / CR, dk = (k2 - k) / CR; for (let j = 0; j < m; j++) { b[n0 + i + j] += sh(ph) * a * g; ph += k; if (ph >= 1) ph -= 1; a += da; k += dk; } a = a2; k = k2; }
  return b;
}
/** filtered noise. type lp|bp|hp, centre f(t), q */
export function noise(b, t0, dur, r, type, f, q, e, g = 1, sr = SR) {
  f = fn(f); e = fn(e); const n0 = Math.floor(t0 * sr), n = Math.min(Math.floor(dur * sr), b.length - n0), k = 1 / q; let s1 = 0, s2 = 0, a = e(0);
  for (let i = 0; i < n; i += CR) {
    const w = Math.tan(Math.PI * Math.min(.45, Math.max(10, f(i / sr)) / sr)), a1 = 1 / (1 + w * (w + k)), a2 = w * a1, a3 = w * a2, en = e((i + CR) / sr), da = (en - a) / CR, m = Math.min(CR, n - i);
    for (let j = 0; j < m; j++) { const x = r() * 2 - 1, v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; b[n0 + i + j] += (type === 'lp' ? v2 : type === 'bp' ? v1 * k : x - k * v1 - v2) * a * g; a += da; } a = en;
  }
  return b;
}
/** filter a whole buffer in place with a moving centre */
export function filt(b, type, f, q, sr = SR) {
  f = fn(f); const k = 1 / q; let s1 = 0, s2 = 0;
  for (let i = 0; i < b.length; i += CR) { const w = Math.tan(Math.PI * Math.min(.45, Math.max(10, f(i / sr)) / sr)), a1 = 1 / (1 + w * (w + k)), a2 = w * a1, a3 = w * a2, m = Math.min(CR, b.length - i); for (let j = i; j < i + m; j++) { const x = b[j], v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; b[j] = type === 'lp' ? v2 : type === 'bp' ? v1 * k : x - k * v1 - v2; } }
  return b;
}
/** struck body: a list of ringing partials [ratio, loudness, decay seconds] */
export function modes(b, t0, f0, list, g = 1, r = null, jit = .02, atk = .0006, sr = SR) {
  const n0 = Math.floor(t0 * sr);
  for (const [ra, am, de] of list) {
    const f = f0 * ra * (r ? 1 + (r() * 2 - 1) * jit : 1); if (f > sr * .45) continue; const A = am * g * (r ? .8 + r() * .4 : 1), n = Math.min(b.length - n0, Math.floor(de * 7 * sr)), w = TAU * f / sr, d = Math.exp(-1 / (de * sr)), c = 2 * d * Math.cos(w), d2 = d * d; let y1 = 0, y2 = -Math.sin(w) / d; const na = Math.max(1, Math.floor(atk * sr));
    for (let i = 0; i < n; i++) { const y = c * y1 - d2 * y2; b[n0 + i] += (i < na ? i / na : 1) * y1 * A; y2 = y1; y1 = y; }
  }
  return b;
}
/** crumbs: many tiny strikes; w(u) = where in time they gather */
export function grains(b, t0, dur, count, r, fl, fh, dl, dh, g, w = u => u, amp = u => 1 - u * .7) {
  for (let i = 0; i < count; i++) { const u = r(), t = t0 + w(u) * dur, f = fl * (fh / fl) ** r(), d = dl * (dh / dl) ** r(); if (t * SR < b.length - 200) modes(b, t, f, [[1, 1, d], [1.83, .5, d * .6], [2.9, .3, d * .4]], g * amp(w(u)) * (.25 + r() * r() * .9), r, .05, .0003); }
  return b;
}
/** a bubble: short tone whose pitch runs up as it closes */
export function bubble(b, t0, f, g, r, up = .7, d = .035) { return tone(b, t0, d * 6, t => f * (1 + up * (1 - Math.exp(-t / d))), ad(.003, d), g); }
/** plucked string (Karplus-Strong) */
export function pluck(b, t0, f, g, r, bright = .5, decay = 1.5, sr = SR) {
  const P = sr / f - .5, N = Math.floor(P - .2), fr = P - N, ap = (1 - fr) / (1 + fr), d = new Float32Array(N), rho = Math.pow(.001, 1 / (f * decay)); let l = 0, m = 0; for (let i = 0; i < N; i++) { l += ((r() * 2 - 1) - l) * bright; d[i] = l; m += l; } m /= N; for (let i = 0; i < N; i++) d[i] -= m;
  const cp = Math.max(1, Math.floor(N * .19)), ex = d.slice(); for (let i = 0; i < N; i++) d[i] = ex[i] - ex[(i + N - cp) % N]; let p = 0, z = 0, xa = 0, ya = 0; const n0 = Math.floor(t0 * sr);
  for (let i = n0; i < b.length; i++) { const x = d[p], h = (x + z) * .5 * rho; z = x; const y = ap * h + xa - ap * ya; xa = h; ya = y; d[p] = y; if (++p >= N) p = 0; b[i] += x * g; }
  return b;
}
export function drive(b, k) { const m = Math.tanh(k); for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * k) / m; return b; }
export function mix(b, s, t0 = 0, g = 1) { const o = Math.floor(t0 * SR), n = Math.min(s.length, b.length - o); for (let i = 0; i < n; i++) b[o + i] += s[i] * g; return b; }
export function am(b, f, sr = SR) { for (let i = 0; i < b.length; i++) b[i] *= f(i / sr); return b; }
/** loudest 50 ms, with the ear's weakness for bass roughly taken into account */
export function loud(b, sr = SR) { let l = 0, z = 0, e = 0, m = 0; const k = 1 - Math.exp(-TAU * 220 / sr), d = Math.exp(-1 / (.05 * sr)); for (let i = 0; i < b.length; i++) { l += (b[i] - l) * k; const h = b[i] - l * .75; e = e * d + h * h * (1 - d); if (e > m) m = e; } return Math.sqrt(m); }
/** clean ends, set loudness (dB of the loudest moment), keep the peak in bounds */
export function finish(b, dB, sr = SR, hp = 45) {
  filt(b, 'hp', hp, .7, sr); let n = b.length; const L = loud(b, sr) || 1, g = 10 ** (dB / 20) / L; for (let i = 0; i < n; i++) { let x = b[i] * g, a = Math.abs(x); if (a > .6) x = Math.sign(x) * (.6 + .35 * Math.tanh((a - .6) / .35)); b[i] = x; }
  const th = 10 ** (dB / 20) * .0012; while (n > 400 && Math.abs(b[n - 1]) < th) n--; b = b.slice(0, n); const fo = Math.min(n >> 2, Math.floor(.03 * sr)); for (let i = 0; i < fo; i++) b[n - 1 - i] *= i / fo; return b;
}
/** make the ends meet: the last x seconds fade into the first */
export function loop(b, x, sr = SR) { const X = Math.floor(x * sr), n = b.length - X, o = b.slice(0, n); for (let i = 0; i < X; i++) { const u = i / X; o[i] = b[i] * Math.sin(u * Math.PI / 2) + b[n + i] * Math.cos(u * Math.PI / 2); } return o; }
