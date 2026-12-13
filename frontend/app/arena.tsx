'use client';
// The Practice Arena (/practice): spaced review as a turn-based battle (rules: battle-rules.ts). Five
// cards from lessons you have finished. Each turn the companion in front strikes, with a question whose
// right answer lands the hit, or wards, or swaps in a teammate whose element suits the creature. The
// creature's next move is shown, so warding before a heavy blow is the tactic. Once a battle, Spellcraft
// (spells.ts) asks for a short program instead of a question. A wrong answer shows why and the card comes back once at the end, so every session can
// still be won. Nothing here changes XP or progress.
// Cards and answers: backend/app/review.py.
import {Fragment, useEffect, useRef, useState} from 'react';
import AvatarPicture, {type Avatar} from './avatar';
import CodeEditor from './code-editor';
import {BOND_LEVELS, BOND_MAX, Battle, FRONT_POINTS, CHARGE_FULL, COMPANIONS, bondLevel, bondProgress, COMPANION_ORDER, ELEMENT_TEXT, Element, INTENT_TEXT, MATCHUP_RULE, Move, Report, SPELL_EFFECTS, activeOf, canUse, formName, nextForm, spriteOf, stageOf, EVOLVE_AT, intentName, intentOf, joinsAtFor, matchup, outOfCards, startBattle, STARTERS, takeTurn, teamFor, type CompanionId} from './battle-rules';
import {giftsIn, readJournal} from './sidequests';
import {CaseReport, SPELLS, Spell, Verdict, judge, spellFor} from './spells';
import {CREATURES, POWER, lookOf, pictureOf} from './creatures';

export type Card = {id: string; lesson: string; kind: 'predict' | 'trace' | 'order' | 'bug' | 'fill'; prompt: string; code?: string; options?: string[]; lines?: string[]; expected?: string; inputs?: string[]};
export type Creature = {unit: string; name: string; about: string};
export type Session = {cards: Card[]; due: number; ahead: boolean; unlocked: boolean; creature: Creature | null; tamed: string[]; creatures: Creature[]; bonds?: Partial<Record<CompanionId, number>>};
export type Result = {correct: boolean; why: string; back_in_days: number; answer?: number; lines?: string[]; bond?: {companion: CompanionId; points: number}; bonds?: Partial<Record<CompanionId, number>>};
export const KIND: Record<Card['kind'], string> = {predict: 'Predict', trace: 'Trace', order: 'Arrange the lines', bug: 'Spot the bug', fill: 'Fill the blank'};
const BLANK = '____';
/** A fill card's code with its gap marked, so it is seen (and read out as "blank"). */
export const withBlank = (code: string) => code.split(BLANK).flatMap((part, i) => i ? [<mark key={i} className="code-blank" aria-label="blank">{BLANK}</mark>, part] : [part]);

/** Each region's pixel backdrop (art/build-stages.mjs); a unit without one shows the first region's. */
export const stageFor = (unit: string) => `/battle/stages/${CREATURES[unit] ? unit : 'py.u01'}.svg`;
/** A creature's picture: a hand-drawn pixel sprite (art/sprites/<unit>.txt, style in art/STYLE.md, built by
 * art/build-sprites.mjs; roster in creatures.ts). Until it is tamed it is hushed: greyed out, and the colour
 * comes back as hits land (hush, from 0 to 4, is how much health it has left). */
export function CreaturePicture({unit, hurt = 0, hush = 0, tamed = false, label}: {unit: string; hurt?: number; hush?: number; tamed?: boolean; label?: string}) {
 return <span className={'creature' + (tamed ? ' tamed' : ` hush-${Math.max(0, Math.min(4, hush))}`)}>
  <img key={hurt} className={'sprite' + (hurt ? ' creature-hit' : '')} src={pictureOf(unit)} alt={label ?? ''}/>
 </span>;
}

/** A region battle from the map asks for one unit's cards and creature (/practice?unit=py.u03). */
function regionUnit(): string | null {
 try { const u = new URLSearchParams(window.location.search).get('unit'); return u && /^[a-z0-9.]+$/.test(u) ? u : null; } catch { return null; }
}

