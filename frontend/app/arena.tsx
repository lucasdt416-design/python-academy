'use client';
// The Practice Arena (/practice): spaced review as a turn-based battle (rules: battle-rules.ts). Five
// cards from lessons you have finished. Each turn the companion in front strikes, with a question whose
// right answer lands the hit, or wards, or swaps in a teammate whose element suits the creature. The
// creature's next move is shown, so warding before a heavy blow is the tactic. Once a battle, Spellcraft
// (spells.ts) asks for a short program instead of a question. A wrong answer shows why and the card comes back once at the end, so every session can
// still be won. Nothing here changes XP or progress.
// Cards and answers: backend/app/review.py.
import {Fragment, useEffect, useRef, useState} from 'react';
import CodeEditor from './code-editor';
import {Battle, CHARGE_FULL, COMPANIONS, COMPANION_ORDER, ELEMENT_TEXT, Element, INTENT_TEXT, MATCHUP_RULE, Move, Report, activeOf, canUse, intentOf, joinOrder, JOINS_AT, matchup, outOfCards, startBattle, STARTERS, takeTurn, teamFor, type CompanionId} from './battle-rules';
import {CaseReport, Spell, Verdict, judge, spellFor} from './spells';

type Card = {id: string; lesson: string; kind: 'predict' | 'trace' | 'order' | 'bug'; prompt: string; code?: string; options?: string[]; lines?: string[]; expected?: string; inputs?: string[]};
type Creature = {unit: string; name: string; about: string};
type Session = {cards: Card[]; due: number; ahead: boolean; unlocked: boolean; creature: Creature | null; tamed: string[]; creatures: Creature[]};
type Result = {correct: boolean; why: string; back_in_days: number; answer?: number; lines?: string[]};
const KIND: Record<Card['kind'], string> = {predict: 'Predict', trace: 'Trace', order: 'Arrange the lines', bug: 'Spot the bug'};

