// Builds the pixel battle backdrops, one per region (unit), into public/battle/stages/<unit>.svg.
// A backdrop is 160 × 64 pixels: a dithered sky, two hill ridges, the region's landmarks (small
// hand-drawn stamps, below) on a high horizon, ground that recedes toward it, a small far plinth for the
// foe and a big near one for your companion, and foreground tufts. Colours are
// softer than the sprites' so the fighters stay in front. Style: art/STYLE.md.
//
// Run from frontend/: node art/build-stages.mjs [--check]
import {readFileSync, writeFileSync, existsSync, mkdirSync} from 'node:fs';
import {join} from 'node:path';

// GROUND is the horizon row; the plinths sit just under it, where the stage puts the fighters' feet.
// Region rows below are written for a horizon at 50 and moved up by LIFT.
const W = 160, H = 64, GROUND = 36, LIFT = 50 - GROUND;
const PUBLIC = join(process.cwd(), 'public');

// Landmarks, drawn by hand (a fourth number on a placed landmark draws it at 2× for the region's centrepiece). Letters pick a colour from the stamp's own map; '.' is empty.
const STAMPS = {
 cottage: {map: {a: '#5b3a3a', b: '#9b5a48', c: '#c98a5e', d: '#ffd27a', e: '#3d2a33'}, grid: [
  '....aaaa....', '...abbbba...', '..abbbbbba..', '.abbbbbbbba.', 'abbbbbbbbbba', '.ecccccccce.', '.ecddccccce.', '.ecddccaace.', '.eccccc.ace.', '.eeeeeeeeee.']},
 lamp: {map: {a: '#3d2a33', b: '#ffd27a', c: '#fff4c8'}, grid: ['.aaa.', 'abcba', 'abbba', '.aaa.', '..a..', '..a..', '..a..', '..a..', '..a..', '.aaa.']},
 roundtree: {map: {a: '#2c5a4a', b: '#3f7d5a', c: '#62a36a', d: '#4a3230'}, grid: [
  '...aaaa...', '.aabbbbaa.', 'aabbccbbba', 'abbcccbbba', 'abbbccbbba', 'aabbbbbbaa', '.aaabbaaa.', '....dd....', '....dd....', '...dddd...']},
 pine: {map: {a: '#1f3f3a', b: '#2f5f4f', c: '#4a3230'}, grid: ['..a..', '..a..', '.aba.', '.aba.', 'abbba', '.aba.', 'abbba', 'aabaa', '..c..', '..c..']},
 marker: {map: {a: '#3d2a33', b: '#d96a4a', c: '#f3e6cf'}, grid: ['.bb.', '.cc.', '.bb.', '.cc.', '..a.', '..a.', '..a.', '..a.']},
 wheel: {map: {a: '#4a3230', b: '#8a5a40', c: '#c9945e'}, grid: [
  '...aaaaa...', '..ab.c.ba..', '.ab..c..ba.', 'ab...c...ba', 'a....c....a', 'acccccccccca', 'a....c....a', 'ab...c...ba', '.ab..c..ba.', '..ab.c.ba..', '...aaaaa...', '.....a.....', '.....a.....', '....aaa....']},
 tower: {map: {a: '#3b3550', b: '#5a5474', c: '#7d78a0', d: '#ffd27a'}, grid: [
  'a.a.a.a', 'aaaaaaa', '.bbcbb.', '.bbcbb.', '.bdcbb.', '.bbcbb.', '.bbcbb.', '.bbcdb.', '.bbcbb.', '.bbcbb.', '.bbcbb.', '.bbcbb.']},
 belltower: {map: {a: '#2a2440', b: '#48426a', c: '#e9b83c', d: '#a8701c'}, grid: [
  '...a...', '..aaa..', '.aaaaa.', '.b...b.', '.b.c.b.', '.bcccb.', '.bdddb.', '.bbbbb.', '.bbbbb.', '.bbbbb.', '.bbbbb.']},
 stall: {map: {a: '#5b2a2a', b: '#e05a3a', c: '#f3e6cf', d: '#8a5a40', e: '#ffcf4d'}, grid: [
  'bcbcbcbcbc', 'bcbcbcbcbc', '.d......d.', '.d.e..e.d.', '.dddddddd.', '.daaaaaad.', '.d......d.']},
 crane: {map: {a: '#3b3f52', b: '#636b85', c: '#e9b83c'}, grid: [
  'aaaaaaaaaaaaa', '.a.a.a.a.a.ab', '..aaaaaaaaa.b', '..a.........b', '..a.........c', '..a..........', '..a..........', '..a..........', '..a..........', '..a..........', '.aaa.........']},
 boat: {map: {a: '#3d2a33', b: '#8a5a40', c: '#f3e6cf', d: '#c9945e'}, grid: ['....a....', '....ac...', '....acc..', '....accc.', '....a....', 'bbbbbbbbb', '.ddddddd.']},
 shelf: {map: {a: '#1e3a4f', b: '#2f5f7f', c: '#c94f7c', d: '#e9b83c', e: '#6cc0ee'}, grid: [
  'aaaaaaaa', 'abcbdbea', 'aaaaaaaa', 'aebcdbca', 'aaaaaaaa', 'acbedbba', 'aaaaaaaa', 'a......a']},
 spire: {map: {a: '#2a2440', b: '#4a4070', c: '#ffcf4d', d: '#f07c2e'}, grid: [
  '...c...', '..cdc..', '...a...', '...a...', '..aba..', '..aba..', '..aba..', '.aabaa.', '.abcba.', '.abbba.', 'aabbbaa', 'abbbbba']},
 forge: {map: {a: '#2e2530', b: '#4d3b4f', c: '#f07c2e', d: '#ffcf4d', e: '#6e1f2e'}, grid: [
  '..aa.......', '..aa.......', '..aa.......', 'aaaaaaaaaaa', 'abbbbbbbbba', 'abeccdcceba', 'abecdddceba', 'abbbbbbbbba', 'aaaaaaaaaaa']},
 arch: {map: {a: '#3b3f52', b: '#6b7087', c: '#9e84e6'}, grid: [
  '...aaaaa...', '..abbcbba..', '.abb...bba.', '.ab.....ba.', 'abb.....bba', 'ab.......ba', 'ab.......ba', 'ab.......ba', 'ab.......ba', 'aa.......aa']},
 rock: {map: {a: '#3b3f52', b: '#5a6178', c: '#7d849c'}, grid: ['..aaa..', '.abcba.', 'abbbbba', 'aaaaaaa']},
 coral: {map: {a: '#c94f7c', b: '#f39bb6'}, grid: ['b.b.b', 'a.a.a', 'aaaa.', '.a...', '.a...']},
 // The Quiet Archive: tall bookcases with spines in a jumble, a card catalogue (drawers, one left open), hanging lanterns, fallen cards.
 bookcase: {map: {a: '#2a1e2e', b: '#5a3a3a', c: '#c94f7c', d: '#e9b83c', e: '#6cc0ee', f: '#7fae6a', g: '#a2a9c0'}, grid: [
  'aaaaaaaaa', 'abbbbbbba', 'acd.efgca', 'aaaaaaaaa', 'agc.dfe.a', 'aaaaaaaaa', 'aedcg.fda', 'aaaaaaaaa', 'af.ecdgca', 'aaaaaaaaa', 'acgd.efea', 'aaaaaaaaa', 'abbbbbbba', 'aa.....aa']},
 catalogue: {map: {a: '#2a1e2e', b: '#85462f', c: '#c9774a', d: '#e9b83c', e: '#f3e6cf'}, grid: [
  '.aaaaaaaaaaa.', 'abbbbbbbbbbba', 'acccacccaccca', 'acdcacdcacdca', 'acccacccaccca', 'aaaaaaaaaaaaa', 'acccacccaccca', 'acdcaeeeacdca', 'acccaeeeaccca', 'aaaaaaaaaaaaa', 'acccacccaccca', 'acdcacdcacdca', 'acccacccaccca', 'aaaaaaaaaaaaa', '.a.........a.']},
 lantern: {map: {a: '#2a1e2e', b: '#ffcf4d', c: '#fff4c8'}, grid: ['..a..', '..a..', '..a..', '.aaa.', 'abcba', 'abbba', '.aaa.']},
 cards: {map: {a: '#f3e6cf', b: '#c9b07a'}, grid: ['.aa....b', 'aab..aa.', '....aab.']},
};