async function getSession(): Promise<Session> {
 const unit = regionUnit();
 const r = await fetch(unit ? `/api/review?unit=${encodeURIComponent(unit)}` : '/api/review');
 const body = await r.json();
 if (!r.ok) throw Error(typeof body.detail === 'string' ? body.detail : 'The arena could not load. Please try again.');
 return body;
}

export function OrderCard({card, done, onAnswer}: {card: Card; done: Result | null; onAnswer: (lines: string[]) => void}) {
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
 spell: {name: 'Spellcraft', detail: 'Once a battle: write a short program. If it passes, the spell takes hold.'},
};
const moveName = (m: Move, b: Battle) => m === 'signature' ? activeOf(b).signature.name : m === 'swap' ? 'Swap' : MOVE_TEXT[m].name;
const el = (e: Element) => `${ELEMENT_TEXT[e].mark} ${ELEMENT_TEXT[e].name}`;
/** Bond as hearts, one per level: shown to the eye; the words beside it say the same for screen readers. */
export function Hearts({level}: {level: number}) {
 return <><span className="bond-hearts" aria-hidden="true">{'♥'.repeat(level)}{'♡'.repeat(BOND_MAX - level)}</span><span className="visually-hidden">Bond: {BOND_LEVELS[level].name}</span></>;
}

/** What happened this turn, in words: the screen reader hears the same story the picture shows. */
export function turnStory(r: Report, foe: string, down: boolean, unit = ''): string {
 const who = COMPANIONS[r.actor].name, sig = COMPANIONS[r.actor].signature;
 const fit = r.matchup === 'strong' && r.right ? ' It’s strong against the ' + foe + ': extra charge.' : '';
 const own = r.move === 'ward' ? `${who} wards.`
  : r.move === 'swap' ? `${who} steps back and ${COMPANIONS[r.swappedTo!].name} steps in.`
  : r.move === 'spell' ? spellStory(r)
  : !r.right ? (r.move === 'signature' ? `${sig.name} misses.` : `${who}’s strike misses.`)
  : r.move === 'signature' ? `${sig.name} lands: ${r.dealt} damage. ${sig.detail.replace(/^A hit, and /, '').replace(/^./, c => c.toUpperCase())}`
  : `${who} lands a hit: ${r.dealt} damage.${fit}`;
 const bond = (r.cheered ? ` ${who} cheers you on and heals ${r.cheered}.` : '') + (r.steady ? ` ${who} stays steady: one charge kept.` : '');
 if (down) return `${own}${bond} The ${foe} is down before it can move.`;
 const named = intentName(unit, r.intent), it = named === INTENT_TEXT[r.intent].name ? named.toLowerCase() : named;
 const what = `The ${foe}’s ${it}${r.shattered ? ' shatters the guard' : ''}`, sap = r.sapped ? ' It drains one charge.' : '';
 const foeLine = r.intent === 'rest' ? `The ${foe} catches its breath.`
  : r.pinned ? `The ${foe} is pinned and loses its ${it}.`
  : r.halo ? `The halo blocks the ${foe}’s ${it}.`
  : (r.blocked ? `${what}: ${r.blocked} blocked, ${r.taken} taken.` : `${what}: ${r.taken} taken.`) + sap;
 const tough = r.toughed ? ` ${COMPANIONS[r.toughed].name} toughs it out for you and holds on with 1 HP!` : '';
 const faint = r.fainted ? ` ${COMPANIONS[r.fainted].name} is knocked out.` : '';
 return `${own}${bond} ${foeLine}${tough}${faint}`;
}

/** What a cast spell did, in words. */
function spellStory(r: Report): string {
 const heal = r.healed ? ` The team heals ${r.healed} in all.` : '';
 switch (r.spell) {
  case 'aegis': return `The spell takes hold: a halo rises to block the next attack.${heal}`;
  case 'mist': return 'The spell takes hold: a mist will halve the next attacks, and the charge is full.';
  case 'bind': return 'The spell takes hold: the creature is bound and will lose its next attack, and the charge is full.';
  case 'focus': return 'The spell takes hold: from now on a wrong answer will not break the charge, and the charge is full.';
  case 'revive': return `The spell takes hold:${r.revived.length ? ` ${r.revived.map(id => COMPANIONS[id].name).join(' and ')} ${r.revived.length > 1 ? 'are' : 'is'} back on their feet.` : ''}${heal || (r.revived.length ? '' : ' The team heals 0 in all.')}`;
  default: return `The spell takes hold: the team heals ${r.healed} in all, and the charge is full.`;
 }
}

