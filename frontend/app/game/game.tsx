'use client';
// The game (/play): a top-down 2D world you walk tile by tile, Pokémon style. You wake up in your room,
// go downstairs, get your first companion at Moss's lab, and set off. Lessons, battles and the boss all
// happen inside the game; the story (game/story.ts) decides what happens when you talk, step or look.
//
// Drawing: a <canvas> at the Game Boy Advance's 240 x 160, scaled up by whole numbers with CSS so the
// pixels stay square. The page allows no inline styles, so nothing here uses a style attribute; sizes are
// classes, and the canvas draws everything inside itself.
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import AvatarPicture, {type Avatar} from '../avatar';
import Adventure from '../adventure';
import BossFight from '../boss-fight';
import {useAccount, useCatalog, type Unit} from '../catalog-data';
import {COMPANIONS, STARTERS, teamFor, spriteOf, stageOf, formName, bondLevel, type CompanionId} from '../battle-rules';

/** The small overworld sprite of a companion (about 24 pixels, made by art/overworld/minis.mjs). */
const petOf = (id: CompanionId, level = 0) => { const st = stageOf(id, level); return st === 1 ? `/game/pets/${id}.png` : `/game/pets/${id}-${st}.png`; };
import {giftsIn, readJournal, recordMastery, type NpcId} from '../sidequests';
import {CREATURE_NAMES} from '../creatures';
import RegionPeople from '../npc-talk';
import {playMusic, setSoundOn, sfx, soundOn, stopMusic} from '../sound';
import {BIOMES, Px, TILE, TILES, paintPrefab, personFrames, type Facing, type Look} from './art';
const toLook = (a: Avatar): Look => ({skin: a.skin, hair: a.hair, hair_colour: a.hair_colour, outfit: a.outfit, hat: a.hat ?? 'none', eyes: a.eyes ?? 'brown'});
import Prologue from './prologue';
import {LOST, placeOf, setUnits, TOWN_NAMES, type Person, type Place} from './maps';
import GameBattle, {type Foe, type LocalCard, type Outcome, type Teach} from './battle';
import {STORY, type Ctx} from './story';
import {loadLesson, type GameLesson} from './lesson-data';
import Workbench, {type BenchEnd, type BenchMode} from './workbench';

const VW = 15, VH = 10;                 // the view, in tiles
const STEP_MS = 190, RUN_MS = 110;      // how long one step takes, walking and running (hold B / Shift)
const SAVE_KEY = 'game.v1';
const DIRS: Record<Facing, [number, number]> = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]};
const KEYS: Record<string, Facing> = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right'};

type Save = {place: string; x: number; y: number; dir: Facing; flags: string[]; starter: CompanionId | null};
const NEW_GAME: Save = {place: 'bedroom', x: 3, y: 3, dir: 'down', flags: [], starter: null};
function load(): Save { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null'); if (s && typeof s.place === 'string' && (placeOf(s.place) || /^town:\d+$/.test(s.place))) return {...NEW_GAME, ...s}; } catch { /* fresh */ } return {...NEW_GAME}; }
function store(s: Save) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* private mode */ } }

type Actor = {id: string; x: number; y: number; dir: Facing; from?: {x: number; y: number}; t: number; ms: number; look: Look; name: string; wander?: boolean; nextWander: number};
type Overlay = {kind: 'quests'; unit: string; npc: NpcId; done: () => void} | {kind: 'battle'; foe: Foe; cards?: LocalCard[]; teach?: Record<string, Teach>; canRun: boolean; done: (o: Outcome) => void} | {kind: 'lesson'; id: string; done: () => void} | {kind: 'bench'; lesson: GameLesson; mode: BenchMode; lampNo: number; lamps: number; guide: string; done: (e: BenchEnd) => void} | {kind: 'boss'; id: string; done: () => void} | null;
type Talk = {who: string | null; text: string; options?: string[]; done: (i: number) => void} | null;

/** Pre-renders a place's ground and furniture: two frames (for water and swaying grass). */
function renderPlace(p: Place, lit: (prefabIndex: number) => boolean): HTMLCanvasElement[] {
 const b = BIOMES[p.biome];
 return [0, 1].map(frame => {
  const px = new Px(p.w * TILE, p.h * TILE);
  const tile = new Px(TILE, TILE);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
   tile.data.fill(0);
   (TILES[p.rows[y][x]] ?? TILES['.']).paint(tile, x, y, b, frame, (dx, dy) => p.rows[y + dy]?.[x + dx] ?? (p.indoor ? '#' : 'T'));
   for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) { const k = (j * TILE + i) * 4; if (tile.data[k + 3]) px.set(x * TILE + i, y * TILE + j, [tile.data[k], tile.data[k + 1], tile.data[k + 2]]); }
  }
  p.prefabs.forEach((pf, n) => {
   const art = paintPrefab({...pf, lit: lit(n)});
   px.over(art, pf.x * TILE, pf.y * TILE);
  });
  return px.canvas();
 });
}