// Each region: sky bands (top to bottom), far and near ridges, ground, plinths, landmarks, and a sprinkle.
const REGIONS = {
 'py.u01': {name: 'Firstlight Village', sky: ['#5a4a8a', '#a7609a', '#f08a7a', '#ffc58e'], sun: [118, 34, 8, '#fff0c0'],
  far: ['#7a5a8a', 30, 3], near: ['#4f6a6a', 38, 2], ground: ['#5f8a5a', '#7fae6a', '#4a6e4a'], plinth: '#9fc07a',
  props: [['cottage', 10, 38], ['lamp', 26, 40], ['roundtree', 62, 38], ['cottage', 132, 39], ['lamp', 124, 40], ['pine', 150, 40]], sprinkle: ['#fff4c8', 10]},
 'py.u02': {name: 'Tallywater Shoals', sky: ['#3a6aa8', '#5f9ad0', '#9fd0e8', '#d8f0f0'], sun: [30, 14, 6, '#fffbe8'],
  far: ['#6a9ab8', 36, 2], near: ['#3f7f9a', 44, 1], ground: ['#e8d4a0', '#f6e6bc', '#c9b07a'], plinth: '#f6e6bc', sea: '#4a90b8',
  props: [['marker', 8, 40], ['marker', 30, 42], ['rock', 70, 44], ['marker', 140, 40], ['marker', 118, 43], ['coral', 96, 45]], sprinkle: ['#ffffff', 6]},
 'py.u03': {name: 'The Wheelwood', sky: ['#2f5a4a', '#4a7a5a', '#7aa86a', '#c4dc8a'], sun: [80, 10, 5, '#f6ffd0'],
  far: ['#3a6a4a', 26, 4], near: ['#2c5040', 36, 3], ground: ['#4a7a3f', '#6a9a4a', '#3a5f34'], plinth: '#8ab85a',
  props: [['roundtree', 2, 36], ['pine', 18, 38], ['wheel', 69, 22, 2], ['roundtree', 120, 36], ['pine', 140, 37], ['roundtree', 148, 38]], sprinkle: ['#c3ec7a', 14]},
 'py.u04': {name: 'Hoardhollow Keep', sky: ['#3a3050', '#5a4a6a', '#8a6a7a', '#c49a8a'], sun: [130, 12, 5, '#ffe6c0'],
  far: ['#5a4a5a', 32, 2], near: ['#45384a', 40, 2], ground: ['#6a5a4a', '#8a7a5a', '#4f4238'], plinth: '#a08a6a',
  props: [['tower', 6, 36], ['tower', 22, 34], ['rock', 64, 44], ['tower', 128, 35], ['tower', 144, 37], ['rock', 100, 45]], sprinkle: ['#e9b83c', 8]},
 'py.u05': {name: 'Callwing Cliffs', sky: ['#4a5aa0', '#7a8ad0', '#b0b8e8', '#e8e6f6'], sun: [24, 12, 6, '#ffffff'],
  far: ['#8a8ab0', 28, 5], near: ['#6a6a8a', 38, 4], ground: ['#7a8a7a', '#9aac90', '#5a6a5a'], plinth: '#b4c4a4',
  props: [['belltower', 73, 28, 2], ['rock', 12, 44], ['pine', 140, 38], ['rock', 120, 45]], sprinkle: ['#ffffff', 10]},
 'py.u06': {name: 'Cinderbridge Market', sky: ['#3a1a30', '#7a2a3a', '#c8503a', '#f0904a'], sun: [80, 30, 9, '#ffcf6a'],
  far: ['#5a2a3a', 32, 3], near: ['#3e2030', 40, 2], ground: ['#6a4a3a', '#8a6a4a', '#4a3028'], plinth: '#b08a5a',
  props: [['stall', 4, 41], ['lamp', 20, 40], ['stall', 136, 41], ['lamp', 128, 40], ['stall', 64, 42]], sprinkle: ['#ffcf4d', 24]},
 'py.u07': {name: 'Gearwharf Harbor', sky: ['#4a6a8a', '#7a9ab0', '#b0c8d0', '#e0e8e0'], sun: [140, 10, 5, '#fff8e0'],
  far: ['#7a8a9a', 34, 2], near: ['#5a6a7a', 42, 1], ground: ['#7a6a5a', '#9a8a6a', '#5a4e42'], plinth: '#b0a07a', sea: '#3f7090',
  props: [['crane', 6, 30], ['boat', 60, 41], ['crane', 140, 30], ['boat', 96, 42], ['marker', 124, 41]], sprinkle: ['#ffffff', 4]},
 'py.u08': {name: 'Ferrymoor', sky: ['#4a5a6a', '#6a7a8a', '#9aa8a8', '#c8d0c0'], sun: [110, 16, 5, '#f0f0e0'],
  far: ['#6a7a74', 34, 2], near: ['#4a5e54', 40, 2], ground: ['#5a6a4a', '#7a8a5a', '#44523a'], plinth: '#94a46e', sea: '#5a7a8a',
  props: [['boat', 50, 41], ['boat', 92, 42], ['pine', 8, 38], ['rock', 140, 44], ['pine', 150, 39]], sprinkle: ['#dde2ee', 20]},
 'py.u09': {name: 'The Drowned Stacks', sky: ['#0f2a40', '#163a58', '#1f4f70', '#2a6a88'], sun: [80, 6, 0, '#000000'],
  far: ['#1a3a50', 30, 3], near: ['#143046', 40, 2], ground: ['#2a5060', '#3a6a74', '#1e3e4c'], plinth: '#4f8a8a',
  props: [['shelf', 6, 40], ['shelf', 18, 38], ['coral', 40, 43], ['shelf', 130, 39], ['shelf', 144, 41], ['coral', 112, 44]], sprinkle: ['#c6f1f7', 30]},
 'py.u10': {name: 'Signalspire', sky: ['#120e2a', '#241a4a', '#3a2a6a', '#5a3a7a'], sun: [30, 10, 4, '#ddd0ff'],
  far: ['#2a2048', 34, 3], near: ['#1e1838', 42, 2], ground: ['#3a3050', '#4a4064', '#2a2240'], plinth: '#6a5a8a',
  props: [['spire', 73, 26, 2], ['spire', 10, 38], ['spire', 140, 38]], sprinkle: ['#fff4c8', 40]},
 'py.u11': {name: 'The Kindred Forge', sky: ['#2a1a20', '#4a2428', '#7a3a2a', '#a8582e'], sun: [80, 0, 0, '#000000'],
  far: ['#3a2428', 30, 3], near: ['#2a1a20', 40, 2], ground: ['#4a3a34', '#5e4c44', '#3a2c28'], plinth: '#7a6458',
  props: [['forge', 4, 41], ['forge', 136, 41], ['forge', 69, 32, 2]], sprinkle: ['#ffcf4d', 30]},
 'py.u12': {name: 'The Keystone', sky: ['#1e1838', '#3a2a6a', '#5a4a90', '#8a7ab8'], sun: [80, 0, 0, '#000000'],
  far: ['#3a3460', 30, 4], near: ['#2a2648', 38, 3], ground: ['#4a4a5a', '#64647a', '#38384a'], plinth: '#8a8aa0',
  props: [['arch', 69, 30, 2], ['rock', 14, 44], ['rock', 138, 44]], sprinkle: ['#ddd0ff', 30]},
 'py.archive': {name: 'The Quiet Archive', sky: ['#1a1424', '#2a1e34', '#3e2a40', '#5a3e48'], sun: [80, 0, 0, '#000000'],
  far: ['#2e2236', 28, 2], near: ['#241a2c', 38, 1], ground: ['#5a4038', '#74564a', '#3e2c28'], plinth: '#9a7a5e',
  props: [['bookcase', 2, 36], ['bookcase', 14, 34], ['lantern', 30, 22], ['catalogue', 67, 26, 2], ['lantern', 112, 20], ['bookcase', 132, 35], ['bookcase', 146, 37], ['cards', 50, 47], ['cards', 100, 48]], sprinkle: ['#e9d8a6', 26]},
};
REGIONS['cs.u01'] = {...REGIONS['py.u10'], name: 'The Bitfields'};
REGIONS['cs.u03'] = {...REGIONS['py.u09'], name: 'The Deep Index'};