/** Effects for one turn, from its report: who lunges, what bursts where, which numbers pop. aria-hidden:
 * the story line under the stage already says all of it in words. */
export function TurnFx({fx, side}: {fx: {turn: number; r: Report} | null; side: 'me' | 'foe'}) {
 if (!fx) return null;
 const {r, turn} = fx, el = COMPANIONS[r.actor].element;
 const pops: {text: string; kind: string}[] = [];
 if (side === 'foe') {
  if (r.dealt) pops.push({text: `-${r.dealt}`, kind: r.move === 'signature' ? 'big' : 'hit'});
  else if (r.right === false) pops.push({text: 'Miss', kind: 'miss'});
 } else {
  if (r.taken) pops.push({text: `-${r.taken}`, kind: 'hurt'});
  else if (r.blocked) pops.push({text: 'Blocked', kind: 'block'});
  if (r.healed) pops.push({text: `+${r.healed}`, kind: 'heal'});
  if (r.cheered) pops.push({text: `+${r.cheered}`, kind: 'heal'});
 }
 return <span className="turn-fx" aria-hidden="true" key={turn}>
  {side === 'foe' && r.dealt > 0 && <span className={`burst el-${el}${r.move === 'signature' ? ' big' : ''}`}/>}
  {side === 'me' && r.move === 'spell' && <span className="burst spell"/>}
  {pops.map((p, i) => <span key={i} className={`pop ${p.kind}`} data-i={i}>{p.text}</span>)}
  {side === 'foe' && r.move === 'signature' && r.dealt > 0 && <span className="move-banner">{COMPANIONS[r.actor].signature.name}!</span>}
 </span>;
}