export default function Game() {
 const {user, awards, loading} = useAccount();
 const {catalog} = useCatalog();
 const student = user?.role === 'student';
 const [save, setSave] = useState<Save | null>(null);
 const [done, setDone] = useState<string[]>([]);
 const [look, setLook] = useState<Avatar>({skin: 'peach', hair: 'short', hair_colour: 'brown', outfit: 'plum', item: 'none', outfit_style: 'tunic', hat: 'none', eyes: 'brown'});
 const [talk, setTalk] = useState<Talk>(null), [overlay, setOverlay] = useState<Overlay>(null), [menu, setMenu] = useState<'main' | 'team' | 'map' | 'guide' | 'bag' | null>(null);
 const [fade, setFade] = useState(false), [placeName, setPlaceName] = useState(''), [sound, setSound] = useState(false), [busy, setBusy] = useState(false);
 const [bonds, setBonds] = useState<Partial<Record<CompanionId, number>>>({}), [tamed, setTamed] = useState<string[]>([]);
 const canvas = useRef<HTMLCanvasElement>(null), wrap = useRef<HTMLDivElement>(null);
 const state = useRef<{save: Save; me: Actor; pal: {x: number; y: number; from?: {x: number; y: number}; t: number; ms: number}; people: Actor[]; bg: HTMLCanvasElement[]; held: Facing[]; run: boolean; frames: Map<string, Record<Facing, HTMLCanvasElement[]>>; companions: Map<string, HTMLImageElement>; steps: number; palLeft?: boolean; hop?: number; puffs: {x: number; y: number; t: number; kind: 'grass' | 'dust' | 'print'}[]} | null>(null);
 const lock = useRef(0);   // > 0 while a scene, talk or overlay has the controls
 /** Where the player stands, on the root element (data-at), for tests and assistive tools. */
 const mark = () => { const s = state.current; if (s && wrap.current) wrap.current.dataset.at = `${s.save.place}:${s.me.x},${s.me.y}:${s.me.dir}`; };

 useEffect(() => { setSave(load()); setSound(soundOn()); }, []);
 useEffect(() => { if (awards?.completed) setDone(awards.completed); }, [awards]);
 useEffect(() => { if (student) fetch('/api/profile').then(r => r.ok ? r.json() : null).then(p => { if (p?.avatar) setLook(p.avatar); }).catch(() => {}); }, [student]);
 useEffect(() => { if (student) fetch('/api/review').then(r => r.ok ? r.json() : null).then(s => { if (s) { setBonds(s.bonds ?? {}); setTamed(s.tamed ?? []); } }).catch(() => {}); }, [student]);
 useEffect(() => { if (soundOn()) playMusic(0); return () => stopMusic(); }, []);

 const units: Unit[] = useMemo(() => catalog?.courses.find(c => c.id === 'py')?.units ?? [], [catalog]);
 setUnits(units);
 const refresh = useCallback(async () => { try { const r = await fetch('/api/awards'); if (r.ok) { const a = await r.json(); if (a?.completed) { setDone(a.completed); return a.completed as string[]; } } } catch { /* offline */ } return null; }, []);
 const doneRef = useRef(done); doneRef.current = done;
 // Nothing moves until the account and the catalog have loaded, so lamps and people know what you've done.
 const ready = useRef(false); ready.current = !loading && !!catalog && (!student || !!awards);
 useEffect(() => { if (wrap.current) { wrap.current.dataset.ready = ready.current ? 'yes' : 'no'; wrap.current.dataset.busy = busy ? 'yes' : 'no'; } });

 const team = useCallback((): CompanionId[] => {
  const st = state.current?.save.starter ?? null;
  if (!st) return ['pip'];
  const t = teamFor(tamed.length, giftsIn(readJournal()), st);
  return [st, ...t.filter(id => id !== st)];
 }, [tamed]);

 // ---------- the world
 const enterPlace = useCallback((id: string, x: number, y: number, dir: Facing) => {
  const s = state.current!; const p = placeOf(id)!;
  s.save = {...s.save, place: id, x, y, dir};
  s.me.x = x; s.me.y = y; s.me.dir = dir; s.me.from = undefined;
  s.pal = {x: x - DIRS[dir][0], y: y - DIRS[dir][1], t: 0, ms: STEP_MS};
  s.people = p.people.filter(n => visible(n, s.save.flags)).map(n => ({id: n.id, x: n.x, y: n.y, dir: n.dir, t: 0, ms: STEP_MS, look: n.look, name: n.name, wander: n.wander, nextWander: performance.now() + 2000 + Math.random() * 3000}));
  s.bg = renderPlace(p, n => lampLit(p, n, doneRef.current));
  setPlaceName(p.name); store(s.save);
  mark();
 }, []); // eslint-disable-line react-hooks/exhaustive-deps

 useEffect(() => {
  if (!save || state.current || (save.place.startsWith('town:') && !units.length)) return;
  state.current = {save, pal: {x: save.x, y: save.y - 1, t: 0, ms: STEP_MS}, me: {id: 'player', x: save.x, y: save.y, dir: save.dir, t: 0, ms: STEP_MS, look: toLook(look), name: 'You', nextWander: 0}, people: [], bg: [], held: [], run: false, frames: new Map(), companions: new Map(), steps: 0, puffs: []};
  enterPlace(save.place, save.x, save.y, save.dir);
 }, [save, enterPlace, look, units.length]);
 // Re-dress the player when their avatar loads, and re-light lamps when lessons finish.
 useEffect(() => { if (state.current) { state.current.me.look = toLook(look); state.current.frames.delete('player'); } }, [look]);
 useEffect(() => { const s = state.current; if (s) { const p = placeOf(s.save.place)!; s.bg = renderPlace(p, n => lampLit(p, n, done)); } }, [done]);

 // ---------- the scene API the story uses
 const ctx: Ctx = useMemo(() => {
  // whoever speaks turns to you (and you to them, if they're right beside you), from whichever side you are on
  const turnTo = (who: string | null) => {
   const s = state.current; if (!s || !who) return;
   const a = s.people.find(p => p.name === who || p.name.endsWith(' ' + who) || p.id === who.toLowerCase()); if (!a || a.from) return;
   const dx = s.me.x - a.x, dy = s.me.y - a.y; if (Math.abs(dx) + Math.abs(dy) > 6) return;
   a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
   if (Math.abs(dx) + Math.abs(dy) === 1 && !s.me.from) s.me.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'left' : 'right') : (dy > 0 ? 'up' : 'down');
   a.nextWander = performance.now() + 4000;
  };
  const say = (who: string | null, text: string) => new Promise<void>(res => { sfx('blip'); turnTo(who); setTalk({who, text, done: () => { setTalk(null); res(); }}); });
  const ask = (text: string, options: string[], who: string | null = null) => new Promise<number>(res => setTalk({who, text, options, done: i => { setTalk(null); res(i); }}));
  const actor = (id: string) => id === 'player' ? state.current!.me : state.current!.people.find(a => a.id === id);
  const walk = async (id: string, path: Facing[]) => {
   for (const d of path) {
    const a = actor(id); if (!a) return;
    if (id === 'player') { const s = state.current!; s.pal = {from: {x: s.pal.x, y: s.pal.y}, x: a.x, y: a.y, t: performance.now(), ms: STEP_MS}; }
    a.dir = d; a.from = {x: a.x, y: a.y}; a.x += DIRS[d][0]; a.y += DIRS[d][1]; a.t = performance.now(); a.ms = STEP_MS;
    await new Promise(r => window.setTimeout(r, STEP_MS + 10));
    a.from = undefined;
   }
   if (id === 'player') { const s = state.current!; s.save = {...s.save, x: s.me.x, y: s.me.y, dir: s.me.dir}; store(s.save); mark(); }
  };
  const c: Ctx = {
   say, ask, walk,
   face: (id, dir) => { const a = actor(id); if (a) a.dir = dir; },
   approach: async id => {
    const a = actor(id), me = state.current!.me; if (!a) return;
    const n = Math.abs(me.x - a.x) + Math.abs(me.y - a.y) - 1;
    if (n > 0) await walk(id, Array(n).fill(a.dir));
    c.faceEachOther(id); me.dir = a.dir === 'up' ? 'down' : a.dir === 'down' ? 'up' : a.dir === 'left' ? 'right' : 'left'; mark();
   },
   faceEachOther: (id) => { const a = actor(id), me = state.current!.me; if (!a) return; const dx = me.x - a.x, dy = me.y - a.y; a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); },
   has: f => !!state.current?.save.flags.includes(f),
   set: f => { const s = state.current!; if (!s.save.flags.includes(f)) { s.save = {...s.save, flags: [...s.save.flags, f]}; store(s.save); } s.people = s.people.filter(a => { const n = placeOf(s.save.place)!.people.find(p => p.id === a.id); return !n || visible(n, s.save.flags); }).concat(placeOf(s.save.place)!.people.filter(n => visible(n, s.save.flags) && !s.people.some(a => a.id === n.id)).map(n => ({id: n.id, x: n.x, y: n.y, dir: n.dir, t: 0, ms: STEP_MS, look: n.look, name: n.name, wander: n.wander, nextWander: performance.now() + 3000}))); },
   unset: f => { const s = state.current!; s.save = {...s.save, flags: s.save.flags.filter(x => x !== f)}; store(s.save); s.people = s.people.filter(a => { const n = placeOf(s.save.place)!.people.find(p => p.id === a.id); return !n || visible(n, s.save.flags); }); },
   place: () => state.current!.save.place,
   at: () => ({x: state.current!.me.x, y: state.current!.me.y}),
   warp: async (to, x, y, dir) => { setFade(true); await new Promise(r => window.setTimeout(r, 260)); enterPlace(to, x, y, dir); await new Promise(r => window.setTimeout(r, 60)); setFade(false); },
   battle: (foe, opts = {}) => new Promise<Outcome>(res => { sfx('encounter'); setFade(true); window.setTimeout(() => { setFade(false); setOverlay({kind: 'battle', foe, cards: opts.cards, teach: opts.teach, canRun: opts.canRun ?? foe.kind === 'wild', done: o => { setOverlay(null); res(o); }}); }, 420); }),
   lesson: id => new Promise<void>(res => setOverlay({kind: 'lesson', id, done: () => { setOverlay(null); res(); }})),
   lessonData: id => loadLesson(id),
   bench: (lesson, mode, where) => new Promise<BenchEnd>(res => setOverlay({kind: 'bench', lesson, mode, ...where, done: e => { setOverlay(null); res(e); }})),
   boss: id => new Promise<void>(res => setOverlay({kind: 'boss', id, done: () => { setOverlay(null); res(); }})),
   quests: (unit, npc) => new Promise<void>(res => setOverlay({kind: 'quests', unit, npc: npc as NpcId, done: () => { setOverlay(null); res(); }})),
   lamps: () => placeOf(state.current!.save.place)!.prefabs.filter(pf => pf.kind === 'lamp' && pf.lesson).map(pf => {
    const lesson = pf.lesson!; const u = units.find(x => x.lessons.some(l => l.id === lesson));
    return {id: lesson, title: u?.lessons.find(l => l.id === lesson)?.title ?? lesson};
   }),
   refresh: async () => (await refresh()) ?? doneRef.current,
   done: () => doneRef.current,
   starter: () => state.current?.save.starter ?? null,
   setStarter: id => { const s = state.current!; s.save = {...s.save, starter: id}; store(s.save); try { localStorage.setItem('arena.starter', id); } catch { /* fine */ } },
   team: () => team(),
   student: () => student,
   units: () => units,
   sfx, wait: ms => new Promise(r => window.setTimeout(r, ms)),
   redraw: () => { const s = state.current!; const p = placeOf(s.save.place)!; s.bg = renderPlace(p, n => lampLit(p, n, doneRef.current)); },
  };
  return c;
 }, [enterPlace, refresh, team, student, units]);

 /** Runs a story scene with the controls locked. */
 const scene = useCallback(async (fn: () => Promise<void> | void) => {
  lock.current++; setBusy(true);
  try { await fn(); } finally { lock.current--; if (!lock.current) setBusy(false); if (state.current) state.current.held = []; }
 }, []);

 // progress opens roads: whenever lessons or the catalog arrive, catch the flags up
 useEffect(() => { if (save && ready.current && state.current && state.current.save.flags.includes('woke')) STORY.sync(ctx); }, [save, ctx, done]);

 // The opening scene, once.
 const introStarted = useRef(false), [prologue, setPrologue] = useState(false), prologueOn = useRef(false);
 prologueOn.current = prologue;
 useEffect(() => {
  if (!save || !ready.current || !state.current || introStarted.current) return;
  introStarted.current = true;
  // a new game opens with the wake-up scene; a saved one picks up where you are (the place's own scene, if it has one waiting)
  if (!state.current.save.flags.includes('woke')) { if (state.current.save.flags.includes('prologue')) void scene(() => STORY.intro(ctx)); else setPrologue(true); }
  else void scene(() => STORY.enter(ctx, state.current!.save.place));
 }, [save, loading, catalog, awards, placeName, ctx, scene]);

 // ---------- moving, looking, stepping
 const blocked = useCallback((x: number, y: number, who?: Actor) => {
  const s = state.current!, p = placeOf(s.save.place)!;
  if (x < 0 || y < 0 || x >= p.w || y >= p.h) return true;
  if (TILES[p.rows[y][x]]?.solid || TILES[p.rows[y][x]]?.ledge) return true;
  if (p.prefabs.some(pf => pf.solid.some(([a, b]) => a === x && b === y))) return true;
  if (p.spots.some(sp => sp.x === x && sp.y === y && ((sp.id.startsWith('starter') && !s.save.starter) || (sp.id.startsWith('find:') && !s.save.flags.includes(`found:${sp.id.slice(5)}`)) || (sp.id === 'cage' && s.save.flags.includes('theft-seen') && !s.save.flags.includes('dot-free'))))) return true;
  if (s.people.some(a => a !== who && ((a.x === x && a.y === y) || (a.from && a.from.x === x && a.from.y === y)))) return true;
  if (who !== s.me && s.me.x === x && s.me.y === y) return true;
  return false;
 }, []);

 const afterStep = useCallback(async () => {
  const s = state.current!, p = placeOf(s.save.place)!;
  s.save = {...s.save, x: s.me.x, y: s.me.y, dir: s.me.dir};
  mark();
  if (++s.steps % 8 === 0) store(s.save);
  const warp = p.warps.find(w => w.x === s.me.x && w.y === s.me.y);
  if (warp) { await scene(async () => { sfx('select'); await ctx.warp(warp.to, warp.tx, warp.ty, warp.dir); await STORY.enter(ctx, warp.to); }); return; }
  const trig = p.triggers.find(t => s.me.x >= t.x && s.me.x < t.x + t.w && s.me.y >= t.y && s.me.y < t.y + t.h);
  if (trig) { await scene(() => STORY.trigger(ctx, trig.id)); return; }
  // trainers who see you
  for (const a of s.people) {
   const [dx, dy] = DIRS[a.dir];
   for (let k = 1; k <= 4; k++) {
    const tx = a.x + dx * k, ty = a.y + dy * k;
    if (blocked(tx, ty, a) && !(tx === s.me.x && ty === s.me.y)) break;
    if (tx === s.me.x && ty === s.me.y) { if (STORY.sees(ctx, a.id)) { await scene(async () => { sfx('encounter'); await STORY.spotted(ctx, a.id); }); return; } break; }
   }
  }
  if (TILES[p.rows[s.me.y][s.me.x]]?.tall && p.wild && Math.random() < 0.13) await scene(() => STORY.wild(ctx, p.wild!));
 }, [blocked, ctx, scene]);

 const interact = useCallback(async () => {
  const s = state.current!, p = placeOf(s.save.place)!;
  const [dx, dy] = DIRS[s.me.dir], fx = s.me.x + dx, fy = s.me.y + dy;
  // across a counter, you talk to whoever stands behind it
  const counter = p.prefabs.some(pf => pf.kind === 'counter' && pf.solid.some(([a, b]) => a === fx && b === fy));
  const person = s.people.find(a => a.x === fx && a.y === fy) ?? (counter ? s.people.find(a => a.x === fx + dx && a.y === fy + dy) : undefined);
  if (person) { await scene(async () => { ctx.faceEachOther(person.id); await STORY.talk(ctx, person.id); }); return; }
  const sign = p.signs.find(g => g.x === fx && g.y === fy);
  if (sign) { await scene(() => ctx.say(null, sign.text)); return; }
  const spot = p.spots.find(g => g.x === fx && g.y === fy);
  if (spot) { await scene(() => STORY.spot(ctx, spot.id)); return; }
  // your companion, walking behind you
  const lead = s.save.starter ? (team()[0] ?? s.save.starter) : null;
  if (lead && s.pal.x === fx && s.pal.y === fy && !p.indoor) { await scene(() => STORY.companion(ctx, lead)); return; }
  if (TILES[p.rows[fy]?.[fx]]?.water) await scene(() => ctx.say(null, 'The water is clear and cold. Something silver darts past.'));
 }, [ctx, scene, team]);

 // ---------- input
 useEffect(() => {
  const down = (e: KeyboardEvent) => {
   const s = state.current; if (!s) return;
   const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
   if (overlay) return;
   if (talk) { if (!talk.options && (k === 'Enter' || k === ' ' || k === 'z' || k === 'e')) { e.preventDefault(); talk.done(0); } return; }
   if (prologueOn.current) return;
   if (menu) { if (k === 'Escape' || k === 'x') { e.preventDefault(); setMenu(null); } return; }
   if (KEYS[k]) { e.preventDefault(); if (!s.held.includes(KEYS[k])) s.held.unshift(KEYS[k]); }
   else if (k === 'Shift' || k === 'x') s.run = true;
   else if ((k === 'Enter' || k === ' ' || k === 'z' || k === 'e') && ready.current && !lock.current && !s.me.from) { e.preventDefault(); void interact(); }
   else if ((k === 'Escape' || k === 'm') && !lock.current) { e.preventDefault(); setMenu('main'); }
  };
  const up = (e: KeyboardEvent) => {
   const s = state.current; if (!s) return;
   const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
   if (KEYS[k]) s.held = s.held.filter(d => d !== KEYS[k]);
   if (k === 'Shift' || k === 'x') s.run = false;
  };
  window.addEventListener('keydown', down); window.addEventListener('keyup', up);
  return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
 }, [talk, overlay, menu, interact]);

 // ---------- the frame loop
 useEffect(() => {
  let raf = 0, pressed = 0;
  const frameOf = (a: Actor) => {
   const s = state.current!;
   if (!s.frames.has(a.id)) s.frames.set(a.id, personFrames(a.look));
   return s.frames.get(a.id)!;
  };
  const tick = (now: number) => {
   raf = requestAnimationFrame(tick);
   const s = state.current, cv = canvas.current; if (!s || !cv || !s.bg.length) return;
   const g = cv.getContext('2d')!; g.imageSmoothingEnabled = false;
   const p = placeOf(s.save.place)!;
   // the player steps when a direction is held and nothing else has the controls
   const free = ready.current && !lock.current && !talk && !overlay && !menu;
   if (s.me.from && now - s.me.t >= s.me.ms) { s.me.from = undefined; if (free) void afterStep(); }
   if (free && !s.me.from && s.held.length) {
    const d = s.held[0];
    if (s.me.dir !== d && !pressed) { s.me.dir = d; pressed = now; mark(); }
    else if (!pressed || now - pressed > 70) {
     s.me.dir = d;
     const nx = s.me.x + DIRS[d][0], ny = s.me.y + DIRS[d][1];
     // a ledge: step down onto it and you hop clean over, landing on the far side (there's no climbing back)
     const ledge = d === 'down' && TILES[p.rows[ny]?.[nx]]?.ledge && !blocked(nx, ny + 1, s.me);
     if (ledge) { s.pal = {from: {x: s.pal.x, y: s.pal.y}, x: s.me.x, y: s.me.y, t: now, ms: STEP_MS * 2}; s.me.from = {x: s.me.x, y: s.me.y}; s.me.x = nx; s.me.y = ny + 1; s.me.t = now; s.me.ms = STEP_MS * 2; s.hop = now; sfx('select'); }
     else if (!blocked(nx, ny, s.me)) {
      s.pal = {from: {x: s.pal.x, y: s.pal.y}, x: s.me.x, y: s.me.y, t: now, ms: s.run ? RUN_MS : STEP_MS}; s.me.from = {x: s.me.x, y: s.me.y}; s.me.x = nx; s.me.y = ny; s.me.t = now; s.me.ms = s.run ? RUN_MS : STEP_MS;
      // little things that make walking feel alive: grass rustles as you push through it, running kicks up dust
      if (TILES[p.rows[ny]?.[nx]]?.tall) s.puffs.push({x: nx, y: ny, t: now, kind: 'grass'});
      else if (s.run && !p.indoor) s.puffs.push({x: s.me.from.x, y: s.me.from.y, t: now, kind: 'dust'});
      else if (TILES[p.rows[ny]?.[nx]]?.water === undefined && p.rows[ny]?.[nx] === '_') s.puffs.push({x: s.me.from.x, y: s.me.from.y, t: now, kind: 'print'});
     }
     else if (!s.me.from && now - (s.me.t || 0) > 300) { s.me.t = now; sfx('blip'); }
    }
   }
   if (!s.held.length) pressed = 0;
   // people who wander take a step now and then
   for (const a of s.people) {
    if (a.from && now - a.t >= a.ms) a.from = undefined;
    if (a.wander && !a.from && free && now > a.nextWander) {
     a.nextWander = now + 1500 + Math.random() * 3500;
     const d = (['up', 'down', 'left', 'right'] as Facing[])[Math.floor(Math.random() * 4)];
     a.dir = d;
     const nx = a.x + DIRS[d][0], ny = a.y + DIRS[d][1];
     const home = p.people.find(n => n.id === a.id)!;
     if (Math.abs(nx - home.x) <= 2 && Math.abs(ny - home.y) <= 2 && !blocked(nx, ny, a) && !p.warps.some(w => w.x === nx && w.y === ny)) { a.from = {x: a.x, y: a.y}; a.x = nx; a.y = ny; a.t = now; a.ms = STEP_MS * 1.4; }
    }
   }
   // where everyone is drawn, in pixels
   const posOf = (a: Actor) => { if (!a.from) return {x: a.x * TILE, y: a.y * TILE, k: 0}; const k = Math.min(1, (now - a.t) / a.ms); return {x: (a.from.x + (a.x - a.from.x) * k) * TILE, y: (a.from.y + (a.y - a.from.y) * k) * TILE, k}; };
   const me = posOf(s.me);
   const W = p.w * TILE, H = p.h * TILE, vw = VW * TILE, vh = VH * TILE;
   const cx = W <= vw ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, me.x + 8 - vw / 2));
   const cy = H <= vh ? (H - vh) / 2 : Math.max(0, Math.min(H - vh, me.y + 8 - vh / 2));
   const ox = Math.round(-cx), oy = Math.round(-cy);
   g.fillStyle = p.indoor ? '#1c1a2a' : '#2a3a2a'; g.fillRect(0, 0, vw, vh);
   g.drawImage(s.bg[Math.floor(now / 600) % 2], ox, oy);
   // companions waiting on the lab's pedestals
   if (p.id === 'lab' && !s.save.starter) for (const sp of p.spots) {
    const id = sp.id.split(':')[1]; if (!STARTERS.includes(id as CompanionId)) continue;
    let img = s.companions.get('mini:' + id); if (!img) { img = new Image(); img.src = petOf(id as CompanionId); s.companions.set('mini:' + id, img); }
    if (img.complete && img.naturalWidth) { const bob = Math.floor(now / 500) % 2; g.drawImage(img, ox + sp.x * TILE + 8 - Math.floor(img.naturalWidth / 2), oy + sp.y * TILE + 6 - img.naturalHeight - bob); }
   }
   // Dot, in the Quiet Crew's little wire cage, eyes glowing
   if (p.id === 'hollow' && s.save.flags.includes('theft-seen') && !s.save.flags.includes('dot-free')) for (const sp of p.spots) if (sp.id === 'cage') {
    const x = ox + sp.x * TILE, y = oy + sp.y * TILE, blink = Math.floor(now / 1400) % 5 === 0;
    g.fillStyle = '#5a4a8a'; g.fillRect(x + 4, y + 5, 8, 8); g.fillStyle = '#8a6ad8'; g.fillRect(x + 5, y + 6, 6, 4);
    if (!blink) { g.fillStyle = '#ffe680'; g.fillRect(x + 6, y + 7, 1, 2); g.fillRect(x + 9, y + 7, 1, 2); }
    g.fillStyle = '#b8b4c4'; for (let k = 0; k < 5; k++) g.fillRect(x + 3 + k * 2.5, y + 3, 1, 12);
    g.fillRect(x + 3, y + 3, 11, 1); g.fillRect(x + 3, y + 14, 11, 1); g.fillStyle = '#6a6878'; g.fillRect(x + 6, y + 1, 5, 2);
   }
   // footprints, dust and rustling grass
   s.puffs = s.puffs.filter(f => now - f.t < 420);
   for (const f of s.puffs) {
    const k = (now - f.t) / 420, x = ox + f.x * TILE, y = oy + f.y * TILE;
    if (f.kind === 'grass') { g.fillStyle = '#2e7a3a'; for (const [dx, dy] of [[2, 4], [12, 3], [7, 1]] as const) g.fillRect(x + dx + (k < .5 ? -1 : 1), y + dy - Math.round(k * 3), 2, 3); g.fillStyle = '#8ae07a'; g.fillRect(x + 4, y + 2 - Math.round(k * 4), 1, 1); g.fillRect(x + 11, y + 1 - Math.round(k * 4), 1, 1); }
    else if (f.kind === 'dust') { g.fillStyle = `rgba(230,220,200,${.7 * (1 - k)})`; const r = 2 + Math.round(k * 3); g.fillRect(x + 4 - r, y + 12, r, r - 1); g.fillRect(x + 11, y + 12, r, r - 1); }
    else { g.fillStyle = `rgba(140,110,70,${.5 * (1 - k * .6)})`; g.fillRect(x + 5, y + 10, 2, 2); g.fillRect(x + 9, y + 12, 2, 2); }
   }
   // things people lost, glinting where they fell
   for (const sp of p.spots) if (sp.id.startsWith('find:') && !s.save.flags.includes(`found:${sp.id.slice(5)}`)) {
    const x = ox + sp.x * TILE, y = oy + sp.y * TILE, tw = Math.floor(now / 250) % 4;
    g.fillStyle = 'rgba(20,20,40,.25)'; g.fillRect(x + 4, y + 12, 8, 2);
    g.fillStyle = '#1c1a2a'; g.fillRect(x + 4, y + 6, 8, 7); g.fillStyle = '#c8602a'; g.fillRect(x + 5, y + 7, 6, 5); g.fillStyle = '#e8a050'; g.fillRect(x + 5, y + 7, 6, 2);
    g.fillStyle = '#ffe070'; g.fillRect(x + 7, y + 9, 2, 2); g.fillStyle = '#1c1a2a'; g.fillRect(x + 6, y + 4, 4, 1); g.fillRect(x + 6, y + 4, 1, 3); g.fillRect(x + 9, y + 4, 1, 3);
    if (tw < 2) { g.fillStyle = '#ffffff'; const sx = x + 12, sy = y + 3; g.fillRect(sx, sy - 1, 1, 3); g.fillRect(sx - 1, sy, 3, 1); }
   }
   // your lead companion trots behind you once you have one
   const lead = s.save.starter ? (team()[0] ?? s.save.starter) : null;
   type Draw = {y: number; draw: () => void};
   const draws: Draw[] = [];
   if (lead && !(s.pal.x === s.me.x && s.pal.y === s.me.y)) {
    const src = petOf(lead, bondLevel(bonds[lead] ?? 0));
    let img = s.companions.get(src); if (!img) { img = new Image(); img.src = src; s.companions.set(src, img); }
    const k = s.pal.from ? Math.min(1, (now - s.pal.t) / s.pal.ms) : 1; if (k >= 1) s.pal.from = undefined;
    const px = ((s.pal.from ? s.pal.from.x + (s.pal.x - s.pal.from.x) * k : s.pal.x)) * TILE, py = ((s.pal.from ? s.pal.from.y + (s.pal.y - s.pal.from.y) * k : s.pal.y)) * TILE;
    const hop = s.pal.from && k < .5 ? 2 : Math.floor(now / 400) % 2;
    const im = img;
    // it looks the way it's going (the sprites face right; going left flips them)
    if (s.pal.from && s.pal.from.x !== s.pal.x) s.palLeft = s.pal.x < s.pal.from.x;
    const left = !!s.palLeft;
    draws.push({y: py, draw: () => {
     if (!im.complete || !im.naturalWidth) return;
     const w = im.naturalWidth, h = im.naturalHeight, dx = ox + px + 8 - Math.floor(w / 2), dy = oy + py + 15 - h - hop;
     g.fillStyle = 'rgba(20,20,40,.25)'; g.fillRect(ox + px + 8 - Math.floor(w / 3), oy + py + 13, Math.floor(w * 2 / 3), 3);
     if (left) { g.save(); g.translate(dx + w, dy); g.scale(-1, 1); g.drawImage(im, 0, 0); g.restore(); } else g.drawImage(im, dx, dy);
    }});
   }
   // people, you and your companion, back to front
   for (const {a, x, y, k} of [...s.people, s.me].map(a => ({a, ...posOf(a)}))) draws.push({y, draw: () => {
    const fr = frameOf(a)[a.dir], step = a.from ? (k < .5 ? 1 + (Math.floor((a.from.x + a.from.y)) % 2) : 0) : 0;
    const bob = a.from && k < .5 ? 1 : 0;
    const arc = a === s.me && s.hop && a.from ? Math.round(Math.sin(Math.PI * k) * 10) : 0;
    if (a === s.me && s.hop && !a.from) s.hop = undefined;
    g.fillStyle = 'rgba(20,20,40,.25)'; g.fillRect(ox + x + 3 + (arc ? 1 : 0), oy + y + 13, arc ? 8 : 10, 3);
    g.drawImage(fr[step], ox + x, oy + y - 5 - bob - arc);
    // tall grass hides your feet
    const tx = Math.round(x / TILE), ty = Math.round(y / TILE);
    if (TILES[p.rows[ty]?.[tx]]?.tall) g.drawImage(s.bg[Math.floor(now / 600) % 2], tx * TILE, ty * TILE + 9, TILE, 7, ox + tx * TILE, oy + ty * TILE + 9, TILE, 7);
   }});
   draws.sort((u, v) => u.y - v.y).forEach(d => d.draw());
   // caves are dark: you see by your own little circle of light, and by the crystals
   if (p.id === 'hollow') {
    const cx0 = ox + (s.me.from ? s.me.from.x + (s.me.x - s.me.from.x) * Math.min(1, (now - s.me.t) / s.me.ms) : s.me.x) * TILE + 8;
    const cy0 = oy + (s.me.from ? s.me.from.y + (s.me.y - s.me.from.y) * Math.min(1, (now - s.me.t) / s.me.ms) : s.me.y) * TILE + 6;
    const dark = g.createRadialGradient(cx0, cy0, 26, cx0, cy0, 92);
    dark.addColorStop(0, 'rgba(8,6,16,0)'); dark.addColorStop(1, 'rgba(8,6,16,.86)');
    g.fillStyle = dark; g.fillRect(0, 0, vw, vh);
    g.globalCompositeOperation = 'lighter';
    for (const pf of p.prefabs) if (pf.kind === 'crystal') { const gx = ox + pf.x * TILE + 8, gy = oy + pf.y * TILE + 9, r = 20 + Math.sin(now / 500 + pf.x) * 2; const glow = g.createRadialGradient(gx, gy, 1, gx, gy, r); glow.addColorStop(0, 'rgba(90,180,255,.45)'); glow.addColorStop(1, 'rgba(90,180,255,0)'); g.fillStyle = glow; g.fillRect(gx - r, gy - r, r * 2, r * 2); }
    g.globalCompositeOperation = 'source-over';
   }
   // weather and life in the air, by kind of place: leaves, snow, embers, fireflies, sea spray, butterflies
   if (!p.indoor) {
    const kind = p.biome, t = now / 1000;
    for (let k = 0; k < 18; k++) {
     const seed = k * 97.31, speed = 8 + (k % 5) * 3;
     if (kind === 'frost') { const x = (seed * 7 + t * 6 + Math.sin(t + k) * 8) % vw, y = (seed * 3 + t * speed) % vh; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(Math.round(x), Math.round(y), k % 3 ? 1 : 2, k % 3 ? 1 : 2); }
     else if (kind === 'ember') { const x = (seed * 5 + Math.sin(t * 1.3 + k) * 10 + vw) % vw, y = vh - ((seed * 2 + t * speed) % vh); g.fillStyle = k % 2 ? 'rgba(255,170,60,.9)' : 'rgba(255,230,120,.8)'; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
     else if (kind === 'dusk') { if (k > 11) continue; const x = (seed * 11 + Math.sin(t * .7 + k) * 20 + vw) % vw, y = (seed * 4 + Math.cos(t * .5 + k * 2) * 14 + vh) % vh, on = Math.sin(t * 2 + k) > 0; if (on) { g.fillStyle = 'rgba(255,240,130,.25)'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); g.fillStyle = 'rgba(255,250,180,.95)'; g.fillRect(Math.round(x), Math.round(y), 1, 1); } }
     else if (kind === 'wood' || kind === 'meadow') { if (k > (kind === 'wood' ? 9 : 4)) continue; const x = (seed * 9 + t * 10 + Math.sin(t * 2 + k) * 6) % (vw + 20) - 10, y = (seed * 5 + t * (speed / 2)) % vh; g.fillStyle = kind === 'wood' ? (k % 2 ? '#d89a3a' : '#c8602a') : (k % 2 ? '#ffffff' : '#ffd84a'); g.fillRect(Math.round(x), Math.round(y), 2, 1); if (kind === 'meadow') g.fillRect(Math.round(x) + (Math.sin(t * 9 + k) > 0 ? 0 : 1), Math.round(y) - 1, 1, 1); }
     else if (kind === 'shore') { if (k > 3) continue; const x = (seed * 13 + t * 14) % (vw + 40) - 20, y = 12 + (seed * 3) % 40 + Math.sin(t * 2 + k) * 3, wing = Math.sin(t * 8 + k) > 0 ? -1 : 0; g.fillStyle = '#f4f4f8'; g.fillRect(Math.round(x), Math.round(y), 1, 1); g.fillRect(Math.round(x) - 2, Math.round(y) + wing, 2, 1); g.fillRect(Math.round(x) + 1, Math.round(y) + wing, 2, 1); }
    }
    // dusk places are a little darker, and lit lamps glow
    if (kind === 'dusk') { g.fillStyle = 'rgba(30,20,70,.18)'; g.fillRect(0, 0, vw, vh); }
    // the sky follows your own clock: evening glows orange, night is blue
    const hour = new Date().getHours();
    if (hour >= 21 || hour < 6) { g.fillStyle = 'rgba(16,24,72,.32)'; g.fillRect(0, 0, vw, vh); }
    else if (hour >= 18) { g.fillStyle = 'rgba(255,120,40,.10)'; g.fillRect(0, 0, vw, vh); }
   }
   // a "!" over anyone with something new to say
   for (const a of s.people) if (STORY.marked(ctx, a.id)) { const q = posOf(a); g.fillStyle = '#ffd84a'; g.fillRect(ox + q.x + 6, oy + q.y - 15, 4, 7); g.fillRect(ox + q.x + 6, oy + q.y - 7, 4, 2); g.strokeStyle = '#1c1a2a'; g.strokeRect(ox + q.x + 5.5, oy + q.y - 15.5, 5, 8); }
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
 }, [talk, overlay, menu, blocked, afterStep, ctx, team, bonds]);

 // ---------- on-screen pad for touch
 const hold = (d: Facing, on: boolean) => { const s = state.current; if (!s) return; s.held = on ? [d, ...s.held.filter(x => x !== d)] : s.held.filter(x => x !== d); };

 if (!save) return <div className="gw-root gw-loading" role="status">Loading…</div>;
 const starter = state.current?.save.starter ?? save.starter;
 return <div className="gw-root" ref={wrap}>
  <div className="gw-screen">
   <canvas ref={canvas} className="gw-canvas" width={VW * TILE} height={VH * TILE} role="img" aria-label={`${placeName}. Arrow keys or WASD to walk, Z or Enter to talk and look, Escape for the menu.`}/>
   {fade && <div className="gw-fade" aria-hidden="true"/>}
   <p className="gw-place" aria-live="polite">{placeName}</p>
  </div>

  {prologue && <Prologue onDone={() => { setPrologue(false); ctx.set('prologue'); void scene(() => STORY.intro(ctx)); }}/>}
  {talk && <div className="gw-talk" role="dialog" aria-modal="true" aria-labelledby="gw-talk-who">
   <p className="gw-who" id="gw-talk-who">{talk.who ?? ''}</p>
   <TypeText key={talk.text + (talk.who ?? '')} text={talk.text}/>
   {talk.options ? <div className="gw-choices">{talk.options.map((o, i) => <button key={o} type="button" className="gw-choice" autoFocus={i === 0} onClick={() => { sfx('select'); talk.done(i); }}>{o}</button>)}</div>
    : <button type="button" className="gw-next" autoFocus onClick={() => talk.done(0)} aria-label="Next">▼</button>}
  </div>}

  <div className="gw-pad" aria-hidden="true">
   {(['up', 'left', 'right', 'down'] as Facing[]).map(d => <button key={d} type="button" tabIndex={-1} className={'gw-dir ' + d} onPointerDown={() => hold(d, true)} onPointerUp={() => hold(d, false)} onPointerLeave={() => hold(d, false)}>{d === 'up' ? '▲' : d === 'down' ? '▼' : d === 'left' ? '◀' : '▶'}</button>)}
  </div>
  <div className="gw-ab">
   <button type="button" className="gw-a" onClick={() => { if (talk && !talk.options) talk.done(0); else if (!lock.current) void interact(); }}>A</button>
   <button type="button" className="gw-menu-btn" disabled={busy || !!talk} onClick={() => setMenu('main')}>Menu</button>
  </div>

  {menu === 'main' && <div className="gw-menu" role="dialog" aria-modal="true" aria-label="Menu">
   <ul>
    <li><button type="button" autoFocus onClick={() => setMenu('team')} disabled={!starter}>Team</button></li>
    <li><button type="button" onClick={() => setMenu('guide')} disabled={!starter}>Field guide</button></li>
    <li><button type="button" onClick={() => setMenu('bag')} disabled={!starter}>Bag</button></li>
    {state.current?.save.flags.includes('town-map') && <li><button type="button" onClick={() => setMenu('map')}>Town Map</button></li>}
    <li><button type="button" aria-pressed={sound} onClick={() => { setSoundOn(!sound); setSound(!sound); if (!sound) playMusic(0); }}>Sound: {sound ? 'on' : 'off'}</button></li>
    <li><a href="/courses">All courses</a></li>
    <li><button type="button" onClick={() => setMenu(null)}>Close</button></li>
   </ul>
  </div>}
  {menu === 'team' && <div className="gw-menu wide" role="dialog" aria-modal="true" aria-label="Team">
   <h2>Your team</h2>
   <ul className="gw-team">{team().map(id => { const lvl = bondLevel(bonds[id] ?? 0); return <li key={id}><img className="sprite" src={spriteOf(id, lvl)} alt=""/><strong>{formName(id, lvl)}</strong><small>{COMPANIONS[id].about}</small></li>; })}</ul>
   <button type="button" autoFocus onClick={() => setMenu('main')}>Back</button>
  </div>}
  {menu === 'guide' && <div className="gw-menu wide" role="dialog" aria-modal="true" aria-label="Field guide">
   <h2>Field guide</h2>
   <p className="gw-guide-note">{tamed.length} calmed · {Object.keys(CREATURE_NAMES).filter(u => tamed.includes(u) || state.current?.save.flags.includes(`seen:${u}`)).length} met · {Object.keys(CREATURE_NAMES).length} in all</p>
   <ul className="gw-guide">{Object.entries(CREATURE_NAMES).map(([unit, name]) => {
    const calmed = tamed.includes(unit), met = calmed || !!state.current?.save.flags.includes(`seen:${unit}`);
    return <li key={unit} className={calmed ? 'calmed' : met ? 'met' : 'unknown'}><img className="sprite" src={`/battle/creatures/${unit}.svg`} alt=""/><strong>{met ? name : '???'}</strong><small>{calmed ? '★ Calmed' : met ? 'Met in the grass' : 'Not met yet'}</small></li>;
   })}</ul>
   <button type="button" autoFocus onClick={() => setMenu('main')}>Back</button>
  </div>}
  {menu === 'bag' && <div className="gw-menu wide" role="dialog" aria-modal="true" aria-label="Bag">
   <h2>Bag</h2>
   {(() => {
    const f = state.current?.save.flags ?? [], held = Object.entries(LOST).filter(([k]) => f.includes(`found:${k}`) && !f.includes(`returned:${k}`)), ribbons = Object.keys(LOST).filter(k => f.includes(`returned:${k}`)), bluebell = f.includes('ribbon:pell');
    return <>
     <h3 className="gw-bag-h">Things to return</h3>
     {held.length ? <ul className="gw-bag">{held.map(([k, l]) => <li key={k}><strong>{l.thing}</strong><small>Found on Route {Number(k) + 1}. Someone in {TOWN_NAMES[Number(k) + 1]} is missing it.</small></li>)}</ul> : <p className="gw-guide-note">Nothing yet. Keep an eye out on the roads for things that glint.</p>}
     <h3 className="gw-bag-h">Ribbons ({ribbons.length} of {Object.keys(LOST).length})</h3>
     {bluebell && <ul className="gw-bag ribbons"><li><strong>Bluebell Ribbon</strong><small>From Pell, for bringing Dot home from Whisper Hollow. Handmade. Mostly.</small></li></ul>}
     {ribbons.length ? <ul className="gw-bag ribbons">{ribbons.map(k => <li key={k}><strong>{TOWN_NAMES[Number(k) + 1]} ribbon</strong><small>For bringing back the {LOST[Number(k)].thing}.</small></li>)}</ul> : !bluebell && <p className="gw-guide-note">Help someone out and they might give you one.</p>}
    </>;
   })()}
   <button type="button" autoFocus onClick={() => setMenu('main')}>Back</button>
  </div>}
  {menu === 'map' && <div className="gw-menu wide" role="dialog" aria-modal="true" aria-label="Town Map">
   <h2>Town Map</h2>
   <img className="gw-map" src="/world/map.svg" alt="The archipelago: Firstlight Village in the south-west, the other towns still grey."/>
   <ul className="gw-towns">{TOWN_NAMES.map((name, i) => {
    const u = units[i], lit = u ? u.lessons.filter(l => done.includes(l.id)).length : 0, all = u?.lessons.length ?? 0;
    const charted = i === 0 || lit > 0 || (!!units[i - 1] && units[i - 1].lessons.some(l => done.includes(l.id)));
    const here = state.current?.save.place === (i === 0 ? 'firstlight' : `town:${i}`);
    return <li key={name} className={!charted ? 'unknown' : lit === all && all ? 'done' : ''}><strong>{charted ? name : '???'}</strong>{here && <span className="gw-here">You are here</span>}<small>{!charted ? 'Not charted yet' : lit === all && all ? '★ Every lamp lit' : `${lit} of ${all} lamps lit`}</small></li>;
   })}</ul>
   <button type="button" autoFocus onClick={() => setMenu('main')}>Back</button>
  </div>}

  {overlay?.kind === 'battle' && <GameBattle foe={overlay.foe} team={team()} bonds={bonds} player={look} cards={overlay.cards} teach={overlay.teach} canRun={overlay.canRun} onEnd={o => window.setTimeout(() => overlay.done(o), 300)}/>}
  {overlay?.kind === 'lesson' && <div className="gw-overlay" role="dialog" aria-modal="true" aria-label="Lesson">
   <div className="gw-overlay-bar"><strong>Lesson</strong><button type="button" className="btn small" onClick={overlay.done}>Back to the game</button></div>
   <div className="gw-overlay-body wrap"><Adventure key={overlay.id} preview={!student} lessonId={overlay.id} onSaved={() => void refresh()}/></div>
  </div>}
  {overlay?.kind === 'bench' && (() => { const lead = team()[0]; return <Workbench key={overlay.lesson.id + overlay.mode} lesson={overlay.lesson} mode={overlay.mode} guide={overlay.guide} lampNo={overlay.lampNo} lamps={overlay.lamps}
   pal={lead ? formName(lead, bondLevel(bonds[lead] ?? 0)) : 'Pip'} preview={!student} unitNo={Math.max(1, units.findIndex(u => u.id === overlay.lesson.unit) + 1)} onSaved={() => void refresh()} onEnd={overlay.done}/>; })()}
  {overlay?.kind === 'quests' && <div className="gw-overlay" role="dialog" aria-modal="true" aria-label="Sidequests">
   <div className="gw-overlay-bar"><strong>Sidequest</strong><button type="button" className="btn small" onClick={overlay.done}>Back to the game</button></div>
   <div className="gw-overlay-body wrap"><RegionPeople unit={overlay.unit} region={doneOf(units, overlay.unit, done)} journal={readJournal()} first={overlay.npc} onMastered={q => recordMastery(readJournal(), q.id)}/></div>
  </div>}
  {overlay?.kind === 'boss' && <div className="gw-overlay" role="dialog" aria-modal="true" aria-label="Boss fight">
   <div className="gw-overlay-bar"><strong>Hushwarden</strong><button type="button" className="btn small" onClick={overlay.done}>Back to the game</button></div>
   <div className="gw-overlay-body wrap"><BossFight key={overlay.id} id={overlay.id}/></div>
  </div>}
 </div>;
}

