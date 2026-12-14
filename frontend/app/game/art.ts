// The game's pixel art, painted in code: ground tiles (16 x 16), furniture and buildings (prefabs of any
// size), and the walking people (art/overworld). Everything is drawn once into small canvases and then
// copied around, so the screen stays crisp at any whole-number zoom.
import {FRAMES, HATS} from './people-art';

export const TILE = 16;
export type RGB = [number, number, number];
export type Look = {skin: string; hair: string; hair_colour: string; outfit: string; hat: string; eyes: string};
export type Facing = 'down' | 'up' | 'left' | 'right';

export const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const shade = (c: RGB, f: number): RGB => [Math.round(c[0] * f), Math.round(c[1] * f), Math.round(c[2] * f)];
/** A stable pseudo-random number in [0, 1) for a position, so textures never flicker or change. */
export const noise = (x: number, y: number, k = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };

/** A pixel buffer with a few drawing helpers. */
export class Px {
 data: Uint8ClampedArray;
 constructor(public w: number, public h: number) { this.data = new Uint8ClampedArray(w * h * 4); }
 set(x: number, y: number, c: RGB | string, a = 255) {
  x = Math.floor(x); y = Math.floor(y);
  if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
  const v = typeof c === 'string' ? hex(c) : c, i = (y * this.w + x) * 4;
  this.data[i] = v[0]; this.data[i + 1] = v[1]; this.data[i + 2] = v[2]; this.data[i + 3] = a;
 }
 get(x: number, y: number): number { return this.data[(y * this.w + x) * 4 + 3]; }
 /** Copies another buffer on top of this one, blending its see-through pixels. */
 over(src: Px, ox: number, oy: number) {
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
   const i = (y * src.w + x) * 4, a = src.data[i + 3]; if (!a) continue;
   const tx = ox + x, ty = oy + y; if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) continue;
   const j = (ty * this.w + tx) * 4, f = a / 255;
   for (let k = 0; k < 3; k++) this.data[j + k] = Math.round(src.data[i + k] * f + this.data[j + k] * (1 - f));
   this.data[j + 3] = 255;
  }
 }
 rect(x: number, y: number, w: number, h: number, c: RGB | string) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
 hline(x: number, y: number, w: number, c: RGB | string) { this.rect(x, y, w, 1, c); }
 vline(x: number, y: number, h: number, c: RGB | string) { this.rect(x, y, 1, h, c); }
 disc(cx: number, cy: number, r: number, c: RGB | string) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r) this.set(x, y, c); }
 ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB | string) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) this.set(x, y, c); }
 /** Draws a dark outline around everything painted so far (4-neighbour). */
 outline(c: RGB | string = '#1c1a2a') {
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < this.w && y < this.h && this.get(x, y) > 0;
  const add: [number, number][] = [];
  for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) add.push([x, y]);
  add.forEach(([x, y]) => this.set(x, y, c));
 }
 canvas(): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h;
  cv.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(this.data), this.w, this.h), 0, 0);
  return cv;
 }
}

// ---------- palettes for the outdoors, by kind of place
export type Biome = 'meadow' | 'shore' | 'wood' | 'stone' | 'ember' | 'frost' | 'dusk';
export const BIOMES: Record<Biome, {grass: string; grass2: string; tall: string; path: string; path2: string; leaf: string; leaf2: string}> = {
 meadow: {grass: '#88cf6c', grass2: '#6cb655', tall: '#4f9e44', path: '#ead6a2', path2: '#d6bd86', leaf: '#3f9a4a', leaf2: '#2b7038'},
 shore: {grass: '#94d07a', grass2: '#76b860', tall: '#55a050', path: '#f2e2b0', path2: '#e0c88c', leaf: '#4aa060', leaf2: '#2f7444'},
 wood: {grass: '#6cb866', grass2: '#559e52', tall: '#3e8a40', path: '#d8c08c', path2: '#bea270', leaf: '#2e8040', leaf2: '#1c5a2c'},
 stone: {grass: '#a2c48c', grass2: '#88aa74', tall: '#6a9460', path: '#d4ccbc', path2: '#b8ae9c', leaf: '#5a8a5a', leaf2: '#3e6644'},
 ember: {grass: '#c8b07a', grass2: '#ae9462', tall: '#9a7a48', path: '#e0b88a', path2: '#c89a6a', leaf: '#8a7a3a', leaf2: '#665624'},
 frost: {grass: '#dcecf4', grass2: '#c2d8e6', tall: '#9ec0d4', path: '#eef0f4', path2: '#d4dae4', leaf: '#4a8a8a', leaf2: '#2e6464'},
 dusk: {grass: '#9a8cc4', grass2: '#8274b0', tall: '#6a5c9a', path: '#c8bcd8', path2: '#ac9ec4', leaf: '#5a4a8a', leaf2: '#3c2e66'},
};

