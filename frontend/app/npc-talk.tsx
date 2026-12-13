'use client';
// People in a map region (app/world.tsx): talk to them, and take on their sidequests.
// Data and rules are in app/sidequests.ts; the reasons are in docs/plan/sidequests.md.
// Everything happens on this page: nothing is sent to the server, and no XP is given.
import {Fragment, useEffect, useRef, useState} from 'react';
import {Journal, Lang, NPCS, NpcId, Quest, RegionProgress, STYLE_NAMES, Step, choiceOrder, greeting, isRight, mastered, peopleIn, questStatus, questsFor, scrambled} from './sidequests';

const LANG_NAME: Record<Lang, string> = {python: 'Python', javascript: 'JavaScript', sql: 'SQL', shell: 'Terminal', text: ''};

type Run = {quest: Quest; attempt: number; step: number; results: boolean[]; checked: boolean | null};

/** first: open with this person already talking (play mode, when the learner walks up to them). */
export default function RegionPeople({unit, region, journal, onMastered, first = null}: {unit: string; region: RegionProgress; journal: Journal; onMastered: (quest: Quest) => void; first?: NpcId | null}) {
 const people = peopleIn(unit, region);
 const [talking, setTalking] = useState<NpcId | null>(first);
 const [run, setRun] = useState<Run | null>(null);
 const [attempts, setAttempts] = useState(0);
 if (!people.length) return null;
 const start = (quest: Quest) => { setAttempts(a => a + 1); setRun({quest, attempt: Date.now() % 100000 + attempts, step: 0, results: [], checked: null}); };
 return <section className="people" aria-labelledby="people-title">
  <h3 id="people-title">People here</h3>
  <ul className="people-list">{people.map(p => { const npc = NPCS[p.npc], waiting = questsFor(unit, p.npc).filter(q => questStatus(q, region, journal) === 'available').length;
   return <li key={p.npc}>
    <button type="button" className={'btn person' + (talking === p.npc ? ' on' : '')} aria-expanded={talking === p.npc} onClick={() => { setRun(null); setTalking(talking === p.npc ? null : p.npc); }}>
     Talk to {npc.name}{waiting ? <><span className="quest-mark" aria-hidden="true">!</span><span className="visually-hidden"> (has a sidequest for you)</span></> : null}</button>
    <span className="muted">{npc.role}</span></li>; })}</ul>
  {talking && !run && <Conversation unit={unit} region={region} journal={journal} who={talking} onStart={start} onLeave={() => setTalking(null)}/>}
  {run && <QuestRun run={run} setRun={setRun} onMastered={onMastered} onRetry={() => start(run.quest)} onLeave={() => setRun(null)}/>}
 </section>;
}

function Conversation({unit, region, journal, who, onStart, onLeave}: {unit: string; region: RegionProgress; journal: Journal; who: NpcId; onStart: (q: Quest) => void; onLeave: () => void}) {
 const npc = NPCS[who], person = peopleIn(unit, region).find(p => p.npc === who)!;
 return <div className="talk" role="group" aria-label={`Talking with ${npc.name}`}>
  <p className="talk-line"><strong>{npc.name}:</strong> {greeting(person, region)}</p>
  {questsFor(unit, who).map(q => { const status = questStatus(q, region, journal);
   if (status === 'locked') return <p key={q.id} className="muted">{npc.name} will have a task for you once you finish {q.needs === 'done' ? 'every lesson' : 'a lesson'} in this region.</p>;
   if (status === 'mastered') return <p key={q.id} className="quest-done">✓ <strong>{q.title}</strong>: mastered. You keep <em>{q.keepsake.name}</em>.</p>;
   return <Fragment key={q.id}><p className="talk-line"><strong>{npc.name}:</strong> {q.ask}</p>
    <p className="muted">Sidequest · 3 steps · {[...new Set(q.steps.map(s => STYLE_NAMES[s.style]))].join(', ')}</p>
    <button type="button" className="primary" onClick={() => onStart(q)}>Take on: {q.title}</button></Fragment>; })}
  <button type="button" className="btn" onClick={onLeave}>Goodbye</button>
 </div>;
}

