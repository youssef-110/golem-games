// The orchestra of clay: single notes, baked once, played by the score.
import { SR, TAU, buf, rng, hash, mtof, tone, noise, modes, grains, pluck, drive, finish, loop, ad, hump, filt, loud, TRI } from './dsp.js';
const LO = 22050;
/** a held sound whose ends meet: partials [ratio, loudness] with a few slightly different singers, stereo. All pitches land on whole turns of the loop. */
function choir(sec, f, parts, voices, r, spread, breath) {
  const n = Math.round(sec * LO), ch = [new Float32Array(n), new Float32Array(n)];
  for (const [ra, am] of parts) for (let v = 0; v < voices; v++) {
    const off = v - (voices - 1) / 2, cyc = Math.max(1, Math.round(sec * f * ra * (1 + off * spread)) + (ra > 1.5 ? Math.round(off) : 0)), w = TAU * cyc / n, p = r() * TAU, pan = .5 + off * .42 / Math.max(1, (voices - 1) / 2) * (r() < .5 ? 1 : -1), gl = Math.cos(pan * Math.PI / 2) * am, gr = Math.sin(pan * Math.PI / 2) * am, c = 2 * Math.cos(w); if (f * ra > LO * .45) continue;
    let a = Math.sin(p - w), b = Math.sin(p - 2 * w); for (let i = 0; i < n; i++) { const y = c * a - b; b = a; a = y; ch[0][i] += y * gl; ch[1][i] += y * gr; }
  }
  if (breath) for (const c of ch) { const x = new Float32Array(n + 8192); noise(x, 0, x.length / LO, r, 'bp', breath[0], breath[1], 1, breath[2], LO); const l = loop(x, 8192 / LO, LO); for (let i = 0; i < n; i++) c[i] += l[i] || 0; }
  return ch;
}
const level = (ch, dB, sr) => { const g = 10 ** (dB / 20) / Math.max(...ch.map(c => loud(c, sr)), 1e-6); for (const c of ch) for (let i = 0; i < c.length; i++) c[i] *= g; return ch; };
// name: { lo, hi, step } = range of midi notes baked; make(f, r, midi) => {ch, sr, loop}
export const TONES = {
  kal: { lo: 45, hi: 90, make: (f, r) => { const b = buf(Math.min(2.6, 1.1 + 330 / f)); pluck(b, .002, f, .75, r, .32, Math.min(3, 1.3 + 260 / f)); modes(b, .001, f, [[1, .55, .5], [2, .1, .2], [5.42, .16, .05], [8.9, .06, .02]], .7, r, .0008, .0012); noise(b, 0, .03, r, 'bp', 1100, .9, ad(.001, .006), .35); return [finish(b, -16)]; } },
  oca: { lo: 57, hi: 90, make: (f, r) => { const L = 4.6, b = buf(L), v = 5 + r() * .5, vib = t => 1 + .0085 * Math.min(1, Math.max(0, t - .28) / .7) * Math.sin(TAU * v * t) - .02 * Math.exp(-t / .035), e = t => Math.min(1, t / .055) * (1 + .22 * Math.exp(-t / .12)) * (1 - .045 * Math.min(1, t) * Math.sin(TAU * v * t + 1)) * (1 - t / L * .25); tone(b, 0, L, t => f * vib(t), e, .8); tone(b, 0, L, t => 2 * f * vib(t), t => e(t) ** 2, .075); tone(b, 0, L, t => 3 * f * vib(t), t => e(t) ** 2, .05); noise(b, 0, L, r, 'bp', f, 5, e, .16); noise(b, 0, L, r, 'bp', Math.min(7000, f * 3.4), 1, t => .4 * e(t) + 1.6 * ad(.012, .03)(t), .045); return [finish(b, -16)]; } },
  bowl: { lo: 48, hi: 93, make: (f, r) => { const b = buf(3.4), k = Math.min(1.3, 420 / f + .35); modes(b, .001, f, [[1, .7, 1.1 * k], [1.0035, .5, 1.2 * k], [2.72, .32, .42 * k], [2.735, .2, .4 * k], [5.18, .13, .16 * k], [8.3, .05, .06 * k]], .8, null, 0, .004); noise(b, 0, .05, r, 'lp', 900, .8, ad(.002, .01), .3); return [finish(b, -16)]; } },
  tile: { lo: 66, hi: 105, make: (f, r) => { const b = buf(1.4); modes(b, .0005, f, [[1, .8, .28], [2.756, .4, .1], [5.4, .22, .04]], .8, r, .001, .0008); noise(b, 0, .02, r, 'bp', 4200, 1.2, ad(.0005, .003), .5); return [finish(b, -18)]; } },
  bass: { lo: 30, hi: 57, make: (f, r) => { const b = buf(1.9); pluck(b, .002, f, .9, r, .22, 1.5); tone(b, 0, 1.8, f, ad(.006, .42), .75); tone(b, 0, 1.2, 2 * f, ad(.004, .2), .35, TRI); modes(b, 0, 190, [[1, .3, .03], [1.6, .2, .02]], 1, r); drive(b, 1.4); return [finish(b, -15, SR, 30)]; } },
  horn: { lo: 33, hi: 75, make: (f, r) => { const L = 3.6, b = buf(L); for (let k = 1; k < 15; k++) { const a = k ** -1 * (k % 2 ? 1 : .7); tone(b, 0, L, t => f * k * (1 + .004 * Math.sin(TAU * 4.6 * t) * Math.min(1, t) - .03 * Math.exp(-t / .05)), t => Math.min(1, t / (.05 + k * .012)) * (.5 + .5 * Math.exp(-t * k * .05)) * Math.exp(-k * k * f * f / 1.6e6 * (.6 + .4 * t)), a * .4); } noise(b, 0, L, r, 'bp', Math.max(240, f * 2), 1.6, t => .5 + Math.exp(-t / .06), .2); drive(b, 1.8); return [finish(b, -16, SR, 30)]; } },
  pad: { lo: 45, hi: 87, loop: 1, make: (f, r) => { const p = []; for (let k = 1; k < 13; k++) { const h = f * k, w = Math.exp(-(((h - 420) / 330) ** 2)) + .5 * Math.exp(-(((h - 860) / 260) ** 2)) + .16 * Math.exp(-(((h - 2500) / 500) ** 2)) + .06; p.push([k, w / k ** .55]); } return level(choir(4, f, p, 4, r, .0022, [700, .8, .045]), -18, LO); } },
  drone: { lo: 26, hi: 54, loop: 1, make: (f, r) => { const p = []; for (let k = 1; k < 16; k++) p.push([k, k ** -.85 * Math.exp(-k * f / 900) * (.7 + r() * .6)]); return level(choir(6, f, p, 3, r, .0028, [260, 1.4, .1]), -18, LO); } },
};
// unpitched: [variations, make]
export const HITS = {
  uduD: [4, r => { const b = buf(.8), f = 78 * (1 + r() * .06), up = r() < .5 ? 0 : 60; tone(b, 0, .7, t => f * (1 + .5 * Math.exp(-t / .02)) + up * Math.min(1, t / .22) ** 2, ad(.002, .15), 1); tone(b, 0, .5, t => 2.01 * f + up * 1.4 * Math.min(1, t / .22) ** 2, ad(.002, .09), .4); noise(b, 0, .05, r, 'lp', 1100, .8, ad(.001, .008), .7); return finish(b, -14, SR, 30); }],
  uduT: [4, r => { const b = buf(.5), f = 176 * (1 + r() * .05); tone(b, 0, .4, t => f * (1 + .22 * Math.exp(-t / .03)), ad(.001, .085), .9); modes(b, 0, f * 2.3, [[1, .4, .05], [1.6, .3, .03]], .8, r); noise(b, 0, .03, r, 'bp', 1500, 1, ad(.0006, .005), .5); return finish(b, -16); }],
  uduS: [4, r => { const b = buf(.3); modes(b, 0, 620 * (1 + r() * .08), [[1, .6, .04], [1.9, .6, .025], [3.4, .4, .012]], .9, r); noise(b, 0, .06, r, 'bp', 2100, 1, ad(.0005, .012), .9); return finish(b, -17); }],
  uduK: [5, r => { const b = buf(.12); modes(b, 0, 1050 * (1 + r() * .15), [[1, .6, .012], [2.3, .5, .008]], .9, r); noise(b, 0, .02, r, 'bp', 3300, 1.2, ad(.0004, .003), .7); return finish(b, -22); }],
  big: [4, r => { const b = buf(1.9), f = 54 * (1 + r() * .04); tone(b, 0, 1.6, t => f * (1 + 1.1 * Math.exp(-t / .025)), ad(.002, .32), 1); modes(b, 0, 128, [[1, .45, .16], [1.58, .35, .12], [2.3, .25, .08], [3.1, .18, .05]], .9, r, .03); noise(b, 0, .2, r, 'lp', 900, .8, ad(.001, .03), .9); drive(b, 1.5); return finish(b, -12, SR, 30); }],
  shk: [5, r => { const b = buf(.16); noise(b, 0, .13, r, 'bp', 5200 + r() * 900, 1, hump(.12, .35), 1); grains(b, 0, .08, 7, r, 3000, 8000, .001, .003, .2); return finish(b, -26); }],
};
/** list every note the score may ask for */
export const toneKeys = n => { const T = TONES[n], o = []; for (let m = T.lo; m <= T.hi; m += 3) o.push(m); return o; };
export function bakeTone(name, i) {
  if (HITS[name]) return { ch: [HITS[name][1](rng(hash(name) + i * 77))], sr: SR };
  const T = TONES[name]; return { ch: T.make(mtof(i), rng(hash(name) + i * 131), i), sr: T.loop ? LO : SR, loop: !!T.loop };
}
