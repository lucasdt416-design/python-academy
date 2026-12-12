'use client';
// The full-screen battle of play mode (handoff 81). The same rules (app/battle-rules.ts) and the same review
// API as the Practice Arena: a region's quick questions (GET /api/review?unit=...), each answer marked on
// the server (POST /api/review/answer), which also counts bond and taming. Only the screen is different:
// the fight fills the screen, the moves are a menu along the bottom, and a question appears as a card
// inside the battle when the learner attacks.
import {useEffect, useRef, useState} from 'react';
import AvatarPicture, {type Avatar} from './avatar';
import {CreaturePicture, Hearts, KIND, OrderCard, TurnFx, stageFor, turnStory, withBlank, type Card, type Result, type Session} from './arena';
import {
 Battle, CHARGE_FULL, COMPANIONS, INTENT_TEXT, Move, Report, STARTERS, activeOf, canUse, formName, intentName, intentOf, matchup, outOfCards, spriteOf, startBattle, takeTurn, teamFor, type CompanionId,
} from './battle-rules';
import {giftsIn, readJournal} from './sidequests';
import {CREATURE_NAMES} from './creatures';

type Phase = 'intro' | 'menu' | 'team' | 'question' | 'answered' | 'over';

function readStarter(): CompanionId | null {
 try { const v = localStorage.getItem('arena.starter') as CompanionId | null; return v && STARTERS.includes(v) ? v : null; } catch { return null; }
}

