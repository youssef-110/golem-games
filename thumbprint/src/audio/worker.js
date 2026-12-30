// Computes all sounds beside the game, so no frame ever waits for them.
import { bake, jobs } from './bake.js';
const want = []; onmessage = e => want.push(e.data);
(async () => { const list = jobs(), done = new Set(); let i = 0; while (i < list.length || want.length) { const j = want.length ? want.shift() : list[i++]; if (!done.has(j)) { done.add(j); try { const o = bake(j); postMessage({ j, ...o }, o.ch.map(c => c.buffer)); } catch (err) { postMessage({ j, err: String(err) }); } } if (i % 6 === 0) await new Promise(r => setTimeout(r)); } postMessage({ end: true }); })();