// ---------- ground tiles. Each paints one 16 x 16 tile at map position (mx, my), so textures vary across
// the map; `at(dx, dy)` says what tile is next door, for soft edges between paths, grass and water.
type At = (dx: number, dy: number) => string;
type Painter = (p: Px, mx: number, my: number, b: (typeof BIOMES)[Biome], frame: number, at: At) => void;
const mix = (a: string | RGB, b: string | RGB, k: number): RGB => { const u = typeof a === 'string' ? hex(a) : a, v = typeof b === 'string' ? hex(b) : b; return u.map((x, i) => Math.round(x + (v[i] - x) * k)) as RGB; };
const lighten = (c: string | RGB, f: number): RGB => { const v = typeof c === 'string' ? hex(c) : c; return v.map(x => Math.min(255, Math.round(x + (255 - x) * f))) as RGB; };
const darken = (c: string | RGB, f: number): RGB => shade(typeof c === 'string' ? hex(c) : c, 1 - f);
const grass: Painter = (p, mx, my, b) => {
 p.rect(0, 0, 16, 16, b.grass);
 // soft two-tone patches and little blade tufts
 for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (noise(mx * 16 + x, my * 16 + y, 3) > .965) p.set(x, y, b.grass2);
 for (let k = 0; k < 4; k++) {
  const x = Math.floor(noise(mx, my, k) * 13) + 1, y = Math.floor(noise(mx, my, k + 9) * 12) + 3;
  p.set(x, y, b.grass2); p.set(x + 1, y - 1, b.grass2); p.set(x + 2, y, b.grass2); p.set(x + 1, y - 2, lighten(b.grass, .25));
 }
 if (noise(mx, my, 77) > .9) { const x = 3 + Math.floor(noise(mx, my, 78) * 10), y = 3 + Math.floor(noise(mx, my, 79) * 10); p.set(x, y, '#b8b0a0'); p.set(x + 1, y, '#8a8478'); }
};
const isPath = (c: string) => c === ':' || c === 'M';
const isLand = (c: string) => c !== '~';
export const TILES: Record<string, {paint: Painter; solid?: boolean; tall?: boolean; water?: boolean; ledge?: boolean}> = {
 '.': {paint: grass},
 ',': {paint: (p, mx, my, b, f, at) => { grass(p, mx, my, b, f, at);
  const cols: [string, string][] = [['#f06a7a', '#c0384a'], ['#ffffff', '#c8c8e0'], ['#ffd84a', '#d89a20'], ['#8ab8ff', '#4a78d0'], ['#f0a0e0', '#b860a8']];
  for (let k = 0; k < 4; k++) {
   const x = 2 + Math.floor(noise(mx, my, k + 3) * 11), y = 3 + Math.floor(noise(mx, my, k + 5) * 10), [c, d] = cols[Math.floor(noise(mx, my, k + 7) * cols.length)];
   const sway = f && k % 2 ? 1 : 0;
   p.set(x, y + 2, darken(b.grass, .3)); p.set(x + sway, y - 1, c); p.set(x - 1 + sway, y, c); p.set(x + 1 + sway, y, d); p.set(x + sway, y + 1, d); p.set(x + sway, y, '#ffe680');
  } }},
 '"': {tall: true, paint: (p, mx, my, b, f) => {
  p.rect(0, 0, 16, 16, darken(b.tall, .12));
  const dark = darken(b.tall, .35), mid = hex(b.tall), light = lighten(b.tall, .3);
  // rows of pointed blades, each a little tuft; they sway between frames
  for (const [ox, oy] of [[-2, 6], [6, 6], [2, 11], [10, 11], [-2, 16], [6, 16], [14, 6], [14, 16]] as [number, number][]) {
   const s = f && ((ox + oy) / 2) % 2 ? 1 : 0;
   for (let i = 0; i < 6; i++) { p.set(ox + 1 + i, oy - 1, mid); p.set(ox + 1 + i, oy - 2, mid); }
   for (let i = 0; i < 4; i++) { p.set(ox + i + s, oy - i - 1, dark); p.set(ox + 7 - i + s, oy - i - 1, dark); p.set(ox + 3 + s, oy - 3 - (i >> 1), mid); }
   p.set(ox + 3 + s, oy - 5, light); p.set(ox + 4 + s, oy - 5, light); p.set(ox + 1 + s, oy - 3, light); p.set(ox + 6 + s, oy - 3, light);
  } }},
 ':': {paint: (p, mx, my, b, f, at) => {
  p.rect(0, 0, 16, 16, b.path);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = noise(mx * 16 + x, my * 16 + y, 21); if (n > .94) p.set(x, y, b.path2); else if (n < .03) p.set(x, y, lighten(b.path, .35)); }
  if (noise(mx, my, 23) > .7) { const x = 2 + Math.floor(noise(mx, my, 24) * 11), y = 2 + Math.floor(noise(mx, my, 25) * 11); p.set(x, y, darken(b.path2, .2)); p.set(x + 1, y, b.path2); p.set(x, y + 1, lighten(b.path, .4)); }
  // grassy, slightly ragged edges where the path meets grass
  const edge = darken(b.path2, .12), g = hex(b.grass), g2 = hex(b.grass2);
  const side = (dx: number, dy: number) => !isPath(at(dx, dy)) && at(dx, dy) !== '#' && at(dx, dy) !== '~';
  for (let i = 0; i < 16; i++) {
   const r = noise(mx * 16 + i, my * 16, 31) > .5 ? 1 : 0;
   if (side(0, -1)) { p.set(i, 0, g); if (r) p.set(i, 1, g2); p.set(i, 1 + r, edge); }
   if (side(0, 1)) { p.set(i, 15, g); if (r) p.set(i, 14, g2); p.set(i, 14 - r, edge); }
   if (side(-1, 0)) { p.set(0, i, g); if (r) p.set(1, i, g2); p.set(1 + r, i, edge); }
   if (side(1, 0)) { p.set(15, i, g); if (r) p.set(14, i, g2); p.set(14 - r, i, edge); }
  }
 }},
 '~': {water: true, solid: true, paint: (p, mx, my, b, f, at) => {
  p.rect(0, 0, 16, 16, '#4c9ee6');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (noise(mx * 16 + x, (my * 16 + y) >> 1, 41) > .9) p.set(x, y, '#4494dc');
  for (let k = 0; k < 3; k++) { const x = (Math.floor(noise(mx, my, k + 40) * 12) + f * 2) % 13, y = 2 + k * 5; p.hline(x, y, 3, '#8ccaf6'); p.set(x + 3, y + 1, '#8ccaf6'); p.set(x - 1, y + 1, '#6ab4f0'); }
  if (noise(mx, my, 50) > .7) p.set(Math.floor(noise(mx, my, 51) * 16), Math.floor(noise(mx, my, 52) * 16), '#e6f6ff');
  // foam and a darker lip where water meets land
  for (let i = 0; i < 16; i++) {
   const w = (i + f * 2) % 4 < 2;
   if (isLand(at(0, -1))) { p.set(i, 0, '#2e6aa8'); p.set(i, 1, '#d6f0ff'); if (w) p.set(i, 2, '#a8dcfa'); }
   if (isLand(at(0, 1))) { p.set(i, 15, '#d6f0ff'); if (w) p.set(i, 14, '#a8dcfa'); }
   if (isLand(at(-1, 0))) { p.set(0, i, '#d6f0ff'); if (w) p.set(1, i, '#a8dcfa'); }
   if (isLand(at(1, 0))) { p.set(15, i, '#d6f0ff'); if (w) p.set(14, i, '#a8dcfa'); }
  }
 }},
 'T': {solid: true, paint: (p, mx, my, b, f, at) => {
  grass(p, mx, my, b, f, at);
  // the tree's shadow on the grass, then the tree
  for (let y = 11; y < 16; y++) for (let x = 2; x < 15; x++) if (((x - 8.5) / 6.5) ** 2 + ((y - 13.5) / 2.4) ** 2 <= 1) p.set(x, y, darken(b.grass, .25));
  const t = new Px(16, 16), leaf = hex(b.leaf), leaf2 = hex(b.leaf2), hi = lighten(b.leaf, .3), hi2 = lighten(b.leaf, .55);
  t.rect(6, 10, 4, 5, '#8a5634'); t.vline(8, 10, 5, '#6a3e22'); t.vline(9, 10, 5, '#5a321e'); t.set(5, 14, '#6a3e22'); t.set(10, 14, '#5a321e');
  t.ellipse(8, 7, 7.4, 6.6, leaf2);
  t.disc(5, 7, 3.6, leaf); t.disc(10.5, 6.5, 3.6, leaf); t.disc(7.5, 4, 3.8, leaf);
  t.disc(9.5, 9.5, 2.6, darken(leaf2, .1)); t.disc(4.5, 9.5, 2, leaf2);
  t.disc(6, 3.2, 1.8, hi); t.disc(3.8, 6, 1.2, hi); t.disc(10, 4.6, 1.2, hi);
  t.set(6, 2, hi2); t.set(5, 3, hi2); t.set(10, 4, hi2); t.set(3, 6, hi2);
  if (noise(mx, my, 60) > .75) { t.set(11, 8, '#e84a4a'); t.set(5, 9, '#e84a4a'); t.set(8, 6, '#e84a4a'); }      // a few have fruit
  t.outline('#1c2a1e');
  blit(p, t, 0, 0);
 }},
 'f': {solid: true, paint: (p, mx, my, b, f, at) => {
  grass(p, mx, my, b, f, at);
  p.hline(0, 13, 16, darken(b.grass, .25));
  p.rect(0, 6, 16, 2, '#d8a466'); p.hline(0, 6, 16, '#eec08a'); p.hline(0, 8, 16, '#7a4a2e');
  p.rect(0, 10, 16, 2, '#d8a466'); p.hline(0, 10, 16, '#eec08a'); p.hline(0, 12, 16, '#7a4a2e');
  for (const x of [2, 11]) { p.rect(x, 3, 3, 10, '#e8b47a'); p.vline(x + 2, 3, 10, '#a86a3a'); p.hline(x, 2, 3, '#5a3a1e'); p.vline(x - 1, 3, 10, '#5a3a1e'); p.vline(x + 3, 3, 10, '#5a3a1e'); p.hline(x, 13, 3, '#5a3a1e'); p.set(x, 3, '#f8d4a4'); }
 }},
 '_': {paint: (p, mx, my, b, f, at) => {           // sand, with ripples and shells
  p.rect(0, 0, 16, 16, '#f0dca4');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = noise(mx * 16 + x, my * 16 + y, 61); if (n > .93) p.set(x, y, '#dcc086'); else if (n < .04) p.set(x, y, '#fff4cc'); }
  if (noise(mx, my, 62) > .8) { const x = 3 + Math.floor(noise(mx, my, 63) * 10), y = 3 + Math.floor(noise(mx, my, 64) * 10); p.set(x, y, '#f4a0a0'); p.set(x + 1, y, '#e07a7a'); p.set(x, y + 1, '#ffd0d0'); }
  const g = hex(b.grass);
  for (let i = 0; i < 16; i++) { const r = noise(mx * 16 + i, my, 65) > .5 ? 1 : 0;
   if (at(0, -1) === '.' || at(0, -1) === ',') { p.set(i, 0, g); if (r) p.set(i, 1, g); }
   if (at(-1, 0) === '.' || at(-1, 0) === ',') { p.set(0, i, g); if (r) p.set(1, i, g); }
   if (at(1, 0) === '.' || at(1, 0) === ',') { p.set(15, i, g); if (r) p.set(14, i, g); } }
 }},
 '|': {paint: (p, mx) => {                           // wooden planks: a pier or a walkway
  p.rect(0, 0, 16, 16, '#b07a46');
  for (let x = 0; x < 16; x += 4) { p.vline(x, 0, 16, '#7a4a2e'); p.vline(x + 1, 0, 16, '#c8925a'); }
  for (let x = 0; x < 16; x += 4) p.set(x + 2, (mx * 5 + x * 3) % 14 + 1, '#5a321e');
  p.set(2, 2, '#3a2a1e'); p.set(14, 13, '#3a2a1e');
 }},
 'o': {paint: (p, mx, my) => {                       // cobbles: rounded stones of different sizes
  p.rect(0, 0, 16, 16, '#6e6a70');
  const stones: [number, number, number, number][] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
   const jx = Math.floor(noise(mx * 3 + c, my * 3 + r, 81) * 2), jy = Math.floor(noise(mx * 3 + c, my * 3 + r, 82) * 2);
   stones.push([c * 5 + jx + ((r + my) % 2) * 2, r * 5 + jy, 4 + Math.floor(noise(mx + c, my + r, 83) * 2), 4]);
  }
  for (const [x, y, w, h] of stones) {
   const t = noise(mx * 16 + x, my * 16 + y, 84), base: RGB = t > .66 ? [176, 170, 168] : t > .33 ? [160, 154, 154] : [148, 144, 146];
   for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if ((i === 0 || i === w - 1) && (j === 0 || j === h - 1)) continue; p.set((x + i) % 16, y + j, j === 0 ? lighten(base, .25) : j === h - 1 ? darken(base, .15) : base); }
  }
 }},
 'R': {solid: true, paint: (p, mx, my, b, f, at) => {  // a rock face
  p.rect(0, 0, 16, 16, '#7a7480');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = noise(mx * 16 + x, my * 16 + y, 67); if (n > .9) p.set(x, y, '#9a94a0'); else if (n < .08) p.set(x, y, '#5e5866'); }
  const k = Math.floor(noise(mx, my, 68) * 10) + 3; p.vline(k, 2, 6, '#4a4452'); p.set(k + 1, 8, '#4a4452'); p.vline(k + 1, 9, 4, '#4a4452');
  if (at(0, -1) !== 'R') { p.hline(0, 0, 16, '#b4aebc'); p.hline(0, 1, 16, '#9a94a0'); }
  if (at(0, 1) !== 'R') { p.hline(0, 14, 16, '#4a4452'); p.hline(0, 15, 16, '#3a3442'); }
 }},
 'C': {paint: (p, mx, my, b, f, at) => {               // a cave mouth in a rock face: walk in
  TILES.R.paint(p, mx, my, b, f, at);
  p.ellipse(8, 14, 7, 11, '#2a2232'); p.ellipse(8, 15, 6, 10, '#140f1c'); p.ellipse(8, 16, 4, 8, '#08060c');
  p.set(3, 6, '#4a4452'); p.set(12, 5, '#4a4452'); p.hline(2, 15, 12, '#1c1622');
 }},
 'c': {paint: (p, mx, my) => {                          // cave floor: packed earth, pebbles, a damp sheen
  p.rect(0, 0, 16, 16, '#4a4038');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = noise(mx * 16 + x, my * 16 + y, 91); if (n > .93) p.set(x, y, '#6a5e52'); else if (n < .07) p.set(x, y, '#3a322c'); }
  if (noise(mx, my, 92) > .6) { const x = 3 + Math.floor(noise(mx, my, 93) * 9), y = 3 + Math.floor(noise(mx, my, 94) * 9); p.rect(x, y, 2, 2, '#7a6e60'); p.set(x, y, '#9a8e7e'); p.hline(x, y + 2, 2, '#2a2420'); }
  if (noise(mx, my, 95) > .85) { p.hline(5, 9, 5, '#5a6a7a'); p.hline(6, 10, 3, '#5a6a7a'); }
 }},
 'J': {ledge: true, paint: (p, mx, my, b, f, at) => {   // a ledge: hop down it, never climb up
  grass(p, mx, my, b, f, at);
  p.rect(0, 10, 16, 6, '#8a6a3a'); p.hline(0, 10, 16, '#5a8a3a'); p.hline(0, 11, 16, '#b08a50'); p.hline(0, 15, 16, '#5a4024');
  for (let x = 1; x < 16; x += 4) p.vline(x + Math.floor(noise(mx, x, 96) * 2), 12, 3, '#6a4e2c');
  if (at(-1, 0) !== 'J') p.vline(0, 10, 6, '#5a4024'); if (at(1, 0) !== 'J') p.vline(15, 10, 6, '#5a4024');
 }},
 'L': {solid: true, paint: (p, mx, my, b, f, at) => {  // lava, slowly churning
  p.rect(0, 0, 16, 16, '#e0501e');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = noise(mx * 16 + x + f * 3, my * 16 + y, 69); if (n > .82) p.set(x, y, '#ffb040'); else if (n < .12) p.set(x, y, '#a8301a'); }
  for (let k = 0; k < 2; k++) { const x = Math.floor(noise(mx, my, 70 + k) * 12) + 2, y = (Math.floor(noise(mx, my, 72 + k) * 12) + f * 3) % 14 + 1; p.set(x, y, '#fff0a0'); p.set(x + 1, y, '#ffd060'); }
  for (let i = 0; i < 16; i++) { if (at(0, -1) !== 'L') { p.set(i, 0, '#5a3a2a'); p.set(i, 1, '#8a3a1e'); } if (at(0, 1) !== 'L') p.set(i, 15, '#5a3a2a'); if (at(-1, 0) !== 'L') p.set(0, i, '#5a3a2a'); if (at(1, 0) !== 'L') p.set(15, i, '#5a3a2a'); }
 }},
 'l': {water: true, solid: true, paint: (p, mx, my, b, f, at) => {   // marsh water with lily pads
  TILES['~'].paint(p, mx, my, b, f, at);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (noise(mx * 16 + x, my * 16 + y, 74) > .8) p.set(x, y, '#3e7e8a');
  if (noise(mx, my, 75) > .35) { const cx = 4 + noise(mx, my, 76) * 8, cy = 4 + noise(mx, my, 77) * 8; p.ellipse(cx, cy, 3.5, 2.6, '#3f9a4a'); p.ellipse(cx - .5, cy - .5, 2.5, 1.6, '#6ad07a'); p.set(Math.floor(cx + 2), Math.floor(cy), '#3e7e8a'); if (noise(mx, my, 78) > .6) { p.set(Math.floor(cx), Math.floor(cy) - 1, '#f0a0e0'); p.set(Math.floor(cx) + 1, Math.floor(cy) - 1, '#ffffff'); } }
 }},
 '#': {solid: true, paint: (p) => { p.rect(0, 0, 16, 16, '#3a3550'); }},           // nothing: the void around rooms
 // inside
 '=': {paint: (p, mx, my) => {                   // wooden floor: planks of slightly different shades
  for (let r = 0; r < 4; r++) {
   const tone = noise(mx, my * 4 + r, 2), base: RGB = tone > .66 ? [222, 172, 112] : tone > .33 ? [212, 162, 104] : [204, 154, 98];
   p.rect(0, r * 4, 16, 4, base); p.hline(0, r * 4 + 3, 16, [176, 126, 76]); p.hline(0, r * 4, 16, lighten(base, .12));
   const j = (Math.floor(noise(mx, my * 4 + r, 1) * 12) + (r % 2) * 7) % 16; p.vline(j, r * 4, 3, [176, 126, 76]);
   if (noise(mx * 3 + r, my, 5) > .8) p.set((j + 5) % 16, r * 4 + 1, [186, 136, 84]);
  }
 }},
 '+': {paint: (p, mx, my) => {                   // lab tiles
  p.rect(0, 0, 16, 16, '#eeece4'); p.rect(1, 1, 14, 14, '#f6f4ee');
  p.hline(0, 0, 16, '#cfcabb'); p.vline(0, 0, 16, '#cfcabb'); p.hline(1, 15, 15, '#e0dcd0'); p.vline(15, 1, 15, '#e0dcd0');
  p.set(2, 2, '#ffffff'); p.set(3, 2, '#ffffff'); p.set(2, 3, '#ffffff');
  if ((mx + my) % 4 === 0) p.rect(6, 6, 4, 4, '#e4e2d8');
 }},
 'W': {solid: true, paint: (p, mx, my) => {     // a wall seen from the room: patterned paper over wood panelling
  p.rect(0, 0, 16, 16, '#f4e6c4');
  for (let y = 1; y < 9; y += 4) for (let x = (y % 8 === 1 ? 2 : 6); x < 16; x += 8) { p.set(x, y, '#e2c896'); p.set(x - 1, y + 1, '#e2c896'); p.set(x + 1, y + 1, '#e2c896'); p.set(x, y + 2, '#e2c896'); }
  if (my % 2 === 0) { p.rect(0, 9, 16, 7, '#b88452'); p.hline(0, 9, 16, '#8a5634'); p.hline(0, 10, 16, '#d8a466'); p.vline((mx % 2) * 8 + 3, 11, 4, '#9a6a3e'); p.hline(0, 15, 16, '#6a3e22'); }
  else { p.rect(0, 12, 16, 4, '#a8744a'); p.hline(0, 12, 16, '#7a4a2e'); p.hline(0, 15, 16, '#6a3e22'); p.hline(0, 13, 16, '#c88e5a'); }
 }},
 'V': {solid: true, paint: (p, mx) => {         // lab wall: cool panels with a status strip
  p.rect(0, 0, 16, 16, '#dce6ee'); p.vline((mx % 2) * 8, 0, 12, '#bccad6'); p.vline((mx % 2) * 8 + 1, 0, 12, '#f0f6fa');
  p.hline(0, 6, 16, '#c8d6e2'); if (mx % 3 === 0) { p.rect(4, 2, 3, 2, '#6ad0a0'); p.rect(9, 2, 2, 2, '#f0c040'); }
  p.rect(0, 12, 16, 4, '#6a8aa6'); p.hline(0, 12, 16, '#3e5a74'); p.hline(0, 13, 16, '#8eaac4'); p.hline(0, 15, 16, '#3e5a74');
 }},
 'M': {paint: (p, mx, my) => {                  // door mat: step on it to go out
  TILES['='].paint(p, mx, my, BIOMES.meadow, 0, () => '=');
  p.rect(1, 3, 14, 11, '#8a2e30'); p.rect(2, 4, 12, 9, '#c0484a'); p.rect(3, 5, 10, 7, '#d86a5a');
  for (let x = 4; x < 12; x += 2) p.vline(x, 6, 5, '#e88a70'); p.hline(2, 13, 12, '#6a2224');
 }},
};
function blit(dst: Px, src: Px, ox: number, oy: number) {
 for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const i = (y * src.w + x) * 4; if (src.data[i + 3]) dst.set(ox + x, oy + y, [src.data[i], src.data[i + 1], src.data[i + 2]]); }
}

