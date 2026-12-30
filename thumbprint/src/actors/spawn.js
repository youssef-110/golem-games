import * as THREE from 'three';
import { instance } from '../gfx/sculpt.js';
import { Slip, model as slipM } from './slip.js';
import { Sherd, model as sherdM } from './sherdling.js';
import { Dribbler } from './dribbler.js';
export const KINDS = { slip: [Slip, {}], slipBig: [Slip, { big: true }] };
KINDS.sherd = [Sherd, {}]; KINDS.sherdBig = [Sherd, { big: true }];
KINDS.dribbler = [Dribbler, {}]; KINDS.dribblerBig = [Dribbler, { big: true }];
export function spawnEnemy(g, k, x, z, o) { const [T, q] = KINDS[k]; const e = new T(g, x, z, { ...q, ...o }); e.hp = e.maxHp *= 1 - .13 * Math.min(3, g.fails || 0); e.arena = o.arena; /* each fall since the last lamp makes them a little softer */ e.kind = k; return e; }

// The place's own creatures are shaped while it loads, not in the middle of the first fight. Gives back what to take out again.
export function prepare(L, place) { const g = new THREE.Group(); for (const m of ({ 1: [slipM], 3: [() => sherdM(false), () => sherdM(true)], 4: [slipM] })[place] || []) g.add(instance(m()).group); g.scale.setScalar(.001); g.position.y = -6; L.scene.add(g); return g; }
