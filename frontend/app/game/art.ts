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

// ---------- ground tiles. Each paints one 16 x 16 tile at map position (mx, my), so textures vary across the map.
type Painter = (p: Px, mx: number, my: number, b: (typeof BIOMES)[Biome], frame: number) => void;
const grass: Painter = (p, mx, my, b) => {
 p.rect(0, 0, 16, 16, b.grass);
 for (let k = 0; k < 5; k++) { const x = Math.floor(noise(mx, my, k) * 14) + 1, y = Math.floor(noise(mx, my, k + 9) * 13) + 2; p.set(x, y, b.grass2); p.set(x + 1, y - 1, b.grass2); p.set(x + 2, y, b.grass2); }
};
export const TILES: Record<string, {paint: Painter; solid?: boolean; tall?: boolean; water?: boolean}> = {
 '.': {paint: grass},
 ',': {paint: (p, mx, my, b, f) => { grass(p, mx, my, b, f);
  const cols = ['#f06a7a', '#ffffff', '#ffd84a', '#8ab8ff'];
  for (let k = 0; k < 3; k++) { const x = 2 + Math.floor(noise(mx, my, k + 3) * 11), y = 2 + Math.floor(noise(mx, my, k + 5) * 11), c = cols[Math.floor(noise(mx, my, k + 7) * 4)];
   p.set(x, y - 1, c); p.set(x - 1, y, c); p.set(x + 1, y, c); p.set(x, y + 1, c); p.set(x, y, '#ffe680'); } }},
 '"': {tall: true, paint: (p, mx, my, b, f) => {
  p.rect(0, 0, 16, 16, b.tall);
  const dark = shade(hex(b.tall), 0.72), light = shade(hex(b.tall), 1.25).map(v => Math.min(255, v)) as RGB;
  for (const [ox, oy] of [[0, 2], [8, 2], [4, 9], [12, 9], [0, 15], [8, 15]] as [number, number][]) {
   const s = f && (ox + oy) % 2 ? 1 : 0;
   for (let i = 0; i < 4; i++) { p.set(ox + i + s, oy - i + 2, dark); p.set(ox + 7 - i + s, oy - i + 2, dark); }
   p.set(ox + 3 + s, oy - 1, light); p.set(ox + 4 + s, oy - 1, light);
  } }},
 ':': {paint: (p, mx, my, b) => {
  p.rect(0, 0, 16, 16, b.path);
  for (let k = 0; k < 6; k++) p.set(Math.floor(noise(mx, my, k + 20) * 16), Math.floor(noise(mx, my, k + 30) * 16), b.path2);
 }},
 '~': {water: true, solid: true, paint: (p, mx, my, b, f) => {
  p.rect(0, 0, 16, 16, '#4c9ee6');
  for (let k = 0; k < 3; k++) { const x = (Math.floor(noise(mx, my, k + 40) * 12) + f * 2) % 14, y = 2 + k * 5; p.hline(x, y, 3, '#8ccaf6'); p.set(x + 3, y + 1, '#8ccaf6'); }
  if (noise(mx, my, 50) > .7) p.set(Math.floor(noise(mx, my, 51) * 16), Math.floor(noise(mx, my, 52) * 16), '#e6f6ff');
 }},
 'T': {solid: true, paint: (p, mx, my, b, f) => {
  grass(p, mx, my, b, f);
  const t = new Px(16, 16);
  t.rect(6, 11, 4, 4, '#7a4a2e'); t.vline(6, 11, 4, '#5a321e');
  t.ellipse(8, 7, 7, 6.5, b.leaf2); t.ellipse(7.5, 6.5, 6, 5.4, b.leaf);
  const hi = shade(hex(b.leaf), 1.3).map(v => Math.min(255, v)) as RGB;
  t.ellipse(5.5, 4.5, 2.5, 1.8, hi); t.set(10, 9, b.leaf2); t.set(4, 9, b.leaf2); t.set(11, 5, b.leaf2);
  t.outline('#1c2a1e');
  blit(p, t, 0, 0);
 }},
 'f': {solid: true, paint: (p, mx, my, b, f) => {
  grass(p, mx, my, b, f);
  p.rect(0, 6, 16, 2, '#c8925a'); p.rect(0, 10, 16, 2, '#c8925a'); p.hline(0, 8, 16, '#7a4a2e'); p.hline(0, 12, 16, '#7a4a2e');
  p.rect(2, 4, 3, 10, '#e0aa6c'); p.vline(4, 4, 10, '#7a4a2e'); p.hline(2, 3, 3, '#7a4a2e');
  p.rect(11, 4, 3, 10, '#e0aa6c'); p.vline(13, 4, 10, '#7a4a2e'); p.hline(11, 3, 3, '#7a4a2e');
 }},
 '#': {solid: true, paint: (p) => { p.rect(0, 0, 16, 16, '#3a3550'); }},           // nothing: the void around rooms
 // inside
 '=': {paint: (p, mx, my) => {
  p.rect(0, 0, 16, 16, '#d8a86c');
  for (let y = 0; y < 16; y += 4) { p.hline(0, y, 16, '#b8884e'); const j = Math.floor(noise(mx, my + y, 1) * 14); p.vline(j, y + 1, 3, '#c4945a'); }
 }},
 '+': {paint: (p, mx, my) => {
  p.rect(0, 0, 16, 16, '#eceae0');
  p.hline(0, 0, 16, '#cfcabb'); p.vline(0, 0, 16, '#cfcabb'); p.set(8, 8, '#d8d4c6');
 }},
 'W': {solid: true, paint: (p, mx) => {         // a wall seen from the room: wallpaper above a skirting board
  p.rect(0, 0, 16, 16, '#f2e6c8'); for (let x = (mx % 2) * 4; x < 16; x += 8) p.vline(x, 0, 12, '#e4d4ac');
  p.rect(0, 12, 16, 4, '#a8744a'); p.hline(0, 12, 16, '#7a4a2e'); p.hline(0, 15, 16, '#7a4a2e');
 }},
 'V': {solid: true, paint: (p, mx) => {         // lab wall: cool panels
  p.rect(0, 0, 16, 16, '#d6e2ea'); p.vline((mx % 2) * 8, 0, 12, '#bccad6');
  p.rect(0, 12, 16, 4, '#6a8aa6'); p.hline(0, 12, 16, '#3e5a74'); p.hline(0, 15, 16, '#3e5a74');
 }},
 'M': {paint: (p) => {                          // door mat: step on it to go out
  p.rect(0, 0, 16, 16, '#d8a86c'); p.rect(2, 4, 12, 9, '#c0484a'); p.rect(3, 5, 10, 7, '#d86a5a'); p.hline(4, 8, 8, '#f0a080');
 }},
};
function blit(dst: Px, src: Px, ox: number, oy: number) {
 for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const i = (y * src.w + x) * 4; if (src.data[i + 3]) dst.set(ox + x, oy + y, [src.data[i], src.data[i + 1], src.data[i + 2]]); }
}