// ---------- prefabs: buildings and furniture, painted at any size and placed by their top-left tile.
export type PrefabKind = 'house' | 'lab' | 'hall' | 'bed' | 'desk' | 'table' | 'shelf' | 'plant' | 'stairs' | 'tv' | 'counter' | 'machine' | 'pedestal' | 'lamp' | 'sign' | 'well' | 'rug' | 'window' | 'boat'
 | 'crate' | 'barrel' | 'stall' | 'anvil' | 'forge' | 'tower' | 'bell' | 'arch' | 'statue' | 'ruin' | 'wheel' | 'log' | 'books' | 'tent' | 'fountain' | 'mushroom' | 'rocks' | 'stairsdown' | 'crystal';
export type Prefab = {kind: PrefabKind; x: number; y: number; w: number; h: number; solid: [number, number][]; lit?: boolean; colour?: string; lesson?: string};
const ROOFS: Record<string, [string, string, string]> = {red: ['#e05a4a', '#b83a34', '#f08a6a'], blue: ['#4a8ad8', '#2e62a8', '#7ab4f0'], green: ['#4aa860', '#2e7a44', '#7ad08a'], purple: ['#8a5ac8', '#62389a', '#b48ae8'], orange: ['#e88a3a', '#b8622a', '#f4b46a']};
const INK = '#1c1a2a';

