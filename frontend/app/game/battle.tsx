'use client';
// A battle, Pokémon style: the foe up top, your companion and you below, a text box that tells the fight
// as it happens, and a FIGHT menu with each companion's own named moves. Every attack is a question:
// answer it right and the move lands (you see it fly, the foe flinch, its health drain); miss and it
// whiffs. Then the foe uses one of its own moves. The rules are battle-rules.ts, the same for everyone.
//
// Questions come from the review API (your finished lessons), or, in the first battle, from a short
// coached set that teaches as it goes (cards prop): nothing is saved from those.
import {useCallback, useEffect, useRef, useState} from 'react';
import AvatarPicture, {type Avatar} from '../avatar';
import {KIND, OrderCard, withBlank, stageFor, type Card, type Result} from '../arena';
import {
 COMPANIONS, CHARGE_FULL, ELEMENT_TEXT, activeOf, bondLevel, canUse, formName, intentOf, outOfCards, spriteOf, startBattle, takeTurn,
 type Battle, type CompanionId, type Element, type Move, type Report,
} from '../battle-rules';
import {companionFoeMove, foeMove, fxOf, signatureOf, strikeOf, wardOf, type Fx} from './moves';
import {sfx, playMusic} from '../sound';

export type LocalCard = Card & {answer: number; why: string; tip?: string};
export type Foe = {
 kind: 'wild' | 'trainer' | 'tutorial' | 'finale';
 unit: string;              // whose questions (and backdrop and rhythm)
 name: string;              // what the text box calls it
 sprite: string;
 element: Element;
 companion?: CompanionId;   // a trainer's companion: uses that companion's named moves
 trainer?: {name: string; look: Avatar};
};
export type Outcome = 'won' | 'lost' | 'ran';
type Phase = 'intro' | 'menu' | 'moves' | 'team' | 'teach' | 'question' | 'answered' | 'story' | 'over';
/** What Moss says before the first question on a lesson: the idea, then an example (from the lesson itself). */
export type Teach = {title: string; concept: string; learn: string; example?: string; output?: string};

