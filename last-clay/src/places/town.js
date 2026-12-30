// Place 1. Throwing Row: the drowned street of the potters. Moon, teal water, warm windows that wait for the kiln.
import { PAL } from '../kit.js'; import { soft, lathe, torus, tube, pot, lump, hull } from '../geo.js'; import { smooth, lerp, TAU, noise3, clamp, hex } from '../core.js'; import { BLUE } from '../golem.js';
export const town = {
  name: 'Throwing Row', pal: PAL.town, seed: 11, water: 0, low: -1.75, bounds: [-46, -168, 46, 24],
  mood: { moonDir: [-.42, .40, -.62], moonC: [.70, .86, 1.06], moonI: 2.9, fog: [.036, .084, .110], fogM: [.19, .31, .36], fogD: .0165, fogH: 1, moss: [.085, .14, .05], mossA: .75, skyA: [.36, .54, .72], groundA: [.22, .20, .17], hemiI: 1.75, expo: 1.3, gsh: [.90, 1, 1.12], ghi: [1.07, 1, .91], sat: 1.14, con: .32, caust: 1, wind: 1 },
  sky: { top: [.010, .026, .065], mid: [.026, .078, .125], hor: [.065, .145, .185], cloud: [.05, .092, .125], moonSize: .062, clouds: .42 },
  waterLook: { deep: [.006, .028, .040], shal: [.045, .085, .080], foam: [.50, .66, .72], chop: 1 },
  sub: 'where the potters lived', track: 'town', amb: 'town', air: { n: 9, k: 'dust', c: [.55, .9, 1.1], s: .035 },
  start: [0, 1.0, -1.6, Math.PI], wheelTop: [0, 1.61, .2], menuView: [[2.2, 2.35, -3.0, .95, 2.05, .6], [1.5, 2.2, -3.3, 1.0, 2.05, .6]],
  valveView: [[17, 9, -80, 2, -1, -90], [10, 5.5, -79.5, -1, -1.5, -91]], kilnView: [[15, 11, -118, -1, 7, -139], [21, 21, -100, -4, 3, -140]],
  route: [[0, -7], [0, -21.5], [0, -30], [0, -40], [0, -46.5], [0, -47.4, 0, 1], [-.4, -50.6, 0, 1], [1.5, -53.2, 0, 1], [-.6, -55.6, 0, 1], [0, -59.5, 0, 2], [4.2, -64], [5, -72, 'a3'], [10.2, -67, 0, 1.2], [10.2, -75.5, 0, 1], [12, -78], [12, -83.6], [12.3, -88], [11.2, -87.2, 'lower'], [9.8, -86.3, 0, 1], [5.5, -88], [0, -90, 'a5'], [0, -95], [0, -108], [0, -116.5], [0, -126, 'a6'], [0, -133.6, 'kiln'], [-7.5, -140], [-10.9, -149], [-10.9, -153.4]],
  goal: f => !f.lower ? 'Find a way through the drowned street. A sluice wheel stands somewhere above the well square.' : !f.kiln ? 'The passage under the wall is dry. The kiln waits behind it.' : 'A boat lies at the pier beside the kiln.',
  terrain(x, z) {
    let h = -3.6 + .5 * noise3(x * .1, 0, z * .1); const n = .10 * noise3(x * .5, 3, z * .5);
    const street = smooth(6.5, 4.6, Math.abs(x)) * smooth(-47, -44.5, z) * smooth(-20, -23, z); h = lerp(h, -.24 + n, street);
    const canal = smooth(34, 28, Math.abs(x)) * smooth(-80.5, -82.5, z) * smooth(-95, -92.5, z); h = lerp(h, -2.0 + n * 1.5, canal); // bed that falls dry
    const tun = smooth(3.4, 2.4, Math.abs(x)) * smooth(-90, -92, z) * smooth(-113, -110, z); h = lerp(h, -1.92 + n, tun);
    return h;
  },
  build(L) {
    const { k, b, S } = L, r = k.r;
    k.terrain(this.terrain, -46, -168, 46, 24, 1, (x, y, z) => { const c = [.13, .115, .095]; const s = 1 + .3 * noise3(x * .4, 0, z * .4); return [c[0] * s, c[1] * s, c[2] * s]; });
    // --- A: the potter's workshop, half its roof gone
    k.quay(-5.5, -4.5, 5.5, 5, 1, { pave: false }); for (let i = 0; i < 11; i++) b.add(soft(.98, .1, 9.3, .04, 1.5), -5 + i, .99, .2, { col: PAL.town.wood, vary: .25 });
    const wc = hex(0xbfae92); k.wall(-5.5, 5, 5.5, 5, .9, 4.2, .6, { cap: false }); k.wall(-5.5, 5, -5.5, -4.5, .9, 4.2, .6, { cap: false }); k.wall(5.5, -4.5, 5.5, 5, .9, 3.4, .6, { cap: false }); k.wall(-5.5, -4.5, -1.7, -4.5, .9, 3.9, .6, { cap: false }); k.wall(1.7, -4.5, 5.5, -4.5, .9, 3.6, .6, { cap: false });
    k.arch(0, -4.5, .95, 0, { w: 2.5, h: 3 });
    for (const z of [3.6, 1.2]) k.b.add(soft(11.8, .26, .28, .07, 1), 0, 4.25, z, { col: PAL.town.wood }, 0, 0, .015); b.push(0, 5.55, 4.9, Math.PI); b.pop();
    b.push(0, 4.35, 5.1, Math.PI); b.pop(); b.push(0, 5.2, 5.3, 0); b.pop();
    for (let j = 0; j < 7; j++) for (let i = 0; i < 26; i++) if (r() < 1.15 - j * .16 - (i / 26) * .3) b.add(L.tile, -5.7 + i * .45, 4.55 + (6 - j) * .13, 5.4 - j * .42 + .1, { col: r.pick(PAL.town.roof), vary: .28, g: .2 }, .28 + r.s() * .06, Math.PI + r.s() * .06, 0, .45, .42, .56);
    // the wheel in the moonlight; he was left on it
    b.add(lathe([[0, 0], [.75, 0], [.8, .1], [.5, .22], [.16, .3], [.14, .55], [0, .55]], 22), 0, 1, .2, { col: PAL.town.wood, vary: .1 }); b.add(lathe([[0, 0], [.52, 0], [.55, .05], [.52, .1], [0, .11]], 26, { smoothN: 0 }), 0, 1.5, .2, { col: PAL.town.stone, g: .3 }); b.add(soft(.5, .5, .4, .1), 0, 1.25, 1.7, { col: PAL.town.wood }); S.cyl(0, .2, .55, .5, 1.6);
    k.shelf(-3.4, 1, 4.45, Math.PI, 3.2, 3, { figs: 6 }); k.shelf(2.6, 1, 4.45, Math.PI, 3.6, 3); k.shelf(5, 1, 2.2, -Math.PI / 2, 2.6, 2);
    b.add(tube([[-5.1, 3.1, .4], [-4.9, 3.1, .4]], .04, 5), 0, 0, 0, { col: [.1, .1, .1] }); L.hook = [-4.95, 3.0, .4];
    b.add(soft(2.2, .12, .9, .04), -4.2, 1.95, -2.2, { col: PAL.town.wood }); for (const s of [-1, 1]) b.add(soft(.14, .95, .7, .04), -4.2 + s * .9, 1.5, -2.2, { col: PAL.town.wood }); S.box(-4.2, -2.2, 1.1, .45, .5, 2.05); k.potAt('cup', -4.5, 2.02, -2.2, .28, { col: BLUE, g: .8 }); k.potAt('bowl', -3.7, 2.02, -2.1, .3); b.add(lump(1, 2), -4.05, 2.12, -2.35, { col: hex(0x8f8072) }, 0, 0, 0, .2, .15, .2);
    k.cluster(3.9, 1, -2.9, 5, .9, 1); k.lantern(3.4, 3.6, .9, { hang: .5, pow: 3, rad: 8 });
    L.tileWall('t1', -5.17, 2.35, .4 - 2.0 + 3.6, Math.PI / 2); // three fires, one potter
    // --- B: quay and drowned street
    k.quay(-5, -20, 5, -4.7, .8); k.stairs(0, -23.4, -.3, 0, -19.8, .8, 4.5);
    k.jarHouse(-9.3, -9, 3.2, 5.6, { face: Math.PI / 2, y: .3, handle: 1, lit: .8 }); k.house(9.2, -11, -Math.PI / 2, 8.5, 5.2, 5.2, { y: .3, sides: 'flr' }); k.jarHouse(-9.6, -17.4, 2.7, 7, { face: 1.2, y: .2, glaze: PAL.town.pots[4] });
    k.lampPost(-4.3, -12, .8, { yaw: 0 }); k.lampPost(4.2, -19, .8, { yaw: Math.PI, grp: 1 }); k.cluster(3.7, .8, -7, 5, .9); k.boat(6.2, -.05, -21.5, .3); k.ropeLamps([-6.5, 4.9, -14], [6.2, 5, -15.5], 3);
    for (const [x, z, y, w, d, h, o] of [[-9, -27.5, Math.PI / 2, 7, 5.4, 5.3, {}], [9.2, -27, -Math.PI / 2, 7.5, 5.6, 6.6, { coil: true }], [-9.4, -36.5, Math.PI / 2, 8.6, 6, 7, { coil: true }], [9, -42.5, -Math.PI / 2, 6.4, 5.4, 5, {}]]) k.house(x, z, y, w, d, h, { y: -.2, sides: 'flr', lit: .6, ...o });
    k.jarHouse(9, -35.6, 3, 6.2, { face: -Math.PI / 2, y: -.2, handle: 1, glaze: PAL.town.pots[2] }); k.jarHouse(-9.2, -44.2, 2.7, 5, { face: Math.PI / 2, y: -.2 });
    k.ropeLamps([-6.4, 5, -30], [6.4, 5.2, -29], 3); k.laundry([-6.4, 4.6, -36], [6.4, 4.7, -33.4]); k.laundry([-6, 5.1, -24], [6.5, 5.6, -25.2]); k.ropeLamps([-6.3, 4.8, -41], [6.3, 4.6, -42], 2, .9, 0);
    k.cluster(-4.7, -.25, -26, 5, .8); k.cluster(4.9, -.25, -31.5, 4, .8); k.cluster(-4.9, -.25, -40, 5, .9); k.lampPost(4.8, -24, -.25, { yaw: Math.PI }); k.lampPost(-4.7, -33, -.25, { grp: 0 }); k.reeds(-5.5, -30.5, -.4, 12, .9); k.reeds(5.5, -38, -.4, 14, 1); k.reeds(5.4, -46, -1, 10, .9, 2);
    L.enc('a1', 0, -28.5, 8, [[['crab', 0, -31]]]); L.enc('a2', 0, -39, 8, [[['crab', -2, -42], ['crab', 2.4, -41]]]);
    L.hint('move', 0, -7, 6, 'move'); L.hint('hit', 0, -22, 6, 'hit'); L.hint('dodge', 0, -33.5, 5, 'dodge');
    L.pots([[2.8, .8, -9], [3.4, .8, -9.8], [-3.6, .8, -16], [-3, -.25, -25.5], [3.6, -.25, -34], [4, -.25, -35], [-3.8, -.25, -43]]);
    // --- C: the broken bridge. old saggars and rafts to hop over
    k.quay(-3.2, -48, 3.2, -44.8, .35, { bottom: -4 }); L.hint('jump', 0, -45.5, 4.5, 'jump');
    k.arch(0, -48.6, -.9, 0, { w: 3.4, h: 3.9, t: 1.1 });
    for (const [x, z, R, y] of [[-.4, -50.6, 1.15, .45], [1.5, -53.2, 1.05, .6], [-.6, -55.6, 1.15, .5]]) { b.add(lathe([[R * .9, -4], [R, -1], [R * 1.03, 0], [R * .98, .16], [R * .8, .1], [0, .04]], 20, { smoothN: 2 }), x, y - .1, z, { col: k.dir(PAL.town.pots[0], .4, -2, .1), g: .1 }); S.cyl(x, z, R, -5, y); }
    k.boat(-4.8, -.02, -52, .9); k.boat(5.6, -.6, -56.5, 2.2, 3.4, { tilt: .5 }); k.house(-13, -53, .3, 6, 5, 4.4, { y: -1.2, sides: 'fr', lit: .4 }); k.jarHouse(12.6, -53, 2.9, 5, { y: -1, face: -2, n: 5 });
    // --- D: the well square
    k.quay(-12, -80.5, 12, -58, .55); k.lampPost(-6.6, -60, .55); k.lampPost(6.8, -78.6, .55, { yaw: Math.PI, grp: 1 }); k.lampPost(-10.6, -77, .55, { grp: 1 });
    { const z = -69; b.add(lathe([[1.5, 0], [1.62, .1], [1.55, .7], [1.7, .82], [1.62, .92], [1.3, .86], [1.25, .3], [0, .25]], 26), 0, .55, z, { col: PAL.town.stone, vary: .05 }); b.add(lathe([[0, .55], [1.28, .55]], 20, { smoothN: 0 }), 0, .55, z, { col: [.01, .03, .04], g: 1 }); for (const s of [-1, 1]) k.post(s * 1.5, z, .55, 3.1, .1); b.add(tube([[-1.7, 3, 0], [0, 2.95, 0], [1.7, 3, 0]], .1, 7), 0, 0, z, { col: PAL.town.wood }); k.potAt('jar', 0, 2.0, z, .6, { col: PAL.town.pots[4], g: .8 }); b.add(tube([[0, 2.55, 0], [0, 2.95, 0]], .02, 4), 0, 0, z, { col: [.1, .08, .06] }); S.cyl(0, z, 1.65, 0, 1.45); }
    k.house(-15.2, -62.4, Math.PI / 2, 8, 6, 5.6, { y: .3, sides: 'fr' }); k.jarHouse(-15, -71, 3.3, 6.6, { y: .3, face: Math.PI / 2, handle: 1, glaze: PAL.town.pots[2] }); k.house(-14.6, -78.5, Math.PI / 2, 5.4, 5, 4.6, { y: .3, sides: 'fr', coil: true }); k.house(15.2, -62, -Math.PI / 2, 7, 6, 6.4, { y: .3, sides: 'fl' });
    k.laundry([-11.8, 4.5, -66.5], [-1, 4.4, -58.4]); k.post(-1, -58.6, .5, 4.5, .1); k.post(3.6, -58.8, .5, 4.4, .1); k.ropeLamps([3.6, 4.3, -58.8], [12, 4.6, -64], 2); k.cluster(9.8, .55, -60, 6, 1.1, 1.1); k.cluster(-10.3, .55, -67.4, 5, 1); k.cluster(-8, .55, -79, 6, 1.1);
    L.check('c1', 4.4, .55, -61.5); L.enc('a3', 0, -70, 10.5, [[['crab', -5, -74], ['crab', 5, -75]], [['crab', -7, -66], ['crab', 7, -70], ['crab', 0, -77]]]);
    L.tileWall('t2', -11.6, 2.2, -74.6, Math.PI / 2, 1); L.pots([[8.8, .55, -62], [9.6, .55, -64], [-9.6, .55, -61], [-10.4, .55, -62.2], [-7, .55, -77.5], [10.9, .55, -78.4], [2.6, .55, -79.4]]);
    // --- E: over the roofs to the sluice wheel
    k.stairs(10.2, -68, .55, 10.2, -74.4, 3.6, 2.2); k.quay(9, -80.4, 15.5, -74.4, 3.6, { bottom: -4 }); k.wall(12, -74.2, 15.5, -74.2, 3.6, 4.5, .5);
    k.house(18.6, -77.4, -Math.PI / 2, 6.4, 5, 7.6, { y: .3, sides: 'fl' }); k.planks(12, -83.6, 6.4, 1.9, 3.6); L.pots([[14.6, 3.6, -75.6], [14.8, 3.6, -79.2]]);
    k.quay(9.2, -92, 16, -86.8, 3.6, { bottom: -4 }); k.lampPost(15.2, -87.6, 3.6, { yaw: Math.PI }); L.enc('a4', 12.6, -89, 5, [[['crab', 11, -90.5], ['crab', 14.4, -90]]]);
    // a jar roof off to the side hides a maker's mark
    k.jarHouse(21.4, -90, 2.9, 3.2, { y: .2, face: 2.2, n: 3 }); L.solidRoof(21.4, -90, 2.0, 4.6); L.mark('m1', 21.4, 6.35, -90); k.planks(17.5, -89.6, 3, 1.1, 3.75, Math.PI / 2, { sag: .05 });
    L.wheel('valve', 11.2, 3.6, -88.2 + .1, 0, 'lower'); L.hint('valve', 12.6, -89, 4.2, 'use');
    // --- canal bed (dry after the wheel turns), high wall, tunnel
    k.wall(-34, -93.6, -2.6, -93.6, -2.4, 3.9, 1.6); k.wall(2.6, -93.6, 9.4, -93.6, -2.4, 3.9, 1.6); k.wall(16, -93.6, 34, -93.6, -2.4, 3.9, 1.6); k.arch(0, -93.2, -2.05, 0, { w: 3.6, h: 3.7, t: 1.6 });
    k.wall(-2.4, -110, -2.4, -94, -2.2, 2.4, .8, { cap: false }); k.wall(2.4, -94, 2.4, -110, -2.2, 2.4, .8, { cap: false }); for (let i = 0; i < 7; i++) k.arch(0, -95.5 - i * 2.2, -2.05, 0, { w: 3.5, h: 3.6, t: .7, solid: false }); b.add(soft(5.6, .5, 17, .1, 2), 0, 1.95, -102, { col: PAL.town.stone2 }); S.box(0, -102, 2.8, 8.4, 1.75, 2.4); k.lantern(-1.5, .7, -97.5, { pow: 3 }); k.lantern(1.5, .7, -104.5, { pow: 3 });
    k.boat(-9, -1.75, -87, 1.2, 4, { tilt: .35, solid: true }); k.boat(4.6, -1.9, -90, 2.6, 3.4, { tilt: -.5 }); k.rubble(-6, -91, -2, 10, 1.6, .4); k.rubble(6.5, -84.5, -2, 8, 1.4, .35); k.shards(-3, -84, -1.95, 14, 2, .45); k.reeds(-13, -85, -2.2, 26, 2.2, 2.6); k.reeds(18, -86, -2.2, 26, 2.4, 2.6); k.cluster(7.6, -2, -91.3, 5, .9);
    k.stairs(5.5, -80.2, .5, 5.5, -86, -1.95, 3); L.enc('a5', 0, -88, 9, [[['crab', -4, -90], ['crab', 3, -90.6], ['crab', -7, -85]]], { need: 'lower' });
    b.add(soft(.1, .1, .1, .03), 0, -5, 0, {}); L.pots([[-10.5, -2, -89.5], [-11.2, -2, -88.4], [7.6, -2, -88.6]]); L.mark('m2', -16.5, -1.2, -88.5);
    k.stairs(0, -109, -1.95, 0, -115.2, .75, 3.4);
    // --- F: the kiln yard
    k.quay(-15, -150, 15, -114.8, .75, { s: 1.05 }); k.house(-18.5, -121, Math.PI / 2, 8, 6, 6.5, { y: .3, sides: 'fr' }); k.jarHouse(-18.4, -131, 3.6, 7.4, { y: .3, face: Math.PI / 2, handle: 1, glaze: PAL.town.pots[4] }); k.house(-18.6, -141.5, Math.PI / 2, 9, 6, 5.4, { y: .3, sides: 'fr', coil: true }); k.house(18.6, -120.5, -Math.PI / 2, 7, 6, 5, { y: .3, sides: 'fl', coil: true }); k.jarHouse(18.6, -142, 3.4, 6, { y: .3, face: -Math.PI / 2 });
    k.wall(-15, -114.7, -2.4, -114.7, .7, 2.2, .7); k.wall(2.4, -114.7, 15, -114.7, .7, 2.2, .7);
    L.kiln(0, .75, -139.5, 'bottle', 0); k.bottleKiln(0, -139.5, .75, 4.7, 14, 0); for (const s of [-1, 1]) { k.lampPost(s * 6.5, -131, .75, { yaw: s > 0 ? Math.PI : 0, grp: 1 }); k.lampPost(s * 13, -118, .75, { yaw: s > 0 ? Math.PI : 0, grp: s > 0 ? 0 : 1 }); }
    k.shelf(-14.3, .75, -145.4, Math.PI / 2, 4, 3); k.shelf(10.5, .75, -147.5, 0, 4, 3); k.cluster(-12.6, .75, -126, 7, 1.3, 1.3); k.cluster(12.8, .75, -136, 7, 1.3, 1.2); k.cluster(-7.5, .75, -145.5, 6, 1.2); for (let i = 0; i < 5; i++) { b.add(soft(1.2, .3, 1.1, .1), 8.5 + r.s() * .2, .9 + i * .28, -145 + r.s() * .2, { col: PAL.town.wood, vary: .3 }, 0, r.s() * .3, 0); } S.box(8.5, -145, .7, .7, 0, 2.2);
    L.ropes?.(); k.ropeLamps([-14.8, 5.5, -122], [-5.2, 7, -137], 3); k.ropeLamps([15, 4.8, -122], [5.2, 7, -137], 3);
    L.check('c2', 0, .75, -118.6); L.enc('a6', 0, -127.5, 11, [[['crab', -6, -130], ['crab', 6, -130], ['crab', 0, -132.5]], [['bigcrab', 0, -131.5]]], { kiln: 1 }); L.tileWall('t3', 14.5, 2.35, -127.5, -Math.PI / 2, 1); L.pots([[-11, .75, -118], [-12, .75, -119], [11.4, .75, -125], [12.4, .75, -124.2], [-13.4, .75, -137], [13.4, .75, -131.4]]);
    // the way on: a boat at the west pier
    k.planks(-10.9, -152.4, 5, 2.2, .7); L.exit(-10.9, .7, -153.4, 'boat', -10.9, -157, Math.PI); k.lampPost(-9.4, -151, .7, { grp: 0 });
    // --- far town, only shapes in the mist
    const far = [[-27, -8, 3.4, 7], [-30, -30, 0, 0], [27, -22, 3.8, 8], [30, -44, 0, 0], [-28, -60, 3.6, 9], [30, -70, 3.2, 6], [-34, -84, 0, 0], [33, -108, 4, 8], [-32, -112, 3.8, 7], [-27, -152, 0, 0], [28, -156, 3.8, 9], [0, 22, 0, 0], [-16, 20, 3.4, 7], [18, 14, 0, 0], [-8, -100.5, 0, 0, 1], [9.5, -102, 0, 0, 1]];
    for (const [x, z, R, h, near] of far) { if (R) k.jarHouse(x, z, R, h, { y: -1, n: 4, face: r() * 6, lit: .45 }); else k.house(x, z, r() * .6 + (near ? Math.PI : 0), r.r(6, 8.5), r.r(5, 6), r.r(5, 7.5), { y: near ? .4 : -1, lit: .45, sides: near ? 'bfl' : 'fblr' }); }
    for (const [x, z, h] of [[-44, -40, 16], [42, -92, 18], [-20, -175, 15], [48, 0, 14], [-50, -130, 17]]) L.farKiln(x, z, h);
    for (let i = 0; i < 9; i++) k.reeds(r.s() * 34, r.r(-160, 10), -1.2, 10, 1.4, 2.4);
  },
};