/** A creature for each unit, built from a few shapes so each one is different. */
const LOOKS: Record<string, {body: string; tone: string; extra: string}> = {
 'py.u01': {body: 'M-30 20q-6-44 30-50q36 6 30 50z', tone: 'outfit-plum', extra: 'M-8 -30l-6-14M8 -30l6-14'},
 'py.u02': {body: 'M-34 10q0-36 34-36t34 36q-12 14-34 14t-34-14z', tone: 'outfit-slate', extra: 'M-34 0l-18-14 10 20M34 0l18-14-10 20'},
 'py.u03': {body: 'M-26 22q-10-40 26-46q36 6 26 46z', tone: 'outfit-amber', extra: 'M-16 -22l-8-14 14 6M16 -22l8-14-14 6'},
 'py.u04': {body: 'M-32 22q-4-30 10-40q22-12 44 0q12 10 10 40z', tone: 'outfit-moss', extra: 'M30 10q20 0 22 12'},
 'py.u05': {body: 'M-24 20q-4-38 24-44q28 6 24 44z', tone: 'outfit-clay', extra: 'M-24 -6l-22-10 8 18M24 -6l22-10-8 18'},
 'py.u06': {body: 'M-34 22q-6-46 34-48q40 2 34 48z', tone: 'outfit-clay', extra: 'M-20 -22a8 8 0 1 1 2 0M20 -22a8 8 0 1 0-2 0'},
 'py.u07': {body: 'M-30 22q-2-36 30-40q32 4 30 40z', tone: 'outfit-amber', extra: 'M-20 -14l-10 18M20 -14l10 18'},
 'py.u08': {body: 'M-36 20q0-30 36-30t36 30z', tone: 'outfit-moss', extra: 'M-26 10h52M-14 -4h28'},
 'py.u09': {body: 'M-36 20q-2-16 12-20q12-4 12-18q0-12 12-12t12 12q0 14 12 18q14 4 12 20z', tone: 'outfit-plum', extra: ''},
 'py.u10': {body: 'M-26 22q-6-34 26-42q32 8 26 42z', tone: 'outfit-clay', extra: 'M-14 -16l-8-18 16 8M14 -16l8-18-16 8'},
 'py.u11': {body: 'M-32 22q-6-30 6-42q12-12 26-12q30 0 30 28v26z', tone: 'outfit-slate', extra: 'M-6 -32l4-10 4 10M8 -30l4-10 4 10'},
 'py.u12': {body: 'M-30 24l6-46h48l6 46z', tone: 'outfit-slate', extra: 'M-38 24h76M-24 -22l-8-10M24 -22l8-10'},
 'cs.u01': {body: 'M-10 22q-4-30 10-44q14 14 10 44z', tone: 'outfit-plum', extra: 'M-10 0q-34-30-40 6q10 18 40 4M10 0q34-30 40 6q-10 18-40 4M-4 -22l-6-12M4 -22l6-12'},
 'cs.u03': {body: 'M-28 24q-8-44 28-50q36 6 28 50z', tone: 'outfit-moss', extra: 'M-22 -22l-6-14 14 8M22 -22l6-14-14 8M-6 6l6 6 6-6'},
};
export function CreaturePicture({unit, hurt = 0, tamed = false, label}: {unit: string; hurt?: number; tamed?: boolean; label?: string}) {
 const look = LOOKS[unit] ?? LOOKS['py.u01'];
 return <svg viewBox="-60 -60 120 100" className={'creature' + (tamed ? ' tamed' : '') + (hurt ? ' hurt' : '')} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
  <ellipse className="creature-shadow" cx="0" cy="24" rx="40" ry="6"/>
  <g key={hurt} className={hurt ? 'creature-hit' : undefined}>
   <path className={look.tone + ' s-ink'} d={look.body}/>
   {look.extra && <path className="s-ink" d={look.extra}/>}
   <circle className="f-white s-ink-s" cx="-10" cy="-6" r="7"/><circle className="f-white s-ink-s" cx="10" cy="-6" r="7"/>
   <circle className="f-ink" cx={tamed ? -9 : -11} cy="-5" r="3"/><circle className="f-ink" cx={tamed ? 11 : 9} cy="-5" r="3"/>
   <path className="s-ink-s" d={tamed ? 'M-8 8q8 6 16 0' : 'M-8 10q8-4 16 0'}/>
  </g>
 </svg>;
}

async function getSession(): Promise<Session> {
 const r = await fetch('/api/review');
 const body = await r.json();
 if (!r.ok) throw Error(typeof body.detail === 'string' ? body.detail : 'The arena could not load. Please try again.');
 return body;
}

