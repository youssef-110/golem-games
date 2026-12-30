// The score. One melody, the potter's: a turning figure of 16 bars that every place bends its own way.
// It never comes home (its last bar slides off the key note) until the ending, where it does, in major.
import { rng } from './dsp.js';
// [step of the scale, beats in 3/4, raised?]   A = the turning, B = the asking
const A = [[[0, 1], [4, 2]], [[5, 1], [4, 1], [2, 1]], [[4, 2], [6, 1]], [[3, 3]], [[0, 1], [5, 2]], [[4, 1], [2, 1], [0, 1]], [[1, 1.5], [0, .5], [-1, 1, 1]], [[0, 3]]];
const B = [[[6, 2], [4, 1]], [[3, 2], [1, 1]], [[2, 1], [3, 1], [4, 1]], [[5, 2], [7, 1]], [[5, 1], [4, 1], [3, 1]], [[4, 2], [6, 1]], [[3, 1], [4, 1], [1, 1]], [[4, 3]]];
export const THEME = { A, B };
const CH = { A: [0, 5, 2, 6, 3, 0, 4, 5], B: [2, 6, 0, 5, 3, 2, 4, 4] };
const MIN = [0, 2, 3, 5, 7, 8, 10], MAJ = [0, 2, 4, 5, 7, 9, 11];
export const PLACES = {
  menu: { key: 62, mode: MIN, bpm: 60, beats: 3 }, intro: { key: 62, mode: MIN, bpm: 60, beats: 3 }, row: { key: 62, mode: MIN, bpm: 96, beats: 3 },
  works: { key: 55, mode: [0, 2, 3, 6, 7, 9, 10], bpm: 104, beats: 4, map: 1, chA: [0, 5, 2, 1, 3, 0, 4, 5] }, hill: { key: 64, mode: MIN, bpm: 50, beats: 3, modal: 1 }, pit: { key: 60, mode: [0, 1, 3, 5, 7, 8, 10], bpm: 58, beats: 4, map: 1 }, ending: { key: 62, mode: MIN, bpm: 74, beats: 3, home: 1 },
};
// what happens in each 8 bars: th melody, ld who sings, ar arpeggio, pd pad, dr drums, bs bass, cb answering bowls, ti tiles, fr only a fragment, hush last bars empty
const FORM = {
  menu: [{ th: 'A', ld: 'kal', dn: .5 }, { th: 'A', ld: 'oca', ar: .32, pd: .35, dn: .4, bs: .3 }, { fr: 1, ld: 'bowl', dn: .5, ti: .2, hush: 1 }, { th: 'B', ld: 'oca', ar: .3, pd: .4, bs: .32 }, { th: 'A', ld: 'kal', cb: .3, pd: .35, dn: .4 }, { dn: .5, ti: .25, hush: 1 }],
  intro: [{ fr: 1, ld: 'oca', dn: .55 }, { th: 'A', ld: 'kal', dn: .45, pd: .2 }, { th: 'B', ld: 'oca', dn: .4, pd: .35, ar: .25 }, { th: 'A', ld: 'kal', dn: .5, cb: .25, hush: 1 }],
  row: [{ ar: .42, dn: .3, pd: .25, bs: .35 }, { th: 'A', ld: 'oca', ar: .4, bs: .45, dr: 1, pd: .25 }, { th: 'A', ld: 'kal', cb: .32, bs: .45, dr: 1, ti: .1 }, { th: 'B', ld: 'oca', ar: .42, bs: .5, dr: 2, pd: .4 }, { fr: 1, ld: 'bowl', dn: .45, ti: .25, hush: 1 }, { th: 'A', ld: 'oca', th2: 1, ar: .42, bs: .5, dr: 2, cb: .25, pd: .35 }, { ar: .34, bs: .3, pd: .3, hush: 1 }],
  works: [{ bu: .42, bs: .42 }, { th: 'A', ld: 'bowl', bu: .3, bs: .5, dr: 1 }, { bu: .5, bs: .5, dr: 2, ans: 1 }, { th: 'B', ld: 'oca', bu: .32, bs: .5, dr: 1, pd: .35 }, { fr: 1, ld: 'horn', dn: .5, bu: .18, hush: 1 }, { th: 'A', ld: 'oca', bu: .4, bs: .5, dr: 2, cb: .28 }],
  hill: [{ ti: .5, pd: .4, dr: 1 }, { th: 'A', ld: 'oca', pd: .4, dr: 1, ti: .22 }, { ti: .6, dn: .5, hush: 1 }, { th: 'B', ld: 'kal', pd: .45, dr: 1, ti: .3, bs: .4 }, { th: 'A', ld: 'oca', cb: .35, pd: .5, dr: 2, ti: .2, bs: .4 }, { fr: 1, ld: 'horn', dn: .55, ti: .35, hush: 1 }],
  pit: [{ dn: .4, dr: 1, pd: .34, cb: .4 }, { slow: 'A', ld: 'horn', dn: .35, dr: 1, pd: .3, ti: .2 }, { dn: .45, ti: .35, cb: .45, dr: 1, hush: 1 }, { slow: 'A2', ld: 'horn', dn: .35, dr: 1, cb: .35, pd: .38 }, { fr: 1, ld: 'bowl', dn: .4, pd: .3, ti: .25, bs: .25 }],
  ending: [{ th: 'A', ld: 'kal', dn: .35, tune: 1 }, { th: 'A', ld: 'oca', maj: 1, end: 1, ar: .4, pd: .5, bs: .45, cb: .25 }, { th: 'B', ld: 'oca', maj: 1, th2: 1, ar: .42, pd: .5, bs: .5, dr: 1, cb: .3 }, { th: 'A', ld: 'oca', maj: 1, th2: 1, ar: .46, pd: .6, bs: .55, dr: 2, cb: .35, hn: .4, ti: .15, end: 1 }, { coda: 1, maj: 1 }, { rest: 1, maj: 1, pd: .3 }, { th: 'A', ld: 'kal', maj: 1, pd: .3, end: 1, ar: .2 }, { rest: 1, maj: 1, pd: .25, ti: .1 }],
};
const PAT = [[0, 1, 2, 3, 2, 1], [0, 2, 1, 2, 3, 2], [0, null, 2, 1, null, 3], [0, 1, null, 3, null, 2], [0, 2, 3, null, 2, 1]];
const PAN = { kal: -.22, oca: .1, bowl: .34, tile: -.4, bass: 0, horn: -.1, pad: 0, drone: 0 }, OCT = { kal: 0, oca: 12, bowl: 0, horn: -12, pad: 0 }, VOL = { kal: .62, oca: .5, bowl: .5, horn: .42 };
const HIT = { D: ['uduD', .6], t: ['uduT', .42], s: ['uduS', .36], k: ['uduK', .34], B: ['big', .75], h: ['shk', .5] };
export class Score {
  constructor(name, seed = 1) { this.name = name; this.P = PLACES[name]; this.r = rng(seed * 97 + name.length); this.n = 0; this.boss = 0; this.key = this.P.key; this.len = 60 / this.P.bpm * this.P.beats; }
  note(deg, up = 0, mode = this.mode) { const o = Math.floor(deg / 7); return this.key + 12 * o + mode[deg - 7 * o] + up; }
  /** the tones of a chord, upwards from lo */
  tones(root, lo, n = 4, raise = 0) { const pc = [0, 2, 4].map(k => ((this.note(root + k) + (k === 2 ? raise : 0)) % 12 + 12) % 12), o = []; for (let m = lo; o.length < n; m++) if (pc.includes(m % 12)) o.push(m); return o; }
  /** next bar: { len, ev: [{ t, i, m, v, d, p, l }] } l = layer: 0 always, f fight, 1..3 boss */
  bar() {
    const P = this.P, F = FORM[this.name], r = this.r, n = this.n++, form = F.length * 8, cyc = Math.floor(n / form); let k = Math.floor(n % form / 8); const b = n % 8, bt = 60 / P.bpm, ev = [];
    if (cyc % 2 && !P.home && F.length > 4) k = [0, 3, 2, 1, 4, 5, 6][k]; const S = P.home && cyc ? F[6 + k % 2] : F[k]; this.mode = S.maj ? MAJ : P.mode;
    const which = S.th || (n % 16 < 8 ? 'A' : 'B'); let ch, slow = this.name === 'pit' && !this.boss; if (slow) ch = CH.A[(Math.floor(b / 2) + (S.slow === 'A2' ? 4 : 0)) % 8]; else ch = (which === 'A' && P.chA || CH[which])[b]; if (S.maj) ch = (S.th === 'B' ? [2, 1, 5, 3, 1, 2, 4, 4] : [0, 5, 2, 3, 3, 0, 4, 0])[b]; if (b === 7 && (S.end || S.tune)) ch = 0; if (S.rest || S.coda) ch = [0, 3, 0, 3, 5, 3, 0, 0][b];
    const raise = ch === 4 && !P.modal && !S.maj ? 1 : 0, E = (beat, i, m, v, d = 1, p = PAN[i] ?? 0, l = 0) => { const j = l || beat === 0 ? .004 : .011; ev.push({ t: Math.max(0, beat * bt + (r() - .5) * j), i, m, v: v * (.9 + r() * .2), d: d * bt, p, l }); };
    const quiet = S.hush && b > 5, map = x => P.map ? x * 4 / 3 >= 4 ? 4 : [0, .75, 1.5, 2.25, 3, 3.5][Math.round(x * 2)] ?? x : x, root = this.note(ch), low = lo => { let m = root; while (m > lo + 11) m -= 12; while (m < lo) m += 12; return m; };
    // ---- melody
    const sing = (ln, i, v, o = 0, l = 0, orn = 0, harm = 0) => { let x = 0; for (const [dg, d, up] of ln) { const t = map(x), len = map(x + d) - t, m = this.note(dg + harm, harm ? 0 : up && !P.modal && !S.maj ? 1 : 0) + o; if (orn && d >= 2 && r() < orn) { E(t, i, m, v, len * .5, undefined, l); E(t + len * .5, i, this.note(dg + harm + 1) + o, v * .7, len * .16, undefined, l); E(t + len * .67, i, m, v * .8, len * .33, undefined, l); } else E(t, i, m, v * (x === 0 ? 1 : .88), len * 1.02, undefined, l); x += d; } };
    const T = { A, B }[S.th], oc = i => OCT[i] + (this.name === 'works' && i !== 'horn' ? 12 : 0) + (this.name === 'pit' ? -12 : 0) - (this.name === 'hill' && i === 'oca' ? 0 : 0);
    let ld = S.ld; if (cyc && !P.home && S.th && this.name !== 'hill') ld = { kal: 'bowl', oca: cyc % 2 ? 'kal' : 'oca', bowl: 'oca' }[ld] || ld; if (this.boss) ld = null;
    if (T && ld && !quiet) { let ln = T[b]; if (b === 7 && S.th === 'A' && !(S.end || S.tune) && !P.home) ln = [[2, 1.5], [1, 1.5]]; sing(ln, ld, VOL[ld], oc(ld), 0, .16 + .12 * Math.min(2, cyc)); if (S.th2) sing(ln, 'bowl', .24, oc('bowl') + (S.maj ? 0 : 0), 0, 0, 2); }
    if (S.fr && ld && b < 6 && b % 3 !== 2) sing(A[b < 3 ? b : b - 3 + (b > 3 ? 2 : 0)], ld, VOL[ld] * .75, oc(ld) + (b > 2 ? 0 : 0));
    if (S.slow && ld) { const q = A[Math.floor(b / 2) + (S.slow === 'A2' ? 4 : 0)], h = b % 2; let x = 0; for (const [dg, d, up] of q) { const t = x * 8 / 3 - h * 4; if (t >= 0 && t < 4) E(t, ld, this.note(dg, up || 0) - (cyc % 2 ? 12 : 24), .55, d * 2.5); x += d; } }
    // ---- harmony
    const c4 = this.tones(ch, this.name === 'hill' ? 64 : 57, 4, raise); if (S.pd) for (const m of this.name === 'hill' ? [c4[0], c4[2], c4[0] + 12] : c4.slice(0, 3)) E(0, 'pad', m, S.pd * (quiet ? .5 : .8) * .55, P.beats * 1.08, (m % 5 - 2) * .1);
    if (S.dn && (b % 4 === 0)) { E(0, 'drone', this.note(0) - (this.name === 'pit' ? 24 : this.name === 'works' ? 12 : 24), S.dn * .6, P.beats * 4.1); if (this.name !== 'pit' || b) E(0, 'drone', this.note(4) - 24, S.dn * .3, P.beats * 4.1, .2); }
    if (S.bs && !quiet) { const m = low(38); E(0, 'bass', m, S.bs, 1.5); if (P.map) { E(1.5, 'bass', m + (r() < .3 ? 12 : 0), S.bs * .7, 1); E(3, 'bass', r() < .5 ? m + 7 : m, S.bs * .75, 1); } else if (r() < .6) E(2, 'bass', m + (r() < .5 ? 7 : 12), S.bs * .6, 1); }
    if (S.ar && !quiet) { const p = PAT[(k + cyc + (b > 3 ? 1 : 0)) % PAT.length], a = this.tones(ch, 57 + (ld === 'kal' ? -5 : 0), 5, raise), st = this.name === 'menu' || this.name === 'intro' ? 1 : .5; p.forEach((q, i) => { if (q !== null && i * st < 3 && r() < .93) E(i * st, 'kal', a[q], S.ar * (i ? .75 + .15 * (i % 2 ? 0 : 1) : 1), 1, -.35 + q * .12); }); if (this.name === 'row' && r() < .16) E(2.75, 'kal', a[4] + 12, S.ar * .5); }
    if (S.bu && !quiet) { const a = this.tones(ch, 62, 5, raise), pt = [[2, 5, 6, 10, 13, 14], [2, 3, 6, 9, 10, 14], [1, 2, 6, 10, 11, 14]][(k + Math.floor(b / 2)) % 3]; pt.forEach((s, i) => { if (r() < .9) E(s / 4, 'bowl', a[(i * 2 + b) % 5] + (r() < .12 ? 12 : 0), S.bu * (.7 + .3 * (s % 4 === 2)), 1, .5 * Math.sin(s * 1.7)); }); if (r() < .4) { const s = 8 + Math.floor(r() * 5); for (let i = 0; i < 3; i++) E((s + i) / 4, 'kal', a[1 + i] + 12, S.bu * (.3 + i * .12), .5, .3); } }
    if (S.ans && b % 4 === 3) sing([[4, .5], [3, .5], [2, 1], [0, 1]], 'oca', .36, 12);
    if (S.cb && !quiet && b % 2) { const a = this.tones(ch, this.name === 'pit' ? 50 : 69, 3, raise); E(1.5, 'bowl', a[1], S.cb, 1); E(2, 'bowl', a[2], S.cb * .8, 1); if (r() < .4) E(2.5, 'bowl', a[0], S.cb * .6, 1); }
    if (S.ti) for (let i = 0; i < 2; i++) if (r() < S.ti * 1.3) { const a = this.tones(ch, 81, 4, raise), t = Math.floor(r() * P.beats * 2) / 2, m = a[Math.floor(r() * 4)], p = r() * 1.4 - .7; for (let e = 0; e < 4; e++) E(t + e * .75, 'tile', m, .34 * .52 ** e, 1, p * (e % 2 ? -1 : 1)); }
    if (S.hn && b % 2 === 0) E(0, 'horn', low(45), S.hn, 5);
    if (S.coda) { if (b < 7) { const a = this.tones(ch, 57, 5); [0, 1, 2, 3, 4].forEach((q, i) => E(i * (.5 + b * .035), 'kal', a[q] + (b === 6 ? 12 : 0), .4 - b * .035, 2, -.3 + q * .15)); for (const m of a.slice(0, 3)) E(0, 'pad', m, .32 - b * .02, 3.2); E(0, 'bass', low(38), .4 - b * .03, 3); if (b === 2) sing([[4, 1], [5, 1], [4, 1]], 'oca', .34, 12); if (b === 5) sing([[2, 1], [1, 1], [-1, 1]], 'oca', .32, 12); if (b === 6) { E(0, 'oca', this.note(0) + 12, .34, 5); E(.6, 'bowl', this.note(7), .4, 3); } } }
    // ---- drums of the place
    const beat = (s, l = 0, g = 1, div = 4) => { for (let i = 0; i < s.length; i++) { const h = HIT[s[i]]; if (h) E(i / div, h[0], Math.floor(r() * 99), h[1] * g * (i % div ? .82 : 1), 1, s[i] === 'B' ? 0 : s[i] === 'h' ? .3 : (i % 3 - 1) * .22, l); } };
    if (S.dr && !quiet) { if (P.beats === 3 && this.name !== 'hill') beat(S.dr > 1 ? ['D..t.kt.k.t.', 'D..t.kD.t.sk', 'D.kt..t.k.t.'][Math.floor(r() * 3)] : r() < .75 ? 'D.....t...k.' : 'D.....t.....', 0, .62); else if (this.name === 'works') beat(S.dr > 1 ? ['D.kt.kD.k.t.D.tk', 'D.kt..D.kkt.D..s'][b % 2] : 'D.....D.k...D...', 0, .6); else if (this.name === 'hill') { if (b % 2 === 0) { E(0, 'big', b, .75); if (S.dr > 1 || r() < .4) E(2.5, 'big', b + 1, .4); } else if (r() < .5) E(2, 'uduD', b, .3, 1, -.3); } else if (this.name === 'pit' && !this.boss) { if (b % 2 === 0) { E(0, 'big', b, .5); E(.45, 'big', b + 1, .26); if (r() < .5) E(2.9, 'uduD', b, .24, 1, .4); } else if (r() < .4) E(2 + Math.floor(r() * 3) / 2, 'uduT', b, .22, 1, -.5); } }
    this.fight(E, beat, b, ch, raise, low); if (this.name === 'pit') this.war(E, beat, b, ch, raise, low, sing); return { len: this.len, ev };
  }
  /** driven layer: the same harmony, now with teeth */
  fight(E, beat, b, ch, raise, low) {
    const P = this.P, r = this.r, m = low(38), a = this.tones(ch, 62, 5, raise), slow = P.bpm < 70, N = P.beats * 4;
    if (this.name === 'pit' || P.home) return;
    if (P.beats === 3) { beat(slow ? ['BktkDktksktk', 'BktkDkBksktt'][b % 2] : ['B..sk.D.ts.k', 'B.kD.sB.k.st'][b % 2], 'f', .8); beat(slow ? 'hhhhhhhhhhhh' : 'h.h.h.h.h.h.', 'f', .8); }
    else { beat(['B..sk.D.t.sBk.tk', 'B.ks..Bkt.sD.kst'][b % 2], 'f', .8); beat('h.hhh.hhh.hhh.hh', 'f', .8); }
    for (let i = 0; i < N; i += slow ? 1 : 2) if (r() < .95) E(i / 4, 'bass', m + (i % 12 === 6 ? 12 : i % 8 === 4 ? 7 : 0), .34 * (i % 4 ? .75 : 1), .5, 0, 'f');
    const run = [0, 2, 1, 3, 2, 4, 3, 2]; for (let i = 0; i < N; i += slow ? 1 : 2) if ((i / (slow ? 1 : 2) + b) % 4 !== 3) E(i / 4, this.name === 'works' ? 'bowl' : 'kal', a[run[(i / 2 | 0) % 8]] + (b % 4 === 3 ? 12 : 0), .46, .5, .4 * Math.sin(i), 'f');
    if (b % 2 === 0) { E(0, 'horn', m + 7 > 52 ? m : m + 7, .42, 1.4, -.2, 'f'); E(0, 'horn', m, .36, 1.4, .2, 'f'); } if (b % 4 === 3) { E(P.beats - 1, 'horn', m + 12, .4, .5, -.2, 'f'); E(P.beats - .5, 'horn', m + 13, .44, .5, .2, 'f'); }
  }
  /** the First One: three heights of the flood. In the last one the choir sings the potter's melody whole. */
  war(E, beat, b, ch, raise, low, sing) {
    const m = low(36), a = this.tones(ch, 60, 5, raise), r = this.r, o = [0, 0, 1, 0, 0, 0, 12, 1];
    beat(['B.....B...B.....', 'B.....B.B...B.B.'][b % 2], 1, .72); beat('h.h.h.h.h.h.h.h.', 1, .8); for (let i = 0; i < 8; i++) E(i / 2, 'bass', m + (o[i] === 1 && ch !== 0 ? 0 : o[i]), .38 * (i % 2 ? .75 : 1), .5, 0, 1); if (b % 2 === 0) E(0, 'horn', m, .42, 3, -.2, 1);
    beat(['D.ks.kD.tks.D.tk', 'D.kskkD.t.stDktt'][b % 2], 2, 1); for (let i = 0; i < 16; i++) if (i % 8 !== 7 && (i % 4 !== 1 || r() < .4)) E(i / 4, 'kal', a[[0, 2, 3, 1, 4, 2, 3, 2][i % 8]], .44, .4, .4 * Math.sin(i * 2), 2); if (b % 2) for (const [t, q] of [[0, 0], [1.5, 0], [3, 1]]) { E(t, 'horn', a[q] - 12, .34, .8, -.25, 2); E(t, 'horn', a[q + 1] - 12, .28, .8, .25, 2); }
    const T = (this.n % 16 <= 8 && this.n % 16 > 0 ? A : B)[b]; sing(T, 'pad', .95, 12, 3); sing(T, 'pad', .7, 0, 3); sing(T, 'horn', .6, 0, 3); beat(['BB....B..BB...BB', 'B..B..BB..B.BBBB'][b % 2], 3, .5); for (let i = 0; i < 16; i += 2) E(i / 4, 'tile', a[(i / 2 * 3) % 5] + 24, .3, .4, i % 4 ? .5 : -.5, 3);
  }
}
/** short pieces above everything: list of { t, i, m, v, d, p } in seconds. key = midi of the key note of the place */
export function sting(name, key, nth = 0) {
  while (key > 67) key -= 12; while (key < 56) key += 12; const o = [], E = (t, i, dg, v, d, oc = 0, p = PAN[i] ?? 0) => { const q = Math.floor(dg / 7); o.push({ t, i, m: key + 12 * (q + oc) + MAJ[dg - 7 * q], v, d, p, l: 0 }); };
  if (name === 'kiln') {
    E(0, 'drone', 0, .9, 5.2, -2); E(0, 'drone', 4, .5, 5.2, -2); o.push({ t: 0, i: 'big', m: 0, v: 1, d: 1, p: 0, l: 0 }, { t: .62, i: 'big', m: 1, v: .6, d: 1, p: 0, l: 0 }, { t: 3.3, i: 'big', m: 2, v: .8, d: 1, p: 0, l: 0 });
    [[0, .5], [2, .5], [4, .45], [7, .4]].forEach(([d, v], i) => E(.05 + i * .12, 'pad', d, v, 3.3 - i * .12)); [[0, .5], [4, .45], [5, .4], [7, .45], [9, .35]].forEach(([d, v]) => E(3.3, 'pad', d === 5 ? 2 : d, v, 2.6)); E(.3, 'horn', 0, .5, 3, -1); E(.5, 'horn', 4, .4, 2.8, -1); E(3.3, 'horn', 0, .55, 2.4, -1);
    for (const [i, v, oc] of [['oca', .62, 1], ['bowl', .5, 0], ['kal', .45, 1]]) { E(.6, i, 0, v, .7, oc); E(1.25, i, 4, v, 1.25, oc); E(2.45, i, 5, v, .42, oc); E(2.87, i, 4, v, .42, oc); E(3.3, i, 7, v * 1.05, 2.3, oc); } for (let i = 0; i < 12; i++) E(3.35 + i * .11, 'tile', [0, 2, 4, 7, 9, 11, 14, 11, 9, 7, 4, 2][i], .26 * (1 - i * .05), 1, 1, i % 2 ? .5 : -.5);
  } else if (name === 'victory') {
    o.push({ t: 0, i: 'big', m: 0, v: .7, d: 1, p: 0, l: 0 }); for (const d of [0, 2, 4]) E(0, 'pad', d, .42, 2); for (const d of [0, 3, 5]) E(1.8, 'pad', d, .4, 1); for (const d of [0, 2, 4, 7]) E(2.7, 'pad', d, .4, 2.6); for (const [t, d, l] of [[0, 0, .45], [.45, 4, .9], [1.35, 5, .45], [1.8, 5, .3], [2.1, 6, .6], [2.7, 7, 2.2]]) { E(t, 'oca', d, .52, l, 1); E(t, 'kal', d, .5, l, 0); } E(0, 'bass', 0, .5, 1.5, -1); E(1.8, 'bass', 3, .5, 1, -1); E(2.7, 'bass', 0, .55, 2, -1); [7, 9, 11, 14].forEach((d, i) => E(2.8 + i * .13, 'tile', d, .28, 1));
  } else { // six plates, each remembers the next two bars of the melody
    let t = 0; const q = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 1], [6, 7]][nth % 6]; for (const b of q) for (const [d, l, up] of A[b]) { const g = Math.floor(d / 7), m = key + 12 * (g + 1) + MIN[d - 7 * g] + (up || 0); o.push({ t, i: 'bowl', m, v: .42, d: 1, p: .1, l: 0 }, { t: t + .02, i: 'kal', m, v: .26, d: 1, p: -.2, l: 0 }); t += l * .42; } E(0, 'pad', 0, .26, t + .8); E(0, 'pad', 4, .24, t + .8);
  } return o;
}
