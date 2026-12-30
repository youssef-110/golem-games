// The mixing desk: works the same on the live AudioContext and on an OfflineAudioContext (for tests).
import { BOOK } from './bake.js';
import { TONES, HITS } from './tones.js';
import { BITS } from './beds.js';
import { Score, PLACES, sting } from './score.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), VOICES = 30;
/** computed samples, wrapped once as AudioBuffers (needs no AudioContext) */
export class Lib {
  constructor() { this.m = new Map(); this.done = false; this.fail = 0; }
  put(o) { if (o.err || !o.ch) { this.fail++; return; } const b = new AudioBuffer({ length: o.ch[0].length, numberOfChannels: o.ch.length, sampleRate: o.sr }); o.ch.forEach((c, i) => b.copyToChannel(c, i)); this.m.set(o.j, b); }
  get(j) { return this.m.get(j); }
  tone(i, m) { const T = TONES[i]; if (!T) { const b = this.get(`n:${i}:${Math.abs(m) % HITS[i][0]}`); return b && { b, rate: 1 }; } const k = clamp(Math.round((m - T.lo) / 3), 0, Math.floor((T.hi - T.lo) / 3)), q = T.lo + 3 * k, b = this.get(`n:${i}:${q}`); return b && { b, rate: 2 ** ((m - q) / 12), loop: T.loop }; }
}
/** rooms must have exactly the rate of the context (44100, 48000, 96000...) */
function atRate(b, sr) {
  if (!b || b.sampleRate === sr) return b || null; const n = Math.floor(b.length * sr / b.sampleRate), o = new AudioBuffer({ length: n, numberOfChannels: b.numberOfChannels, sampleRate: sr }), q = b.sampleRate / sr, g = Math.sqrt(q);
  for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c), y = o.getChannelData(c); for (let i = 0; i < n; i++) { const p = i * q, k = p | 0, f = p - k; y[i] = (x[k] + ((x[k + 1] ?? 0) - x[k]) * f) * g; } } return o;
}
const SEND = { kal: .3, oca: .5, bowl: .45, tile: .6, bass: .08, horn: .4, pad: .5, drone: .25, uduD: .16, uduT: .22, uduS: .25, uduK: .25, big: .3, shk: .15 };
// long notes: attack and release in seconds. Everything else rings out by itself.
const HOLD = { oca: [.012, .12], horn: [.02, .22], pad: [.55, .9], drone: [1.2, 1.6] };
const TRIM = { menu: .82, intro: .82, row: .64, works: .6, hill: .74, pit: .72, ending: .68 };
const AIR = { row: [['lap', 2.6, .5], ['frog', 5.5, .5], ['creak', 13, .55]], works: [['drip', 1.7, .7], ['bub', 3.6, .8], ['drip', 4.1, .4]], hill: [['gust', 6.5, .9], ['shard', 3.3, .6], ['shard', 7, .35]], pit: [['deep', 4.5, .9], ['groan', 12, .8], ['drip', 5, .35]] };
export class Engine {
  constructor(ctx, lib, seed = 1) {
    this.c = ctx; this.lib = lib; this.seed = seed; this.v = { music: 1, sfx: 1 }; this.voices = []; this.last = {}; this.lastV = {}; this.L = { x: 0, z: 0, yaw: 0 }; this.tracks = []; this.beds = []; this.key = 62; this.stage = 0; this.nth = 0; this.notes = 0; this.duckV = 1;
    const g = (v, ...to) => { const n = ctx.createGain(); n.gain.value = v; to.forEach(t => n.connect(t)); return n; }; this.gain = g;
    const curve = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .62 ? a : .62 + .25 * Math.tanh((a - .62) / .25)); }
    const sh = ctx.createWaveShaper(); sh.curve = curve; sh.connect(ctx.destination); const pre = g(.5, sh), cp = ctx.createDynamicsCompressor(); cp.threshold.value = -4.5; cp.knee.value = 4; cp.ratio.value = 14; cp.attack.value = .002; cp.release.value = .16; this.cp = cp;
    // browsers add make-up gain by themselves; take it off again so that quiet passages stay as written
    const full = -4.5 + 4.5 / 14; cp.connect(g(10 ** (full * .6 / 20), pre)); this.master = g(1, cp);
    this.lpf = ctx.createBiquadFilter(); this.lpf.type = 'lowpass'; this.lpf.frequency.value = 19000; this.lpf.Q.value = .3; this.world = g(1, this.lpf); this.lpf.connect(this.master);
    this.mus = g(1, this.world); this.dip = g(1, this.mus); this.duckG = g(1, this.dip); this.stingG = g(1, this.dip); this.fx = g(1, this.world); this.uiG = g(1, this.master); this.airG = g(1, this.fx);
    const room = (n, to, v) => { const k = ctx.createConvolver(); k.normalize = false; { const b = atRate(lib.get('room:' + n), ctx.sampleRate); if (b) k.buffer = b; } const i = g(1, k), o = g(v, to); k.connect(o); i.room = [k, 'room:' + n]; return { i, o }; };
    this.hallM = room('hall', this.dip, 1); this.hallF = room('hall', this.fx, .55); this.street = room('street', this.fx, 1); this.rooms = [this.hallM, this.hallF, this.street];
    this.duckS = g(1, this.hallM.i);
  }
  late() { for (const r of this.rooms) { const [k, j] = r.i.room; if (!k.buffer) { const b = atRate(this.lib.get(j), this.c.sampleRate); if (b) k.buffer = b; } } }
  ramp(p, v, tau) { const t = this.c.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); }
  // ---- volume, pause, duck
  vol(k, v) { const m = k === 'music' ? .7 : .8, g = (clamp(v, 0, 1) / m) ** 1.6; if (k === 'music') this.ramp(this.mus.gain, g, .03); else { this.ramp(this.fx.gain, g, .03); this.ramp(this.uiG.gain, g, .03); } }
  pause(on) { this.ramp(this.lpf.frequency, on ? 420 : 19000, on ? .08 : .12); this.ramp(this.world.gain, on ? .42 : 1, .12); }
  duck(v) { const t = v < this.duckV ? .15 : .4; this.duckV = v; this.ramp(this.duckG.gain, v, t); this.ramp(this.duckS.gain, v, t); }
  // ---- sounds
  sfx(name, o = {}, when = 0) {
    const B = BOOK[name]; if (!B) return null; const M = B[2], c = this.c, t = when || c.currentTime; if (t - (this.last[name] ?? -9) < (M.gap ?? .025)) return null;
    let n = B[0], i = Math.floor(Math.random() * n); if (n > 1 && i === this.lastV[name]) i = (i + 1 + Math.floor(Math.random() * (n - 1))) % n; const b = this.lib.get(`s:${name}:${i}`); if (!b) return null; this.lastV[name] = i; this.last[name] = t;
    let v = o.v ?? 1, pan = 0, wet = M.wet ?? .1, dry = 1; if (o.x !== undefined && o.z !== undefined) { const dx = o.x - this.L.x, dz = o.z - this.L.z, d = Math.hypot(dx, dz), y = this.L.yaw; if (d > 60) return null; pan = d < .01 ? 0 : clamp((-dx * Math.cos(y) + dz * Math.sin(y)) / Math.max(d, 2.5), -1, 1) * .8; const R = M.far ? 15 : 8; dry = 1 / (1 + (d / R) ** 2); v *= .25 * Math.sqrt(dry) + .75 * dry + 0; wet = wet + (1 - dry) * .35; if (v < .01) return null; }
    this.room(name, M, t); const j = M.jit ?? .015, k = (o.rate ?? 1) * (1 + (Math.random() * 2 - 1) * j) * (M.tuned ? 2 ** ((((this.key - 62) % 12 + 18) % 12 - 6) / 12) : 1), V = this.voice(b, k, v * (.94 + Math.random() * .12), pan, wet, M.ui ? this.uiG : this.fx, t, M.prio ?? 1, name);
    if (M.glz && this.stage && name !== 'stepW') { const q = this.lib.get(`s:ui:${Math.floor(Math.random() * 5)}`); q && this.voice(q, 1.5 + this.stage * .35 + Math.random() * .2, v * this.stage * .2, pan, .1, this.fx, t, 0, 'glz'); }
    if (M.big && !when) { const g = this.dip.gain, q = c.currentTime; g.cancelScheduledValues(q); g.setTargetAtTime(.45, q, .02); g.setTargetAtTime(1, q + .35, .35); } return V;
  }
  room(name, M, t) { // make place: at most `cap` of one kind and VOICES together
    const V = this.voices; let same = 0, old = null; for (const v of V) if (v.name === name && !v.cut) { same++; if (!old) old = v; } if (same >= (M.cap ?? 3) && old) this.cut(old, t); if (V.length >= VOICES) { let w = null; for (const v of V) if (!v.cut && (!w || v.prio < w.prio)) w = v; w && this.cut(w, t); }
  }
  cut(v, t) { v.cut = true; v.g.gain.setTargetAtTime(0, t, .012); try { v.s.stop(t + .08); } catch { /* already over */ } }
  voice(b, rate, v, pan, wet, bus, t, prio, name) {
    const c = this.c, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; p.pan.value = pan; s.connect(g); g.connect(p); p.connect(bus); let w = null; if (wet > .02 && bus === this.fx) { w = c.createGain(); w.gain.value = wet; p.connect(w); w.connect(this.street.i); if (wet > .28 || this.cave) w.connect(this.hallF.i); }
    const V = { s, g, prio, name }; this.voices.push(V); s.onended = () => { s.disconnect(); g.disconnect(); p.disconnect(); w?.disconnect(); const i = this.voices.indexOf(V); if (i >= 0) this.voices.splice(i, 1); }; s.start(t); return V;
  }
  // ---- music
  note(e, t, out, wet) {
    const q = this.lib.tone(e.i, e.m); if (!q) return; const c = this.c, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), w = c.createGain(), H = HOLD[e.i]; s.buffer = q.b; s.playbackRate.value = q.rate; s.loop = !!q.loop; p.pan.value = e.p; w.gain.value = SEND[e.i] ?? .3; s.connect(g); g.connect(p); p.connect(out); p.connect(w); w.connect(wet); this.notes++;
    if (H) { const [a, r] = H, end = t + Math.max(a, e.d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(e.v, t + a); g.gain.setTargetAtTime(0, end, r / 3); s.start(t, q.loop ? Math.random() * 3 : 0); s.stop(end + r * 1.6); } else { g.gain.value = e.v; s.start(t); }
    s.onended = () => { s.disconnect(); g.disconnect(); p.disconnect(); w.disconnect(); this.notes--; };
  }
  play(name, fade = 1.5) {
    if (!PLACES[name]) return; const cur = this.tracks[this.tracks.length - 1]; if (cur && cur.name === name && !cur.dying) return; this.stop(fade); this.key = PLACES[name].key; this.stage = { works: 1, hill: 2, pit: 3, ending: 3 }[name] || 0; this.cave = name === 'pit'; this.ramp(this.hallF.o.gain, name === 'pit' ? 1.1 : name === 'hill' ? .7 : .5, .5);
    const c = this.c, t = c.currentTime, out = this.gain(0, this.duckG), wet = this.gain(0, this.duckS), T = { name, score: new Score(name, this.seed++), out, wet, next: t + (cur ? .5 : .12), q: [], lay: {} }; for (const g of [out.gain, wet.gain]) { g.setValueAtTime(0, t); g.linearRampToValueAtTime(TRIM[name], t + (cur ? fade : .3)); }
    for (const l of ['f', 1, 2, 3]) T.lay[l] = { o: this.gain(0, out), w: this.gain(0, wet), on: false, till: 0 }; this.tracks.push(T); if (this.bossV) this.boss(this.bossV); if (this.fightV) this.fight(true); return T;
  }
  stop(fade = 1.5) { const t = this.c.currentTime; for (const T of this.tracks) if (!T.dying) { T.dying = t + fade; for (const g of [T.out.gain, T.wet.gain]) { const v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(0, t + fade); } } }
  layer(l, on, tin = .25, tout = 1.1) { const T = this.tracks[this.tracks.length - 1]; if (!T || T.dying) return; const y = T.lay[l]; if (y.on === on) return; y.on = on; if (!on) y.till = this.c.currentTime + tout * 2; for (const g of [y.o.gain, y.w.gain]) this.ramp(g, on ? { f: .58, 1: .78, 2: .6, 3: .5 }[l] : 0, on ? tin : tout); }
  fight(on) { this.fightV = on; this.layer('f', on); }
  boss(n) { this.bossV = n; const T = this.tracks[this.tracks.length - 1]; if (T) T.score.boss = n; for (const l of [1, 2, 3]) this.layer(l, n >= l, .3, 1.4); }
  stinger(name) { const t = this.c.currentTime + .03; for (const e of sting(name, this.key, name === 'plate' ? this.nth++ : 0)) this.note({ ...e, v: e.v * .66 }, t + e.t, this.stingG, this.hallM.i); }
  // ---- the air of a place
  ambience(name) {
    if (this.airName === name) return; this.airName = name; const t = this.c.currentTime; for (const b of this.beds) if (!b.dying) { b.dying = t + 2.2; this.ramp(b.g.gain, 0, .5); } if (!AIR[name]) return;
    this.beds.push({ name, g: this.gain(0, this.airG), s: null, bits: AIR[name].map(([n, every, v]) => ({ n, every, v, at: t + 1 + Math.random() * every })) });
  }
  // ---- called often, never on frame time alone: puts everything up to `until` on the clock
  tick(until) {
    const t = this.c.currentTime; this.late();
    for (let i = this.tracks.length - 1; i >= 0; i--) {
      const T = this.tracks[i]; if (T.dying && t > T.dying + 3.5) { for (const g of [T.out, T.wet, ...Object.values(T.lay).flatMap(y => [y.o, y.w])]) g.disconnect(); this.tracks.splice(i, 1); continue; } if (T.dying && t > T.dying) { T.q.length = 0; continue; } if (!this.ready()) { T.next = Math.max(T.next, t + .15); continue; }
      if (T.next < t - .25) T.next = t + .06; while (T.next < until) { const b = T.score.bar(); for (const e of b.ev) { e.t += T.next; T.q.push(e); } T.next += b.len; }
      const rest = []; for (const e of T.q) { if (e.t >= until) { rest.push(e); continue; } if (e.t < t - .06) continue; const y = e.l ? T.lay[e.l] : null; if (y && !y.on) { if (e.t > y.till) continue; } this.note(e, Math.max(e.t, t), y ? y.o : T.out, y ? y.w : T.wet); } T.q = rest;
    }
    for (let i = this.beds.length - 1; i >= 0; i--) {
      const b = this.beds[i]; if (b.dying && t > b.dying + .6) { b.s?.stop(); b.s?.disconnect(); b.g.disconnect(); this.beds.splice(i, 1); continue; } if (b.dying) continue;
      if (!b.s) { const q = this.lib.get(`bed:${b.name}:undefined`) || this.lib.get('bed:' + b.name); if (!q) continue; b.s = this.c.createBufferSource(); b.s.buffer = q; b.s.loop = true; b.s.connect(b.g); b.s.start(t, Math.random() * 5); this.ramp(b.g.gain, 1, .7); }
      for (const q of b.bits) while (q.at < until) { const j = this.lib.get(`bit:${q.n}:${Math.floor(Math.random() * BITS[q.n][0])}`); if (j && q.at >= t - .05 && this.voices.length < 20) this.voice(j, .86 + Math.random() * .28, q.v * (.45 + Math.random() * .55), Math.random() * 1.6 - .8, .45, this.fx, Math.max(t, q.at), 0, q.n); q.at += q.every * (.35 + Math.random() * 1.4); }
    }
  }
  ready() { return this.isReady || (this.isReady = !!this.lib.get('n:kal:60') && !!this.lib.get('n:oca:81') && !!this.lib.get('n:pad:60')); }
}
