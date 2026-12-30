// I. The Low Row: a canal street of cream and cobalt jars under the moon.
import { M4, C, throwProfile, BAND } from '../gfx/build.js';
import { house, pot, reeds, stones, planks, post, hangLine, cloth, bowlBoat } from './props.js';
import { noise2, smooth, lerp } from '../core/math.js';
const stoneA = C(0x5e6a72), stoneB = C(0x80786c), mud = C(0x2f3a3c), moss = C(0x3f5548);
export const YARD = { wheel: [-1.7, 4.4], bench: [1.5, 5.6] };
function b_yard(L) {
  const b = L.b, [x, z] = YARD.wheel, y = L.ground(x, z) - .05, [bx, bz] = YARD.bench, by = L.ground(bx, bz) - .05;
  b.lathe(throwProfile([[.62, 0], [.66, .1], [.6, .16], [.16, .22], [.13, .4]], 14), { m: M4(x, y, z), col: 0x6b4a36, rings: 1, seg: 22 }); L.circle(x, z, .62, y, y + .9, { thin: true });
  for (const s of [-1, 1]) b.lump([.16, .3, .5], { m: M4(bx + s * .85, by + .24, bz), col: 0x7d6654, detail: 2 }); b.slab(2.3, .16, .85, { m: M4(bx, by + .56, bz, .04), col: 0x6e5540, r: .07 }); L.box(bx, bz, 1.15, .45, 0, by, by + .7, { thin: true });
  for (const [ox, s, k] of [[-.85, .13, 0], [-.55, .1, 1], [.92, .14, 2]]) b.lathe(throwProfile([[.6, 0], [1, .6], [.9, 1.2], [.6, 1.6], [.7, 1.8]], 10), { m: M4(bx + ox, by + .64, bz + .16 - k * .1, k, s), col: 0xa3917c, rings: 1, seg: 14 });
  for (let i = 0; i < 3; i++) { const X = 3.3 + i * .42, Z = 4.4 + i * .35, Y = L.ground(X, Z); b.lump([.2, .19, .18], { m: M4(X, Y + .15, Z), col: 0x8d857d, seed: i, detail: 2 }); if (i < 2) b.lump([.16, .14, .15], { m: M4(X, Y + .4, Z), col: 0x9a9189, seed: i + 5, detail: 2 }); }
}
export default {
  id: 1, name: 'The Low Row', sub: 'Everyone left by boat', bed: -2.4, tokens: 2, spawn: [0, 3, Math.PI], music: 'row',
  sky: { top: 0x0a1c3a, mid: 0x1d4a6b, hor: 0x4d8590, moonS: .062, cloud: .75, moon: [-.35, .42, -.84] }, fog: { col: 0x1b4356, col2: 0x7fb0ae, d: .017, h: .13 }, light: { moon: 0xa9cdf2, mi: 2.7, sky: 0x4f86a8, gnd: 0x23312f, hi: 1.05, env: .75 }, ink: 0x1c3f9a, water: { col: 0x1f5a62, deep: 0x0a2733, foam: 0xb5d6cc },
  route: [[0, -8], { lamp: 'a' }, [3, -22], { enc: 'e1' }, [0.5, -17], [-1, -12], [-3, -10.9], [-12.4, -13.1], { gold: 'k1' }, [-12.4, -13.1], [-3, -10.9], [-1, -12], [.5, -17], [2.5, -23], { plate: 'p1' }, [3, -27], [-1, -30.5], [-5, -34.6], [-10, -38.5], { enc: 'e2' }, { lamp: 'b' }, [-11, -50], [-8.2, -59.8], [-3, -61.6], [1.5, -63], { enc: 'e3' }, { lamp: 'c' }, [16.6, -66.2], [18.4, -65.6, .3, 1], [20.4, -64.6, .3, 1], [22.6, -64.9, .3, 1], [24.4, -63.6, .3, 1], [27, -62, .5, 1], { plate: 'p2' }, [26.4, -62.4], [24.4, -63.6, .3, 1], [22.6, -64.9, .3, 1], [20.4, -64.6, .3, 1], [18.4, -65.6, .3, 1], [15.5, -66.5, .5, 1], [9.5, -73], [9.5, -80], [9.3, -89], { enc: 'e4' }, { kiln: 1 }],
  ground(x, z, h, d, ny) { const n = noise2(x * .5, z * .5), c = stoneA.clone().lerp(stoneB, .5 + .5 * n); if (h < .25) c.lerp(mud, smooth(.25, -.3, h)); c.lerp(moss, smooth(-1.4, -.2, d) * .7 * (.5 + .5 * noise2(x * 1.3, z * 1.3))); if (ny < .8) c.lerp(mud, .5); return { col: c }; },
  land(L) {
    L.pad(0, 0, 6.5).path(0, 0, 0, -15, 2.1).pad(3, -25, 7.5).pad(-13, -43, 8).path(-13, -43, -8, -60, 2.1).pad(9, -66, 9.5, .62).pad(29, -62, 5).pad(9, -98, 12.5, .75).path(9, -98, 9, -108, 5, .75, .8);
    L.pad(-16, -14, 4, .4).pad(17, -8, 4, .45).pad(19, -32, 5, .4).pad(-29, -34, 4, .4).pad(-23, -66, 6, .4).pad(28, -86, 5, .5).pad(-14, -92, 6, .5).pad(-4, -80, 1.6, .2);
  },
  build(L) {
    const R = L.rand, cream = 0xe9e0cc, blue = 0x23508a, sea = 0x9cc3b8;
    // workshop, his shelf, first houses
    house(L, -5.6, 2.4, { r: 2.6, h: 4.4, style: 'jar', rot: 1.5, windows: 3, chim: true, doorCol: 0x274c63 }); house(L, 5.9, 3.6, { r: 2.0, h: 3.6, style: 'tea', rot: -1.9, glaze: sea }); house(L, -16.5, -14, { r: 2.7, h: 5.4, style: 'bottle', rot: 1.4, glaze: blue, body: 0xb99a7c }); house(L, 17.5, -8, { r: 2.6, h: 4.6, style: 'jar', rot: -1.8 });
    house(L, 8.5, -21, { r: 2.4, h: 4.6, style: 'jug', rot: -1.4 }); house(L, -4.6, -27, { r: 2.1, h: 3.7, style: 'jar', rot: 1.5, glaze: blue, body: 0xc2a688 }); house(L, 19.5, -33, { r: 3, h: 5.2, style: 'tea', rot: -1.7 }); house(L, 7.2, -31.5, { r: 1.9, h: 3.2, style: 'jar', rot: -2.6, glaze: sea });
    house(L, -20.5, -42, { r: 2.6, h: 4.4, style: 'tea', rot: 1.6 }); house(L, -14.5, -50.5, { r: 2.2, h: 4, style: 'jug', rot: .2 + Math.PI, glaze: sea }); house(L, -29.5, -34, { r: 2.5, h: 6, style: 'bottle', rot: 1.2, glaze: cream }); house(L, -17.5, -36, { r: 1.8, h: 3.3, style: 'jar', rot: 2.4, glaze: blue, body: 0xbda58a });
    house(L, 2.5, -74, { r: 2.4, h: 4.6, style: 'jar', rot: .6 }); house(L, 17, -72.5, { r: 2.6, h: 4.8, style: 'jug', rot: -.8, glaze: blue, body: 0xc2a688 }); house(L, 15.5, -58.5, { r: 2, h: 3.6, style: 'tea', rot: -2.4, glaze: sea }); house(L, 3.5, -57.5, { r: 1.8, h: 3.3, style: 'jar', rot: 2.6 }); house(L, -23.5, -66, { r: 2.9, h: 5, style: 'jar', rot: 1.4, glaze: cream });
    house(L, 32, -59.5, { r: 1.9, h: 3.6, style: 'jug', rot: -2.4 }); house(L, -2.2, -101, { r: 2.4, h: 4.4, style: 'jar', rot: 1.4 }); house(L, 20, -103, { r: 2.6, h: 4.8, style: 'tea', rot: -1.3, glaze: sea }); house(L, 20, -92, { r: 2.1, h: 3.8, style: 'jug', rot: -1.7, glaze: blue, body: 0xc2a688 }); house(L, -1.5, -91, { r: 1.9, h: 3.4, style: 'jar', rot: 1.9, glaze: sea }); house(L, 29, -87, { r: 2.6, h: 5.6, style: 'bottle', rot: -1.4 }); house(L, -15, -93, { r: 2.8, h: 4.8, style: 'jug', rot: 1.3, glaze: cream });
    // the rest of the drowned town, far off
    for (const [x, z, r, h, st] of [[-58, -30, 6, 17, 'bottle'], [-66, -70, 7, 13, 'jar'], [-48, -98, 5, 10, 'tea'], [-30, -128, 6, 18, 'bottle'], [6, -146, 8, 15, 'jug'], [40, -132, 5, 16, 'bottle'], [62, -96, 7, 13, 'tea'], [70, -52, 6, 11, 'jar'], [58, -16, 5, 15, 'bottle'], [48, 26, 6, 11, 'jug'], [-46, 22, 6, 12, 'tea'], [-20, 52, 6, 14, 'bottle'], [22, 56, 7, 12, 'jar']]) house(L, x, z, { r, h, style: st, y: -2.6, windows: 5, door: 0, mound: 0, seg: 26, glaze: R.pick([cream, blue, sea]), chim: false, wa: Math.atan2(-x, -60 - z), rot: 0 });
    // ways over the water
    planks(L, -1.5, -31.5, -8.5, -37.6, { w: 1.9, arch: .25, y: .55 }); planks(L, -7.4, -60.2, 1.0, -62.8, { w: 1.9, arch: .2, y: .5, y1: .6 }); planks(L, 9.5, -74, 9.5, -87.6, { w: 2.1, arch: .5, y: .62, y1: .74 });
    for (const [x, z] of [[18.4, -65.6], [20.4, -64.6], [22.6, -64.9], [24.4, -63.6]]) post(L, x, z, .92, .72 + R() * .12);
    planks(L, -1.8, -10.6, -12.9, -13.2, { w: 1.3, rail: 0, y: .42, gaps: .12 }); planks(L, 2, -10, 13.4, -8.4, { w: 1.4, rail: 0, y: .45, gaps: .1 });
    // washing left out, boats, reeds, jars
    for (const [a, b, n] of [[[-4.2, 3.6, -1], [4.5, 3.2, 1.8], 5], [[7.2, 3.8, -22.5], [-3, 3.4, -26], 6], [[-18.6, 3.6, -42], [-14.2, 3.5, -48.6], 4], [[4, 3.6, -58.5], [14, 3.4, -59.5], 6], [[0, 3.8, -100], [0, 3.6, -92.6], 4]]) hangLine(L, a, b, n, (x, y, z, r, i) => cloth(L, x, y, z, r, R.range(.6, 1), R.range(.7, 1.2), R.pick([0xd9d2c0, 0x3a6ea0, 0xc7a27a, 0xd9d2c0, 0x9c4a34]), i % 2 ? R.pick([2, 4, 1]) : 0), .28);
    for (const [x, z] of [[-6, -6], [5, -12], [12, -26], [-20, -26], [-6, -44], [-16, -58], [20, -76], [2, -84], [22, -112], [34, -68]]) bowlBoat(L, x, z, { s: R.range(.8, 1.15), glaze: R.pick([cream, blue, sea]) });
    for (const [x, z] of [[-4, 7.5], [6, -4], [-3.3, -9], [2.8, -14], [-4, -20], [11, -27], [-6, -36], [-20.5, -48], [-9, -54], [-10.5, -61], [-1, -66], [17, -66], [26, -58], [33, -64], [5, -88], [21, -97], [-3, -96], [18, -109], [0, -108], [-19, -18], [24, -34]]) reeds(L, x, z, 16, 1.3);
    for (const [x, z] of [[3, 5], [-3, -3], [-2.4, 5.4], [7, -18.6], [-2.6, -21.8], [-19, -39], [-9, -46.8], [-15, -47.6], [5.4, -59], [12.6, -72], [16.6, -61.6], [30, -66], [31.5, -63], [1.5, -97], [16.8, -99], [17.6, -89.5], [4, -109], [14, -109]]) for (let i = 0; i < 3; i++) pot(L, x + R.range(-.8, .8), z + R.range(-.8, .8), { band: null });
    for (const [x, z] of [[-6, -1], [2, -17], [9, -28], [-19, -47], [-6, -60], [12, -74], [27, -66], [4, -104], [18, -106]]) stones(L, x, z, 6, 1.6);
    // the first clue: a footprint as long as a boat, and a broken giant finger
    L.b.lump([.75, .42, .62], { m: M4(-9.6, .5, -40, .4, 1, .2, .3), col: 0x6e6a66, col2: 0x4d4a48, seed: 4 }); L.b.lump([.6, .4, .55], { m: M4(-10.7, .45, -39.2, .7), col: 0x6e6a66, seed: 9 });
    // the yard where he was made: wheel, bench, unfinished brothers
    b_yard(L);
    // game
    L.lamp('a', -1.3, -14.2); L.lamp('b', -9.6, -47.5); L.lamp('c', 5.4, -69.5);
    L.encounter('e1', { x: 3, z: -25, r: 6.6, waves: [[['slip', 2, -29], ['slip', 6, -26]]] });
    L.encounter('e2', { x: -13, z: -43, r: 7, waves: [[['slip', -10, -45], ['slip', -17, -45], ['slip', -14, -39]]] });
    L.encounter('e3', { x: 9, z: -66, r: 8.4, waves: [[['slip', 6, -70], ['slip', 12, -69]], [['slip', 4, -64], ['slip', 14, -65], ['slip', 9, -72]]] });
    L.encounter('e4', { x: 9, z: -98, r: 10.6, waves: [[['slip', 4, -101], ['slip', 14, -101], ['slip', 9, -104]], [['slipBig', 9, -103]], [['slip', 5, -96], ['slip', 13, -96]]] });
    L.gate('g1', -2.2, -32.2, -.85, 2.2, ['e1']); L.gate('g2', -9.5, -54.6, .3, 4.4, ['b']); L.gate('g3', 9.5, -74.8, 0, 2.6, ['c', 'e3']);
    L.kiln(9, -112.4, 0); L.plate('p1', 9.6, -26.4, -1.5, 0); L.plate('p2', 28.4, -60.4, -1.9, 1); L.gold('k1', -15.8, -10.9); L.gold('k2', -4, -80);
    L.breakables([[2, 1], [-1.6, -5], [4.4, -23], [0, -27.5], [-15, -40.6], [-11, -47.4], [4, -62], [13.4, -63.4], [11.5, -71], [28, -64.5], [5, -92], [14, -93], [3.4, -101], [27, -60]]);
  },
};