function OrderCard({card, done, onAnswer}: {card: Card; done: Result | null; onAnswer: (lines: string[]) => void}) {
 const [lines, setLines] = useState(card.lines ?? []);
 useEffect(() => setLines(card.lines ?? []), [card.id, card.lines]);
 const move = (i: number, by: number) => setLines(old => { const next = old.slice(), j = i + by; [next[i], next[j]] = [next[j], next[i]]; return next; });
 return <>
  <p className="muted">It should print:</p><pre className="output arena-expected">{card.expected}</pre>
  {card.inputs?.length ? <p className="muted">Replies typed: {card.inputs.join(', ')}</p> : null}
  <ol className="order-lines">{lines.map((line, i) => <li key={line} className={done ? (done.lines?.[i] === line ? 'ok' : 'off') : undefined}>
   <code>{line}</code>
   {!done && <span className="order-buttons"><button type="button" className="btn small" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move up: ${line.trim()}`}>↑</button><button type="button" className="btn small" disabled={i === lines.length - 1} onClick={() => move(i, 1)} aria-label={`Move down: ${line.trim()}`}>↓</button></span>}
  </li>)}</ol>
  {!done && <button type="button" className="primary" onClick={() => onAnswer(lines)}>Check the order</button>}
  {done && !done.correct && done.lines && <><p className="muted">The order that works:</p><pre className="example-code">{done.lines.join('\n')}</pre></>}
 </>;
}

const MOVE_TEXT = {
 strike: {name: 'Strike', detail: 'Answer a question. Right lands a hit.'},
 ward: {name: 'Ward', detail: 'No question. Block most of this turn’s attack.'},
 spell: {name: 'Spellcraft', detail: 'Once a battle: write a short program. If it passes, the team heals and the charge fills.'},
};
const moveName = (m: Move, b: Battle) => m === 'signature' ? activeOf(b).signature.name : m === 'swap' ? 'Swap' : MOVE_TEXT[m].name;
const el = (e: Element) => `${ELEMENT_TEXT[e].mark} ${ELEMENT_TEXT[e].name}`;

/** What happened this turn, in words: the screen reader hears the same story the picture shows. */
function turnStory(r: Report, foe: string, down: boolean): string {
 const who = COMPANIONS[r.actor].name, sig = COMPANIONS[r.actor].signature;
 const fit = r.matchup === 'strong' && r.right ? ' It’s strong against the ' + foe + ': extra charge.' : '';
 const own = r.move === 'ward' ? `${who} wards.`
  : r.move === 'swap' ? `${who} steps back and ${COMPANIONS[r.swappedTo!].name} steps in.`
  : r.move === 'spell' ? `The spell takes hold: the team heals ${r.healed} in all, and the charge is full.`
  : !r.right ? `${who}’s spell misses.`
  : r.move === 'signature' ? `${sig.name} lands: ${r.dealt} damage. ${sig.detail.replace(/^A hit, and /, '').replace(/^./, c => c.toUpperCase())}`
  : `${who} lands a hit: ${r.dealt} damage.${fit}`;
 if (down) return `${own} The ${foe} is down before it can move.`;
 const it = INTENT_TEXT[r.intent].name.toLowerCase();
 const foeLine = r.intent === 'rest' ? `The ${foe} catches its breath.`
  : r.pinned ? `The ${foe} is pinned and loses its ${it}.`
  : r.halo ? `The halo blocks the ${foe}’s ${it}.`
  : r.blocked ? `The ${foe}’s ${it}: ${r.blocked} blocked, ${r.taken} taken.` : `The ${foe}’s ${it}: ${r.taken} taken.`;
 const faint = r.fainted ? ` ${COMPANIONS[r.fainted].name} is knocked out.` : '';
 return `${own} ${foeLine}${faint}`;
}

function Stage({battle, creature, story, won}: {battle: Battle; creature: Creature; story: string; won: boolean}) {
 const intent = INTENT_TEXT[intentOf(battle)], me = activeOf(battle), hp = battle.team[battle.active].hp, fit = matchup(battle);
 const guards = [battle.halo && 'a thorn halo', battle.veil > 0 && `a kiln veil (${battle.veil} left)`].filter(Boolean).join(' and ');
 return <div className="battle-stage">
  <img className="battle-backdrop" src="/battle/stage-bloom.svg" alt=""/>
  <div className="battle-side pip-side">
   <p className="battle-name">{me.name} <small>{el(me.element)} · {hp} / {me.hp} HP</small></p>
   <progress className="meter hp" value={hp} max={me.hp} aria-label={`${me.name}: ${hp} of ${me.hp} health`}/>
   <img key={me.id} className={'battle-pip' + (guards ? ' haloed' : '')} src={`/battle/${me.id}.svg`} alt={`${me.name}, ${me.about}${guards ? `, inside ${guards}` : ''}`}/>
  </div>
  {!battle.result && <div className="battle-intent" aria-label={`Next move of the ${creature.name}`}><small>its next move</small><strong>{battle.pinned && intent.name !== INTENT_TEXT.rest.name ? 'Pinned' : intent.name}</strong><span>{battle.pinned && intent.name !== INTENT_TEXT.rest.name ? 'Lightning Pin stops its next attack.' : intent.detail}</span>
   {fit && <span className={'battle-fit ' + fit}>{fit === 'strong' ? `${me.name} is strong here` : `${me.name} is weak here`}</span>}</div>}
  <div className="battle-side foe-side">
   <p className="battle-name">{creature.name} <small>{el(battle.foeElement)} · {battle.foe} / {battle.foeMax} HP</small></p>
   <progress className="meter hp foe" value={battle.foe} max={battle.foeMax || 1} aria-label={`${creature.name}: ${battle.foe} of ${battle.foeMax} health`}/>
   <div className="battle-foe"><CreaturePicture unit={creature.unit} hurt={battle.foeMax - battle.foe} tamed={won} label={`The ${creature.name}${won ? ', tamed' : ''}`}/></div>
  </div>
  <p className="battle-story" role="status">{story}</p>
 </div>;
}

/** Spellcraft: the learner's own program, run in the browser like a lesson check, judged on the page. */
function Spellcraft({spell, onCast, onBack}: {spell: Spell; onCast: () => void; onBack: () => void}) {
 const [code, setCode] = useState(spell.starter), [busy, setBusy] = useState(false), [verdict, setVerdict] = useState<Verdict | null>(null), [hint, setHint] = useState(false);
 const editor = useRef<HTMLTextAreaElement>(null);
 async function cast() {
  setBusy(true); setVerdict(null);
  try {
   const runner = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ '/check-runner.js' as string);
   const reports: CaseReport[] = await runner.runCases(code, {cases: spell.cases, time_limit_ms: 3000, output_limit: 10000});
   const v = judge(spell, reports);
   setVerdict(v);
   if (v.passed) onCast();
  } catch { setVerdict({passed: false, unavailable: true, lines: []}); } finally { setBusy(false); }
 }
 return <article className="arena-card spellcraft" aria-labelledby="spell-title">
  <p className="kicker">Spellcraft · once a battle · no turn is spent until it works</p>
  <h2 id="spell-title">{spell.name}</h2>
  <p>{spell.task}</p>
  <ol>{spell.steps.map(step => <li key={step}>{step}</li>)}</ol>
  <p className="muted" id="spell-cases">It is cast when it passes: {spell.cases.map(c => c.description).join('; ')}.</p>
  <label htmlFor="code" className="visually-hidden">Your spell, in Python</label>
  <CodeEditor code={code} onChange={setCode} disabled={busy} errorLine={null} describedBy="spell-cases" editor={editor}/>
  <div className="actions">
   <button type="button" className="primary" onClick={cast} disabled={busy}>{busy ? 'Running your spell…' : 'Cast the spell'}</button>
   <button type="button" className="btn" onClick={() => setHint(true)} disabled={hint}>A hint</button>
   <button type="button" className="btn" onClick={onBack} disabled={busy}>Back to moves</button>
  </div>
  {hint && <p className="hint"><strong>Hint.</strong> {spell.hint}</p>}
  {verdict && <div className={'feedback arena-feedback ' + (verdict.passed ? 'right' : 'wrong')} role="status">
   <p><strong>{verdict.passed ? 'The spell works!' : verdict.unavailable ? 'Python could not start.' : 'Not yet. No turn was spent.'}</strong>{verdict.unavailable ? ' Check your connection and try again.' : ''}</p>
   {verdict.lines.length > 0 && <ul className="spell-cases">{verdict.lines.map(l => <li key={l.description} className={l.ok ? 'ok' : 'off'}><code>{l.description}</code> {l.ok ? '✓' : '✗'} {l.note}</li>)}</ul>}
  </div>}
 </article>;
}

const STARTER_KEY = 'arena.starter';
function readStarter(): CompanionId | null {
 try { const v = localStorage.getItem(STARTER_KEY) as CompanionId | null; return v && STARTERS.includes(v) ? v : null; } catch { return null; }
}
function saveStarter(id: CompanionId) { try { localStorage.setItem(STARTER_KEY, id); } catch { /* private mode: the pick lasts this visit */ } }

/** Before the first battle: Pip, the guide, asks which companion comes along. */
function StarterPick({onPick}: {onPick: (id: CompanionId) => void}) {
 return <section className="arena starter-pick" aria-labelledby="starter-title">
  <p className="kicker">practice arena · before your first battle</p>
  <h1 id="starter-title">Choose your starter</h1>
  <p className="lead">Pip comes with you whoever you pick. Your starter fights beside Pip from today; the other two join as you tame creatures. Pick the one you like: each element is strong against one other ({MATCHUP_RULE})</p>
  <ul className="starter-list">{STARTERS.map(id => { const c = COMPANIONS[id]; return <li key={id}>
   <img src={`/battle/${id}.svg`} alt=""/>
   <h2>{c.name}</h2>
   <p className="muted">{el(c.element)} · {c.hp} HP</p>
   <p>{c.about[0].toUpperCase() + c.about.slice(1)}. Signature: <strong>{c.signature.name}</strong>. {c.signature.detail}</p>
   <button type="button" className="primary" onClick={() => onPick(id)}>Choose {c.name}</button>
  </li>; })}</ul>
  <p className="muted">Your choice is kept in this browser.</p>
 </section>;
}

export default function Arena() {
 const [session, setSession] = useState<Session | null>(null), [error, setError] = useState('');
 const [queue, setQueue] = useState<Card[]>([]), [retry, setRetry] = useState<Set<string>>(new Set()), [hits, setHits] = useState(0), [done, setDone] = useState<Result | null>(null), [choice, setChoice] = useState<number | null>(null);
 const [known, setKnown] = useState<Record<string, Result>>({}), [busy, setBusy] = useState(false);
 const [battle, setBattle] = useState<Battle | null>(null), [move, setMove] = useState<Move | null>(null), [story, setStory] = useState('');
 // The starter is kept in this browser only (STARTER_KEY); until one is chosen, the picker comes first.
 const [starter, setStarter] = useState<CompanionId | null | undefined>(undefined);
 useEffect(() => { setStarter(readStarter()); getSession().then(s => { setSession(s); setQueue(s.cards); if (s.creature) setStory(`The ${s.creature.name} steps into the ring.`); }).catch(e => setError((e as Error).message)); }, []);
const needPick = (s: Session | null) => !!s && s.unlocked && s.cards.length > 0;
 useEffect(() => { if (session && starter !== undefined && (starter || !needPick(session)) && !battle) setBattle(startBattle(session.cards.length, session.creature?.unit ?? '', teamFor(session.tamed.length, starter ?? null))); }, [session, starter, battle]);
 if (error) return <p className="notice" role="alert">{error}</p>;
 if (needPick(session) && starter === null) return <StarterPick onPick={id => { saveStarter(id); setStarter(id); }}/>;
 if (!session || !battle) return <p role="status">Opening the arena…</p>;
 const card = queue[0], total = session.cards.length, creature = session.creature;
 const won = battle.result === 'won';
 const spell = creature ? spellFor(creature.unit) : null;
 function play(m: Move, right: boolean | null, swapTo?: number) {
  if (!battle || !creature) return;
  const {battle: after, report} = takeTurn(battle, m, right, swapTo);
  setBattle(after);
  setStory(turnStory(report, creature.name, after.result === 'won'));
 }
 async function answer(payload: {choice?: number; lines?: string[]}) {
  if (!card || !move) return;
  setBusy(true);
  try {
   let result: Result;
   if (retry.has(card.id) && known[card.id]) {
    // The second try at a card is checked here, against the answer already shown; the schedule
    // stays as the first answer set it.
    const k = known[card.id];
    result = {...k, correct: card.kind === 'order' ? JSON.stringify(payload.lines) === JSON.stringify(k.lines) : payload.choice === k.answer};
   } else {
    const r = await fetch('/api/review/answer', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({card_id: card.id, ...payload})});
    const body = await r.json();
    if (!r.ok) throw Error(typeof body.detail === 'string' ? body.detail : 'That answer could not be checked. Please try again.');
    result = body;
    setKnown(old => ({...old, [card.id]: body}));
   }
   setDone(result);
   if (result.correct) setHits(h => h + 1);
   play(move, result.correct);
  } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
 }
 function next() {
  if (!card || !battle) return;
  const wrong = done && !done.correct && !retry.has(card.id);
  const rest = wrong ? [...queue.slice(1), card] : queue.slice(1);
  setQueue(rest);
  if (wrong) setRetry(r => new Set(r).add(card.id));
  setDone(null); setChoice(null); setMove(null);
  if (!rest.length) setBattle(outOfCards(battle));
 }
 const over = !!battle.result;
 const lastTurn = over || queue.length <= 1 && !(done && !done.correct && !retry.has(card?.id ?? ''));
 const sig = activeOf(battle).signature;
 return <section className="arena" aria-labelledby="arena-title">
  <div className="arena-head">
   <div><p className="kicker">practice arena</p><h1 id="arena-title">{creature ? `Tame the ${creature.name}` : 'The arena'}</h1>
    {creature && <p className="lead">{`${creature.about[0].toUpperCase()}${creature.about.slice(1)}. Every right answer about lessons you have finished lands a hit.`}</p>}</div>
  </div>
  {!session.unlocked && <p className="notice">Finish a lesson's challenge, and questions about it will appear here, spaced out over days so they stick.</p>}
  {session.unlocked && total === 0 && <p className="notice">Nothing to review right now. Come back tomorrow.</p>}
  {session.ahead && total > 0 && <p className="muted">Nothing is due today, so these are early practice.</p>}
  {creature && total > 0 && <Stage battle={battle} creature={creature} story={story} won={won}/>}
  {card && !over && !move && <div className="battle-moves" role="group" aria-label="Choose your move">
   <p className="battle-charge">Charge <span aria-hidden="true">{'◆'.repeat(battle.charge)}{'◇'.repeat(CHARGE_FULL - battle.charge)}</span><span className="visually-hidden">{battle.charge} of {CHARGE_FULL}</span> <small>Two right answers in a row ready {sig.name}. {MATCHUP_RULE}</small></p>
   <button type="button" className="battle-move move-strike primary" onClick={() => setMove('strike')}><strong>Strike</strong><small>{MOVE_TEXT.strike.detail}</small></button>
   <button type="button" className="battle-move move-signature" disabled={!canUse(battle, 'signature')} onClick={() => setMove('signature')}><strong>{sig.name}</strong><small>{canUse(battle, 'signature') ? 'Answer a question. ' + sig.detail : 'Needs full charge.'}</small></button>
   <button type="button" className="battle-move move-ward" onClick={() => play('ward', null)}><strong>Ward</strong><small>{MOVE_TEXT.ward.detail}</small></button>
   {spell && <button type="button" className="battle-move move-spell" disabled={!canUse(battle, 'spell')} onClick={() => setMove('spell')}><strong>Spellcraft</strong><small>{canUse(battle, 'spell') ? MOVE_TEXT.spell.detail : 'Already cast this battle.'}</small></button>}
   {battle.team.length > 1 && <div className="battle-team" role="group" aria-label="Your team"><p><strong>Team</strong> <small>Swapping takes your turn; the creature then attacks whoever steps in.</small></p>
    <ul>{battle.team.map((f, i) => { const c = COMPANIONS[f.id], fit = matchup(battle, f.id); return <li key={f.id} className={i === battle.active ? 'active' : f.hp <= 0 ? 'out' : undefined}>
     <img src={`/battle/${f.id}.svg`} alt=""/>
     <span><strong>{c.name}</strong><small>{el(c.element)} · {f.hp} / {c.hp} HP{fit ? (fit === 'strong' ? ' · strong here' : ' · weak here') : ''}</small></span>
     {i === battle.active ? <span className="muted">In front</span> : <button type="button" className="btn small" disabled={!canUse(battle, 'swap', i)} onClick={() => play('swap', null, i)}>{f.hp <= 0 ? 'Knocked out' : `Swap to ${c.name}`}</button>}
    </li>; })}</ul></div>}
  </div>}
  {move === 'spell' && spell && !over && <Spellcraft spell={spell} onBack={() => setMove(null)} onCast={() => { play('spell', null); setMove(null); }}/>}
  {card && move && move !== 'spell' && <article className={'arena-card kind-' + card.kind} aria-labelledby="card-prompt">
   <p className="kicker">{moveName(move, battle)} · {KIND[card.kind]}{retry.has(card.id) ? ' · second try' : ''} · {Math.min(total, hits + (done?.correct ? 0 : 1))} of {total}</p>
   <h2 id="card-prompt">{card.prompt}</h2>
   {card.code && <pre className="example-code" tabIndex={0}><code>{card.kind === 'bug' ? card.code.split('\n').map((l, i) => <Fragment key={i}>{`${String(i + 1).padStart(2)}  ${l}`}{'\n'}</Fragment>) : card.code}</code></pre>}
   {card.kind === 'order' ? <OrderCard card={card} done={done} onAnswer={lines => answer({lines})}/> :
    <fieldset className="prediction"><legend className="visually-hidden">{card.prompt}</legend>
     {(card.options ?? []).map((option, i) => <button key={option} type="button" disabled={!!done || busy} aria-pressed={choice === i}
      className={'tile' + (done ? (i === done.answer ? ' right' : i === choice ? ' wrong' : '') : '')} onClick={() => { setChoice(i); answer({choice: i}); }}>
      <span className="ltr" aria-hidden="true">{'ABCDEFGH'[i]}</span><span><code>{option}</code></span></button>)}
    </fieldset>}
   {done && <div className={'feedback arena-feedback ' + (done.correct ? 'right' : 'wrong')} role="status">
    <p><strong>{done.correct ? 'A hit!' : 'Not this time.'}</strong> {done.why}</p>
    <p className="muted">{done.correct ? `This one comes back in ${done.back_in_days} ${done.back_in_days === 1 ? 'day' : 'days'}.` : retry.has(card.id) ? 'It comes back tomorrow.' : 'You get one more try at it at the end, and it comes back tomorrow.'}</p>
    <button type="button" className="primary" onClick={next}>{lastTurn ? 'Finish' : 'Next turn'}</button>
   </div>}
  </article>}
  {over && <div className="arena-end" role="status">
   <h2>{won ? `You tamed the ${creature?.name}!` : battle.result === 'fainted' ? 'Your team needs a rest.' : `The ${creature?.name} got away.`}</h2>
   <p>{won ? 'Every question answered. These cards come back over the next days, a little further apart each time they are right.'
    : battle.result === 'fainted' ? 'Nothing is lost: the questions you did not reach stay ready for next time, and the ones you missed come back tomorrow. Tip: Ward before a heavy blow, and swap in a companion that is strong against this creature.'
    : 'The cards you missed come back tomorrow.'}</p>
   <a className="btn" href="/practice">Another round</a>
  </div>}
  <section aria-labelledby="companions-title" className="collection companions">
   <h2 id="companions-title">Your companions</h2>
   <p className="muted">Pip and your starter are with you from the start. The next companion joins at your first tamed creature, and the last at your second.</p>
   <ul>{joinOrder(starter ?? null).map((id, i) => { const c = COMPANIONS[id], has = JOINS_AT[i] <= session.tamed.length; return <li key={id} className={has ? 'has' : 'missing'}>
    {has ? <img src={`/battle/${id}.svg`} alt=""/> : <span className="creature-unknown" aria-hidden="true">?</span>}
    <span>{has ? c.name : 'Not joined yet'}<small>{has ? `${el(c.element)} · ${c.signature.name}` : `Joins at ${JOINS_AT[i]} tamed`}</small></span></li>; })}</ul>
  </section>
  <section aria-labelledby="collection-title" className="collection">
   <h2 id="collection-title">Your collection</h2>
   <p className="muted">A creature joins when its unit's questions have been answered right five times. It is a record of practice, not a grade.</p>
   <ul>{session.creatures.map(c => { const has = session.tamed.includes(c.unit); return <li key={c.unit} className={has ? 'has' : 'missing'}>
    {has ? <CreaturePicture unit={c.unit} tamed/> : <span className="creature-unknown" aria-hidden="true">?</span>}
    <span>{has ? c.name : 'Not met yet'}<small>Unit {Number(c.unit.split('.u')[1])}</small></span></li>; })}</ul>
  </section>
 </section>;
}
