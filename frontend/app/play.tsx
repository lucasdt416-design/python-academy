'use client';
// Play mode (/play, handoff 81): the game, full screen, in the spirit of Prodigy. The learner walks the pixel
// world freely as their own avatar (arrow keys, WASD, or tap where to go), Pip trotting behind. Regions
// they have studied hide wild creatures in the grass; a shrine in each region opens its lessons, its
// battle and its people; and the people themselves stand on the map, to be walked up to and talked to.
// Battles take over the whole screen (app/play-battle.tsx) and ask their questions inside the fight.
//
// Nothing here decides progress: lessons still give XP, the review API still marks answers, and the
// world only reads the catalog, the learner's finished lessons and their profile.
//
// Positions are set through element.style from requestAnimationFrame (CSSOM), never as style
// attributes, so the page policy (no inline styles) holds; the page draws nothing until it has mounted.
import {useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKey} from 'react';
import AvatarPicture, {type Avatar} from './avatar';
import {WALK} from './world-walk';
import {ARCHIVE_SPOT, PLACES, SPOTS} from './world';
import {lessonHref, useAccount, useCatalog, type Unit} from './catalog-data';
import {CREATURE_NAMES} from './creatures';
import {regionFor, ARCHIVE, FINALE, SPEAKERS, type SpeakerId} from './story';
import RegionPeople from './npc-talk';
import {NPCS, peopleIn, questStatus, questsFor, readJournal, recordMastery, type Journal, type NpcId} from './sidequests';
import BattleScreen from './play-battle';
import {RIVAL, RIVAL_SPOTS, beatenLines, challengeLines, lostLines, rivalLevel, rivalSeenId} from './rival';
import Adventure from './adventure';
import BossFight from './boss-fight';
import {BOND_LEVELS, COMPANIONS, COMPANION_ORDER, STARTERS, bondProgress, formName, nextForm, spriteOf, teamFor, type CompanionId} from './battle-rules';
import {giftsIn} from './sidequests';
import {playMusic, setSoundOn, sfx, soundOn, stopMusic} from './sound';

const W = WALK.width, H = WALK.height;
const ALL_SPOTS: [number, number][] = [...SPOTS, ARCHIVE_SPOT].map(([x, y]) => [x / 5, y / 5]);
const POS_KEY = 'play.position';
const SPEED = 30;             // map pixels a second
const NEAR = 6;               // how close to a shrine or a person to talk
const ENCOUNTER_STEP = 9;     // map pixels walked between chances of an encounter
const ENCOUNTER_CHANCE = 0.16;

/** The walkable map, decoded once: 1 where the avatar may stand. */
const WALKABLE = (() => {
 const grid = new Uint8Array(W * H);
 WALK.rows.forEach((row, y) => { let x = 0, on = 0; for (const n of row.split('.').map(Number)) { if (on) grid.fill(1, y * W + x, y * W + x + n); x += n; on ^= 1; } });
 return grid;
})();
const walkable = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && WALKABLE[Math.floor(y) * W + Math.floor(x)] === 1;
const nearest = (x: number, y: number) => ALL_SPOTS.reduce((best, [sx, sy], i) => { const d = (sx - x) ** 2 + (sy - y) ** 2; return d < best.d ? {i, d} : best; }, {i: 0, d: Infinity}).i;

// Where the people of a region stand, around its shrine (the same order every visit).
const PERSON_OFFSETS: [number, number][] = [[-9, 3], [9, 4], [-4, -9], [6, -8], [-12, -4]];

// What the people look like: avatars from the same layers as the learner's, so they belong to the world.
export const LOOKS: Partial<Record<NpcId, Avatar>> = {
 moss: {skin: 'umber', hair: 'curly', hair_colour: 'grey', outfit: 'moss', item: 'lantern', outfit_style: 'robe', hat: 'none', eyes: 'green'},
 hollis: {skin: 'peach', hair: 'short', hair_colour: 'brown', outfit: 'amber', item: 'lantern', outfit_style: 'jacket', hat: 'beanie', eyes: 'blue'},
 oriel: {skin: 'bronze', hair: 'long', hair_colour: 'black', outfit: 'slate', item: 'map', outfit_style: 'tunic', hat: 'none', eyes: 'brown'},
 fen: {skin: 'sand', hair: 'bun', hair_colour: 'blond', outfit: 'moss', item: 'none', outfit_style: 'hoodie', hat: 'none', eyes: 'green'},
 brindle: {skin: 'honey', hair: 'short', hair_colour: 'auburn', outfit: 'clay', item: 'key', outfit_style: 'tunic', hat: 'none', eyes: 'amber'},
 sela: {skin: 'umber', hair: 'long', hair_colour: 'teal', outfit: 'plum', item: 'wand', outfit_style: 'robe', hat: 'none', eyes: 'violet'},
 tamsin: {skin: 'peach', hair: 'bun', hair_colour: 'auburn', outfit: 'clay', item: 'shield', outfit_style: 'jacket', hat: 'goggles', eyes: 'green'},
 dov: {skin: 'bronze', hair: 'short', hair_colour: 'black', outfit: 'slate', item: 'key', outfit_style: 'jacket', hat: 'headphones', eyes: 'brown'},
 ansel: {skin: 'sand', hair: 'curly', hair_colour: 'brown', outfit: 'moss', item: 'map', outfit_style: 'tunic', hat: 'none', eyes: 'blue'},
 wren: {skin: 'honey', hair: 'long', hair_colour: 'blond', outfit: 'slate', item: 'lantern', outfit_style: 'hoodie', hat: 'goggles', eyes: 'blue'},
 ren: {skin: 'umber', hair: 'short', hair_colour: 'teal', outfit: 'plum', item: 'wand', outfit_style: 'hoodie', hat: 'none', eyes: 'violet'},
 ilse: {skin: 'peach', hair: 'bun', hair_colour: 'grey', outfit: 'amber', item: 'shield', outfit_style: 'robe', hat: 'none', eyes: 'amber'},
 corvane: {skin: 'sand', hair: 'long', hair_colour: 'grey', outfit: 'slate', item: 'key', outfit_style: 'robe', hat: 'wizard', eyes: 'violet'},
 marlo: {skin: 'bronze', hair: 'curly', hair_colour: 'black', outfit: 'amber', item: 'map', outfit_style: 'jacket', hat: 'none', eyes: 'brown'},
 lark: {skin: 'sand', hair: 'short', hair_colour: 'blond', outfit: 'plum', item: 'scroll', outfit_style: 'tunic', hat: 'none', eyes: 'green'},
 tumble: {skin: 'honey', hair: 'curly', hair_colour: 'auburn', outfit: 'moss', item: 'none', outfit_style: 'hoodie', hat: 'beanie', eyes: 'brown'},
};
const DEFAULT_LOOK: Avatar = {skin: 'peach', hair: 'short', hair_colour: 'brown', outfit: 'plum', item: 'lantern', outfit_style: 'robe', hat: 'wizard', eyes: 'brown'};

