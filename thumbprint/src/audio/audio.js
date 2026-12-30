// Sound of the game. Nothing is loaded: a worker computes every note and noise, this class places them in time and space.
import { Engine, Lib } from './engine.js';
const AHEAD = .45, STEP = 50; // seconds put on the clock in advance; long enough to survive a stalled frame
export class AudioSys {
  constructor() {
    this.v = { music: .7, sfx: .8 }; this.lib = new Lib(); this.e = null; this.want = { play: null, air: null, fight: false, boss: 0, duck: 1, pause: false }; this.compute(); const W = this.want, on = (k, f) => this.safe(f);
    this.music = {
      play: n => { W.play = n; on(0, e => e.play(n)); }, fight: b => { W.fight = !!b; on(0, e => e.fight(!!b)); }, boss: p => { W.boss = p | 0; on(0, e => e.boss(p | 0)); },
      stinger: n => on(0, e => e.stinger(n)), stop: (t = 1.5) => { W.play = null; on(0, e => e.stop(t)); }, duck: v => { W.duck = v; on(0, e => e.duck(v)); },
    };
  }
  /** sound may fail, the game may not: every way in goes through here */
  safe(f) { if (!this.e) return; try { return f(this.e); } catch (x) { if (!this.err) { this.err = x; console.warn('audio', x); } } }
  compute() {
    const slow = () => import('./bake.js').then(({ bake, jobs }) => { const l = jobs(); let i = 0; const go = () => { const t = performance.now(); while (i < l.length && performance.now() - t < 6) { const j = l[i++]; if (this.lib.get(j)) continue; try { this.lib.put({ j, ...bake(j) }); } catch { this.lib.fail++; } } if (i < l.length) setTimeout(go, 12); else this.lib.done = true; }; go(); });
    try { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.onmessage = m => { if (m.data.end) { this.lib.done = true; w.terminate(); } else this.lib.put(m.data); }; w.onerror = () => { w.terminate(); if (!this.lib.done) slow(); }; } catch { slow(); }
  }
  /** built while the game loads, still silent; the first key only has to wake it */
  unlock() { try { this.open(); } catch (x) { this.e = null; if (!this.err) { this.err = x; console.warn('audio', x); } } }
  open() {
    if (this.c) { if (this.c.state !== 'running' && !document.hidden) this.c.resume().catch(() => { }); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; const c = this.c = new AC({ latencyHint: 'interactive' }), e = this.e = new Engine(c, this.lib, 1 + Math.floor(Math.random() * 1e4)), W = this.want; if (c.state !== 'running') c.resume().catch(() => { });
    e.vol('music', this.v.music); e.vol('sfx', this.v.sfx); if (W.play) e.play(W.play); if (W.air) e.ambience(W.air); if (W.fight) e.fight(true); if (W.boss) e.boss(W.boss); if (W.duck !== 1) e.duck(W.duck); if (W.pause) e.pause(true);
    this.timer = setInterval(() => this.run(), STEP); document.addEventListener('visibilitychange', () => { if (document.hidden) c.suspend().catch(() => { }); else c.resume().catch(() => { }); });
  }
  run() { if (this.c.state === 'running') this.safe(e => e.tick(this.c.currentTime + AHEAD)); }
  sfx(name, o) { if (this.e && this.c.state === 'running') this.safe(e => e.sfx(name, o)); }
  listener(x, z, yaw) { if (this.e) { const L = this.e.L; L.x = x; L.z = z; L.yaw = yaw; } }
  ambience(n) { this.want.air = n; this.safe(e => e.ambience(n)); }
  vol(k, v) { this.v[k] = v; this.safe(e => e.vol(k, v)); }
  pause(b) { this.want.pause = !!b; this.safe(e => e.pause(!!b)); }
  update() { /* the clock runs on its own timer, so dropped frames do not matter */ }
  static async renderOffline(kind, name, seconds, o) { return (await import('./offline.js')).renderOffline(kind, name, seconds, o); }
}