// A small seeded random, so a rebuild draws the same scene.
function rng(seed) { let s = seed; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; }
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

export function stagePixels(unit) {
 const r = REGIONS[unit], rand = rng([...unit].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 100000);
 const px = Array.from({length: H}, () => Array(W).fill(null));
 // Sky: bands blended with ordered dithering.
 for (let y = 0; y < GROUND; y++) {
  const t = y / (GROUND - 1) * (r.sky.length - 1), i = Math.min(Math.floor(t), r.sky.length - 2), f = t - i;
  for (let x = 0; x < W; x++) px[y][x] = f * 16 > BAYER[y % 4][x % 4] ? r.sky[i + 1] : r.sky[i];
 }
 // Sun or moon.
 const [sx, sy0, sr, sc] = r.sun, sy = sy0 - Math.min(LIFT, sy0);
 if (sr) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - sx) ** 2 + (y - sy) ** 2 <= sr * sr) px[y][x] = sc;
 // Ridges: sums of slow waves, the near one lower and darker.
 const ridge = ([colour, base, amp], phase) => {
  const a = rand() * 6, b = rand() * 6;
  for (let x = 0; x < W; x++) {
   const top = Math.round(base - LIFT + amp * Math.sin(x / 13 + a + phase) + amp * 0.6 * Math.sin(x / 5.3 + b));
   for (let y = Math.max(0, top); y < GROUND; y++) px[y][x] = colour;
  }
 };
 ridge(r.far, 0); ridge(r.near, 2);
 if (r.sea) for (let y = GROUND - 6; y < GROUND; y++) for (let x = 0; x < W; x++) px[y][x] = (x + y * 3) % 11 === 0 ? r.sky[3] : r.sea;
 // Landmarks.
 for (const [name, x0, y1, k = 1] of r.props) {
  const y0 = y1 - LIFT;
  const s = STAMPS[name];
  s.grid.forEach((row, dy) => [...row].forEach((c, dx) => {
   if (c === '.') return;
   for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { const y = y0 + dy * k + i, x = x0 + dx * k + j; if (y < H && x < W) px[y][x] = s.map[c]; }
  }));
 }
 // Ground that recedes: hazy and light at the horizon, richer toward the front, with furrow lines whose
 // spacing and flecks whose size grow as they come closer. This is what gives the stage its depth.
 const [g, gl, gd] = r.ground, depth = y => (y - GROUND) / (H - 1 - GROUND);
 for (let y = GROUND; y < H; y++) for (let x = 0; x < W; x++) {
  const d = depth(y);
  px[y][x] = y === GROUND ? gl : d * 3 * 16 < BAYER[y % 4][x % 4] * 1 + 8 ? gl : g;
 }
 for (let k = 1; GROUND + Math.round(0.42 * k * k) < H; k++) {
  if (k < 3) continue;
  const y = GROUND + Math.round(0.42 * k * k), dash = k + 1, off = (k * 7) % 11;
  for (let x = 0; x < W; x++) if ((x + off) % (dash * 4) < dash) px[y][x] = gd;
 }
 for (let i = 0; i < 70; i++) {
  const y = GROUND + 2 + Math.floor(rand() ** 0.6 * (H - GROUND - 2)), x = Math.floor(rand() * W), size = depth(y) > 0.6 ? 2 : 1;
  for (let j = 0; j < size; j++) if (x + j < W) px[y][x + j] = gd;
 }
 // Plinths: a small far one for the foe near the horizon, a big near one for your companion in front.
 const disc = (cx, cy, rx, ry, side) => {
  const inside = (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
  for (let y = GROUND; y < H; y++) for (let x = 0; x < W; x++) {
   if (inside(x, y)) px[y][x] = inside(x, y + 1) ? (inside(x + 2, y + 1) || x > cx ? r.plinth : gl) : gl;
   else for (let k = 1; k <= side; k++) if (inside(x, y - k)) { px[y][x] = gd; break; }
  }
 };
 disc(124, GROUND + 6, 15, 2.4, 1);
 disc(36, GROUND + 16, 27, 4.4, 2);
 // Foreground tufts at the bottom corners, the nearest layer of all.
 for (const [x0, flip] of [[1, 1], [153, -1]]) ['..d...', '.dd.d.', 'dddddd'].forEach((row, dy) => [...row].forEach((c, dx) => {
  if (c === 'd') px[H - 3 + dy][flip > 0 ? x0 + dx : x0 + 5 - dx] = gd;
 }));
 // A sprinkle in the air: sparks, motes, bubbles or stars.
 const [mote, count] = r.sprinkle;
 for (let i = 0; i < count; i++) { const x = Math.floor(rand() * W), y = Math.floor(rand() * (GROUND - 4)); if (px[y][x] === r.sky[0] || px[y][x] === r.sky[1] || r.sky.includes(px[y][x])) px[y][x] = mote; }
 return px;
}