/** Tiny 3 x 5 letters for signs on buildings. */
const FONT: Record<string, string[]> = {L: ['#..', '#..', '#..', '#..', '###'], A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], H: ['#.#', '#.#', '###', '#.#', '#.#'], O: ['###', '#.#', '#.#', '#.#', '###'], M: ['#.#', '###', '###', '#.#', '#.#'], E: ['###', '#..', '##.', '#..', '###']};
function letters(p: Px, x: number, y: number, word: string, c: string) { [...word].forEach((ch, i) => FONT[ch]?.forEach((r, j) => [...r].forEach((v, k) => { if (v === '#') p.set(x + i * 4 + k, y + j, c); }))); }

/** A window with a frame, panes, a shine, curtains and a sill. */
function windowAt(p: Px, x: number, y: number, w: number, h: number, curtain: string, box = false) {
 p.rect(x - 1, y - 1, w + 2, h + 2, INK); p.rect(x, y, w, h, '#f4f0e6');
 p.rect(x + 1, y + 1, w - 2, h - 2, '#6ab0e8'); p.rect(x + 1, y + 1, w - 2, Math.floor((h - 2) / 2), '#9ad4f6');
 p.vline(x + Math.floor(w / 2), y + 1, h - 2, '#f4f0e6'); p.hline(x + 1, y + Math.floor(h / 2), w - 2, '#f4f0e6');
 p.set(x + 2, y + 2, '#ffffff'); p.set(x + 3, y + 2, '#ffffff'); p.set(x + 2, y + 3, '#ffffff');
 const cu = hex(curtain); p.vline(x + 1, y + 1, h - 3, cu); p.vline(x + w - 2, y + 1, h - 3, cu); p.set(x + 2, y + 1, cu); p.set(x + w - 3, y + 1, cu);
 p.rect(x - 2, y + h + 1, w + 4, 2, '#f4f0e6'); p.hline(x - 2, y + h + 2, w + 4, '#c8c0b0'); p.hline(x - 2, y + h + 3, w + 4, INK);
 if (box) {
  p.rect(x - 1, y + h + 4, w + 2, 3, '#9a5a32'); p.hline(x - 1, y + h + 4, w + 2, '#c88a52'); p.hline(x - 1, y + h + 7, w + 2, INK);
  for (let i = 0; i < w; i += 2) { p.set(x + i, y + h + 3, i % 4 ? '#f06a7a' : '#ffd84a'); p.set(x + i, y + h + 2, '#4aa860'); }
 }
}

