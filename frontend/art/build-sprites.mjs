// Builds the game's pixel sprites. Source: art/sprites/<id>.txt, hand-authored pixel grids using the
// colours in art/palette.txt (style rules: art/STYLE.md). Output: one SVG per sprite under public/, drawn
// as merged pixel runs with crisp edges, so it stays sharp at any size and needs no image library.
//
// Run from frontend/: node art/build-sprites.mjs        (writes the SVGs)
//                     node art/build-sprites.mjs --check (fails if a committed SVG is out of date)
//
// Sculpted sprites (art/sculpt/, python3 art/sculpt/cast.py) carry their own colours on `colour: <char> #hex`
// lines, which add to the shared palette for that sprite, and their own lit outline (`outline: none`).
//
// What the builder adds, so the grids only hold the drawing itself:
// - a 1px outline in the outline colour around every filled pixel that touches empty space (except the
//   colours listed in `loose:`, for sparks, web threads and trails that float free of the body);
// - a soft ground shadow under the lowest pixels (unless the sprite says `shadow: none`);
// - the second idle frame: the top `breath` rows move down one pixel (a breath, or a bob when `breath`
//   covers the whole sprite), then any `frame2` rows are laid over theirs (a blink, a flicker, a flap);
//   `_` in a frame2 row keeps the pixel underneath.
//   The two frames swap every 0.5 s, and hold still for people who asked for reduced motion.
import {readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync} from 'node:fs';
import {dirname, join} from 'node:path';

// Paths are from frontend/ (where npm and the tests run), so the tests can load this file too.
const ART = join(process.cwd(), 'art');
const PUBLIC = join(ART, '..', 'public');
const SHADOW = 'rgba(27,22,38,.22)';