export function stageSvg(unit) {
 const px = stagePixels(unit), byColour = new Map();
 px.forEach((row, y) => { for (let x = 0; x < W; x++) {
  const c = row[x]; let end = x; while (end + 1 < W && row[end + 1] === c) end++;
  byColour.set(c, (byColour.get(c) ?? '') + `M${x} ${y}h${end - x + 1}v1h${x - end - 1}z`); x = end;
 } });
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 8}" height="${H * 8}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" role="img" aria-label="${REGIONS[unit].name}">`
  + [...byColour].map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join('') + '</svg>\n';
}

export const STAGE_UNITS = Object.keys(REGIONS);

if (process.argv[1]?.endsWith('build-stages.mjs')) {
 const check = process.argv.includes('--check'), stale = [];
 for (const unit of STAGE_UNITS) {
  const target = join(PUBLIC, 'battle', 'stages', `${unit}.svg`), svg = stageSvg(unit);
  if (check) { if (!existsSync(target) || readFileSync(target, 'utf8') !== svg) stale.push(unit); continue; }
  mkdirSync(join(PUBLIC, 'battle', 'stages'), {recursive: true});
  writeFileSync(target, svg);
 }
 if (stale.length) { console.error(`Out of date, run node art/build-stages.mjs: ${stale.join(', ')}`); process.exit(1); }
 console.log(check ? 'Stages up to date.' : 'Stages written.');
}