export default function BattleScreen({unit, wild, look, student, onExit}: {unit: string; wild: boolean; look: Avatar; student: boolean; onExit: () => void}) {
 const name = CREATURE_NAMES[unit] ?? 'creature';
 const [session, setSession] = useState<Session | null>(null), [error, setError] = useState('');
 const [battle, setBattle] = useState<Battle | null>(null), [queue, setQueue] = useState<Card[]>([]), [retried, setRetried] = useState<Set<string>>(new Set());
 const [phase, setPhase] = useState<Phase>('intro'), [move, setMove] = useState<Move>('strike'), [result, setResult] = useState<Result | null>(null), [choice, setChoice] = useState<number | null>(null);
 const [story, setStory] = useState(''), [fx, setFx] = useState<{turn: number; r: Report} | null>(null), [busy, setBusy] = useState(false);
 const panel = useRef<HTMLDivElement>(null);

 useEffect(() => {
  if (!student) { setError('Sign in as a learner to battle: your answers are what make the moves land.'); return; }
  fetch(`/api/review?unit=${encodeURIComponent(unit)}`).then(async r => { if (!r.ok) throw Error('The battle could not start. Please try again.'); return r.json(); }).then((s: Session) => {
   setSession(s); setQueue(s.cards);
   const team = teamFor(s.tamed.length, giftsIn(readJournal()), readStarter());
   setBattle(startBattle(s.cards.length, unit, team, s.bonds ?? {}));
   setStory(s.cards.length ? (wild ? `A wild ${name} leaps out of the grass!` : `The ${name} steps up to fight.`) : `The ${name} slips away: you have no questions for this region yet. Finish one of its lessons first.`);
  }).catch(e => setError((e as Error).message));
 }, [unit, wild, name, student]);
 // Keep focus inside the battle: the panel takes it whenever its contents change.
 useEffect(() => { panel.current?.querySelector<HTMLElement>('button:not([disabled]), a')?.focus(); }, [phase, session]);

 const card = queue[0];
 const over = !!battle?.result || (!!battle && phase !== 'intro' && !card && phase !== 'answered');

 function play(m: Move, right: boolean | null, swapTo?: number) {
  if (!battle) return;
  const {battle: after, report} = takeTurn(battle, m, right, swapTo);
  setBattle(after); setFx({turn: after.turn, r: report}); setStory(turnStory(report, name, after.result === 'won', unit));
  return after;
 }
 async function answer(payload: {choice?: number; lines?: string[]}) {
  if (!card || !battle || busy) return;
  setBusy(true);
  try {
   const r = await fetch('/api/review/answer', {method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({card_id: card.id, ...payload, companion: battle.team[battle.active].id, team: battle.team.map(f => f.id)})});
   const body = await r.json();
   if (!r.ok) throw Error(typeof body.detail === 'string' ? body.detail : 'That answer could not be checked. Please try again.');
   setResult(body);
   play(move, body.correct);
   setPhase('answered');
  } catch (e) { setStory((e as Error).message); } finally { setBusy(false); }
 }
 function next() {
  if (!card || !battle) return;
  // A missed card comes back once at the end of the fight, as in the arena.
  const rest = queue.slice(1), again = result && !result.correct && !retried.has(card.id);
  if (again) setRetried(s => new Set(s).add(card.id));
  const q = again ? [...rest, card] : rest;
  setQueue(q); setResult(null); setChoice(null);
  if (battle.result) setPhase('over');
  else if (!q.length) { setBattle(outOfCards(battle)); setPhase('over'); }
  else setPhase('menu');
 }
 function act(m: Move, swapTo?: number) {
  if (!battle) return;
  if (m === 'strike' || m === 'signature') { setMove(m); setPhase('question'); return; }
  const after = play(m, null, swapTo);
  setPhase(after?.result ? 'over' : 'menu');
 }

 if (error) return <div className="pb-root" role="dialog" aria-modal="true" aria-label="Battle"><div className="pb-panel" ref={panel}><p>{error}</p><button type="button" className="btn primary" onClick={onExit}>Back to the world</button></div></div>;
 if (!session || !battle) return <div className="pb-root" role="status"><p className="pb-loading">The grass rustles…</p></div>;

 const me = activeOf(battle), mine = battle.team[battle.active], intent = intentOf(battle), fit = matchup(battle);
 const won = battle.result === 'won', hurt = battle.foeMax - battle.foe;
 const lunge = fx && fx.r.dealt > 0 ? ' lunge' : '', ouch = fx && fx.r.taken > 0 ? ' ouch' : '';
 return <div className="pb-root" role="dialog" aria-modal="true" aria-labelledby="pb-title" onKeyDown={e => { if (e.key === 'Escape' && phase !== 'question') onExit(); }}>
  <img className="pb-backdrop" src={stageFor(unit)} alt=""/>
  <h2 id="pb-title" className="visually-hidden">Battle: the {name}</h2>

  <div className="pb-stage">
   <div className="pb-plate foe">
    <strong>{name}</strong> <small>{battle.foe} / {battle.foeMax}</small>
    <progress className="meter hp foe" value={battle.foe} max={battle.foeMax || 1} aria-label={`${name}: ${battle.foe} of ${battle.foeMax} health`}/>
   </div>
   <div className="pb-foe"><TurnFx fx={fx} side="foe"/><CreaturePicture unit={unit} hurt={hurt} hush={Math.ceil(4 * battle.foe / (battle.foeMax || 1))} tamed={won} label={`The ${name}${won ? ', free of the Hush' : ''}`}/></div>
   <div className="pb-mine">
    <TurnFx fx={fx} side="me"/>
    <AvatarPicture avatar={look} label={false} className="pb-trainer"/>
    <img key={`${me.id}${fx?.turn ?? 0}`} className={'pb-buddy sprite' + lunge + ouch} src={spriteOf(me.id, mine.bond)} alt={formName(me.id, mine.bond)}/>
   </div>
   <div className="pb-plate mine">
    <strong>{formName(me.id, mine.bond)}</strong> <small>{mine.hp} / {me.hp} · <Hearts level={mine.bond}/></small>
    <progress className="meter hp" value={mine.hp} max={me.hp} aria-label={`${formName(me.id, mine.bond)}: ${mine.hp} of ${me.hp} health`}/>
    <span className="pb-charge" aria-label={`Charge ${battle.charge} of ${CHARGE_FULL}`}>{'◆'.repeat(battle.charge)}{'◇'.repeat(CHARGE_FULL - battle.charge)}</span>
   </div>
  </div>

  <div className="pb-panel" ref={panel}>
   <p className="pb-story" role="status">{story}</p>

   {phase === 'intro' && <div className="pb-menu"><button type="button" className="pb-move attack" onClick={() => setPhase(card ? 'menu' : 'over')}>{card ? 'Fight!' : 'Back'}</button>
    <button type="button" className="pb-move run" onClick={onExit}>Run</button></div>}

   {phase === 'menu' && !over && <>
    <p className="pb-intent"><span>Its next move:</span> <strong>{intentName(unit, intent)}</strong> · {INTENT_TEXT[intent].detail}{fit ? ` ${me.name} is ${fit} here.` : ''}</p>
    <div className="pb-menu" role="group" aria-label="Choose your move">
     <button type="button" className="pb-move attack" onClick={() => act('strike')}><strong>Attack</strong><small>Answer a question to hit</small></button>
     <button type="button" className="pb-move special" disabled={!canUse(battle, 'signature')} onClick={() => act('signature')}><strong>{me.signature.name}</strong><small>{canUse(battle, 'signature') ? me.signature.detail : 'Two right answers in a row ready it'}</small></button>
     <button type="button" className="pb-move ward" onClick={() => act('ward')}><strong>Ward</strong><small>Block most of the next blow</small></button>
     <button type="button" className="pb-move swap" disabled={battle.team.length < 2} onClick={() => setPhase('team')}><strong>Team</strong><small>Swap companions</small></button>
     <button type="button" className="pb-move run" onClick={onExit}><strong>Run</strong><small>Back to the world</small></button>
    </div></>}

   {phase === 'team' && <div className="pb-menu" role="group" aria-label="Your team">
    {battle.team.map((f, i) => <button key={f.id} type="button" className="pb-move swap" disabled={!canUse(battle, 'swap', i)} onClick={() => act('swap', i)}>
     <img className="sprite" src={spriteOf(f.id, f.bond)} alt=""/><strong>{formName(f.id, f.bond)}</strong><small>{f.hp <= 0 ? 'Knocked out' : i === battle.active ? 'In front' : `${f.hp} / ${COMPANIONS[f.id].hp} HP`}</small></button>)}
    <button type="button" className="pb-move run" onClick={() => setPhase('menu')}><strong>Back</strong></button>
   </div>}

   {(phase === 'question' || phase === 'answered') && card && <article className="pb-question" aria-labelledby="pb-q">
    <p className="kicker">{move === 'signature' ? me.signature.name : 'Attack'} · {KIND[card.kind]}</p>
    <h3 id="pb-q">{card.prompt}</h3>
    {card.code && <pre className="example-code"><code>{card.kind === 'fill' ? withBlank(card.code) : card.code}</code></pre>}
    {card.kind === 'order' ? <OrderCard card={card} done={result} onAnswer={lines => answer({lines})}/> :
     <div className="pb-options">{(card.options ?? []).map((o, i) => <button key={o} type="button" disabled={!!result || busy}
      className={'tile' + (result ? (i === result.answer ? ' right' : i === choice ? ' wrong' : '') : '')} onClick={() => { setChoice(i); answer({choice: i}); }}><code>{o}</code></button>)}</div>}
    {result && <div className={'feedback ' + (result.correct ? 'right' : 'wrong')}><p><strong>{result.correct ? 'A hit!' : 'Missed!'}</strong> {result.why}</p>
     <button type="button" className="btn primary" onClick={next}>Continue</button></div>}
   </article>}

   {(phase === 'over' || (over && phase === 'menu')) && <div className="pb-over">
    <h3>{won ? `You freed the ${name}!` : battle.result === 'fainted' ? 'Your team needs a rest.' : card ? '' : `The ${name} got away.`}</h3>
    <p>{won ? 'Its colour is back. Answer its region\'s questions right five times across battles and it joins your collection.' : 'Nothing is lost: the questions you missed come back tomorrow.'}</p>
    <button type="button" className="btn primary" onClick={onExit}>Back to the world</button>
   </div>}
  </div>
 </div>;
}