// ---------- prefabs: buildings and furniture, painted at any size and placed by their top-left tile.
export type PrefabKind = 'house' | 'lab' | 'hall' | 'bed' | 'desk' | 'table' | 'shelf' | 'plant' | 'stairs' | 'tv' | 'counter' | 'machine' | 'pedestal' | 'lamp' | 'sign' | 'well' | 'rug' | 'window' | 'boat';
export type Prefab = {kind: PrefabKind; x: number; y: number; w: number; h: number; solid: [number, number][]; lit?: boolean; colour?: string; lesson?: string};
const ROOFS: Record<string, [string, string, string]> = {red: ['#e05a4a', '#b83a34', '#f08a6a'], blue: ['#4a8ad8', '#2e62a8', '#7ab4f0'], green: ['#4aa860', '#2e7a44', '#7ad08a'], purple: ['#8a5ac8', '#62389a', '#b48ae8'], orange: ['#e88a3a', '#b8622a', '#f4b46a']};

/** Paints a prefab into a buffer of its own size, w x h tiles. */
export function paintPrefab(pf: Prefab): Px {
 const W = pf.w * TILE, H = pf.h * TILE, p = new Px(W, H);
 switch (pf.kind) {
  case 'house': case 'lab': case 'hall': {
   const [r1, r2, r3] = ROOFS[pf.colour ?? (pf.kind === 'lab' ? 'blue' : pf.kind === 'hall' ? 'purple' : 'red')];
   const roofH = Math.floor(H * 0.5), wallY = roofH, wall = pf.kind === 'lab' ? '#e8eef2' : '#f4e8cc', wall2 = pf.kind === 'lab' ? '#c4d0da' : '#dcc8a0';
   // roof: slanted rows with shingles
   for (let y = 0; y < roofH; y++) { const inset = Math.max(0, 3 - y); p.hline(inset, y, W - inset * 2, y % 4 === 3 ? r2 : r1); }
   for (let y = 3; y < roofH; y += 4) for (let x = (y % 8 === 3 ? 0 : 4); x < W; x += 8) p.vline(x, y - 3, 3, r2);
   p.hline(3, 0, W - 6, r3); p.hline(2, 1, W - 4, r3);
   p.rect(0, roofH - 2, W, 2, r2);
   // walls
   p.rect(1, wallY, W - 2, H - wallY, wall); p.rect(1, H - 3, W - 2, 3, wall2);
   // windows either side of the door
   const doorX = Math.floor(pf.w / 2) * TILE;
   for (const wx of [8, W - 20]) { if (Math.abs(wx - doorX) < 14) continue; p.rect(wx, wallY + 5, 12, 9, '#3a5a8a'); p.rect(wx + 1, wallY + 6, 10, 7, '#8ac8f0'); p.rect(wx + 2, wallY + 7, 3, 2, '#e6f6ff'); p.vline(wx + 6, wallY + 6, 7, '#3a5a8a'); }
   // the door
   p.rect(doorX + 3, H - 14, 10, 14, '#6a3e22'); p.rect(doorX + 4, H - 13, 8, 13, '#9a5a32'); p.set(doorX + 10, H - 7, '#ffd84a');
   if (pf.kind === 'lab') { p.rect(doorX - 10, wallY + 2, W - doorX + 4, 3, '#4a8ad8'); }
   if (pf.kind === 'hall') { p.disc(W / 2, roofH - 6, 4, '#ffd84a'); p.disc(W / 2, roofH - 6, 2, '#fff6c0'); }
   p.outline();
   break;
  }
  case 'bed': p.rect(1, 1, W - 2, H - 2, '#7a4a2e'); p.rect(2, 2, W - 4, 6, '#ffffff'); p.rect(2, 8, W - 4, H - 10, '#4a8ad8'); p.hline(2, 8, W - 4, '#2e62a8'); p.rect(3, 10, W - 6, 2, '#7ab4f0'); p.outline(); break;
  case 'desk': p.rect(0, 4, W, 8, '#b87a4a'); p.hline(0, 4, W, '#d89a62'); p.rect(1, 12, 2, 4, '#7a4a2e'); p.rect(W - 3, 12, 2, 4, '#7a4a2e');
   p.rect(4, 0, 10, 7, '#3a3a50'); p.rect(5, 1, 8, 5, '#6ad0a0'); p.hline(6, 2, 4, '#c8ffe0'); p.hline(6, 4, 5, '#c8ffe0'); p.outline(); break;
  case 'table': p.ellipse(W / 2, H / 2 - 1, W / 2 - 1, H / 2 - 3, '#c88a52'); p.ellipse(W / 2, H / 2 - 2, W / 2 - 2, H / 2 - 5, '#e0a66a'); p.rect(W / 2 - 1, H - 6, 2, 5, '#7a4a2e'); p.outline(); break;
  case 'shelf': p.rect(0, 0, W, H, '#8a5a32'); for (let y = 3; y < H; y += 6) { p.hline(1, y + 4, W - 2, '#5a3a1e'); for (let x = 1; x < W - 2; x += 3) p.rect(x, y, 2, 4, ['#d84a4a', '#4a8ad8', '#4aa860', '#e8b84a'][Math.floor(noise(x, y) * 4)]); } p.outline(); break;
  case 'plant': p.rect(4, 10, 8, 6, '#c0603a'); p.hline(4, 10, 8, '#8a3a22'); p.disc(8, 6, 5, '#3f9a4a'); p.disc(6, 5, 2, '#6ad07a'); p.disc(11, 7, 2, '#2b7038'); p.outline(); break;
  case 'stairs': for (let i = 0; i < 4; i++) { p.rect(0, i * 4, W, 4, i % 2 ? '#a8744a' : '#c8925a'); p.hline(0, i * 4 + 3, W, '#7a4a2e'); } p.outline(); break;
  case 'tv': p.rect(1, 2, W - 2, H - 4, '#2e2e40'); p.rect(3, 4, W - 6, H - 9, '#5a8ac8'); p.hline(4, 5, 4, '#c8e0ff'); p.rect(W / 2 - 2, H - 2, 4, 2, '#2e2e40'); p.outline(); break;
  case 'counter': p.rect(0, 2, W, H - 2, '#d8d4c6'); p.rect(0, 2, W, 3, '#f4f2ea'); p.hline(0, 5, W, '#a8a496'); for (let x = 4; x < W; x += 16) { p.disc(x + 4, 3.5, 2, '#6a6a7a'); } p.outline(); break;
  case 'machine': p.rect(1, 0, W - 2, H, '#8a9aaa'); p.rect(3, 2, W - 6, 8, '#2e3a4a'); for (let x = 4; x < W - 4; x += 3) p.vline(x, 4 + (x % 4), 4, '#6ad0a0'); p.rect(3, 12, 4, 3, '#e05a4a'); p.rect(9, 12, 4, 3, '#ffd84a'); p.outline(); break;
  case 'pedestal': p.ellipse(W / 2, H - 5, 6, 3.5, '#8a9aaa'); p.ellipse(W / 2, H - 6, 6, 3, '#c4d0da'); p.ellipse(W / 2, H - 6.5, 4, 1.8, '#e8eef2'); p.outline(); break;
  case 'lamp': { const lit = !!pf.lit;
   p.rect(7, 6, 2, H - 7, '#3a3550'); p.rect(5, H - 2, 6, 2, '#3a3550');
   p.rect(4, 0, 8, 7, '#3a3550'); p.rect(5, 1, 6, 5, lit ? '#ffe680' : '#8a8a9a'); if (lit) { p.rect(6, 2, 2, 2, '#ffffff'); }
   p.outline(); break; }
  case 'sign': p.rect(2, 2, 12, 8, '#c8925a'); p.hline(2, 2, 12, '#e0aa6c'); p.hline(4, 5, 8, '#7a4a2e'); p.hline(4, 7, 6, '#7a4a2e'); p.rect(7, 10, 2, 5, '#7a4a2e'); p.outline(); break;
  case 'well': p.ellipse(W / 2, H / 2 + 2, W / 2 - 1, H / 2 - 3, '#8a8a9a'); p.ellipse(W / 2, H / 2 + 1, W / 2 - 4, H / 2 - 6, '#2e4a7a'); p.rect(2, 0, 2, 9, '#7a4a2e'); p.rect(W - 4, 0, 2, 9, '#7a4a2e'); p.hline(1, 0, W - 2, '#b8622a'); p.outline(); break;
  case 'rug': p.rect(1, 1, W - 2, H - 2, pf.colour ?? '#c0484a'); p.rect(3, 3, W - 6, H - 6, '#e88a6a'); p.rect(5, 5, W - 10, H - 10, pf.colour ?? '#c0484a'); break;
  case 'window': p.rect(2, 2, W - 4, H - 6, '#6a4a2e'); p.rect(3, 3, W - 6, H - 8, '#9ad4f6'); p.rect(4, 4, 3, 2, '#ffffff'); p.vline(W / 2, 3, H - 8, '#6a4a2e'); break;
  case 'boat': p.ellipse(W / 2, H / 2, W / 2 - 1, H / 2 - 3, '#9a5a32'); p.ellipse(W / 2, H / 2 - 1, W / 2 - 3, H / 2 - 5, '#c88a52'); p.vline(W / 2, 1, H / 2, '#5a3a1e'); p.outline(); break;
 }
 return p;
}