/** Paints a prefab into a buffer of its own size, w x h tiles. */
export function paintPrefab(pf: Prefab): Px {
 const W = pf.w * TILE, H = pf.h * TILE, p = new Px(W, H);
 switch (pf.kind) {
  case 'house': {
   const [r1, r2, r3] = ROOFS[pf.colour ?? 'red'];
   const roofH = Math.round(H * .55), eave = roofH, door = Math.floor(pf.w / 2) * TILE;
   // walls: painted siding over a stone footing
   p.rect(2, eave, W - 4, H - eave, '#f6ead0');
   for (let y = eave + 3; y < H - 5; y += 3) p.hline(2, y, W - 4, '#e6d4ae');
   p.vline(2, eave, H - eave, '#d8c096'); p.vline(3, eave, H - eave, '#e6d4ae'); p.vline(W - 3, eave, H - eave, '#c8ae84'); p.vline(W - 4, eave, H - eave, '#d8c096');
   p.rect(2, H - 5, W - 4, 5, '#a8a49a'); for (let x = 2; x < W - 2; x += 6) { p.vline(x, H - 5, 5, '#8a867e'); p.vline(x + 3, H - 2, 2, '#8a867e'); } p.hline(2, H - 5, W - 4, '#c8c4ba'); p.hline(2, H - 3, W - 4, '#8a867e');
   p.rect(2, eave, W - 4, 2, '#c8ae84');                         // shade under the eaves
   // roof: shingle rows, lighter at the ridge, darker at the eave, with a fascia board
   for (let y = 0; y < roofH; y++) {
    const inset = Math.max(0, 4 - y), t = y / roofH, row = Math.floor(y / 4);
    const c = t < .2 ? lighten(r1, .18) : t > .8 ? darken(r1, .12) : hex(r1);
    p.hline(inset, y, W - inset * 2, c);
    if (y % 4 === 3) p.hline(inset, y, W - inset * 2, darken(r2, .05));
    else for (let x = inset + ((row % 2) * 4); x < W - inset; x += 8) p.set(x, y, darken(r1, .2));
   }
   p.hline(4, 0, W - 8, lighten(r3, .2)); p.hline(3, 1, W - 6, r3);
   p.rect(0, roofH - 3, W, 3, r2); p.hline(0, roofH - 1, W, darken(r2, .3));
   // chimney
   const cx = W - 20; p.rect(cx, 1, 7, 9, '#a8544a'); p.hline(cx - 1, 1, 9, '#7a3a34'); p.hline(cx, 4, 7, '#8a443c'); p.hline(cx, 7, 7, '#8a443c'); p.set(cx + 3, 2, '#c87a6a'); p.vline(cx + 6, 2, 8, '#7a3a34');
   // windows either side, one with a flower box
   const wy = eave + 7;
   if (door - 18 > 4) windowAt(p, door - 16, wy, 12, 11, '#f0a0a8', true);
   if (door + 30 < W) windowAt(p, door + 22, wy, 12, 11, '#f0a0a8');
   // the door: frame, panels, knob, a little awning and a lantern
   const dx = door + 2;
   p.rect(dx - 1, H - 20, 14, 20, INK); p.rect(dx, H - 19, 12, 19, '#6a3e22'); p.rect(dx + 1, H - 18, 10, 18, '#a8643a');
   p.rect(dx + 2, H - 16, 3, 6, '#8a4e2c'); p.rect(dx + 7, H - 16, 3, 6, '#8a4e2c'); p.rect(dx + 2, H - 8, 8, 5, '#8a4e2c');
   p.set(dx + 9, H - 10, '#ffd84a'); p.set(dx + 9, H - 9, '#c89a20');
   p.rect(dx - 3, H - 23, 18, 3, r2); p.hline(dx - 3, H - 23, 18, r1); p.hline(dx - 3, H - 20, 18, INK);
   p.rect(dx + 14, H - 17, 3, 4, '#ffe680'); p.hline(dx + 14, H - 18, 3, INK); p.set(dx + 15, H - 16, '#ffffff');
   p.outline();
   break;
  }
  case 'lab': {
   const eave = Math.round(H * .4), door = Math.floor(pf.w / 2) * TILE;
   // walls: white panels with seams, a blue stripe and big windows
   p.rect(2, eave, W - 4, H - eave, '#eef4f8');
   for (let x = 8; x < W - 4; x += 12) p.vline(x, eave, H - eave - 4, '#d4dee8');
   p.rect(2, eave + 2, W - 4, 3, '#4a8ad8'); p.hline(2, eave + 2, W - 4, '#7ab4f0');
   p.rect(2, H - 4, W - 4, 4, '#8a9aaa'); p.hline(2, H - 4, W - 4, '#b4c2ce');
   for (const wx of [6, W - 30]) { if (Math.abs(wx - door) < 18) continue; p.rect(wx - 1, eave + 7, 26, 13, INK); p.rect(wx, eave + 8, 24, 11, '#5aa0d8'); p.rect(wx, eave + 8, 24, 5, '#8ccaf6'); p.vline(wx + 8, eave + 8, 11, '#dce8f0'); p.vline(wx + 16, eave + 8, 11, '#dce8f0'); p.set(wx + 2, eave + 9, '#fff'); p.set(wx + 3, eave + 9, '#fff'); p.set(wx + 10, eave + 9, '#fff'); }
   // roof: a flat slab with solar panels and a dish
   p.rect(0, 4, W, eave - 4, '#5a6a7e'); p.hline(0, 4, W, '#7e90a4'); p.rect(0, eave - 3, W, 3, '#3e4a5a');
   for (let x = 6; x < W - 34; x += 14) { p.rect(x, 7, 12, eave - 12, '#2e4a8a'); for (let j = 8; j < eave - 6; j += 3) p.hline(x + 1, j, 10, '#4a6ab8'); p.vline(x + 6, 8, eave - 14, '#4a6ab8'); p.set(x + 1, 8, '#9ab4f0'); }
   const dx = W - 22; p.ellipse(dx + 8, 7, 8, 4, '#d8dee6'); p.ellipse(dx + 8, 6, 6, 2.4, '#f0f4f8'); p.vline(dx + 8, 7, 6, '#8a9aaa'); p.set(dx + 8, 1, '#e05a4a'); p.vline(dx + 8, 2, 4, '#8a9aaa');
   // the sign and the sliding doors
   p.rect(door - 6, eave + 6, 28, 9, '#2e4a6a'); letters(p, door - 1, eave + 8, 'LAB', '#ffe680');
   p.rect(door + 1, H - 18, 14, 18, INK); p.rect(door + 2, H - 17, 12, 17, '#8ccaf6'); p.vline(door + 8, H - 17, 17, '#4a6a8a'); p.rect(door + 3, H - 16, 3, 5, '#e6f6ff');
   p.outline();
   break;
  }
  case 'hall': {
   const [r1, r2, r3] = ROOFS[pf.colour ?? 'purple'], roofH = Math.round(H * .5), door = Math.floor(pf.w / 2) * TILE;
   // stone walls in blocks
   p.rect(2, roofH, W - 4, H - roofH, '#c4c0d0');
   for (let y = roofH + 2; y < H - 3; y += 5) { p.hline(2, y, W - 4, '#a49eb4'); for (let x = 2 + ((y / 5) % 2) * 5; x < W - 2; x += 10) p.vline(x, y + 1, 4, '#a49eb4'); }
   p.rect(2, H - 3, W - 4, 3, '#8a849a');
   // a steep roof with gold trim and a rose window
   for (let y = 0; y < roofH; y++) { const inset = Math.max(0, Math.round((roofH - y) * .35) - 4); p.hline(inset, y, W - inset * 2, y < roofH * .3 ? lighten(r1, .15) : hex(r1)); if (y % 4 === 3) p.hline(inset, y, W - inset * 2, r2); }
   p.rect(0, roofH - 3, W, 3, '#d8a830'); p.hline(0, roofH - 1, W, '#8a6a10'); p.hline(0, roofH - 3, W, '#ffe680');
   p.disc(W / 2, roofH - 10, 7, '#d8a830'); p.disc(W / 2, roofH - 10, 5.5, '#4a2e7a');
   for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; p.set(W / 2 + Math.cos(a) * 3.5, roofH - 10 + Math.sin(a) * 3.5, k % 2 ? '#f06a7a' : '#8ad4f6'); }
   p.disc(W / 2, roofH - 10, 1.5, '#ffe680'); void r3;
   // columns, steps and a double door
   for (const cx of [door - 12, door + 22]) { p.rect(cx, roofH + 1, 6, H - roofH - 4, '#ece8f4'); p.vline(cx + 4, roofH + 1, H - roofH - 4, '#c4c0d0'); p.rect(cx - 1, roofH + 1, 8, 2, '#f8f6fc'); p.rect(cx - 1, H - 5, 8, 2, '#f8f6fc'); }
   p.rect(door - 2, H - 22, 20, 22, INK); p.rect(door - 1, H - 21, 18, 21, '#5a3a8a'); p.vline(door + 8, H - 21, 21, INK);
   p.rect(door + 1, H - 19, 5, 17, '#7a5aaa'); p.rect(door + 10, H - 19, 5, 17, '#7a5aaa'); p.set(door + 6, H - 10, '#ffd84a'); p.set(door + 10, H - 10, '#ffd84a');
   p.outline();
   break;
  }
  case 'bed':
   p.rect(1, 0, W - 2, 5, '#8a5634'); p.hline(1, 0, W - 2, '#b87a4a'); p.set(2, 1, '#b87a4a');
   p.rect(1, 4, W - 2, H - 5, '#7a4a2e');
   p.rect(2, 5, W - 4, 6, '#ffffff'); p.hline(2, 10, W - 4, '#d8d8e8'); p.set(3, 6, '#f0f0ff');
   p.rect(2, 11, W - 4, H - 13, '#4a8ad8'); p.hline(2, 11, W - 4, '#7ab4f0');
   for (let y = 14; y < H - 3; y += 4) for (let x = 3 + (y % 8 ? 0 : 2); x < W - 3; x += 4) p.set(x, y, '#ffe680');
   p.hline(2, H - 3, W - 4, '#2e62a8');
   p.outline(); break;
  case 'desk':
   p.rect(0, 5, W, 7, '#b87a4a'); p.hline(0, 5, W, '#e0a66a'); p.hline(0, 11, W, '#7a4a2e');
   p.rect(W - 10, 7, 8, 4, '#a06a3e'); p.set(W - 6, 9, '#ffd84a');
   p.rect(1, 12, 2, 4, '#7a4a2e'); p.rect(W - 3, 12, 2, 4, '#7a4a2e');
   p.rect(4, 0, 12, 7, '#2e2e40'); p.rect(5, 1, 10, 5, '#3a8a6a'); p.hline(6, 2, 5, '#c8ffe0'); p.hline(6, 4, 7, '#8ae0b0'); p.set(13, 2, '#ffe680');
   p.rect(9, 6, 2, 1, '#2e2e40'); p.rect(5, 8, 10, 2, '#d8d8e0'); for (let x = 6; x < 14; x += 2) p.set(x, 8, '#a8a8b8');
   p.outline(); break;
  case 'table':
   p.ellipse(W / 2, H / 2 - 1, W / 2 - 1, H / 2 - 3, '#a86a3a'); p.ellipse(W / 2, H / 2 - 2, W / 2 - 2, H / 2 - 5, '#d89a5e');
   p.ellipse(W / 2, H / 2 - 2, W / 2 - 6, H / 2 - 8, '#f4f0e6'); for (let x = 8; x < W - 8; x += 3) p.set(x, H / 2 + 2, '#e05a4a');
   p.rect(W / 2 - 2, H / 2 - 8, 4, 5, '#4a8ad8'); p.set(W / 2 - 1, H / 2 - 10, '#f06a7a'); p.set(W / 2 + 1, H / 2 - 11, '#ffd84a'); p.set(W / 2, H / 2 - 9, '#4aa860');
   p.rect(4, H - 6, 2, 5, '#7a4a2e'); p.rect(W - 6, H - 6, 2, 5, '#7a4a2e');
   p.outline(); break;
  case 'shelf':
   p.rect(0, 0, W, H, '#8a5634'); p.vline(0, 0, H, '#b87a4a'); p.hline(0, 0, W, '#b87a4a');
   for (let y = 3; y < H - 2; y += 7) { p.rect(1, y, W - 2, 6, '#5a3a1e'); p.hline(1, y + 6, W - 2, '#b87a4a');
    for (let x = 1; x < W - 1;) { const bw = 1 + Math.floor(noise(x, y, 8) * 2), bh = 4 + Math.floor(noise(x, y, 9) * 2), c = ['#d84a4a', '#4a8ad8', '#4aa860', '#e8b84a', '#8a5ac8', '#f0f0e0'][Math.floor(noise(x, y) * 6)];
     p.rect(x, y + 6 - bh, bw, bh, c); p.set(x, y + 6 - bh, lighten(c, .35)); x += bw + (noise(x, y, 4) > .8 ? 1 : 0); } }
   p.outline(); break;
  case 'plant':
   p.rect(4, 10, 8, 6, '#c0603a'); p.hline(3, 10, 10, '#e88a5a'); p.hline(4, 15, 8, '#8a3a22'); p.vline(11, 11, 4, '#a04a2a');
   p.disc(8, 6, 5, '#2b7038'); p.disc(6, 5, 3, '#3f9a4a'); p.disc(10.5, 6.5, 2.6, '#3f9a4a'); p.disc(8, 3, 2.4, '#4aa860');
   p.set(5, 4, '#8ae09a'); p.set(8, 2, '#8ae09a'); p.set(11, 5, '#8ae09a');
   p.outline(); break;
  case 'stairs': {
   // a staircase climbing into the wall: a dark landing at the top, treads that get lighter as they come
   // towards you, and a banister on each side
   const top = Math.max(8, H - 34);
   p.rect(0, 0, W, top, '#2a2236'); p.rect(2, 0, W - 4, top - 2, '#1c1a2a'); p.hline(2, top - 3, W - 4, '#3a3048');
   const steps = Math.floor((H - top) / 4);
   for (let i = 0; i < steps; i++) {
    const y = top + i * 4, k = i / Math.max(1, steps - 1);
    const tread = mix('#6a4428', '#d8a066', k), riser = mix('#4a2e1c', '#a8744a', k);
    p.rect(2, y, W - 4, 2, tread); p.rect(2, y + 2, W - 4, 2, riser); p.hline(2, y, W - 4, lighten(tread, .25));
   }
   for (const x of [0, W - 2]) { p.rect(x, top - 2, 2, H - top + 2, '#5a321e'); p.vline(x, top - 2, H - top + 2, '#8a5634'); }
   for (let y = top + 3; y < H - 1; y += 6) { p.set(1, y, '#e0aa6c'); p.set(W - 1, y, '#e0aa6c'); }
   p.outline(); break;
  }
  case 'crystal':
   // glowing blue crystals growing out of the cave floor
   for (const [x, w, h, c] of [[3, 3, 9, '#4ab0e8'], [7, 3, 12, '#7ad4ff'], [11, 3, 7, '#4ab0e8']] as const) {
    p.rect(x, 15 - h, w, h, c); p.vline(x, 15 - h + 1, h - 1, '#b4ecff'); p.set(x + 1, 14 - h, c); p.vline(x + w - 1, 15 - h + 1, h - 1, '#2a78b0');
   }
   p.hline(2, 15, 12, '#2a4a6a'); p.outline(); break;
  case 'stairsdown': {
   // a stairwell in the floor: a wooden rail round the edge, treads dropping into the dark
   p.rect(0, 0, W, H, '#5a321e');
   for (let i = 0; i < 4; i++) { const y = 2 + i * 3, k = 1 - i / 3; p.rect(2, y, W - 4, 2, mix('#2a1c14', '#c8925a', k)); p.hline(2, y + 2, W - 4, mix('#1c1410', '#7a4a2e', k)); }
   p.rect(2, 14, W - 4, H - 14, '#1c1a2a');
   p.hline(0, 0, W, '#8a5634'); p.vline(0, 0, H, '#8a5634'); p.vline(W - 1, 0, H, '#3a2214');
   p.set(0, 0, '#e0aa6c'); p.set(W - 1, 0, '#e0aa6c');
   p.outline(); break;
  }
  case 'tv':
   p.rect(2, H - 6, W - 4, 5, '#8a5634'); p.hline(2, H - 6, W - 4, '#b87a4a');
   p.rect(3, 2, W - 6, H - 9, '#2e2e40'); p.rect(5, 4, W - 10, H - 13, '#4a7ac8'); p.rect(5, 4, W - 10, 4, '#6a9ae0');
   p.hline(6, 5, 5, '#c8e0ff'); p.set(W - 8, H - 12, '#ffe680'); p.set(W - 6, 3, '#e05a4a');
   p.set(W / 2 - 3, 0, '#5a5a6a'); p.set(W / 2 - 2, 1, '#5a5a6a'); p.set(W / 2 + 3, 0, '#5a5a6a'); p.set(W / 2 + 2, 1, '#5a5a6a');
   p.outline(); break;
  case 'counter':
   p.rect(0, 2, W, H - 2, '#d8d4c6'); p.rect(0, 2, W, 4, '#f4f2ea'); p.hline(0, 2, W, '#ffffff'); p.hline(0, 6, W, '#a8a496');
   for (let x = 2; x < W - 2; x += 16) { p.rect(x + 2, 8, 12, 6, '#c8c4b6'); p.set(x + 12, 11, '#8a8678'); }
   p.outline(); break;
  case 'machine':
   p.rect(1, 0, W - 2, H, '#8a9aaa'); p.vline(1, 0, H, '#b4c2ce'); p.hline(1, 0, W - 2, '#b4c2ce');
   p.rect(3, 2, W - 6, 10, '#1e2a3a'); for (let x = 4; x < W - 4; x += 2) { const h = 2 + Math.floor(noise(x, 1) * 6); p.vline(x, 11 - h, h, x % 4 ? '#6ad0a0' : '#4ab0e0'); }
   p.rect(3, 15, 5, 4, '#e05a4a'); p.rect(10, 15, 5, 4, '#ffd84a'); p.rect(17, 15, 5, 4, '#4ad06a'); p.set(4, 16, '#ffb0a0'); p.set(11, 16, '#fff6c0');
   p.rect(3, 22, W - 6, 6, '#6a7a8a'); for (let x = 5; x < W - 5; x += 3) p.vline(x, 23, 4, '#4a5a6a');
   p.outline(); break;
  case 'pedestal': p.ellipse(W / 2, H - 5, 6, 3.5, '#8a9aaa'); p.ellipse(W / 2, H - 6, 6, 3, '#c4d0da'); p.ellipse(W / 2, H - 6.5, 4, 1.8, '#e8eef2'); p.outline(); break;
  case 'lamp': { const lit = !!pf.lit;
   if (lit) for (let y = 0; y < 14; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 4); if (d < 7.5 && d > 4.5) p.set(x, y, '#fff2a0', Math.round(110 * (1 - (d - 4.5) / 3))); }
   p.rect(7, 7, 2, H - 9, '#3a3550'); p.vline(7, 7, H - 9, '#5a5470'); p.rect(5, H - 3, 6, 3, '#3a3550'); p.hline(5, H - 3, 6, '#5a5470');
   p.rect(4, 1, 8, 7, '#2a2640'); p.rect(5, 2, 6, 5, lit ? '#ffe680' : '#7a788a'); p.rect(6, 3, 2, 2, lit ? '#ffffff' : '#9896a8'); p.vline(8, 2, 5, lit ? '#ffd040' : '#6a6878');
   p.hline(3, 0, 10, '#2a2640'); p.set(7, -1, '#2a2640'); p.hline(5, 8, 6, '#2a2640');
   p.outline(); break; }
  case 'sign':
   p.rect(7, 10, 2, 6, '#6a3e22'); p.hline(5, 15, 6, '#3a5a2a');
   p.rect(1, 2, 14, 9, '#c8925a'); p.hline(1, 2, 14, '#e8b47a'); p.hline(1, 10, 14, '#8a5634');
   p.hline(3, 5, 10, '#6a3e22'); p.hline(3, 7, 7, '#6a3e22'); p.set(2, 3, '#f4d0a0');
   p.outline(); break;
  case 'well':
   // a little roof on two posts over a ring of stones
   p.ellipse(W / 2, H - 9, W / 2 - 1, 8, '#8a867e'); p.ellipse(W / 2, H - 10, W / 2 - 3, 6, '#2e4a7a'); p.ellipse(W / 2, H - 11, W / 2 - 6, 3, '#4a78b0');
   for (let k = 0; k < 10; k++) { const a = Math.PI * (k / 9); p.set(W / 2 - Math.cos(a) * (W / 2 - 2), H - 9 + Math.sin(a) * 7, '#b8b4aa'); }
   p.rect(3, 4, 2, H - 12, '#7a4a2e'); p.rect(W - 5, 4, 2, H - 12, '#7a4a2e');
   for (let y = 0; y < 6; y++) p.hline(1 + Math.max(0, 5 - y) - 5 + 5, y, W - 2 - (Math.max(0, 5 - y) - 5 + 5) * 2, y < 3 ? '#c85a3a' : '#a8442a');
   p.hline(4, 6, W - 8, '#5a3a1e'); p.vline(W / 2, 6, 8, '#c8b48a'); p.rect(W / 2 - 2, 13, 4, 3, '#8a5634');
   p.outline(); break;
  case 'rug': { const c = pf.colour ?? '#c0484a';
   p.rect(1, 1, W - 2, H - 2, c); p.rect(3, 3, W - 6, H - 6, lighten(c, .35)); p.rect(5, 5, W - 10, H - 10, c);
   for (let x = 7; x < W - 7; x += 4) { p.set(x, H / 2, '#ffe680'); p.set(x + 1, H / 2 - 1, '#ffe680'); p.set(x + 1, H / 2 + 1, '#ffe680'); }
   for (let x = 1; x < W - 1; x += 2) { p.set(x, 0, lighten(c, .5)); p.set(x, H - 1, lighten(c, .5)); }
   break; }
  case 'window': windowAt(p, 3, 3, W - 6, H - 10, '#f0a0a8'); break;
  case 'crate':
   p.rect(1, 2, W - 2, H - 3, '#b07a46'); p.rect(2, 3, W - 4, H - 5, '#c8925a');
   p.hline(1, 2, W - 2, '#e0aa6c'); p.vline(1, 2, H - 3, '#7a4a2e'); p.vline(W - 2, 2, H - 3, '#7a4a2e');
   for (let k = 0; k < Math.min(W, H) - 6; k++) { p.set(3 + k, 4 + k, '#8a5634'); p.set(W - 4 - k, 4 + k, '#8a5634'); }
   p.outline(); break;
  case 'barrel':
   p.ellipse(W / 2, H / 2 + 1, W / 2 - 2, H / 2 - 1, '#9a5a32'); p.rect(3, 3, W - 6, H - 5, '#b87a4a');
   p.hline(3, 5, W - 6, '#5a5a6a'); p.hline(3, H - 5, W - 6, '#5a5a6a'); p.ellipse(W / 2, 3, W / 2 - 3, 2, '#c88a5a'); p.vline(5, 4, H - 8, '#d89a62');
   p.outline(); break;
  case 'stall': {
   const c = pf.colour ?? '#e05a4a';
   p.rect(2, 12, W - 4, H - 14, '#c88a52'); p.hline(2, 12, W - 4, '#e0aa6c');
   for (let x = 4; x < W - 4; x += 5) { p.disc(x + 2, 11, 2, ['#e8b84a', '#e05a4a', '#4aa860', '#8a5ac8'][(x / 5) % 4 | 0]); }
   p.rect(2, 12, 2, H - 12, '#7a4a2e'); p.rect(W - 4, 12, 2, H - 12, '#7a4a2e');
   for (let x = 0; x < W; x++) for (let y = 0; y < 9; y++) if (y < 7 || (x % 6 < 3)) p.set(x, y, Math.floor(x / 4) % 2 ? c : '#fff4e0');
   p.hline(0, 0, W, darken(c, .2));
   p.outline(); break; }
  case 'anvil':
   p.rect(3, 4, W - 6, 4, '#5a5a6a'); p.rect(1, 4, 4, 2, '#5a5a6a'); p.hline(3, 4, W - 6, '#8a8a9a'); p.rect(6, 8, 4, 4, '#4a4a5a'); p.rect(4, 12, 8, 3, '#3a3a4a');
   p.outline(); break;
  case 'forge':
   p.rect(2, 6, W - 4, H - 6, '#8a5a4a'); for (let y = 8; y < H; y += 4) { p.hline(2, y, W - 4, '#6a3e32'); for (let x = 2 + ((y / 4) % 2) * 3; x < W - 2; x += 6) p.vline(x, y + 1, 3, '#6a3e32'); }
   p.rect(W / 2 - 6, H - 12, 12, 9, '#2a1a1a'); p.rect(W / 2 - 5, H - 10, 10, 7, pf.lit === false ? '#5a3a2a' : '#ff8a2a'); p.rect(W / 2 - 3, H - 8, 6, 4, '#ffe080');
   p.rect(W / 2 - 3, 0, 6, 7, '#6a3e32'); p.hline(W / 2 - 4, 0, 8, '#4a2a22');
   p.outline(); break;
  case 'tower':
   p.rect(4, 10, W - 8, H - 10, '#c4c0d0'); for (let y = 14; y < H; y += 6) p.hline(4, y, W - 8, '#a49eb4'); p.vline(W - 6, 10, H - 10, '#a49eb4');
   for (let y = 0; y < 12; y++) { const w = Math.round((W - 4) * y / 11); p.hline(W / 2 - w / 2, y, w, y < 2 ? '#ffe680' : '#8a5ac8'); }
   p.rect(W / 2 - 3, 16, 6, 8, '#2e2a4a'); p.rect(W / 2 - 2, 17, 4, 6, '#ffe680'); p.rect(W / 2 - 3, H - 10, 6, 10, '#5a3a8a');
   p.outline(); break;
  case 'bell':
   p.rect(2, 2, 2, H - 3, '#7a4a2e'); p.rect(W - 4, 2, 2, H - 3, '#7a4a2e'); p.rect(1, 1, W - 2, 3, '#9a5a32');
   p.ellipse(W / 2, 13, 6, 6, '#e8b830'); p.rect(W / 2 - 6, 13, 12, 5, '#e8b830'); p.hline(W / 2 - 7, 18, 14, '#c8901a'); p.disc(W / 2 - 2, 10, 1.5, '#fff0a0'); p.rect(W / 2 - 1, 18, 2, 2, '#8a6a10'); p.vline(W / 2, 4, 3, '#5a3a1e');
   p.outline(); break;
  case 'arch':
   for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = (x - W / 2 + .5) / (W / 2 - 1), dy = (y - H * .45) / (H * .45); const outer = dx * dx + Math.min(0, dy) ** 2 <= 1, inner = (x - W / 2 + .5) ** 2 / ((W / 2 - 7) ** 2) + Math.min(0, (y - H * .5) / (H * .35)) ** 2 <= 1 && y > 6; if (outer && !inner) p.set(x, y, ((x >> 2) + (y >> 2)) % 2 ? '#b4aebc' : '#c8c2d0'); }
   p.rect(W / 2 - 3, 1, 6, 6, '#8ad4f6'); p.rect(W / 2 - 2, 2, 4, 4, '#c8ecff');
   p.outline(); break;
  case 'statue':
   p.rect(3, H - 8, W - 6, 8, '#a8a4b4'); p.hline(2, H - 8, W - 4, '#c8c4d4');
   p.ellipse(W / 2, H - 16, 4, 7, '#b4b0c0'); p.disc(W / 2, H - 25, 3.5, '#c4c0d0'); p.rect(W / 2 - 6, H - 20, 3, 6, '#b4b0c0'); p.set(W / 2 - 1, H - 26, '#8a8698'); p.set(W / 2 + 1, H - 26, '#8a8698');
   p.outline(); break;
  case 'ruin':
   p.rect(4, 6, W - 8, H - 8, '#b4aebc'); for (let y = 8; y < H; y += 5) p.hline(4, y, W - 8, '#9a94a4'); p.rect(2, H - 3, W - 4, 3, '#9a94a4');
   p.set(4, 6, '#000000'); p.rect(4, 4, 4, 2, '#b4aebc'); p.rect(9, 5, 3, 1, '#b4aebc'); p.rect(5, 12, 2, 2, '#4aa860');
   for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.get(x, y) && p.data[(y * p.w + x) * 4] === 0) p.set(x, y, '#b4aebc');
   p.outline(); break;
  case 'wheel': {
   const cx = W / 2, cy = H / 2 - 2, r = Math.min(W, H) / 2 - 3;
   for (let a = 0; a < 360; a += 2) { const t = a * Math.PI / 180; for (let k = 0; k < 3; k++) p.set(cx + Math.cos(t) * (r - k), cy + Math.sin(t) * (r - k), k === 0 ? '#5a3a1e' : '#9a6a3e'); }
   for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4; for (let d = 0; d < r - 2; d++) p.set(cx + Math.cos(t) * d, cy + Math.sin(t) * d, '#7a4a2e'); }
   p.disc(cx, cy, 3, '#4aa860'); p.disc(cx, cy, 1.5, '#8ae09a');
   for (let k = 0; k < 6; k++) { const t = k * Math.PI / 3 + .3; p.disc(cx + Math.cos(t) * r, cy + Math.sin(t) * r, 2.2, '#3f9a4a'); }
   p.rect(cx - 2, cy + r, 4, H - cy - r, '#5a3a1e');
   p.outline(); break; }
  case 'log':
   p.rect(1, H / 2 - 3, W - 4, 7, '#8a5634'); p.hline(1, H / 2 - 3, W - 4, '#b87a4a'); for (let x = 4; x < W - 6; x += 5) p.set(x, H / 2, '#6a3e22');
   p.ellipse(W - 3, H / 2, 3, 3.5, '#d8a466'); p.disc(W - 3, H / 2, 1.5, '#b87a4a'); p.set(6, H / 2 - 4, '#4aa860'); p.set(7, H / 2 - 5, '#6ad07a');
   p.outline(); break;
  case 'books':
   for (let k = 0; k < 5; k++) { const c = ['#d84a4a', '#4a8ad8', '#4aa860', '#e8b84a', '#8a5ac8'][k]; p.rect(2 + (k % 2), H - 3 - k * 3, W - 5, 3, c); p.hline(2 + (k % 2), H - 3 - k * 3, W - 5, lighten(c, .35)); p.vline(W - 4 + (k % 2), H - 3 - k * 3, 3, '#f0f0e0'); }
   p.outline(); break;
  case 'tent': {
   const c = pf.colour ?? '#4a8ad8';
   for (let y = 0; y < H - 2; y++) { const w = Math.round(2 + (W - 4) * y / (H - 3)); p.hline(W / 2 - w / 2, y + 1, w, y % 4 === 3 ? darken(c, .2) : hex(c)); }
   for (let y = H / 2; y < H - 1; y++) { const w = Math.round(6 * (y - H / 2) / (H / 2)); p.hline(W / 2 - w / 2, y, w, '#2a2440'); }
   p.vline(W / 2, 0, 2, '#7a4a2e');
   p.outline(); break; }
  case 'fountain':
   p.ellipse(W / 2, H - 9, W / 2 - 1, 8, '#a8a4b4'); p.ellipse(W / 2, H - 10, W / 2 - 3, 6, '#4c9ee6'); p.ellipse(W / 2, H - 11, W / 2 - 6, 3, '#8ccaf6');
   p.rect(W / 2 - 2, 4, 4, H - 14, '#c4c0d0'); p.disc(W / 2, 5, 4, '#8ccaf6'); p.disc(W / 2, 4, 2, '#e6f6ff');
   for (const dx of [-5, 5]) { p.set(W / 2 + dx, 8, '#8ccaf6'); p.set(W / 2 + dx * 1.2, 11, '#8ccaf6'); }
   p.outline(); break;
  case 'mushroom':
   p.rect(6, 9, 4, 6, '#f4ead0'); p.ellipse(8, 8, 7, 4.5, '#d84a4a'); p.disc(5, 7, 1.2, '#ffffff'); p.disc(10, 6, 1.4, '#ffffff'); p.set(8, 9, '#ffffff');
   p.outline(); break;
  case 'rocks':
   p.ellipse(6, 11, 5, 4, '#8a8698'); p.ellipse(5.5, 10, 4, 3, '#a8a4b4'); p.set(4, 9, '#c8c4d4'); p.ellipse(11.5, 12.5, 3.5, 2.6, '#8a8698'); p.ellipse(11, 12, 2.5, 1.8, '#a8a4b4');
   p.outline(); break;
  case 'boat':
   p.ellipse(W / 2, H / 2 + 1, W / 2 - 1, H / 2 - 3, '#6a3e22'); p.ellipse(W / 2, H / 2, W / 2 - 3, H / 2 - 5, '#c88a52');
   for (let y = 6; y < H - 6; y += 3) p.hline(5, y, W - 10, '#a86a3a');
   p.rect(W / 2 - 4, H / 2 - 1, 8, 2, '#8a5634'); p.vline(W - 7, 3, H - 8, '#e0aa6c'); p.rect(W - 8, H - 7, 3, 3, '#e0aa6c');
   p.outline(); break;
 }
 return p;
}

