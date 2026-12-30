// Keyboard and mouse, with a short memory so a press just before the end of a move still counts.
export class Input {
  constructor(el) {
    this.t = 1; this.k = {}; this.buf = {}; this.clicks = 0; this.clickT = 0; this.dx = 0; this.dy = 0; this.wheel = 0; this.el = el; this.locked = false; this.enabled = true;
    addEventListener('keydown', e => { if (e.repeat) return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'AltLeft'].includes(e.code)) e.preventDefault(); this.down(e.code); }); addEventListener('keyup', e => { this.k[e.code] = false; this.onup?.(e.code); }); addEventListener('blur', () => { this.k = {}; });
    el.addEventListener('mousedown', e => { if (!this.enabled) return; if (this.want && !this.locked) { this.lock(); if (!this.free) { this.free = true; } } this.down('M' + e.button); }); addEventListener('mouseup', e => { this.k['M' + e.button] = false; }); el.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === el; if (this.locked && !l) this.onunlock?.(); this.locked = l; });
    addEventListener('mousemove', e => { if (this.locked || (this.want && this.free)) { this.dx += Math.max(-200, Math.min(200, e.movementX)); this.dy += Math.max(-200, Math.min(200, e.movementY)); } });
  }
  lock() { try { const p = this.el.requestPointerLock?.(); p?.catch?.(() => { this.free = true; }); } catch { this.free = true; } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  down(c) { if (c === 'M0' || c === 'KeyJ') { this.clicks = this.t - this.clickT < 700 ? Math.min(2, this.clicks + 1) : 1; this.clickT = this.t; } this.k[c] = true; this.buf[c] = this.t; this.any = this.t; this.ondown?.(c); }
  held(...c) { return c.some(x => this.k[x]); }
  pressed(win, ...c) { const t = this.t; for (const x of c) if (this.buf[x] && t - this.buf[x] < win) return true; return false; }
  eat(...c) { for (const x of c) this.buf[x] = 0; }
  take(win, ...c) { if (this.pressed(win, ...c)) { this.eat(...c); return true; } return false; }
  clear() { this.buf = {}; this.clicks = 0; this.dx = this.dy = 0; }
}