// ---------- people
const SKIN: Record<string, string> = {sand: '#f4d2b0', peach: '#f3b994', honey: '#d99a64', bronze: '#b0703e', umber: '#7a4a2e'};
const HAIR: Record<string, string> = {black: '#2e2a3a', brown: '#7a4a2e', auburn: '#b0462a', blond: '#f0c860', grey: '#b8bcc8', teal: '#2fa89a'};
const CLOTH: Record<string, string> = {plum: '#8a4ab0', moss: '#4a9a5a', slate: '#4a6a9a', clay: '#c0603a', amber: '#e0a020'};
const HAT: Record<string, string> = {cap: '#d84a4a', beanie: '#3a8ad0', goggles: '#7a5a3a', wizard: '#5a3a9a', headphones: '#3a3a50', crown: '#e8b830', leafcrown: '#4aa860'};

function slots(l: Look): Record<string, RGB> {
 const c = hex(CLOTH[l.outfit] ?? CLOTH.plum), h = hex(HAIR[l.hair_colour] ?? HAIR.brown), s = hex(SKIN[l.skin] ?? SKIN.peach), k = hex(HAT[l.hat] ?? '#d84a4a');
 const pants: RGB = l.outfit === 'slate' ? [46, 46, 64] : [58, 58, 88];
 return {o: [24, 22, 38], h, H: shade(h, .72), s, S: shade(s, .84), e: [30, 26, 44], w: [255, 255, 255], c, C: shade(c, .72), p: pants, P: shade(pants, .75), b: [90, 58, 40], k, K: shade(k, .72)};
}
const HAT_SHAPE: Record<string, string> = {cap: 'cap', beanie: 'beanie', wizard: 'wizard', goggles: 'goggles', headphones: 'beanie', crown: 'cap', leafcrown: 'cap'};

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
   return p.canvas();
  });
 }
 out.right = out.left.map(cv => { const m = document.createElement('canvas'); m.width = 16; m.height = 20; const g = m.getContext('2d')!; g.translate(16, 0); g.scale(-1, 1); g.drawImage(cv, 0, 0); return m; });
 return out;
}