// ---------- people
const SKIN: Record<string, string> = {sand: '#f4d2b0', peach: '#f3b994', honey: '#d99a64', bronze: '#b0703e', umber: '#7a4a2e'};
const HAIR: Record<string, string> = {black: '#2e2a3a', brown: '#7a4a2e', auburn: '#b0462a', blond: '#f0c860', grey: '#b8bcc8', teal: '#2fa89a'};
const CLOTH: Record<string, string> = {plum: '#8a4ab0', moss: '#4a9a5a', slate: '#4a6a9a', clay: '#c0603a', amber: '#e0a020', crew: '#4a4858'};
const HAT: Record<string, string> = {cap: '#d84a4a', beanie: '#3a8ad0', goggles: '#7a5a3a', wizard: '#5a3a9a', headphones: '#3a3a50', crown: '#e8b830', leafcrown: '#4aa860', hood: '#6a687a'};

function slots(l: Look): Record<string, RGB> {
 const c = hex(CLOTH[l.outfit] ?? CLOTH.plum), h = hex(HAIR[l.hair_colour] ?? HAIR.brown), s = hex(SKIN[l.skin] ?? SKIN.peach), k = hex(HAT[l.hat] ?? '#d84a4a');
 const pants: RGB = l.outfit === 'slate' ? [46, 46, 64] : [58, 58, 88];
 return {o: [24, 22, 38], h, H: shade(h, .72), s, S: shade(s, .84), e: [30, 26, 44], w: [255, 255, 255], c, C: shade(c, .72), p: pants, P: shade(pants, .75), b: [90, 58, 40], k, K: shade(k, .72)};
}
const HAT_SHAPE: Record<string, string> = {cap: 'cap', beanie: 'beanie', wizard: 'wizard', goggles: 'goggles', headphones: 'beanie', crown: 'cap', leafcrown: 'cap', hood: 'beanie'};