function QuestRun({run, setRun, onMastered, onRetry, onLeave}: {run: Run; setRun: (r: Run) => void; onMastered: (q: Quest) => void; onRetry: () => void; onLeave: () => void}) {
 const {quest, step: at, results, checked} = run, npc = NPCS[quest.npc];
 const finished = results.length === quest.steps.length && checked === null;
 const heading = useRef<HTMLHeadingElement>(null), next = useRef<HTMLButtonElement>(null);
 // The learner opened the quest, so moving focus to it is expected; each new step moves it again.
 useEffect(() => { heading.current?.focus(); }, [run.attempt, at, finished]);
 useEffect(() => { if (checked !== null) next.current?.focus(); }, [checked]);
 const won = finished && mastered(results, quest);
 useEffect(() => { if (won) onMastered(quest); }, [won]); // eslint-disable-line react-hooks/exhaustive-deps
 if (finished) {
  const right = results.filter(Boolean).length;
  return <article className="quest" aria-labelledby="quest-title">
   <p className="kicker">sidequest · {won ? 'mastered' : 'not yet'}</p>
   <h3 id="quest-title" ref={heading} tabIndex={-1}>{quest.title}</h3>
   {won ? <>
    <p className="talk-line"><strong>{npc.name}:</strong> {quest.thanks}</p>
    <div className="keepsake" role="status"><strong>Keepsake: {quest.keepsake.name}</strong><p>{quest.keepsake.about}</p></div>
   </> : <>
    <p role="status">You got {right} of {quest.steps.length} right. A sidequest is mastered when every step is right in one go, so {npc.name} will wait while you try again. The choices will be in a new order.</p>
    <button type="button" className="primary" onClick={onRetry}>Try again</button>
   </>}
   <button type="button" className="btn" onClick={onLeave}>Back to the map</button>
  </article>;
 }
 const step = quest.steps[at];
 const answer = (right: boolean) => setRun({...run, checked: right});
 const advance = () => setRun({...run, step: Math.min(at + 1, quest.steps.length - 1), results: [...results, checked!], checked: null});
 return <article className="quest" aria-labelledby="quest-title">
  <p className="kicker">sidequest · step {at + 1} of {quest.steps.length} · {STYLE_NAMES[step.style]}</p>
  <h3 id="quest-title" ref={heading} tabIndex={-1}>{quest.title}</h3>
  <p className="quest-prompt">{step.prompt}</p>
  {step.code && <figure className="quest-code">{LANG_NAME[step.code.lang] && <figcaption>{LANG_NAME[step.code.lang]}</figcaption>}<pre className="example-code" tabIndex={0}><code>{step.code.text}</code></pre></figure>}
  <StepInput key={`${run.attempt}-${at}`} step={step} seed={run.attempt * 7 + at} checked={checked} onAnswer={answer}/>
  {checked !== null && <div className={'feedback ' + (checked ? 'right' : 'wrong')} role="status">
   <p><strong>{checked ? 'Right.' : 'Not quite.'}</strong> {step.why}</p>
   <button type="button" className="primary" ref={next} onClick={advance}>{at + 1 < quest.steps.length ? 'Next step' : 'See how you did'}</button>
  </div>}
 </article>;
}

function StepInput({step, seed, checked, onAnswer}: {step: Step; seed: number; checked: boolean | null; onAnswer: (right: boolean) => void}) {
 const [pick, setPick] = useState<number | null>(null);
 const [typed, setTyped] = useState('');
 const [lines, setLines] = useState(() => step.kind === 'order' ? scrambled(step.lines, seed) : []);
 const done = checked !== null;
 if (step.kind === 'choice') {
  const order = choiceOrder(step, seed);
  return <fieldset className="prediction"><legend className="visually-hidden">{step.prompt}</legend>
   {order.map((c, k) => <button key={c} type="button" disabled={done} aria-pressed={pick === c}
    className={'tile' + (done ? (c === step.answer ? ' right' : c === pick ? ' wrong' : '') : '')} onClick={() => { setPick(c); onAnswer(isRight(step, c)); }}>
    <span className="ltr" aria-hidden="true">{'ABCD'[k]}</span><span className={step.codeChoices ? 'tile-code' : 'tile-text'}>{step.codeChoices ? <code>{step.choices[c]}</code> : step.choices[c]}</span></button>)}
  </fieldset>;
 }
 if (step.kind === 'typed') return <form className="quest-typed" onSubmit={e => { e.preventDefault(); if (typed.trim()) onAnswer(isRight(step, typed)); }}>
  <label htmlFor="quest-answer">{step.label}</label>
  <input id="quest-answer" value={typed} disabled={done} autoComplete="off" spellCheck={false} onChange={e => setTyped(e.target.value)}/>
  {!done && <button type="submit" className="primary" disabled={!typed.trim()}>Check</button>}
  {done && !checked && <p className="muted">The answer: <code>{step.accept[0]}</code></p>}
 </form>;
 const move = (i: number, by: number) => setLines(old => { const n = old.slice(), j = i + by; [n[i], n[j]] = [n[j], n[i]]; return n; });
 return <>
  <ol className={'order-lines' + (step.lang === 'text' ? ' plain' : '')}>{lines.map((line, i) => <li key={line} className={done ? (step.lines[i] === line ? 'ok' : 'off') : undefined}>
   <code>{line}</code>
   {!done && <span className="order-buttons"><button type="button" className="btn small" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move up: ${line.trim()}`}>↑</button><button type="button" className="btn small" disabled={i === lines.length - 1} onClick={() => move(i, 1)} aria-label={`Move down: ${line.trim()}`}>↓</button></span>}
  </li>)}</ol>
  {!done && <button type="button" className="primary" onClick={() => onAnswer(isRight(step, lines))}>Check the order</button>}
  {done && !checked && <><p className="muted">The order that works:</p><pre className="example-code">{step.lines.join('\n')}</pre></>}
 </>;
}