function visible(n: Person, flags: string[]) { return (!n.when || flags.includes(n.when)) && (!n.unless || !flags.includes(n.unless)); }
/** A lamp prefab is lit once the lesson it stands for is finished. */
function lampLit(p: Place, n: number, done: string[]): boolean {
 const pf = p.prefabs[n];
 return pf.kind === 'lamp' && !!pf.lesson && done.includes(pf.lesson);
}

/** How far a unit has got: open, started or done. */
function doneOf(units: Unit[], unit: string, done: string[]): 'open' | 'started' | 'done' {
 const u = units.find(x => x.id === unit); if (!u) return 'open';
 const n = u.lessons.filter(l => done.includes(l.id)).length;
 return n === u.lessons.length && n ? 'done' : n ? 'started' : 'open';
}

/** A line that types itself out (the rest is there but invisible, so the box doesn't jump as it grows). */
function TypeText({text}: {text: string}) {
 const [n, setN] = useState(0);
 useEffect(() => { const t = window.setInterval(() => setN(k => { if (k >= text.length) { window.clearInterval(t); return k; } return k + 2; }), 16); return () => window.clearInterval(t); }, [text]);
 return <p className="gw-text"><span className="visually-hidden">{text}</span><span aria-hidden="true">{text.slice(0, n)}<span className="gw-ghost">{text.slice(n)}</span></span></p>;
}