export function readPalette() {
 const colours = {};
 for (const line of readFileSync(join(ART, 'palette.txt'), 'utf8').split('\n')) {
  const m = line.match(/^(\S)\s+(#[0-9a-f]{6})\s/i);
  if (m) colours[m[1]] = m[2].toLowerCase();
 }
 return colours;
}

/** Parses one sprite file: `key: value` lines, then `grid:` rows, then optional `frame2:` lines `NN|row`. */
export function parseSprite(text, file) {
 const meta = {}, grid = [], frame2 = {}, colours = {};
 let part = 'head';
 for (const raw of text.split('\n')) {
  const line = raw.replace(/\s+$/, '');
  if (part === 'head') {
   if (line === 'grid:') { part = 'grid'; continue; }
   if (!line || line.startsWith('#')) continue;
   const m = line.match(/^([a-z0-9]+):\s*(.*)$/);
   if (!m) throw Error(`${file}: header line not understood: ${line}`);
   if (m[1] === 'colour') {
    const c = m[2].match(/^(\S)\s+(#[0-9a-f]{6})$/i);
    if (!c) throw Error(`${file}: colour line must be "colour: <char> #rrggbb": ${line}`);
    colours[c[1]] = c[2].toLowerCase();
   } else meta[m[1]] = m[2];
  } else if (part === 'grid') {
   if (line === 'frame2:') { part = 'frame2'; continue; }
   if (line) grid.push(line);
  } else if (line) {
   const m = line.match(/^(\d+)\|(.*)$/);
   if (!m) throw Error(`${file}: frame2 line must be NN|row: ${line}`);
   frame2[Number(m[1])] = m[2];
  }
 }
 for (const key of ['id', 'name', 'label', 'out']) if (!meta[key]) throw Error(`${file}: missing "${key}:"`);
 const size = grid.length;
 if (size < 8) throw Error(`${file}: grid too small`);
 for (const [i, row] of grid.entries()) if (row.length !== size) throw Error(`${file}: row ${i} is ${row.length} wide, expected ${size} (square grids)`);
 for (const [i, row] of Object.entries(frame2)) if (row.length !== size) throw Error(`${file}: frame2 row ${i} is ${row.length} wide, expected ${size}`);
 return {meta, grid, frame2, size, file, colours};
}

export function outlined(rows, loose = '') {
 const h = rows.length, w = rows[0].length, out = rows.map(r => r.split(''));
 const filled = (x, y) => x >= 0 && y >= 0 && x < w && y < h && rows[y][x] !== '.' && !loose.includes(rows[y][x]);
 for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
  if (rows[y][x] === '.' && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) out[y][x] = 'o';
 return out.map(r => r.join(''));
}

export function secondFrame(s) {
 const breath = Math.min(Number(s.meta.breath ?? 0), s.size);
 const rows = s.grid.slice();
 if (breath > 0) {
  for (let y = Math.min(breath, s.size - 1); y > 0; y--) rows[y] = s.grid[y - 1];
  rows[0] = '.'.repeat(s.size);
 }
 for (const [y, row] of Object.entries(s.frame2)) rows[Number(y)] = [...row].map((c, x) => c === '_' ? rows[Number(y)][x] : c).join('');
 return rows;
}

/** The ground shadow: an ellipse of pixels just under the sprite's lowest drawn row. */
export function shadowCells(s) {
 if (s.meta.shadow === 'none') return [];
 let bottom = -1;
 s.grid.forEach((row, y) => { if (/[^.]/.test(row)) bottom = y; });
 const xs = [];
 for (let y = Math.max(0, bottom - 2); y <= bottom; y++) [...s.grid[y]].forEach((c, x) => { if (c !== '.') xs.push(x); });
 const lo = Math.min(...xs), hi = Math.max(...xs), cx = (lo + hi + 1) / 2;
 const half = Math.max(3, (hi - lo + 1) / 2 + 1);
 const y0 = s.meta.shadow ? Number(s.meta.shadow) : bottom + 1;
 const cells = [];
 for (const [dy, scale] of [[0, 1], [1, 0.7]]) {
  const y = y0 + dy, r = half * scale;
  if (y >= s.size) continue;
  for (let x = 0; x < s.size; x++) if (Math.abs(x + 0.5 - cx) <= r) cells.push([x, y]);
 }
 return cells;
}

function runsPath(rows, char) {
 let d = '';
 rows.forEach((row, y) => {
  for (let x = 0; x < row.length; x++) {
   if (row[x] !== char) continue;
   let end = x;
   while (row[end + 1] === char) end++;
   d += `M${x} ${y}h${end - x + 1}v1h${x - end - 1}z`;
   x = end;
  }
 });
 return d;
}

function frameSvg(rows, palette, file) {
 const chars = [...new Set(rows.join(''))].filter(c => c !== '.').sort();
 return chars.map(c => {
  if (!palette[c]) throw Error(`${file}: "${c}" is not in palette.txt`);
  return `<path fill="${palette[c]}" d="${runsPath(rows, c)}"/>`;
 }).join('');
}

const escape = text => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function spriteSvg(s, shared) {
 const palette = {...shared, ...(s.colours ?? {})};
 const line = s.meta.outline === 'none' ? rows => rows : rows => outlined(rows, s.meta.loose);
 const one = line(s.grid), two = line(secondFrame(s));
 const animated = one.join() !== two.join();
 const shadowRows = Array.from({length: s.size}, () => Array(s.size).fill('.'));
 for (const [x, y] of shadowCells(s)) shadowRows[y][x] = 'z';
 const shadow = runsPath(shadowRows.map(r => r.join('')), 'z');
 const style = animated
  ? '<style>.f2{opacity:0}@media (prefers-reduced-motion:no-preference){.f1{animation:f1 1s step-end infinite}.f2{animation:f2 1s step-end infinite}}@keyframes f1{0%{opacity:1}50%{opacity:0}}@keyframes f2{0%{opacity:0}50%{opacity:1}}</style>'
  : '';
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${s.size * 10}" height="${s.size * 10}" viewBox="0 0 ${s.size} ${s.size}" shape-rendering="crispEdges" role="img" aria-label="${escape(s.meta.label)}">`
  + style
  + (shadow ? `<path fill="${SHADOW}" d="${shadow}"/>` : '')
  + `<g class="f1">${frameSvg(one, palette, s.file)}</g>`
  + (animated ? `<g class="f2">${frameSvg(two, palette, s.file)}</g>` : '')
  + '</svg>\n';
}

export function loadSprites() {
 const dir = join(ART, 'sprites');
 return readdirSync(dir).filter(f => f.endsWith('.txt')).sort().map(f => parseSprite(readFileSync(join(dir, f), 'utf8'), f));
}

if (process.argv[1]?.endsWith('build-sprites.mjs')) {
 const check = process.argv.includes('--check'), palette = readPalette(), stale = [];
 for (const s of loadSprites()) {
  const target = join(PUBLIC, s.meta.out), svg = spriteSvg(s, palette);
  if (check) { if (!existsSync(target) || readFileSync(target, 'utf8') !== svg) stale.push(s.meta.out); continue; }
  mkdirSync(dirname(target), {recursive: true});
  writeFileSync(target, svg);
 }
 if (stale.length) { console.error(`Out of date, run node art/build-sprites.mjs: ${stale.join(', ')}`); process.exit(1); }
 console.log(check ? 'Sprites up to date.' : 'Sprites written.');
}
