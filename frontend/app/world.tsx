'use client';
// The overworld (/world): Python Foundations as an island chain, one region per unit, joined by a path.
// The learner's own avatar (app/avatar.tsx) walks the pixel map (public/world/map.svg, drawn by
// art/sculpt/worldmap.py) with the arrow keys or a click, Pip trotting behind; each region says how far its lessons have got and
// links to its next lesson and to the Practice Arena. It reads only the catalog and the learner's own
// completed lessons. People in each region talk and give sidequests (app/npc-talk.tsx, app/sidequests.ts);
// mastered sidequests are kept in this browser's journal, never sent to the server.
import {useEffect, useState, type KeyboardEvent} from 'react';
import AvatarPicture, {type Avatar} from './avatar';
import {lessonHref, useCatalog, type Unit} from './catalog-data';
import RegionPeople from './npc-talk';
import {NPCS, QUESTS, type Journal, questStatus, readJournal, recordMastery} from './sidequests';
import {COMPANIONS, ELEMENT_TEXT} from './battle-rules';
import {StoryScene} from './story-scene';
import {CREATURE_NAMES, pictureOf} from './creatures';
import {ARCHIVE, regionFor} from './story';

// Where each unit sits on the map (viewBox 1000 x 620), in path order.
export const SPOTS: [number, number][] = [[110, 520], [250, 470], [380, 520], [500, 440], [420, 330], [270, 300], [150, 210], [290, 120], [450, 170], [600, 250], [740, 180], [870, 90]];
// Region names follow the story (app/story.ts, docs/plan/story.md, handoff 66).
export const PLACES = ['Firstlight Village', 'Tallywater Shoals', 'The Wheelwood', 'Hoardhollow Keep', 'Callwing Cliffs', 'Cinderbridge Market', 'Gearwharf Harbor', 'Ferrymoor', 'The Drowned Stacks', 'Signalspire', 'The Kindred Forge', 'The Keystone', ARCHIVE.name];
// After the twelve units: Corvane's Quiet Archive, a region with no lessons of its own. It unseals once the
// Keystone (unit 12) is restored, and its people teach sorting, the first topic no unit covers yet.
export const ARCHIVE_ID = 'py.archive';
export const ARCHIVE_SPOT: [number, number] = [920, 300];
const archiveUnit = (open: boolean): Unit => ({id: ARCHIVE_ID, title: 'Sorting the catalogue', status: open ? 'released' : 'coming_soon', lessons: [],
 summary: open ? `${ARCHIVE.trouble} Three people here have sidequests on sorting: sorted() and .sort(), sorting by a key, how a sort works step by step, and why sorted lists are fast to search.` : ARCHIVE.sealed});

export type RegionState = 'done' | 'started' | 'open' | 'soon';
export function regionState(unit: Unit, done: string[]): RegionState {
 if (unit.status !== 'released') return 'soon';
 if (unit.id === ARCHIVE_ID) return 'started';
 const finished = unit.lessons.filter(l => done.includes(l.id)).length;
 return unit.lessons.length > 0 && finished === unit.lessons.length ? 'done' : finished > 0 ? 'started' : 'open';
}
const STATE_TEXT: Record<RegionState, string> = {done: 'Restored: every lesson finished', started: 'In progress', open: 'Not started', soon: 'Coming soon'};
const stateText = (unit: Unit, s: RegionState) => unit.id !== ARCHIVE_ID ? STATE_TEXT[s] : s === 'soon' ? 'Sealed until the Keystone is restored' : 'Unsealed';
const SPOT_OF = (i: number): [number, number] => SPOTS[i] ?? ARCHIVE_SPOT;

const DEFAULT_LOOK: Avatar = {skin: 'peach', hair: 'short', hair_colour: 'brown', outfit: 'plum', item: 'lantern', outfit_style: 'robe', hat: 'wizard', eyes: 'brown'};

