// Air of the places: seamless beds and the small things that happen in them.
import { SR, TAU, rng, hash, buf, tone, noise, modes, grains, bubble, finish, loop, ad, hump, am, TRI, PUL, filt } from './dsp.js';
const LO = 22050, stereo = (sec, x, dB, f) => { const o = []; for (let c = 0; c < 2; c++) { const b = new Float32Array(Math.floor((sec + x) * LO)); f(b, c); o.push(loop(b, x, LO)); } let e = 0; for (const c of o) for (const v of c) e += v * v; const g = 10 ** (dB / 20) / Math.sqrt(e / (2 * o[0].length)); for (const c of o) for (let i = 0; i < c.length; i++) c[i] *= g; return o; };
const sw = (t, ...p) => { let s = 0; for (const [f, a, k] of p) s += a * Math.sin(TAU * f * t + k); return s; };
export const BEDS = { // [name] : (rng) => stereo loop
  row: r => stereo(13, 2, -37, (b, c) => { const k = c * 1.3; noise(b, 0, 99, r, 'lp', t => 420 + 240 * sw(t, [.31, .6, k], [.47, .4, 2 + k]), .9, t => .5 + .4 * sw(t, [.31, .6, k], [.47, .4, 2 + k]), 1, LO); noise(b, 0, 99, r, 'bp', t => 1100 + 500 * Math.sin(t * 2 + k), 2.2, t => Math.max(0, sw(t, [.63, .7, k], [.38, .5, 4])) ** 2, .5, LO); }),
  works: r => stereo(11, 2, -35, (b, c) => { tone(b, 0, 99, 65.4 + c * .3, t => .8 + .2 * Math.sin(t * 1.1), .6, TRI, LO); tone(b, 0, 99, 98.3 - c * .2, t => .5 + .3 * Math.sin(t * .7 + c), .4, TRI, LO); tone(b, 0, 99, 196.6 + c * .5, t => .3 + .3 * Math.sin(t * .9 + 2 * c), .12, TRI, LO); noise(b, 0, 99, r, 'lp', 300, .8, t => .7 + .3 * Math.sin(t * 1.7 + c), .8, LO); noise(b, 0, 99, r, 'hp', 4200, .7, .05, 1, LO); }),
  hill: r => stereo(17, 3, -33.5, (b, c) => { const k = c * .8, g = t => .5 + .5 * sw(t, [.11, .55, k], [.19, .35, 1 + k], [.41, .15, 3]); noise(b, 0, 99, r, 'bp', t => 260 + 420 * g(t), .9, t => .25 + g(t), 1.2, LO); noise(b, 0, 99, r, 'bp', t => 900 + 900 * g(t), 9, t => g(t) ** 3, .7, LO); }),
  pit: r => stereo(15, 3, -34, (b, c) => { const k = c * 1.1; noise(b, 0, 99, r, 'lp', t => 170 + 60 * Math.sin(t * .5 + k), 1.2, t => .7 + .3 * Math.sin(t * .8 + k), 3, LO); tone(b, 0, 99, t => 49 + .6 * Math.sin(t * .4), t => .6 + .4 * Math.sin(t * .31 + k), .5, TRI, LO); noise(b, 0, 99, r, 'bp', t => 420 + 130 * Math.sin(t * .37 + k), 7, t => .5 + .5 * Math.sin(t * .6 + k), .5, LO); }),
};
const J = (r, a) => 1 + (r() * 2 - 1) * a;
export const BITS = { // name: [variations, dB, make]
  frog: [6, -24, (r, i) => { const b = buf(1.1), f = [520, 640, 430, 580, 700, 480][i], n = 1 + i % 3; for (let k = 0; k < n; k++) { const t0 = k * .27; tone(b, t0, .2, t => f * (1 + .25 * t / .2), t => hump(.2, .3)(t) * (.5 + .5 * Math.sign(Math.sin(t * TAU * (38 + i * 3)))), .6, TRI); } return filt(b, 'bp', f * 1.7, 1.2); }],
  creak: [5, -24, r => { const b = buf(1.5), n = 18 + r() * 14, f = 300 * J(r, .3); for (let i = 0; i < n; i++) { const u = i / n; modes(b, .05 + 1.1 * (u + .08 * Math.sin(u * 5)), f * (1 + .35 * Math.sin(u * 3)), [[1, .7, .012], [2.3, .5, .01], [3.9, .3, .006]], Math.sin(Math.PI * u) * J(r, .5), r, .03); } return b; }],
  lap: [6, -24, r => { const b = buf(.9); noise(b, 0, .6, r, 'bp', t => 500 + 700 * Math.sin(t * 6), 1.3, hump(.6, .3), .5); for (let i = 0; i < 5; i++) bubble(b, r() * .5, 350 + r() * 700, .3 * r() + .1, r, .8, .02 + r() * .02); return b; }],
  drip: [7, -23, r => { const b = buf(.6), f = 900 * J(r, .4); bubble(b, 0, f, .7, r, .9, .022); if (r() < .6) bubble(b, .06 + r() * .06, f * 1.4, .35, r, 1, .014); noise(b, 0, .02, r, 'bp', 4000, 1, ad(.0005, .003), .3); return b; }],
  bub: [6, -25, r => { const b = buf(1.4); for (let i = 0; i < 7; i++) bubble(b, r() * 1.1, 130 + r() * 260, .5 * r() + .2, r, .5, .04 + r() * .04); return b; }],
  gust: [4, -25, r => { const b = buf(3.8), f = 420 * J(r, .2); noise(b, 0, 3.8, r, 'bp', t => f + 700 * Math.sin(t / 3.8 * Math.PI) ** 2, 2.4, hump(3.8, .5, 2), 1); return b; }],
  shard: [8, -27, r => { const b = buf(1.6), n = 1 + Math.floor(r() * 4); for (let i = 0; i < n; i++) modes(b, i * (.09 + r() * .16), 1500 * J(r, .45), [[1, .6, .16], [2.76, .35, .07], [5.2, .2, .03]], .5 + r() * .5, r, .02); return b; }],
  groan: [4, -23, r => { const b = buf(4.4), f = 62 * J(r, .15); tone(b, 0, 4.2, t => f * (1 + .18 * Math.sin(t * .9 + r() * .01)) * (1 + .012 * Math.sin(t * 27)), hump(4.2, .45, 1.8), 1, PUL); return filt(b, 'bp', t => 230 + 170 * Math.sin(t * .8), 2.4); }],
  deep: [4, -24, r => { const b = buf(2.6); for (let i = 0; i < 9; i++) bubble(b, r() * 2, 80 + r() * 130, .6, r, .5, .07); noise(b, 0, 2.4, r, 'lp', 240, 1, hump(2.4, .4), .6); return b; }],
};
export function bakeBed(n) { return { ch: BEDS[n](rng(hash(n) + 5)), sr: LO, loop: true }; }
export function bakeBit(n, i) { const [, dB, f] = BITS[n], r = rng(hash(n) + i * 91); return { ch: [finish(f(r, i), dB)], sr: SR }; }
/** room: early taps off clay walls, then a tail that darkens. */
export function bakeRoom(name) {
  const [len, dec, pre, br] = { hall: [2.9, .62, .018, 5200], street: [1.1, .2, .006, 6500] }[name], ch = [];
  for (let c = 0; c < 2; c++) { const r = rng(900 + c * 7 + len * 10), b = new Float32Array(Math.floor(len * SR)); for (let i = 0; i < 9; i++) b[Math.floor((pre + r() * r() * .075) * SR)] += (r() - .5) * 1.4 * (1 - i / 12); noise(b, pre, len, r, 'lp', t => 500 + br * Math.exp(-t / (dec * .8)), .6, t => Math.min(1, t / .02) * Math.exp(-t / dec) * Math.max(0, 1 - t / len), .5); filt(b, 'hp', 130, .7); ch.push(b); }
  let e = 0; for (const c of ch) for (const v of c) e += v * v; const g = 1 / Math.sqrt(e / 2); for (const c of ch) for (let i = 0; i < c.length; i++) c[i] *= g; return { ch, sr: SR };
}