function Stage({battle, creature, story, won, trainer, fx}: {battle: Battle; creature: Creature; story: string; won: boolean; trainer: Avatar | null; fx: {turn: number; r: Report} | null}) {
 const lunge = fx && fx.r.dealt > 0 ? ' lunge' : '', ouch = fx && fx.r.taken > 0 ? ' ouch' : '', quake = fx && fx.r.intent === 'heavy' && fx.r.taken > 0 ? ` quake${fx.turn % 2}` : '';
 const intent = {...INTENT_TEXT[intentOf(battle)], name: intentName(creature.unit, intentOf(battle))}, me = activeOf(battle), hp = battle.team[battle.active].hp, fit = matchup(battle);
 const look = lookOf(creature.unit);
 const guards = [battle.halo && 'a halo', battle.veil > 0 && `a veil (${battle.veil} left)`].filter(Boolean).join(' and ');
 return <div className={'battle-stage' + quake}>
  <img className="battle-backdrop sprite" src={stageFor(creature.unit)} alt=""/>
  <div className="battle-side pip-side">
   <p className="battle-name">{me.name} <small>{el(me.element)} · {hp} / {me.hp} HP · <Hearts level={battle.team[battle.active].bond}/></small></p>
   <progress className="meter hp" value={hp} max={me.hp} aria-label={`${me.name}: ${hp} of ${me.hp} health`}/>
   {trainer && <AvatarPicture avatar={trainer} label={false} className="battle-trainer"/>}
   {(guards || battle.focus) && <p className="battle-guards">{[guards && `Guarded by ${guards}`, battle.focus && 'Focused'].filter(Boolean).join(' · ')}</p>}
   <TurnFx fx={fx} side="me"/>
   <img key={me.id + stageOf(me.id, battle.team[battle.active].bond) + (fx?.turn ?? 0)} className={'battle-pip sprite' + (guards ? ' haloed' : '') + lunge + ouch} src={spriteOf(me.id, battle.team[battle.active].bond)} alt={`${formName(me.id, battle.team[battle.active].bond)}, ${me.about}${guards ? `, inside ${guards}` : ''}`}/>
  </div>
  {!battle.result && <div className="battle-intent" aria-label={`Next move of the ${creature.name}`}><small>its next move</small><strong>{battle.pinned && intent.name !== INTENT_TEXT.rest.name ? 'Pinned' : intent.name}</strong><span>{battle.pinned && intent.name !== INTENT_TEXT.rest.name ? 'Lightning Pin stops its next attack.' : intent.detail}</span>
   {fit && <span className={'battle-fit ' + fit}>{fit === 'strong' ? `${me.name} is strong here` : `${me.name} is weak here`}</span>}</div>}
  <div className="battle-side foe-side">
   <p className="battle-name">{creature.name} <small>{el(battle.foeElement)}{look.power === 'steady' ? '' : ` · ${POWER[look.power].name}`} · {battle.foe} / {battle.foeMax} HP</small></p>
   <progress className="meter hp foe" value={battle.foe} max={battle.foeMax || 1} aria-label={`${creature.name}: ${battle.foe} of ${battle.foeMax} health`}/>
   <div className="battle-foe"><TurnFx fx={fx} side="foe"/><CreaturePicture unit={creature.unit} hurt={battle.foeMax - battle.foe} hush={Math.ceil(4 * battle.foe / (battle.foeMax || 1))} tamed={won} label={`The ${creature.name}${won ? ', tamed' : ''}`}/></div>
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
  <p className={'spell-effect effect-' + spell.effect}><strong>{SPELL_EFFECTS[spell.effect].name}.</strong> {SPELL_EFFECTS[spell.effect].detail}</p>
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
   <img className="sprite" src={spriteOf(id)} alt=""/>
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
 const [queue, setQueue] = useState<Card[]>([]), [retry, setRetry] = useState<Set<string>>(new Set()), [done, setDone] = useState<Result | null>(null), [choice, setChoice] = useState<number | null>(null);
 const [known, setKnown] = useState<Record<string, Result>>({}), [busy, setBusy] = useState(false);
 // A ref, not state: a fast double tap reaches answer() twice before the buttons re-render as disabled.
 const answering = useRef(false);
 const [bonds, setBonds] = useState<Partial<Record<CompanionId, number>>>({}), [grew, setGrew] = useState('');
 // The learner's own avatar stands behind the companion (read from their profile; nothing is sent).
 const [trainer, setTrainer] = useState<Avatar | null>(null);
 useEffect(() => { fetch('/api/profile').then(r => r.ok ? r.json() : null).then(p => { if (p?.avatar) setTrainer(p.avatar); }).catch(() => {}); }, []);
 // A companion that just reached a new look: shown as a small celebration under the answer.
 const [evolved, setEvolved] = useState<{id: CompanionId; from: number; to: number} | null>(null);
 const [battle, setBattle] = useState<Battle | null>(null), [move, setMove] = useState<Move | null>(null), [story, setStory] = useState('');
 // The last turn's report, drawn as effects on the stage: a lunge, a burst, numbers. Decoration only.
 const [fx, setFx] = useState<{turn: number; r: Report} | null>(null);
 // The starter is kept in this browser only (STARTER_KEY); until one is chosen, the picker comes first.
 const [starter, setStarter] = useState<CompanionId | null | undefined>(undefined);
 useEffect(() => { setStarter(readStarter()); getSession().then(s => { setSession(s); setQueue(s.cards); setBonds(s.bonds ?? {}); if (s.creature) setStory(`The ${s.creature.name} steps into the ring.`); }).catch(e => setError((e as Error).message)); }, []);
 const needPick = (s: Session | null) => !!s && s.unlocked && s.cards.length > 0;
 useEffect(() => { if (session && starter !== undefined && (starter || !needPick(session)) && !battle) setBattle(startBattle(session.cards.length, session.creature?.unit ?? '', teamFor(session.tamed.length, giftsIn(readJournal()), starter ?? null), session.bonds ?? {})); }, [session, starter, battle]);
 if (error) return <p className="notice" role="alert">{error}</p>;
 if (needPick(session) && starter === null) return <StarterPick onPick={id => { saveStarter(id); setStarter(id); }}/>;
 if (!session || !battle) return <p role="status">Opening the arena…</p>;
 const card = queue[0], total = session.cards.length, creature = session.creature;
 const won = battle.result === 'won';
 const spell = creature ? spellFor(creature.unit) : null;
 function play(m: Move, right: boolean | null, swapTo?: number) {
  if (!battle || !creature) return;
  const {battle: after, report} = takeTurn(battle, m, right, swapTo, spell?.effect);
  setBattle(after);
  setFx({turn: after.turn, r: report});
  setStory(turnStory(report, creature.name, after.result === 'won', creature.unit));
 }
 async function answer(payload: {choice?: number; lines?: string[]}) {
  if (!card || !move || answering.current || done) return;
  answering.current = true;
  setBusy(true);
  try {
   let result: Result;
   if (retry.has(card.id) && known[card.id]) {
    // The second try at a card is checked here, against the answer already shown; the schedule
    // stays as the first answer set it.
    const k = known[card.id];
    result = {...k, correct: card.kind === 'order' ? JSON.stringify(payload.lines) === JSON.stringify(k.lines) : payload.choice === k.answer};
   } else {
    // The companion in front goes with the answer: a right one grows its bond (on the server, which
    // checked the answer). Second tries are checked here, so they grow no bond.
    const companion = battle?.team[battle.active].id;
    const r = await fetch('/api/review/answer', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({card_id: card.id, ...payload, companion, team: battle?.team.map(f => f.id)})});
    const body = await r.json();
    if (!r.ok) throw Error(typeof body.detail === 'string' ? body.detail : 'That answer could not be checked. Please try again.');
    result = body;
    setKnown(old => ({...old, [card.id]: body}));
    if (body.bond) {
     // The one in front grows most; the rest of the team grows by half. Every new level is announced.
     const front = (body.bond as {companion: CompanionId}).companion, after: Partial<Record<CompanionId, number>> = body.bonds ?? {[front]: body.bond.points};
     setBonds(old => ({...old, ...after}));
     const ups = (Object.keys(after) as CompanionId[]).filter(id => bondLevel(after[id]!) > bondLevel(bonds[id] ?? 0)).map(id => {
      const name = COMPANIONS[id].name, level = bondLevel(after[id]!), perk = BOND_LEVELS[level].perk;
      const evolves = stageOf(id, level) > stageOf(id, bondLevel(bonds[id] ?? 0)) ? ` ${name} is evolving: from the next battle it is ${formName(id, level)}!` : '';
      return `${name} is now ${BOND_LEVELS[level].name}!${perk ? ` New from the next battle: ${perk.name}. ${perk.detail}` : ''}${evolves}`;
     });
     const evo = (Object.keys(after) as CompanionId[]).find(id => stageOf(id, bondLevel(after[id]!)) > stageOf(id, bondLevel(bonds[id] ?? 0)));
     setEvolved(evo ? {id: evo, from: bondLevel(bonds[evo] ?? 0), to: bondLevel(after[evo]!)} : null);
     const grewAny = (after[front] ?? 0) > (bonds[front] ?? 0), others = Object.keys(after).length > 1 ? ' The rest of the team grew a little too.' : '';
     setGrew(!grewAny ? '' : ups.length ? `${COMPANIONS[front].name}'s bond grew. ${ups.join(' ')}` : `${COMPANIONS[front].name}'s bond grew.${others}`);
    } else setGrew('');
   }
   setDone(result);
   play(move, result.correct);
  } catch (e) { setError((e as Error).message); } finally { setBusy(false); answering.current = false; }
 }
 function next() {
  if (!card || !battle) return;
  const wrong = done && !done.correct && !retry.has(card.id);
  const rest = wrong ? [...queue.slice(1), card] : queue.slice(1);
  setQueue(rest);
  if (wrong) setRetry(r => new Set(r).add(card.id));
  setDone(null); setChoice(null); setMove(null); setGrew(''); setEvolved(null);
  if (!rest.length) setBattle(outOfCards(battle));
 }
 const over = !!battle.result;
 const lastTurn = over || queue.length <= 1 && !(done && !done.correct && !retry.has(card?.id ?? ''));
 const sig = activeOf(battle).signature;
 return <section className="arena" aria-labelledby="arena-title">
  <div className="arena-head">
   <div><p className="kicker">practice arena</p><h1 id="arena-title">{creature ? `Tame the ${creature.name}` : 'The arena'}</h1>
    {creature && <p className="lead">{`${creature.about[0].toUpperCase()}${creature.about.slice(1)}. Every right answer about lessons you have finished lands a hit.`}</p>}
    {creature && lookOf(creature.unit).trait && <p className="muted">How it fights: {lookOf(creature.unit).trait}</p>}</div>
  </div>
  {!session.unlocked && <p className="notice">Finish a lesson's challenge, and questions about it will appear here, spaced out over days so they stick.</p>}
  {session.unlocked && total === 0 && <p className="notice">Nothing to review right now. Come back tomorrow.</p>}
  {session.ahead && total > 0 && <p className="muted">Nothing is due today, so these are early practice.</p>}
  {creature && total > 0 && <Stage battle={battle} creature={creature} story={story} won={won} trainer={trainer} fx={fx}/>}
  {card && !over && !move && <div className="battle-moves" role="group" aria-label="Choose your move">
   <p className="battle-charge">Charge <span aria-hidden="true">{'◆'.repeat(battle.charge)}{'◇'.repeat(CHARGE_FULL - battle.charge)}</span><span className="visually-hidden">{battle.charge} of {CHARGE_FULL}</span> <small>{battle.charge >= CHARGE_FULL ? `${sig.name} is ready.` : `Two right answers in a row ready ${sig.name}.`}{battle.focus ? ' Focused: a miss keeps the charge.' : ''} {MATCHUP_RULE}</small></p>
   <button type="button" className="battle-move move-strike primary" onClick={() => setMove('strike')}><strong>Strike</strong><small>{MOVE_TEXT.strike.detail}</small></button>
   <button type="button" className="battle-move move-signature" disabled={!canUse(battle, 'signature')} onClick={() => setMove('signature')}><strong>{sig.name}</strong><small>{canUse(battle, 'signature') ? 'Answer a question. ' + sig.detail : 'Needs full charge.'}</small></button>
   <button type="button" className="battle-move move-ward" onClick={() => play('ward', null)}><strong>Ward</strong><small>{MOVE_TEXT.ward.detail}</small></button>
   {spell && <button type="button" className="battle-move move-spell" disabled={!canUse(battle, 'spell')} onClick={() => setMove('spell')}><strong>Spellcraft: {spell.name}</strong><small>{canUse(battle, 'spell') ? `Once a battle: write a short program. ${SPELL_EFFECTS[spell.effect].name}: ${SPELL_EFFECTS[spell.effect].detail}` : 'Already cast this battle.'}</small></button>}
   {battle.team.length > 1 && <div className="battle-team" role="group" aria-label="Your team"><p><strong>Team</strong> <small>Swapping takes your turn; the creature then attacks whoever steps in.</small></p>
    <ul>{battle.team.map((f, i) => { const c = COMPANIONS[f.id], fit = matchup(battle, f.id); return <li key={f.id} className={i === battle.active ? 'active' : f.hp <= 0 ? 'out' : undefined}>
     <img className="sprite" src={spriteOf(f.id, f.bond)} alt=""/>
     <span><strong>{c.name}</strong><small>{el(c.element)} · {f.hp} / {c.hp} HP{fit ? (fit === 'strong' ? ' · strong here' : ' · weak here') : ''} · <Hearts level={f.bond}/></small></span>
     {i === battle.active ? <span className="muted">In front</span> : <button type="button" className="btn small" disabled={!canUse(battle, 'swap', i)} onClick={() => play('swap', null, i)}>{f.hp <= 0 ? 'Knocked out' : `Swap to ${c.name}`}</button>}
    </li>; })}</ul></div>}
  </div>}
  {move === 'spell' && spell && !over && <Spellcraft spell={spell} onBack={() => setMove(null)} onCast={() => { play('spell', null); setMove(null); }}/>}
  {card && move && move !== 'spell' && <article className={'arena-card kind-' + card.kind} aria-labelledby="card-prompt">
   <p className="kicker">{moveName(move, battle)} · {KIND[card.kind]}{retry.has(card.id) ? ' · second try' : ''} · {session.cards.findIndex(c => c.id === card.id) + 1} of {total}</p>
   <h2 id="card-prompt">{card.prompt}</h2>
   {card.code && <pre className="example-code" tabIndex={0}><code>{card.kind === 'bug' ? card.code.split('\n').map((l, i) => <Fragment key={i}>{`${String(i + 1).padStart(2)}  ${l}`}{'\n'}</Fragment>) : card.kind === 'fill' ? withBlank(card.code) : card.code}</code></pre>}
   {card.kind === 'order' ? <OrderCard card={card} done={done} onAnswer={lines => answer({lines})}/> :
    <fieldset className="prediction"><legend className="visually-hidden">{card.prompt}</legend>
     {(card.options ?? []).map((option, i) => <button key={option} type="button" disabled={!!done || busy} aria-pressed={choice === i}
      className={'tile' + (done ? (i === done.answer ? ' right' : i === choice ? ' wrong' : '') : '')} onClick={() => { setChoice(i); answer({choice: i}); }}>
      <span className="ltr" aria-hidden="true">{'ABCDEFGH'[i]}</span><span><code>{option}</code></span></button>)}
    </fieldset>}
   {done && <div className={'feedback arena-feedback ' + (done.correct ? 'right' : 'wrong')} role="status">
    <p><strong>{done.correct ? 'A hit!' : 'Not this time.'}</strong> {done.why}</p>
    {grew && <p className={'bond-grew' + (grew.includes(' is now ') ? ' level-up' : '')}><span aria-hidden="true">♥ </span>{grew}</p>}
    {evolved && <figure className="evolve-card">
     <img className="sprite from" src={spriteOf(evolved.id, evolved.from)} alt=""/>
     <span aria-hidden="true">→</span>
     <img className="sprite to" src={spriteOf(evolved.id, evolved.to)} alt={`${formName(evolved.id, evolved.to)}, the new look`}/>
     <figcaption><strong>{formName(evolved.id, evolved.from)} is evolving into {formName(evolved.id, evolved.to)}!</strong> A new look from the next battle. Health and moves stay the same.</figcaption>
    </figure>}
    <p className="muted">{done.correct ? `This one comes back in ${done.back_in_days} ${done.back_in_days === 1 ? 'day' : 'days'}.` : retry.has(card.id) || over ? 'It comes back tomorrow.' : 'You get one more try at it at the end, and it comes back tomorrow.'}</p>
    <button type="button" className="primary" onClick={next}>{lastTurn ? 'Finish' : 'Next turn'}</button>
   </div>}
  </article>}
  {over && <div className="arena-end" role="status">
   <h2>{won ? `You tamed the ${creature?.name}!` : battle.result === 'fainted' ? 'Your team needs a rest.' : `The ${creature?.name} got away.`}</h2>
   <p>{won ? 'Every question answered. These cards come back over the next days, a little further apart each time they are right.'
    : battle.result === 'fainted' ? 'Nothing is lost: the questions you did not reach stay ready for next time, and the ones you missed come back tomorrow. Tip: Ward before a heavy blow, and swap in a companion that is strong against this creature.'
    : 'The cards you missed come back tomorrow.'}</p>
   <a className="btn" href={regionUnit() ? `/practice?unit=${regionUnit()}` : '/practice'}>Another round</a>
  </div>}
  <section aria-labelledby="companions-title" className="collection companions">
   <h2 id="companions-title">Your companions</h2>
   <p className="muted">Pip and your starter are with you from the start. The other two starters join at your first and second tamed creature, Embi at five, Glint at eight and Mallet at eleven. Others are gifts from people on the map, for mastering their sidequests.
    Every question you answer right grows the bond of the companion in front, and the rest of the team's by half. The closer you are, the better it understands you: each level adds a perk, from the next battle.</p>
   <ul>{COMPANION_ORDER.map(id => { const c = COMPANIONS[id], has = teamFor(session.tamed.length, giftsIn(readJournal()), starter ?? null).includes(id), points = bonds[id] ?? 0, p = bondProgress(points); return <li key={id} className={has ? 'has' : 'missing'}>
    {has ? <img className="sprite" src={spriteOf(id, p.level)} alt=""/> : <span className="creature-unknown" aria-hidden="true">?</span>}
    <span>{has ? formName(id, p.level) : 'Not joined yet'}{has && stageOf(id, p.level) > 1 && <small> ({c.name}, evolved)</small>}<small>{has ? `${el(c.element)} · ${c.signature.name}` : c.gift ? `A gift from ${c.gift.from}: master ${c.gift.quest}` : `Joins at ${joinsAtFor(id, starter ?? null)} tamed`}</small>
     {has && <span className="bond">
      <small><Hearts level={p.level}/> <span aria-hidden="true">{BOND_LEVELS[p.level].name}</span></small>
      <progress className="meter bond-meter" value={p.span === null ? 1 : p.into} max={p.span ?? 1} aria-label={p.span === null ? `${c.name}'s bond: ${BOND_LEVELS[p.level].name}, the highest level` : `${c.name}'s bond: ${BOND_LEVELS[p.level].name}, ${p.into} of ${p.span} to ${BOND_LEVELS[p.level + 1].name}`}/>
      {p.level > 0 && <small className="bond-perks">{BOND_LEVELS.slice(1, p.level + 1).map(l => l.perk!.name).join(' · ')}</small>}
      {(() => { const n = nextForm(id, p.level); return n && <small className="bond-evolve">Evolves into {n.name} at {BOND_LEVELS[n.at].name}</small>; })()}
     </span>}</span></li>; })}</ul>
   <details className="bond-levels"><summary>What bond does</summary>
    <ul>{BOND_LEVELS.slice(1).map(l => <li key={l.name}><strong>{l.name}</strong> ({l.at / FRONT_POINTS} right answers in front): {l.perk!.name}. {l.perk!.detail}</li>)}</ul>
    <p className="muted">Bond only grows: a miss takes nothing away. Second tries at a card are practice and add no bond.</p>
   </details>
  </section>
  <section aria-labelledby="spellbook-title" className="collection spellbook">
   <h2 id="spellbook-title">Your spellbook</h2>
   <p className="muted">Each creature's unit has its own spells, built from what that unit teaches. Meet the creature in the arena and its spells open here.</p>
   <ul>{SPELLS.map(sp => { const has = session.tamed.includes(sp.unit) || creature?.unit === sp.unit; return <li key={sp.id} className={has ? 'has' : 'missing'}>
    <span className={'spell-mark effect-' + sp.effect} aria-hidden="true">{has ? SPELL_EFFECTS[sp.effect].mark : '?'}</span>
    <span>{has ? sp.name : 'Not learned yet'}<small>{sp.unit.startsWith('cs.') ? 'CS unit' : 'Unit'} {Number(sp.unit.split('.u')[1])}{has ? ` · ${SPELL_EFFECTS[sp.effect].name}` : ''}</small></span></li>; })}</ul>
  </section>
  <section aria-labelledby="collection-title" className="collection">
   <h2 id="collection-title">Your collection</h2>
   <p className="muted">A creature joins when its unit's questions have been answered right five times. It is a record of practice, not a grade.</p>
   <ul>{session.creatures.map(c => { const has = session.tamed.includes(c.unit); return <li key={c.unit} className={has ? 'has' : 'missing'}>
    {has ? <CreaturePicture unit={c.unit} tamed/> : <span className="creature-unknown" aria-hidden="true">?</span>}
    <span>{has ? c.name : 'Not met yet'}<small>{c.unit.startsWith('cs.') ? 'CS unit' : 'Unit'} {Number(c.unit.split('.u')[1])}{has ? ` · ${el(lookOf(c.unit).element)}` : ''}</small></span></li>; })}</ul>
  </section>
 </section>;
}