type RegionState = 'done' | 'started' | 'open' | 'soon';
function stateOf(u: Unit | undefined, done: string[], i: number, units: Unit[]): RegionState {
 if (i === ALL_SPOTS.length - 1) return units[SPOTS.length - 1] && stateOf(units[SPOTS.length - 1], done, SPOTS.length - 1, units) === 'done' ? 'started' : 'soon';
 if (!u || u.status !== 'released') return 'soon';
 const n = u.lessons.filter(l => done.includes(l.id)).length;
 return u.lessons.length && n === u.lessons.length ? 'done' : n ? 'started' : 'open';
}

/** A town is on the learner's map once they have reached it: the first, any they have started, and the next
 * one after a town where they have finished a lesson. The rest show as ??? until Moss charts them. */
function charted(i: number, units: Unit[], done: string[]): boolean {
 if (i === 0) return true;
 const st = stateOf(units[i], done, i, units);
 if (st === 'started' || st === 'done') return true;
 if (st === 'soon') return i === ALL_SPOTS.length - 1 ? false : false;
 const prev = stateOf(units[i - 1], done, i - 1, units);
 return prev === 'started' || prev === 'done';
}

type Line = {who: SpeakerId; text: string};
const COMPANION_SPEAKERS = ['pip', 'wick', 'nori', 'quill'];
// Corvane, when a town wakes: what he says, and what Pip says back. {town} is the town's name.
export const TAUNTS: [string, string][] = [
 ['So {town} hums again. Enjoy it, apprentice. Every program you run is one more that can break.', 'Don\'t listen to him! Things break, so we test them. Onward!'],
 ['You\'re quick. I was quick once, too. {town} will go grey again, you\'ll see.', 'Not while we\'re here. Come on, the next town needs us.'],
 ['Another town awake. Each one you wake is one more for me to quiet.', 'He keeps saying that. He keeps being wrong. Let\'s go!'],
];
const SEEN_KEY = 'play.charted';
function readSeen(): string[] { try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]'); } catch { return []; } }
function saveSeen(ids: string[]) { try { localStorage.setItem(SEEN_KEY, JSON.stringify(ids)); } catch { /* private mode: Moss may repeat himself */ } }

type Thing = {kind: 'shrine'; region: number} | {kind: 'person'; region: number; npc: NpcId} | {kind: 'buddy'; region: number} | {kind: 'rival'; region: number};