export default function World({student, done}: {student: boolean; done: string[]}) {
 const {catalog, error} = useCatalog();
 // A signed-in learner walks as their own avatar; anyone else as a default one. The profile is only read.
 const [look, setLook] = useState<Avatar>(DEFAULT_LOOK);
 useEffect(() => { if (student) fetch('/api/profile').then(r => r.ok ? r.json() : null).then(p => { if (p?.avatar) setLook(p.avatar); }).catch(() => {}); }, [student]);
 // Facing: the walker turns to face the way it last walked.
 const [facingLeft, setFacingLeft] = useState(false);
 // Wild encounters: walking into a region where a lesson is finished sometimes startles its creature.
 // Only an invitation to a region battle (/practice?unit=...); nothing is lost by saying not now.
 const [wild, setWild] = useState<string | null>(null);
 const course = catalog?.courses.find(c => c.id === 'py')?.units.slice(0, SPOTS.length) ?? [];
 const keystone = course[SPOTS.length - 1];
 const units = course.length ? [...course, archiveUnit(!!keystone && regionState(keystone, done) === 'done')] : [];
 const [scene, setScene] = useState<false | 'intro' | 'outro'>(false);
 // Pip starts at the first region that is not finished.
 const start = Math.max(0, units.findIndex(u => regionState(u, done) !== 'done'));
 const [at, setAt] = useState<number | null>(null);
 const [journal, setJournal] = useState<Journal>({});
 useEffect(() => setJournal(readJournal()), []);
 useEffect(() => { if (units.length && at === null) setAt(start); }, [units.length, start, at]);
 if (error) return <p className="notice" role="alert">{error}</p>;
 if (!catalog || at === null) return <p role="status">Opening the map…</p>;
 const here = units[at], state = regionState(here, done);
 const finished = here.lessons.filter(l => done.includes(l.id)).length;
 const next = here.lessons.find(l => !done.includes(l.id));
 const walk = (to: number) => {
  const next = Math.max(0, Math.min(units.length - 1, to)), [nx] = SPOT_OF(next), [cx] = SPOT_OF(at!);
  if (nx !== cx) setFacingLeft(nx < cx);
  const u = units[next], met = !!u && u.lessons.some(l => done.includes(l.id)) && !!CREATURE_NAMES[u.id];
  setWild(student && met && next !== at && Math.random() < 0.5 ? u.id : null);
  setScene(false); setAt(next);
 };
 function keys(e: KeyboardEvent<HTMLDivElement>) {
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); walk(at! + 1); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); walk(at! - 1); }
  else if (e.key === 'Home') { e.preventDefault(); walk(0); }
  else if (e.key === 'End') { e.preventDefault(); walk(units.length - 1); }
 }
 const [px, py] = SPOT_OF(at), archive = here.id === ARCHIVE_ID;
 return <section className="world" aria-labelledby="world-title">
  <p className="kicker">the archipelago</p>
  <h1 id="world-title">Python Foundations map</h1>
  <p className="lead">Each island is a unit. Walk along the path with the arrow keys or by clicking a region, then start its next lesson or battle its creature in the arena.</p>
  <div className="world-map" tabIndex={0} role="group" aria-label={`Map. You are at ${PLACES[at]}, ${archive ? 'after the last unit' : `unit ${at + 1}`}: ${here.title}. Arrow keys walk along the path.`} onKeyDown={keys}>
   <img className="world-art" src="/world/map.svg" alt=""/>
   <ol className="world-spots">{units.map((u, i) => { const s = regionState(u, done), waiting = QUESTS.filter(q => q.unit === u.id && questStatus(q, s, journal) === 'available').length; const [sx, sy] = SPOT_OF(i), last = u.id === ARCHIVE_ID; return <li key={u.id} className={`world-spot s-${sx}-${sy}`}>
    <button type="button" className={'world-node ' + s + (i === at ? ' here' : '')} aria-current={i === at ? 'location' : undefined} onClick={() => walk(i)}
     aria-label={`${last ? 'After the last unit' : `Unit ${i + 1}`}, ${PLACES[i]}: ${u.title}. ${stateText(u, s)}.${waiting ? ` ${waiting === 1 ? 'A sidequest is' : `${waiting} sidequests are`} waiting.` : ''}`}>
     <span aria-hidden="true">{last ? (s === 'soon' ? '🔒' : '✦') : s === 'done' ? '✓' : i + 1}</span>{waiting ? <span className="world-quest" aria-hidden="true">!</span> : null}</button>
    <span className="world-label" aria-hidden="true">{PLACES[i]}</span></li>; })}</ol>
   {wild === here.id && <img className={`world-wild at-${px}-${py}`} src={pictureOf(here.id)} alt="" aria-hidden="true"/>}
   <div className={`world-pip world-walker at-${px}-${py}`} aria-hidden="true">
    <img className="walker-pip sprite" src="/battle/pip.svg" alt=""/>
    <AvatarPicture avatar={look} label={false} flip={facingLeft} className="walker-me"/>
   </div>
  </div>
  <article className="world-panel" aria-live="polite" aria-labelledby="region-title">
   <img className="region-backdrop" src={`/battle/stages/${here.id}.svg`} alt=""/>
   <p className="kicker">{archive ? 'after the keystone' : `unit ${at + 1}`} · {stateText(here, state).toLowerCase()}</p>
   <h2 id="region-title">{PLACES[at]}: {here.title}</h2>
   <p>{here.summary}</p>
   {state !== 'soon' && !archive && <p className="muted">{finished} of {here.lessons.length} lessons finished.</p>}
   {archive && state !== 'soon' && (scene ? <StoryScene lines={ARCHIVE.intro} title={ARCHIVE.name} onClose={() => setScene(false)} focus/>
    : <p><button type="button" className="btn small" onClick={() => setScene('intro')}>Play the scene: behind the grey door</button></p>)}
   {!archive && state !== 'soon' && regionFor(here.id) && (scene
    ? <StoryScene lines={scene === 'outro' ? regionFor(here.id)!.outro : regionFor(here.id)!.intro} title={scene === 'outro' ? `${regionFor(here.id)!.name}: the end of the chapter` : regionFor(here.id)!.name} onClose={() => setScene(false)} focus/>
    : <p className="world-scenes"><span className="muted">{regionFor(here.id)!.trouble}</span> <button type="button" className="btn small" onClick={() => setScene('intro')}>Play the arrival scene</button>
     {state === 'done' && <button type="button" className="btn small" onClick={() => setScene('outro')}>Play the chapter's ending</button>}</p>)}
   {wild === here.id && <div className="wild-alert" role="status">
    <p><strong>A wild {CREATURE_NAMES[here.id]} jumps out of the grass, grey with the Hush!</strong> Three quick questions from this region could free it.</p>
    <div className="actions"><a className="btn warm" href={`/practice?unit=${here.id}`}>Fight it</a><button type="button" className="btn small" onClick={() => setWild(null)}>Not now</button></div>
   </div>}
   <div className="actions">
    {next && state !== 'soon' && <a className="btn primary" href={lessonHref(next.id, student)}>{finished ? 'Continue' : 'Start'}: {next.title}</a>}
    {student && finished > 0 && !archive && <a className="btn" href={`/practice?unit=${here.id}`}>Battle {CREATURE_NAMES[here.id] ? `the ${CREATURE_NAMES[here.id]}` : 'in the arena'}</a>}
    <button type="button" className="btn" onClick={() => walk(at - 1)} disabled={at === 0}>Walk back</button>
    <button type="button" className="btn" onClick={() => walk(at + 1)} disabled={at === units.length - 1}>Walk on</button>
   </div>
   {!(archive && state === 'soon') && <RegionPeople key={here.id} unit={here.id} region={state} journal={journal} onMastered={q => setJournal(j => recordMastery(j, q.id))}/>}
  </article>
  <QuestJournal journal={journal}/>
 </section>;
}

/** The collectible shelf: every keepsake, in map order. Ones not yet earned show who gives them and where. */
function QuestJournal({journal}: {journal: Journal}) {
 const kept = QUESTS.filter(q => journal[q.id]).length;
 const gifts = QUESTS.filter(q => q.gift);
 return <section className="journal" aria-labelledby="journal-title">
  <h2 id="journal-title">Keepsake shelf</h2>
  <p className="muted">{kept} of {QUESTS.length} keepsakes collected. Sidequests are optional practice: they give keepsakes, not XP, and the shelf is kept in this browser.</p>
  <ul className="keepsakes">{QUESTS.map(q => { const has = !!journal[q.id], place = q.unit === ARCHIVE_ID ? ARCHIVE.name : PLACES[Number(q.unit.split('.u')[1]) - 1];
   return <li key={q.id} className={has ? 'has' : 'missing'}>
    <span className="keepsake-icon" aria-hidden="true">{has ? (q.gift ? <img src={`/battle/${q.gift}.svg`} alt=""/> : q.keepsake.name.replace(/^(A |An |The )/, '').charAt(0)) : '?'}</span>
    <span>{has ? <strong>{q.keepsake.name}</strong> : <strong>Not found yet</strong>}
     <small>{has ? q.keepsake.about : `${NPCS[q.npc].name}, ${place}`}{q.gift ? ` · ${has ? `${COMPANIONS[q.gift].name} joined your team` : 'gifts a companion'}` : ''}</small></span></li>; })}</ul>
  <h3>Gifted companions</h3>
  <p className="muted">Some people trust you with a companion when you master their sidequest. Gifted companions join your team in the Practice Arena.</p>
  <ul className="gifted">{gifts.map(q => { const c = COMPANIONS[q.gift!], has = !!journal[q.id]; return <li key={c.id} className={has ? 'has' : 'missing'}>
   {has ? <img src={`/battle/${c.id}.svg`} alt=""/> : <span className="creature-unknown" aria-hidden="true">?</span>}
   <span>{has ? <strong>{c.name}</strong> : <strong>Not met yet</strong>}<small>{has ? `${ELEMENT_TEXT[c.element].name} · ${c.signature.name}. ${c.about}.` : `Master ${q.title} (${NPCS[q.npc].name})`}</small></span></li>; })}</ul>
 </section>;
}
