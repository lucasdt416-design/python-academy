'use client';
// The overworld (/world): Python Foundations as an island chain, one region per unit, joined by a path.
// Pip walks the path with the arrow keys or a click; each region says how far its lessons have got and
// links to its next lesson and to the Practice Arena. It reads only the catalog and the learner's own
// completed lessons. People in each region talk and give sidequests (app/npc-talk.tsx, app/sidequests.ts);
// mastered sidequests are kept in this browser's journal, never sent to the server.
import {useEffect, useState, type KeyboardEvent} from 'react';
import {lessonHref, useCatalog, type Unit} from './catalog-data';
import RegionPeople from './npc-talk';
import {NPCS, QUESTS, type Journal, questStatus, readJournal, recordMastery} from './sidequests';
import {COMPANIONS, ELEMENT_TEXT} from './battle-rules';

// Where each unit sits on the map (viewBox 1000 x 620), in path order.
const SPOTS: [number, number][] = [[110, 520], [250, 470], [380, 520], [500, 440], [420, 330], [270, 300], [150, 210], [290, 120], [450, 170], [600, 250], [740, 180], [870, 90]];
// Region names follow the story (app/story.ts, docs/plan/story.md, handoff 66).
const PLACES = ['Firstlight Village', 'Tallywater Shoals', 'The Wheelwood', 'Hoardhollow Keep', 'Callwing Cliffs', 'Cinderbridge Market', 'Gearwharf Harbor', 'Ferrymoor', 'The Drowned Stacks', 'Signalspire', 'The Kindred Forge', 'The Keystone'];

export type RegionState = 'done' | 'started' | 'open' | 'soon';
export function regionState(unit: Unit, done: string[]): RegionState {
 if (unit.status !== 'released') return 'soon';
 const finished = unit.lessons.filter(l => done.includes(l.id)).length;
 return unit.lessons.length > 0 && finished === unit.lessons.length ? 'done' : finished > 0 ? 'started' : 'open';
}
const STATE_TEXT: Record<RegionState, string> = {done: 'Restored: every lesson finished', started: 'In progress', open: 'Not started', soon: 'Coming soon'};

export default function World({student, done}: {student: boolean; done: string[]}) {
 const {catalog, error} = useCatalog();
 const units = catalog?.courses.find(c => c.id === 'py')?.units.slice(0, SPOTS.length) ?? [];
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
 const walk = (to: number) => setAt(Math.max(0, Math.min(units.length - 1, to)));
 function keys(e: KeyboardEvent<HTMLDivElement>) {
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); walk(at! + 1); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); walk(at! - 1); }
  else if (e.key === 'Home') { e.preventDefault(); walk(0); }
  else if (e.key === 'End') { e.preventDefault(); walk(units.length - 1); }
 }
 const [px, py] = SPOTS[at];
 const path = SPOTS.slice(0, units.length).map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
 return <section className="world" aria-labelledby="world-title">
  <p className="kicker">the archipelago</p>
  <h1 id="world-title">Python Foundations map</h1>
  <p className="lead">Each island is a unit. Walk Pip along the path with the arrow keys or by clicking a region, then start its next lesson or battle its creature in the arena.</p>
  <div className="world-map" tabIndex={0} role="group" aria-label={`Map. Pip is at ${PLACES[at]}, unit ${at + 1}: ${here.title}. Arrow keys walk along the path.`} onKeyDown={keys}>
   <svg viewBox="0 0 1000 620" aria-hidden="true" focusable="false">
    <rect width="1000" height="620" className="world-sea"/>
    <path className="world-land" d="M40 560c20-90 90-120 160-150 60-30 40-120 20-200-10-70 60-130 170-120 120 10 200 0 280 60 70 50 150 30 220-20 50-40 90-20 100 40 10 70-40 120-120 160-90 50-150 80-220 140-70 60-160 120-300 120-160 0-330 20-310-30Z"/>
    <path className="world-path" d={path}/>
   </svg>
   <ol className="world-spots">{units.map((u, i) => { const s = regionState(u, done), waiting = QUESTS.filter(q => q.unit === u.id && questStatus(q, s, journal) === 'available').length; return <li key={u.id} className={`world-spot s-${SPOTS[i][0]}-${SPOTS[i][1]}`}>
    <button type="button" className={'world-node ' + s + (i === at ? ' here' : '')} aria-current={i === at ? 'location' : undefined} onClick={() => setAt(i)}
     aria-label={`Unit ${i + 1}, ${PLACES[i]}: ${u.title}. ${STATE_TEXT[s]}.${waiting ? ` ${waiting === 1 ? 'A sidequest is' : `${waiting} sidequests are`} waiting.` : ''}`}>
     <span aria-hidden="true">{s === 'done' ? '✓' : i + 1}</span>{waiting ? <span className="world-quest" aria-hidden="true">!</span> : null}</button>
    <span className="world-label" aria-hidden="true">{PLACES[i]}</span></li>; })}</ol>
   <img className={`world-pip at-${px}-${py}`} src="/battle/pip.svg" alt=""/>
  </div>
  <article className="world-panel" aria-live="polite" aria-labelledby="region-title">
   <p className="kicker">unit {at + 1} · {STATE_TEXT[state].toLowerCase()}</p>
   <h2 id="region-title">{PLACES[at]}: {here.title}</h2>
   <p>{here.summary}</p>
   {state !== 'soon' && <p className="muted">{finished} of {here.lessons.length} lessons finished.</p>}
   <div className="actions">
    {next && state !== 'soon' && <a className="btn primary" href={lessonHref(next.id, student)}>{finished ? 'Continue' : 'Start'}: {next.title}</a>}
    {student && finished > 0 && <a className="btn" href="/practice">Battle in the arena</a>}
    <button type="button" className="btn" onClick={() => walk(at - 1)} disabled={at === 0}>Walk back</button>
    <button type="button" className="btn" onClick={() => walk(at + 1)} disabled={at === units.length - 1}>Walk on</button>
   </div>
   <RegionPeople key={here.id} unit={here.id} region={state} journal={journal} onMastered={q => setJournal(j => recordMastery(j, q.id))}/>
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
  <ul className="keepsakes">{QUESTS.map(q => { const has = !!journal[q.id], place = PLACES[Number(q.unit.split('.u')[1]) - 1];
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