export default function Play() {
 const {user, awards, loading} = useAccount();
 const {catalog} = useCatalog();
 const student = user?.role === 'student';
 // Finished lessons: from the account, refreshed in place after a lesson played inside the game.
 const [fresh, setFresh] = useState<string[] | null>(null);
 const done = fresh ?? awards?.completed ?? [];
 const [lesson, setLesson] = useState<string | null>(null), [boss, setBoss] = useState<string | null>(null);
 const refresh = useCallback(() => { fetch('/api/awards').then(r => r.ok ? r.json() : null).then(a => { if (a?.completed) setFresh(a.completed); }).catch(() => {}); }, []);
 const units = useMemo(() => catalog?.courses.find(c => c.id === 'py')?.units.slice(0, SPOTS.length) ?? [], [catalog]);
 const [look, setLook] = useState<Avatar>(DEFAULT_LOOK);
 useEffect(() => { if (student) fetch('/api/profile').then(r => r.ok ? r.json() : null).then(p => { if (p?.avatar) setLook(p.avatar); }).catch(() => {}); }, [student]);
 const [journal, setJournal] = useState<Journal>({});
 useEffect(() => setJournal(readJournal()), []);

 // Moss, the village inventor, is the learner's mentor: he says when a new town is charted on the map, and
 // when enough of Python Foundations is done to open another course. Each message is said once (this browser).
 const [mentor, setMentor] = useState<Line[]>([]);
 useEffect(() => {
  if (!catalog || !units.length || loading) return;
  const seen = readSeen(), first = !seen.length, lines: Line[] = [], ids: string[] = [];
  const unitDone = (id: string) => { const u = catalog.courses.flatMap(c => c.units).find(x => x.id === id); return !!u && u.lessons.length > 0 && u.lessons.every(l => done.includes(l.id)); };
  if (first) lines.push({who: 'moss', text: `Welcome to the archipelago${student ? '' : ', traveller'}! I'm Moss. The Hush has frozen every town here, and code is what wakes them up. Walk with the arrow keys or WASD, or tap where you want to go. Step up to a shrine or a person and press E.`});
  ALL_SPOTS.forEach((_, i) => {
   const id = `town:${i}`;
   if (!charted(i, units, done)) return;
   ids.push(id);
   if (!first && !seen.includes(id) && i > 0) lines.push({who: 'moss', text: `Good news! Your work in ${PLACES[i - 1]} has opened the way to ${i === ALL_SPOTS.length - 1 ? ARCHIVE.name : PLACES[i]}. I've added it to your map. It's well worth exploring.`});
  });
  for (const c of catalog.courses) {
   if (c.id === 'py' || c.status !== 'released') continue;
   const ready = c.prerequisites.required.every(r => catalog.courses.some(x => x.id === r) ? catalog.courses.find(x => x.id === r)!.units.every(u => unitDone(u.id)) : unitDone(r));
   if (!ready) continue;
   const id = `course:${c.id}`; ids.push(id);
   if (!seen.includes(id)) lines.push({who: 'moss', text: `You've learned enough Python to start a whole new land: ${c.title}. You'll find it under Lessons. I can't wait to hear what you make of it.`});
  }
  // Restored towns: the chapter's ending, then Corvane, then Pip.
  ALL_SPOTS.forEach((_, i) => {
   if (i >= SPOTS.length || stateOf(units[i], done, i, units) !== 'done') return;
   const id = `restored:${i}`; ids.push(id);
   if (first || seen.includes(id)) return;
   const story = regionFor(units[i].id), [taunt, reply] = TAUNTS[i % TAUNTS.length];
   if (story) lines.push(...story.outro);
   lines.push({who: 'corvane', text: taunt.replace('{town}', PLACES[i])}, {who: 'pip', text: reply});
  });
  saveSeen([...new Set([...seen, ...ids])]);
  if (lines.length) { setMentor(lines); if (!first) sfx('fanfare'); }
 }, [catalog, units, done.length, loading, student]); // eslint-disable-line react-hooks/exhaustive-deps

 // Mutable game state lives in refs, so the frame loop does not re-render React 60 times a second.
 const pos = useRef({x: ALL_SPOTS[0][0] + 4, y: ALL_SPOTS[0][1] + 3}), pip = useRef({x: ALL_SPOTS[0][0], y: ALL_SPOTS[0][1] + 3});
 // Survives the frame loop restarting (it restarts when the game pauses for a dialog).
 const loopState = useRef({region: -1, frame: 0});
 const keys = useRef(new Set<string>()), target = useRef<{x: number; y: number} | null>(null), walked = useRef(0), facing = useRef(1);
 const root = useRef<HTMLDivElement>(null), map = useRef<HTMLDivElement>(null), me = useRef<HTMLDivElement>(null), buddy = useRef<HTMLImageElement>(null);
 const [scale, setScale] = useState(6), [mounted, setMounted] = useState(false);
 const [region, setRegion] = useState(0), [near, setNear] = useState<Thing | null>(null), [open, setOpen] = useState<Thing | null>(null);
 const [battle, setBattle] = useState<{unit: string; wild: boolean; rival?: number; finale?: boolean} | null>(null), [flash, setFlash] = useState(false), [toast, setToast] = useState('');
 const [sound, setSound] = useState(false);
 useEffect(() => { setSound(soundOn()); if (soundOn()) playMusic(0); return () => stopMusic(); }, []);
 const [travel, setTravel] = useState(false), [faceLeft, setFaceLeft] = useState(false), [teamOpen, setTeamOpen] = useState(false);
 const paused = !!(open || battle || travel || teamOpen || lesson || boss || mentor.length);

 const studied = useCallback((i: number) => !!units[i] && units[i].lessons.some(l => done.includes(l.id)), [units, done]);
  // Kit, the rival, waits in each town where the learner has finished a lesson, until they beat her there.
 const [rivalBeat, setRivalBeat] = useState(0), [stilled, setStilled] = useState(false);
 useEffect(() => setStilled(readSeen().includes('finale')), []);
 const rivals = useMemo(() => !student ? [] : ALL_SPOTS.slice(0, SPOTS.length).flatMap(([sx, sy], i) => {
  if (!units[i] || !charted(i, units, done) || !units[i].lessons.some(l => done.includes(l.id)) || readSeen().includes(rivalSeenId(i))) return [];
  const spot = RIVAL_SPOTS.find(([ox, oy]) => walkable(sx + ox, sy + oy + 1)) ?? RIVAL_SPOTS[0];
  return [{i, x: sx + spot[0], y: sy + spot[1]}];
 }), [student, units, done, rivalBeat]); // eslint-disable-line react-hooks/exhaustive-deps
 // Something to do once the current talk ends (Kit challenges, then the battle starts).
 const afterTalk = useRef<(() => void) | null>(null);
 useEffect(() => { if (!mentor.length && afterTalk.current) { const go = afterTalk.current; afterTalk.current = null; go(); } }, [mentor.length]);
  const people = useMemo(() => ALL_SPOTS.map((_, i) => i < SPOTS.length && units[i] && charted(i, units, done) ? peopleIn(units[i].id, stateOf(units[i], done, i, units)).map(p => p.npc) : []), [units, done]);

 // Start where the learner left off: the first region not finished.
 useEffect(() => {
  if (!units.length) return;
  // Back where the learner left off (kept in this browser), or else at the first town not finished.
  try { const saved = JSON.parse(localStorage.getItem(POS_KEY) ?? "null"); if (saved && walkable(saved.x, saved.y)) { pos.current = saved; pip.current = {x: saved.x - 5, y: saved.y + 1}; setRegion(nearest(saved.x, saved.y)); return; } } catch { /* start fresh */ }
  const i = Math.max(0, units.findIndex((u, k) => stateOf(u, done, k, units) !== 'done'));
  pos.current = {x: ALL_SPOTS[i][0] + 4, y: ALL_SPOTS[i][1] + 4}; pip.current = {x: ALL_SPOTS[i][0], y: ALL_SPOTS[i][1] + 4};
  setRegion(i);
 }, [units.length]); // eslint-disable-line react-hooks/exhaustive-deps

 useEffect(() => { setMounted(true); const fit = () => setScale(Math.max(5, Math.min(11, Math.floor(window.innerHeight / 62)))); fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }, []);
 useEffect(() => { if (mounted && !paused) root.current?.focus(); }, [mounted, paused]);

 const startBattle = useCallback((unit: string, wild: boolean) => {
  sfx('encounter');
  keys.current.clear(); target.current = null;
  setFlash(true); window.setTimeout(() => { setFlash(false); setBattle({unit, wild}); }, 450);
 }, []);

 // The frame loop: move, follow, collide, look for encounters and things nearby, and place the camera.
 useEffect(() => {
  if (!mounted) return;
  let last = performance.now(), lastNear = '';
  const track = loopState.current;
  const tick = (now: number) => {
   const dt = Math.min(0.05, (now - last) / 1000); last = now;
   const k = keys.current;
   let dx = (k.has('ArrowRight') || k.has('d') ? 1 : 0) - (k.has('ArrowLeft') || k.has('a') ? 1 : 0);
   let dy = (k.has('ArrowDown') || k.has('s') ? 1 : 0) - (k.has('ArrowUp') || k.has('w') ? 1 : 0);
   if (!dx && !dy && target.current) {
    const tx = target.current.x - pos.current.x, ty = target.current.y - pos.current.y, d = Math.hypot(tx, ty);
    if (d < 0.8) target.current = null; else { dx = tx / d; dy = ty / d; }
   }
   const moving = !paused && (dx || dy);
   if (moving) {
    const len = Math.hypot(dx, dy), step = SPEED * dt;
    const nx = pos.current.x + dx / len * step, ny = pos.current.y + dy / len * step;
    const before = {...pos.current};
    if (walkable(nx, ny)) pos.current = {x: nx, y: ny};
    else if (walkable(nx, pos.current.y)) pos.current = {...pos.current, x: nx};
    else if (walkable(pos.current.x, ny)) pos.current = {...pos.current, y: ny};
    else target.current = null;
    const moved = Math.hypot(pos.current.x - before.x, pos.current.y - before.y);
    if (dx) { const left = dx < 0; if (left !== (facing.current < 0)) { facing.current = left ? -1 : 1; setFaceLeft(left); } }
    // Encounters: only in a region with a finished lesson, away from its shrine, for a signed-in learner.
    const i = nearest(pos.current.x, pos.current.y), [sx, sy] = ALL_SPOTS[i];
    if (student && studied(i) && CREATURE_NAMES[units[i]?.id] && Math.hypot(pos.current.x - sx, pos.current.y - sy) > NEAR + 3) {
     walked.current += moved;
     if (walked.current > ENCOUNTER_STEP) { walked.current = 0; if (Math.random() < ENCOUNTER_CHANCE) startBattle(units[i].id, true); }
    }
   }
   // Pip trots a little behind.
   const px = pos.current.x - 5 * facing.current, py = pos.current.y + 1;
   pip.current = {x: pip.current.x + (px - pip.current.x) * Math.min(1, dt * 5), y: pip.current.y + (py - pip.current.y) * Math.min(1, dt * 5)};
   // Region and the nearest thing to talk to.
   const i = nearest(pos.current.x, pos.current.y);
   if (i !== track.region) {
    const arriving = track.region !== -1;   // not the first placement on load
    track.region = i; setRegion(i);
    if (arriving) { setToast(i === ALL_SPOTS.length - 1 ? ARCHIVE.name : PLACES[i]); window.setTimeout(() => setToast(''), 2200); }
    // The first time in a charted town, its arrival scene plays (story.ts), once per browser.
    const id = `visited:${i}`, seen = readSeen();
    if (arriving && !seen.includes(id) && charted(i, units, done)) {
     saveSeen([...seen, id]);
     const lines: Line[] = i === ALL_SPOTS.length - 1 ? (stateOf(undefined, done, i, units) === 'soon' ? [] : ARCHIVE.intro) : regionFor(units[i]?.id)?.intro ?? [];
     if (lines.length) { keys.current.clear(); target.current = null; setMentor(lines); }
    }
   }
   let thing: Thing | null = null;
   const [sx, sy] = ALL_SPOTS[i];
   if (Math.hypot(pos.current.x - sx, pos.current.y - sy) < NEAR) thing = {kind: 'shrine', region: i};
   people[i]?.forEach((npc, n) => { const [ox, oy] = PERSON_OFFSETS[n % PERSON_OFFSETS.length]; if (Math.hypot(pos.current.x - sx - ox, pos.current.y - sy - oy) < NEAR - 1.5) thing = {kind: 'person', region: i, npc}; });
   rivals.forEach(r => { if (r.i === i && Math.hypot(pos.current.x - r.x, pos.current.y - r.y) < NEAR - 1.5) thing = {kind: 'rival', region: i}; });
   if (!thing && Math.hypot(pos.current.x - pip.current.x, pos.current.y - pip.current.y) < 6 && !moving) thing = {kind: 'buddy', region: i};
   const key = thing ? JSON.stringify(thing) : '';
   if (key !== lastNear) { lastNear = key; setNear(thing); }
   // Draw: the camera follows, clamped to the map; sprites are placed by transform.
   const s = scale, vw = root.current?.clientWidth ?? 800, vh = root.current?.clientHeight ?? 600;
   const camX = W * s <= vw ? (W * s - vw) / 2 : Math.max(0, Math.min(W * s - vw, pos.current.x * s - vw / 2));
   const camY = H * s <= vh ? (H * s - vh) / 2 : Math.max(0, Math.min(H * s - vh, pos.current.y * s - vh / 2));
   if (map.current) {
    map.current.style.transform = `translate(${-camX}px, ${-camY}px)`;
    if (map.current.dataset.scale !== String(s)) { map.current.style.width = `${W * s}px`; map.current.style.height = `${H * s}px`; map.current.dataset.scale = String(s); root.current?.style.setProperty('--px', `${s}px`); }
   }
   if (me.current) me.current.style.transform = `translate(${pos.current.x * s}px, ${pos.current.y * s}px)`;
   if (buddy.current) buddy.current.style.transform = `translate(${pip.current.x * s}px, ${pip.current.y * s}px)`;
   me.current?.classList.toggle('walking', !!moving);
   track.frame++;
   if (track.frame % 60 === 0) { try { localStorage.setItem(POS_KEY, JSON.stringify({x: Math.round(pos.current.x * 10) / 10, y: Math.round(pos.current.y * 10) / 10})); } catch { /* private mode */ } }
   raf = requestAnimationFrame(tick);
  };
  let raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
 }, [mounted, paused, scale, people, rivals, student, studied, units, startBattle]);

 // Place the map, shrines and people once per scale (CSSOM, not style attributes).
 const placeAt = (x: number, y: number) => (el: HTMLElement | null) => { if (el) el.style.transform = `translate(${x * scale}px, ${y * scale}px)`; };

 function onKey(e: ReactKey<HTMLDivElement>, down: boolean) {
  if (paused) return;   // a lesson, a dialog or a battle has the keys
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(k)) { e.preventDefault(); if (down) keys.current.add(k); else keys.current.delete(k); target.current = null; }
  else if (down && (k === 'e' || k === 'Enter' || k === ' ') && near) { e.preventDefault(); keys.current.clear(); act(near); }
 }
 /** Talk to Pip, or open a shrine or a person. */
 function act(t: Thing) {
  if (t.kind === 'rival') {
   keys.current.clear(); target.current = null;
   afterTalk.current = () => { sfx('encounter'); setFlash(true); window.setTimeout(() => { setFlash(false); setBattle({unit: units[t.region].id, wild: false, rival: t.region}); }, 450); };
   setMentor(challengeLines(t.region)); return;
  }
  if (t.kind !== 'buddy') { setOpen(t); return; }
  const u = units[t.region], st = stateOf(u, done, t.region, units), creature = u ? CREATURE_NAMES[u.id] : undefined, town = t.region === ALL_SPOTS.length - 1 ? ARCHIVE.name : PLACES[t.region];
  const line = st === 'done' ? `${town} is wide awake, and that was you! Where shall we go next? Press Map to fast travel.`
   : st === 'started' && creature ? `I can smell a ${creature} in the grass around here. Let's find it, or battle it at the shrine. My claws are ready!`
   : st === 'open' ? `${town} is still grey. The shrine has its first lesson: one program, and the lights come back.`
   : 'This way is still sealed. We will get there.';
  setMentor([{who: 'pip', text: line}]);
 }
 function onTap(e: React.PointerEvent<HTMLDivElement>) {
  if (paused || !map.current) return;
  const r = map.current.getBoundingClientRect();
  target.current = {x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale};
 }

 if (!mounted || loading) return <div className="play-root play-loading" role="status">Opening the world…</div>;
 const unitOf = (i: number) => units[i];
 const place = (i: number) => i === ALL_SPOTS.length - 1 ? ARCHIVE.name : PLACES[i];
 return <div className="play-root" ref={root} tabIndex={0} role="application" aria-label={`Play mode. You are in ${place(region)}. Arrow keys or W A S D walk; E talks or enters when something is near.`}
  onKeyDown={e => onKey(e, true)} onKeyUp={e => onKey(e, false)} onBlur={() => keys.current.clear()}>
  <div className="play-viewport" onPointerDown={onTap}>
   <div className="play-map" ref={map}>
    <img className="play-ground" src="/world/map.svg" alt="" draggable={false}/>
    {ALL_SPOTS.map(([x, y], i) => { const st = stateOf(unitOf(i), done, i, units), known = charted(i, units, done); return <div key={i} className={'play-shrine ' + st + (known ? '' : ' unknown')} ref={placeAt(x, y)} aria-hidden="true">
     <span className="shrine-stone">{!known ? '?' : i === ALL_SPOTS.length - 1 ? (st === 'soon' ? '🔒' : '✦') : st === 'done' ? '✓' : i + 1}</span>
     <span className="shrine-name">{known ? place(i) : '???'}</span></div>; })}
    {people.flatMap((list, i) => list.map((npc, n) => { const [ox, oy] = PERSON_OFFSETS[n % PERSON_OFFSETS.length], [sx, sy] = ALL_SPOTS[i]; return <div key={npc + i} className={'play-person' + (npc === 'corvane' ? ' villain' : '')} ref={placeAt(sx + ox, sy + oy)} aria-hidden="true">
     {questsFor(units[i]?.id ?? '', npc).some(q => questStatus(q, stateOf(units[i], done, i, units), journal) === 'available') && <span className="person-quest">!</span>}
     <AvatarPicture avatar={LOOKS[npc] ?? DEFAULT_LOOK} label={false}/>{NPCS[npc] && <span className="person-tag">{NPCS[npc].name}</span>}</div>; }))}
    {rivals.map(r => <div key={'rival' + r.i} className="play-person rival" ref={placeAt(r.x, r.y)} aria-hidden="true">
     <span className="person-quest">!</span><AvatarPicture avatar={RIVAL.look} label={false} flip/><img className="rival-pet sprite" src={spriteOf(RIVAL.companion, rivalLevel(r.i))} alt=""/><span className="person-tag">{RIVAL.name}</span></div>)}
    <img className="play-pip sprite" ref={buddy} src="/battle/pip.svg" alt="" aria-hidden="true"/>
    <div className="play-me" ref={me} aria-hidden="true"><AvatarPicture avatar={look} label={false} flip={faceLeft}/></div>
   </div>
  </div>

  <header className="play-hud">
   <div className="hud-me"><AvatarPicture avatar={look} label={false} still className="hud-face"/><div><strong>{place(region)}</strong><small>{awards ? `${awards.xp} XP · ${done.length} lessons` : student ? '' : 'Exploring as a guest: sign in to battle and save'}</small></div></div>
   <nav className="hud-buttons" aria-label="Game menu">
    <button type="button" onClick={() => setTravel(true)}>Map</button>
    <button type="button" onClick={() => setTeamOpen(true)}>Team</button><a href="/courses">Lessons</a><a href="/profile">Look</a>
    <button type="button" aria-pressed={sound} onClick={() => { setSoundOn(!sound); setSound(!sound); if (!sound) playMusic(0); }}>Sound {sound ? 'on' : 'off'}</button><a href="/">Exit</a>
   </nav>
  </header>
  {toast && <p className="play-toast" role="status">{toast}</p>}
  {near && !paused && <button type="button" className="play-prompt" onClick={() => act(near)}>
   <kbd>E</kbd> {near.kind === 'shrine' ? `Enter ${place(near.region)}` : near.kind === 'buddy' ? 'Talk to Pip' : near.kind === 'rival' ? `Talk to ${RIVAL.name}` : `Talk to ${NPCS[near.npc]?.name ?? 'them'}`}</button>}
  <p className="play-help" aria-hidden="true">Walk: arrow keys, WASD, or tap · Talk or enter: E</p>
  {flash && <div className="play-flash" aria-hidden="true"/>}

  {open && open.kind !== 'buddy' && open.kind !== 'rival' && <div className="play-dialog-back" role="dialog" aria-modal="true" aria-labelledby="play-dialog-title" onKeyDown={e => { if (e.key === 'Escape') setOpen(null); }}>
   <div className="play-dialog">
    {open.kind === 'shrine' && !charted(open.region, units, done) ? <><h2 id="play-dialog-title">An uncharted town</h2>
      <p>Moss hasn't charted this town yet. Finish a lesson in {PLACES[open.region - 1]} and he'll add it to your map.</p>
      <button type="button" className="btn" onClick={() => setOpen(null)} autoFocus>Back to the world</button></>
     : open.kind === 'shrine' ? <Shrine i={open.region} unit={unitOf(open.region)} state={stateOf(unitOf(open.region), done, open.region, units)} student={student} done={done} studied={studied(open.region)}
      onBattle={unit => { setOpen(null); startBattle(unit, false); }} onLesson={id => { setOpen(null); setLesson(id); }} onBoss={id => { setOpen(null); setBoss(id); }} stilled={stilled}
      onFinale={() => { setOpen(null); afterTalk.current = () => { sfx('encounter'); setFlash(true); window.setTimeout(() => { setFlash(false); setBattle({unit: units[SPOTS.length - 1]?.id ?? 'py.u12', wild: false, finale: true}); }, 450); }; setMentor(stilled ? [{who: 'pip', text: 'The Hush again? For practice? Let’s go!'}] : FINALE.before); }} onClose={() => setOpen(null)}/>
     : <><h2 id="play-dialog-title">{NPCS[open.npc]?.name}</h2>
      <RegionPeople unit={unitOf(open.region)?.id ?? ''} region={stateOf(unitOf(open.region), done, open.region, units)} journal={journal} first={open.npc}
       onMastered={q => setJournal(j => recordMastery(j, q.id))}/>
      <p><button type="button" className="btn" onClick={() => setOpen(null)}>Back to the world</button></p></>}
   </div>
  </div>}

  {travel && <div className="play-dialog-back" role="dialog" aria-modal="true" aria-labelledby="travel-title" onKeyDown={e => { if (e.key === 'Escape') setTravel(false); }}>
   <div className="play-dialog">
    <h2 id="travel-title">Fast travel</h2>
    <p className="muted">Jump to any region's shrine you can reach.</p>
    <ul className="travel-list">{ALL_SPOTS.map(([x, y], i) => { const st = stateOf(unitOf(i), done, i, units); return <li key={i}>
     <button type="button" className="btn" disabled={st === 'soon' || !charted(i, units, done)} onClick={() => { pos.current = {x: x + 4, y: y + 4}; pip.current = {x, y: y + 4}; setTravel(false); }}>
      {i < SPOTS.length ? `${i + 1}. ` : ''}{charted(i, units, done) ? place(i) : '??? (not charted yet)'}{st === 'done' ? ' ✓' : st === 'soon' ? ' (locked)' : ''}</button></li>; })}</ul>
    <button type="button" className="btn" onClick={() => setTravel(false)} autoFocus>Close</button>
   </div>
  </div>}

  {mentor.length > 0 && <div className={'play-talk who-' + mentor[0].who} role="dialog" aria-modal="true" aria-labelledby="mentor-name">
   {COMPANION_SPEAKERS.includes(mentor[0].who) ? <img className="talk-face sprite" src={`/battle/${mentor[0].who}.svg`} alt=""/>
    : mentor[0].who === 'kit' ? <AvatarPicture avatar={RIVAL.look} label={false} still className="talk-face"/>
    : LOOKS[mentor[0].who as NpcId] ? <AvatarPicture avatar={LOOKS[mentor[0].who as NpcId]!} label={false} still className="talk-face"/> : null}
   <div className="talk-box">
    <p id="mentor-name" className="talk-name">{mentor[0].who === 'narrator' ? 'The story' : SPEAKERS[mentor[0].who]?.name ?? 'Moss'} <small>{mentor[0].who === 'moss' ? 'your mentor' : mentor[0].who === 'corvane' ? 'the Archivist' : SPEAKERS[mentor[0].who]?.role ?? ''}</small></p>
    <p className={'talk-text' + (mentor[0].who === 'narrator' ? ' narration' : '')}>{mentor[0].text}</p>
    <button type="button" className="btn primary" autoFocus onClick={() => { sfx('blip'); setMentor(m => m.slice(1)); }}>{mentor.length > 1 ? 'Next' : 'Let\'s go!'}</button>
    {mentor.length > 2 && <button type="button" className="btn small talk-skip" onClick={() => setMentor([])}>Skip</button>}
   </div>
  </div>}
  {boss && <div className="play-lesson play-boss" role="dialog" aria-modal="true" aria-label="Boss fight">
   <div className="play-lesson-bar"><strong>Hushwarden</strong><button type="button" className="btn small" onClick={() => { setBoss(null); refresh(); }}>Back to the world</button></div>
   <div className="play-lesson-body wrap"><BossFight key={boss} id={boss}/></div>
  </div>}
  {lesson && <div className="play-lesson" role="dialog" aria-modal="true" aria-label="Lesson">
   <div className="play-lesson-bar"><strong>Lesson</strong><button type="button" className="btn small" onClick={() => { setLesson(null); refresh(); }}>Back to the world</button></div>
   <div className="play-lesson-body wrap"><Adventure key={lesson} preview={!student} lessonId={lesson} onSaved={refresh}/></div>
  </div>}
  {teamOpen && <TeamScreen student={student} journal={journal} onClose={() => setTeamOpen(false)}/>}
  {battle && <BattleScreen unit={battle.unit} wild={battle.wild} look={look} student={student}
   rival={battle.rival === undefined ? undefined : {name: RIVAL.name, companion: RIVAL.companion, level: rivalLevel(battle.rival), look: RIVAL.look}} finale={!!battle.finale}
   onExit={won => {
    const r = battle.rival; setBattle(null); walked.current = -30;
    if (battle.finale) { if (won && !stilled) { saveSeen([...new Set([...readSeen(), 'finale'])]); setStilled(true); setMentor(FINALE.after); sfx('fanfare'); } return; }
    if (r === undefined) return;
    if (won) { saveSeen([...new Set([...readSeen(), rivalSeenId(r)])]); setRivalBeat(n => n + 1); setMentor(beatenLines(r)); } else setMentor(lostLines());
   }}/>}
 </div>;
}