/** One person's walking frames: [facing][frame] canvases, 16 x 20, right facing mirrored from left. */
export function personFrames(l: Look): Record<Facing, HTMLCanvasElement[]> {
 const pal = slots(l), out = {} as Record<Facing, HTMLCanvasElement[]>;
 for (const d of ['down', 'up', 'left'] as const) {
  out[d] = FRAMES[d].map(grid => {
   const rows = grid.map(r => r.split(''));
   // hair styles: a bun on top, long hair down the sides
   if (l.hair === 'bun' && !HAT_SHAPE[l.hat]) { rows[0] = '......oooo......'.split(''); rows[1] = '.....oohhoo.....'.split(''); }
   if (l.hair === 'long') for (let y = 10; y < 15; y++) { if (d === 'up') { for (let x = 2; x < 14; x++) if (rows[y][x] !== '.' && rows[y][x] !== 'o') rows[y][x] = y > 12 ? 'H' : 'h'; } else if (d === 'down') { rows[y][1] = 'h'; rows[y][0] = 'o'; rows[y][14] = 'h'; rows[y][15] = 'o'; } else { rows[y][10] = 'h'; rows[y][11] = 'h'; rows[y][12] = 'o'; } }
   const hat = HATS[HAT_SHAPE[l.hat]]?.[d];
   if (hat) hat.forEach((r, y) => r.split('').forEach((c, x) => { if (c !== '.') rows[y][x] = c; }));
   const p = new Px(16, 20);
   rows.forEach((r, y) => r.forEach((c, x) => { if (c !== '.' && pal[c]) p.set(x, y, pal[c]); }));
   // the Quiet Crew's uniform: a grey hoodie with a white "shh" finger on the chest
   if (l.outfit === 'crew' && d === 'down') { p.set(7, 14, [240, 240, 240]); p.set(7, 15, [240, 240, 240]); p.set(8, 15, [240, 240, 240]); }
   return p.canvas();
  });
 }
 out.right = out.left.map(cv => { const m = document.createElement('canvas'); m.width = 16; m.height = 20; const g = m.getContext('2d')!; g.translate(16, 0); g.scale(-1, 1); g.drawImage(cv, 0, 0); return m; });
 return out;
}