export default function GameBattle({foe, team, bonds = {}, player, cards: local, teach: given, canRun = true, onEnd}: {
 foe: Foe; team: CompanionId[]; bonds?: Partial<Record<CompanionId, number>>; player: Avatar; cards?: LocalCard[]; teach?: Record<string, Teach>; canRun?: boolean; onEnd: (o: Outcome) => void;
}) {
 const [queue, setQueue] = useState<Card[] | null>(local ?? null), [error, setError] = useState('');
 const [battle, setBattle] = useState<Battle | null>(null);
 const [phase, setPhase] = useState<Phase>('intro'), [text, setText] = useState(''), [move, setMove] = useState<Move>('strike');
 const [result, setResult] = useState<Result | null>(null), [choice, setChoice] = useState<number | null>(null), [busy, setBusy] = useState(false);
 const [fx, setFx] = useState<{fx: Fx; to: 'foe' | 'me'; key: number} | null>(null), [hurt, setHurt] = useState<'foe' | 'me' | null>(null), [float, setFloat] = useState<{side: 'foe' | 'me'; n: number; key: number} | null>(null);
 const [shownFoeHp, setShownFoeHp] = useState(1), [shownMyHp, setShownMyHp] = useState(1);
 const advance = useRef<(() => void) | null>(null);
 const panel = useRef<HTMLDivElement>(null), foeBar = useRef<HTMLSpanElement>(null), myBar = useRef<HTMLSpanElement>(null);
 const key = useRef(0);
 const [teach, setTeach] = useState<Record<string, Teach>>(given ?? {}), taught = useRef(new Set<string>());

 // Load the questions (unless given) and set up the fight.
 useEffect(() => {
  playMusic(1);
  const start = (cards: Card[], b: Partial<Record<CompanionId, number>>) => {
   setQueue(cards);
   const fight = startBattle(Math.max(cards.length, 1), foe.unit, team, b);
   setBattle(fight);
   const line = foe.kind === 'wild' ? `A wild ${foe.name} appeared!` : foe.kind === 'finale' ? 'The Hush rises from the shuffled cards!' : `${foe.trainer?.name ?? 'Someone'} wants to battle! ${foe.trainer?.name ?? 'They'} sent out ${foe.name}!`;
   setText(line);
  };
  // The lessons behind the questions, so Moss can teach each idea before it's asked about.
  if (!local && foe.kind !== 'finale') fetch(`/api/units/${encodeURIComponent(foe.unit)}/lessons`).then(r => r.ok ? r.json() : []).then((ls: {id: string; title: string; concept: string; learn: string; learnTitle?: string; example?: string; exampleOutput?: string}[]) =>
   setTeach(Object.fromEntries(ls.map(l => [l.id, {title: l.learnTitle || l.title, concept: l.concept, learn: l.learn, example: l.example, output: l.exampleOutput}])))).catch(() => {});
  if (local) start(local, bonds);
  else fetch(foe.kind === 'finale' ? '/api/review' : `/api/review?unit=${encodeURIComponent(foe.unit)}`)
   .then(async r => { if (!r.ok) throw Error('The battle could not start.'); return r.json(); })
   .then(s => { if (!s.cards.length) { setError(`The ${foe.name} slips away: finish a lesson first and it will have questions for you.`); return; } start(s.cards, {...bonds, ...(s.bonds ?? {})}); })
   .catch(e => setError((e as Error).message));
  return () => playMusic(0);
 }, []); // eslint-disable-line react-hooks/exhaustive-deps

 // Health bars drain smoothly (set through CSSOM, as the page allows no inline styles).
 useEffect(() => { if (foeBar.current) foeBar.current.style.width = `${Math.max(0, shownFoeHp) * 100}%`; }, [shownFoeHp]);
 useEffect(() => { if (myBar.current) myBar.current.style.width = `${Math.max(0, shownMyHp) * 100}%`; }, [shownMyHp]);
 useEffect(() => { if (battle && phase === 'intro') { setShownFoeHp(battle.foe / battle.foeMax); setShownMyHp(battle.team[battle.active].hp / COMPANIONS[battle.team[battle.active].id].hp); } }, [battle, phase]);
 useEffect(() => { panel.current?.querySelector<HTMLElement>('button:not([disabled])')?.focus(); }, [phase, text]);

 const say = useCallback((line: string, wait = true) => new Promise<void>(res => { setText(line); setPhase('story'); if (!wait) { res(); return; } advance.current = () => { advance.current = null; res(); }; }), []);
 const pause = (ms: number) => new Promise(r => window.setTimeout(r, ms));
 const play = async (what: Fx, to: 'foe' | 'me') => { key.current++; setFx({fx: what, to, key: key.current}); await pause(520); setFx(null); };

 const card = queue?.[0];
 const me = battle ? activeOf(battle) : null;
 const mine = battle?.team[battle.active];
 const foeTitle = foe.kind === 'wild' ? `Wild ${foe.name}` : foe.kind === 'finale' ? 'The Hush' : `${foe.trainer?.name}'s ${foe.name}`;

 /** Plays out one turn: our move (as answered), then the foe's, with words and effects. */
 async function turn(m: Move, right: boolean | null, swapTo?: number) {
  if (!battle) return;
  const {battle: after, report} = takeTurn(battle, m, right, swapTo);
  await story(report, after);
  setBattle(after);
  let next = after;
  // Questions used: a missed one comes back once at the end.
  if (m === 'strike' || m === 'signature') {
   const q = (queue ?? []).slice(1);
   if (right === false && card && !(card as Card & {again?: boolean}).again) q.push({...card, again: true} as Card);
   setQueue(q);
   if (!after.result && !q.length) next = local ? after : outOfCards(after);
   if (!after.result && !q.length && local) { setQueue([...(local)]); }
  }
  setResult(null); setChoice(null);
  if (next.result) { setBattle(next); await finish(next); } else setPhase('menu');
 }

 async function story(r: Report, after: Battle) {
  const actor = COMPANIONS[r.actor];
  const mv = r.move === 'strike' ? strikeOf(r.actor) : r.move === 'signature' ? signatureOf(r.actor) : r.move === 'ward' ? wardOf(r.actor) : null;
  if (r.move === 'swap' && r.swappedTo) { await say(`Come back, ${actor.name}! Go, ${COMPANIONS[r.swappedTo].name}!`); setShownMyHp(after.team[after.active].hp / COMPANIONS[after.team[after.active].id].hp); }
  else if (mv) {
   await say(`${actor.name} used ${mv.name}!`, false); await pause(350);
   if (r.move === 'ward') { await play('shield', 'me'); await say(`${actor.name} is guarded.`); }
   else if (r.right) {
    sfx('hit'); await play(mv.fx, 'foe'); setHurt('foe'); key.current++; setFloat({side: 'foe', n: r.dealt, key: key.current});
    setShownFoeHp(Math.max(0, after.foe) / after.foeMax); await pause(500); setHurt(null);
    await say(r.matchup === 'strong' ? `It's super effective! ${r.dealt} damage.` : `It hit! ${r.dealt} damage.`);
    if (r.move === 'signature') await say(signatureOf(r.actor).blurb.replace(/^A hit, and /, '').replace(/^./, c => c.toUpperCase()));
   } else { sfx('miss'); await say(`${mv.name} missed!`); }
  }
  if (after.result === 'won') return;
  // The foe's move.
  const fm = foe.companion ? companionFoeMove(foe.companion, r.intent) : foeMove(foe.kind === 'finale' ? 'hush' : foe.unit, r.intent, foe.element);
  if (r.intent === 'rest') { await say(`${foeTitle} is catching its breath.`); return; }
  await say(`${foeTitle} used ${fm.name}!`, false); await pause(350);
  await play(fm.fx, 'me');
  if (r.taken > 0) { sfx('hit'); setHurt('me'); key.current++; setFloat({side: 'me', n: r.taken, key: key.current}); }
  setShownMyHp(after.team[after.active].hp / COMPANIONS[after.team[after.active].id].hp);
  await pause(450); setHurt(null);
  await say(r.taken > 0 ? (r.blocked > 0 ? `${COMPANIONS[r.actor].name} blocked ${r.blocked} and took ${r.taken}.` : `${COMPANIONS[r.actor].name} took ${r.taken} damage.`) : r.blocked > 0 ? 'Blocked!' : fm.blurb);
  if (r.sapped) await say('It drained a charge!');
  if (r.shattered) await say('Your guard broke!');
  if (r.fainted) { await say(`${COMPANIONS[r.fainted].name} is worn out!`); if (!after.result) { await say(`Go, ${COMPANIONS[after.team[after.active].id].name}!`); setShownMyHp(after.team[after.active].hp / COMPANIONS[after.team[after.active].id].hp); } }
 }

 async function finish(b: Battle) {
  if (b.result === 'won') {
   sfx('win');
   await say(foe.kind === 'wild' ? `The wild ${foe.name} calmed down! Its colour is coming back.` : foe.kind === 'finale' ? 'The Hush falls silent.' : `${foe.trainer?.name}'s ${foe.name} is tired out. You won!`);
  } else if (b.result === 'fainted') { sfx('lose'); await say('Your team is worn out... You hurry back to rest. Nothing is lost: missed questions come back tomorrow.'); }
  else await say(`The ${foe.name} wandered off.`);
  setPhase('over');
  onEnd(b.result === 'won' ? 'won' : 'lost');
 }

 async function answer(payload: {choice?: number; lines?: string[]}) {
  if (!card || !battle || busy) return;
  setBusy(true);
  try {
   let body: Result;
   if (local) {
    const lc = card as LocalCard;
    body = {correct: payload.choice === lc.answer, why: lc.why, back_in_days: 0, answer: lc.answer};
   } else {
    const r = await fetch('/api/review/answer', {method: 'POST', headers: {'Content-Type': 'application/json'},
     body: JSON.stringify({card_id: card.id, ...payload, companion: battle.team[battle.active].id, team: battle.team.map(f => f.id)})});
    body = await r.json();
    if (!r.ok) throw Error(typeof (body as unknown as {detail: unknown}).detail === 'string' ? (body as unknown as {detail: string}).detail : 'That answer could not be checked.');
   }
   setResult(body); setPhase('answered');
   sfx(body.correct ? 'select' : 'miss');
  } catch (e) { setText((e as Error).message); } finally { setBusy(false); }
 }

 function pick(m: Move) {
  if (!battle) return;
  if (m === 'strike' || m === 'signature') {
   sfx('select'); setMove(m);
   // the first question on an idea comes after a short lesson on it, like a coach would
   const lesson = card?.lesson;
   setPhase(lesson && teach[lesson] && !taught.current.has(lesson) ? 'teach' : 'question');
   return;
  }
  void turn(m, null);
 }

 if (error) return <div className="gb-battle" role="dialog" aria-modal="true" aria-label="Battle"><div className="gb-box gb-box-solo" ref={panel}><p>{error}</p><button type="button" className="gb-btn" onClick={() => onEnd('ran')}>Back</button></div></div>;
 if (!battle || !me || !mine) return <div className="gb-battle" role="status"><p className="gb-loading">…</p></div>;

 const bondAt = bondLevel(bonds[mine.id] ?? 0);
 const tip = (card as LocalCard | undefined)?.tip;
 return <div className={'gb-battle' + (foe.kind === 'finale' ? ' finale' : '')} role="dialog" aria-modal="true" aria-labelledby="gb-title" onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ' || e.key === 'z') && advance.current && phase === 'story') { e.preventDefault(); advance.current(); } }}>
  <img className="gb-backdrop" src={stageFor(foe.unit)} alt=""/>
  <h2 id="gb-title" className="visually-hidden">Battle: {foeTitle}</h2>

  <div className="gb-info foe">
   <strong>{foeTitle}</strong> <span className={'gb-el ' + foe.element}>{ELEMENT_TEXT[foe.element].mark}</span>
   <span className="gb-hp" role="img" aria-label={`${foe.name}: ${battle.foe} of ${battle.foeMax} health`}><span className="gb-hp-label">HP</span><span className="gb-hp-track"><span className="gb-hp-fill" ref={foeBar}/></span></span>
  </div>
  <div className={'gb-foe' + (hurt === 'foe' ? ' hurt' : '') + (battle.result === 'won' ? ' calmed' : '')}>
   <span className="gb-platform"/>
   {foe.trainer && <span className="gb-trainer foe"><AvatarPicture avatar={foe.trainer.look} label={false} still flip/></span>}
   <img className={'sprite gb-foe-sprite' + (foe.companion ? ' face-left' : '')} src={foe.sprite} alt={foeTitle}/>
   {float?.side === 'foe' && <span key={float.key} className="gb-float">-{float.n}</span>}
  </div>

  <div className={'gb-mine' + (hurt === 'me' ? ' hurt' : '')}>
   <span className="gb-platform"/>
   <span className="gb-trainer me"><AvatarPicture avatar={player} label={false} still/></span>
   <img key={mine.id} className="sprite gb-my-sprite" src={spriteOf(mine.id, bondAt)} alt={formName(mine.id, bondAt)}/>
   {float?.side === 'me' && <span key={float.key} className="gb-float">-{float.n}</span>}
  </div>
  <div className="gb-info me">
   <strong>{formName(mine.id, bondAt)}</strong> <span className={'gb-el ' + me.element}>{ELEMENT_TEXT[me.element].mark}</span>
   <span className="gb-hp" role="img" aria-label={`${me.name}: ${mine.hp} of ${me.hp} health`}><span className="gb-hp-label">HP</span><span className="gb-hp-track"><span className="gb-hp-fill" ref={myBar}/></span></span>
   <small className="gb-hp-num">{Math.max(0, mine.hp)} / {me.hp}</small>
   <span className="gb-charge" aria-label={`Charge ${battle.charge} of ${CHARGE_FULL}`}>{'◆'.repeat(battle.charge)}{'◇'.repeat(CHARGE_FULL - battle.charge)}</span>
  </div>

  {fx && <span key={fx.key} className={`gb-fx fx-${fx.fx} to-${fx.to}`} aria-hidden="true"><i/><i/><i/></span>}

  <div className="gb-panel" ref={panel}>
   {(phase === 'intro' || phase === 'story' || phase === 'menu' || phase === 'moves' || phase === 'team' || phase === 'over') &&
    <div className="gb-box" role="status" aria-live="polite" onClick={() => advance.current?.()}>
     <p>{phase === 'menu' ? `What will ${me.name} do?` : phase === 'moves' ? `Choose a move. Each attack asks a question.` : text}</p>
     {phase === 'story' && <button type="button" className="gb-next" onClick={() => advance.current?.()} aria-label="Next">▼</button>}
     {phase === 'intro' && <button type="button" className="gb-next" onClick={() => setPhase('menu')} aria-label="Next">▼</button>}
    </div>}
   {phase === 'menu' && <div className="gb-menu" role="group" aria-label="Battle menu">
    <button type="button" className="gb-btn fight" onClick={() => setPhase('moves')}>FIGHT</button>
    <button type="button" className="gb-btn team" disabled={battle.team.length < 2} onClick={() => setPhase('team')}>TEAM</button>
    <button type="button" className="gb-btn run" disabled={!canRun} onClick={() => { sfx('select'); onEnd('ran'); }}>RUN</button>
   </div>}
   {phase === 'moves' && <div className="gb-moves" role="group" aria-label="Moves">
    {([['strike', strikeOf(mine.id)], ['signature', signatureOf(mine.id)], ['ward', wardOf(mine.id)]] as const).map(([m, look]) =>
     <button key={m} type="button" className={'gb-move ' + (m === 'ward' ? 'ward' : me.element)} disabled={!canUse(battle, m)} onClick={() => pick(m)}>
      <strong>{look.name}</strong><small>{m === 'ward' ? 'No question. Blocks most of the next blow.' : m === 'signature' && !canUse(battle, m) ? 'Two right answers in a row charge it.' : look.blurb}</small></button>)}
    <button type="button" className="gb-move back" onClick={() => setPhase('menu')}><strong>Back</strong></button>
   </div>}
   {phase === 'team' && <div className="gb-moves" role="group" aria-label="Your team">
    {battle.team.map((f, i) => <button key={f.id} type="button" className="gb-move" disabled={!canUse(battle, 'swap', i)} onClick={() => void turn('swap', null, i)}>
     <strong>{formName(f.id, f.bond)}</strong><small>{f.hp <= 0 ? 'Worn out' : i === battle.active ? 'In front' : `${f.hp} / ${COMPANIONS[f.id].hp} HP`}</small></button>)}
    <button type="button" className="gb-move back" onClick={() => setPhase('menu')}><strong>Back</strong></button>
   </div>}
   {phase === 'teach' && card && teach[card.lesson] && <article className="gb-question gb-teach" aria-labelledby="gb-teach-h">
    <p className="gb-kicker">Moss’s quick lesson · {teach[card.lesson].concept}</p>
    <h3 id="gb-teach-h">{teach[card.lesson].title}</h3>
    <p className="gb-teach-text">{teach[card.lesson].learn}</p>
    {teach[card.lesson].example && <div className="gb-teach-example"><pre className="example-code"><code>{teach[card.lesson].example}</code></pre>
     {teach[card.lesson].output && <div className="gb-teach-out"><small>It shows</small><pre><code>{teach[card.lesson].output}</code></pre></div>}</div>}
    <button type="button" className="gb-btn fight" onClick={() => { taught.current.add(card.lesson); setPhase('question'); }}>Got it. Ask me!</button>
   </article>}
   {(phase === 'question' || phase === 'answered') && card && <article className="gb-question" aria-labelledby="gb-q">
    <p className="gb-kicker">{(move === 'signature' ? signatureOf(mine.id) : strikeOf(mine.id)).name} · {KIND[card.kind]}</p>
    {tip && <p className="gb-tip"><strong>Moss:</strong> {tip}</p>}
    <h3 id="gb-q">{card.prompt}</h3>
    {card.code && <pre className="example-code"><code>{card.kind === 'fill' ? withBlank(card.code) : card.code}</code></pre>}
    {card.kind === 'order' ? <OrderCard card={card} done={result} onAnswer={lines => answer({lines})}/> :
     <div className="gb-options">{(card.options ?? []).map((o, i) => <button key={o} type="button" disabled={!!result || busy}
      className={'tile' + (result ? (i === result.answer ? ' right' : i === choice ? ' wrong' : '') : '')} onClick={() => { setChoice(i); void answer({choice: i}); }}><code>{o}</code></button>)}</div>}
    {result && <div className={'feedback ' + (result.correct ? 'right' : 'wrong')}><p><strong>{result.correct ? 'Right!' : 'Not quite.'}</strong> {result.why}</p>
     <button type="button" className="gb-btn fight" onClick={() => void turn(move, result.correct)}>{result.correct ? 'Attack!' : 'Continue'}</button></div>}
   </article>}
  </div>
 </div>;
}