function Shrine({i, unit, state, student, done, studied, onBattle, onLesson, onBoss, onFinale, stilled, onClose}: {i: number; unit?: Unit; state: RegionState; student: boolean; done: string[]; studied: boolean; onBattle: (unit: string) => void; onLesson: (lesson: string) => void; onBoss: (boss: string) => void; onFinale: () => void; stilled: boolean; onClose: () => void}) {
 const archive = i === ALL_SPOTS.length - 1, story = unit ? regionFor(unit.id) : null;
 const next = unit?.lessons.find(l => !done.includes(l.id)), finished = unit ? unit.lessons.filter(l => done.includes(l.id)).length : 0;
 const creature = unit ? CREATURE_NAMES[unit.id] : undefined;
 return <>
  <p className="kicker">{archive ? 'after the keystone' : `region ${i + 1}`}</p>
  <h2 id="play-dialog-title">{archive ? ARCHIVE.name : PLACES[i]}{unit && !archive ? `: ${unit.title}` : ''}</h2>
  <p>{archive ? (state === 'soon' ? ARCHIVE.sealed : ARCHIVE.trouble) : story?.trouble ?? unit?.summary}</p>
  {unit && !archive && state !== 'soon' && <p className="muted">{finished} of {unit.lessons.length} lessons finished{state === 'done' ? ': this region is restored.' : '.'}</p>}
  <div className="actions">
   {next && state !== 'soon' && <button type="button" className="btn warm" onClick={() => onLesson(next.id)}>{finished ? 'Continue' : 'Start'} the lesson: {next.title}</button>}
   {next && state !== 'soon' && <a className="btn small" href={lessonHref(next.id, student)}>Open it as a page</a>}
   {creature && state !== 'soon' && (student && studied ? <button type="button" className="btn primary" onClick={() => onBattle(unit!.id)}>Battle the {creature}</button>
    : <span className="muted">{student ? `Finish a lesson here and the ${creature} will fight you.` : `Sign in to battle the ${creature}.`}</span>)}
   {unit && !archive && state === 'done' && <button type="button" className="btn" onClick={() => onBoss(`${unit.id}.boss`)}>Face the Hushwarden</button>}
   {unit && !archive && state !== 'done' && state !== 'soon' && <span className="muted">Restore every lesson here and the town's Hushwarden comes out to fight.</span>}
   {archive && state !== 'soon' && (student ? <button type="button" className="btn primary" onClick={onFinale}>{stilled ? 'Face the Hush again, for practice' : 'Face the Hush'}</button>
    : <span className="muted">Sign in to face the Hush.</span>)}
   {archive && stilled && <span className="muted">The Hush is stilled. The archipelago is awake.</span>}
   {archive && state !== 'soon' && <a className="btn" href="/world">Visit the Archive's people</a>}
   <button type="button" className="btn" onClick={onClose} autoFocus>Back to the world</button>
  </div>
 </>;
}

/** The team, inside the game: each companion's look, bond and next evolution, and the creatures freed. */
function TeamScreen({student, journal, onClose}: {student: boolean; journal: Journal; onClose: () => void}) {
 const [data, setData] = useState<{tamed: string[]; bonds: Partial<Record<CompanionId, number>>; creatures: {unit: string; name: string}[]} | null>(null);
 useEffect(() => { if (student) fetch('/api/review').then(r => r.ok ? r.json() : null).then(s => s && setData({tamed: s.tamed ?? [], bonds: s.bonds ?? {}, creatures: s.creatures ?? []})).catch(() => {}); }, [student]);
 let starter: CompanionId | null = null;
 try { const v = localStorage.getItem('arena.starter') as CompanionId | null; starter = v && STARTERS.includes(v) ? v : null; } catch { /* none */ }
 const team = data ? teamFor(data.tamed.length, giftsIn(journal), starter) : [];
 return <div className="play-dialog-back" role="dialog" aria-modal="true" aria-labelledby="team-title" onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
  <div className="play-dialog team-screen">
   <h2 id="team-title">Your team</h2>
   {!student ? <p>Sign in as a learner to gather a team.</p> : !data ? <p role="status">Calling your companions…</p> : <>
    <ul className="team-grid">{COMPANION_ORDER.map(id => { const has = team.includes(id), p = bondProgress(data.bonds[id] ?? 0), next = nextForm(id, p.level); return <li key={id} className={has ? 'has' : 'missing'}>
     {has ? <img className="sprite" src={spriteOf(id, p.level)} alt=""/> : <span className="team-unknown" aria-hidden="true">?</span>}
     <strong>{has ? formName(id, p.level) : 'Not met yet'}</strong>
     {has && <small>{'♥'.repeat(p.level)}{'♡'.repeat(4 - p.level)} {BOND_LEVELS[p.level].name}{team[0] === id ? ' · leads' : ''}</small>}
     {has && next && <small className="muted">Evolves into {next.name} at {BOND_LEVELS[next.at].name}</small>}
     {!has && COMPANIONS[id].gift && <small className="muted">A gift from {COMPANIONS[id].gift!.from}</small>}
    </li>; })}</ul>
    <h3>Creatures freed</h3>
    <ul className="team-grid small">{data.creatures.map(c => { const has = data.tamed.includes(c.unit); return <li key={c.unit} className={has ? 'has' : 'missing'}>
     <img className={'sprite' + (has ? '' : ' hushed')} src={`/battle/creatures/${c.unit}.svg`} alt=""/><small>{has ? c.name : '???'}</small></li>; })}</ul>
   </>}
   <p><button type="button" className="btn" onClick={onClose} autoFocus>Back to the world</button> <a className="btn small" href="/practice">Open the arena</a></p>
  </div>
 </div>;
}
