// One door for everything that has to be computed. A job is "kind:name:index".
import { rng, hash, finish, SR } from './dsp.js';
import { A } from './sounds.js';
import { B } from './creatures.js';
import { TONES, HITS, toneKeys, bakeTone } from './tones.js';
import { BEDS, BITS, bakeBed, bakeBit, bakeRoom } from './beds.js';
export const BOOK = { ...A, ...B };
export function bake(job) {
  const [k, n, i] = job.split(':'); if (k === 'n') return bakeTone(n, +i); if (k === 'bed') return bakeBed(n); if (k === 'bit') return bakeBit(n, +i); if (k === 'room') return bakeRoom(n);
  const s = BOOK[n]; return { ch: [finish(s[3](rng(hash(n) * 3 + (+i) * 1013 + 17), +i), s[1])], sr: SR };
}
const all = (k, n, c) => Array.from({ length: c }, (_, i) => `${k}:${n}:${i}`), sfx = (...n) => n.flatMap(x => all('s', x, BOOK[x][0]));
const tones = (...n) => n.flatMap(x => TONES[x] ? toneKeys(x).map(m => `n:${x}:${m}`) : all('n', x, HITS[x][0]));
/** in the order the game needs them: menu, first steps, first fight, the rest */
export function jobs() {
  const first = [...sfx('ui', 'click'), 'room:hall', 'room:street', 'bed:row', ...tones('kal', 'drone', 'pad', 'oca'), ...sfx('wheel', 'thumb', 'wakeUp', 'step', 'stepW', 'stepP', 'jump', 'land', 'roll', 'swing', 'swing2', 'hit', 'hitHeavy', 'slipRise', 'slipWind', 'slipLeap', 'slap', 'slipHurt', 'slipDie', 'hurt', 'death', 'dunk')];
  const rest = [...tones(...Object.keys(HITS), 'bass', 'bowl', 'tile', 'horn'), ...Object.keys(BITS).flatMap(n => all('bit', n, BITS[n][0])), ...Object.keys(BEDS).map(n => 'bed:' + n), ...sfx(...Object.keys(BOOK))];
  return [...new Set([...first, ...rest])];
}
