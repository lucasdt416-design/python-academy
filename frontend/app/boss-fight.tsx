'use client';
// Unit bosses (/bosses, docs/plan/bosses.md): one Hushwarden at the end of each Python unit. The code
// the learner writes is the attack. Each phase is a short program run in the browser against the phase's
// cases by public/check-runner.js, exactly like a lesson check; every case it passes is one hit on the
// boss, and each line the program prints is drawn as a bolt. The server judges every phase
// (POST /api/bosses/<id>/check) and, when the whole unit is finished, gives the unit's seal once
// (POST /api/bosses/<id>/seal). No boss gives XP, and fighting again gives nothing more.
import {useEffect, useRef, useState} from 'react';
import AvatarPicture, {type Avatar} from './avatar';
import {CreaturePicture} from './arena';
import {api} from './catalog-data';
import CodeEditor from './code-editor';
import {Prose} from './prose';

type State = 'preview' | 'locked' | 'ready' | 'sealed';
type Element = 'grove' | 'tide' | 'ember' | 'storm';
type Pet = {id: string; name: string; element: Element; about: string};
type Rematch = {open: boolean; at: string; cards_right: number; cards_needed: number};
type FirstTry = {passed: number | null; total: number; earned: boolean; rematch: Rematch | null};
type Summary = {id: string; unit: string; name: string; region: string; about: string; seal: {id: string; title: string}; companion: Pet; companion_held: boolean; first_try: FirstTry | null; hits: number; phases: number; state: State};
type PlanCase = {id: string; visibility: 'visible' | 'hidden'; description: string; inputs: string[]; expected?: string};
type Plan = {lesson_id: string; time_limit_ms: number; output_limit: number; cases: PlanCase[]};
type Phase = {id: string; title: string; attack: string; prompt: string; starter: string; hints: string[]; require: string[]; forbid: string[]; plan: Plan};
type Boss = Summary & {intro: string; defeat: string; phases: Phase[]; first_try_share: number; rematch_days: number; rematch_cards: number};
type Report = {id: string; status: string; output: string; errorType?: string | null; line?: number | null};
type Result = {passed: boolean; result: string; feedback: string; cases?: {id: string; status: string}[]; failed?: {line?: number | null} | null; first_try?: boolean};
type Won = {phase_id: string; code: string; runs: unknown[]};

const HEARTS = 3;
const STATE_TEXT: Record<State, string> = {
 preview: 'Fight it now. Sign in as a learner to win its seal.',
 locked: 'Finish every lesson of the unit to win its seal. You can still fight it.',
 ready: 'Ready: beat it to win the seal.',
 sealed: 'Sealed. You beat it. Fight again any time, for practice.',
};
const unitNo = (unit: string) => Number(unit.split('.u')[1]);
const ELEMENT: Record<Element, {name: string; tone: string}> = {grove: {name: 'Grove', tone: 'outfit-moss'}, tide: {name: 'Tide', tone: 'outfit-slate'}, ember: {name: 'Ember', tone: 'outfit-clay'}, storm: {name: 'Storm', tone: 'outfit-plum'}};
const when = (iso: string) => new Date(iso).toLocaleString('en-US', {weekday: 'long', hour: 'numeric', minute: '2-digit'});

/** A boss's companion pet: its own pixel drawing (art/sculpt/pets.py), greyed until it is earned. */
export function PetPicture({pet, held}: {pet: Pet; held: boolean}) {
 const unit = pet.id.replace(/\.companion$/, '');
 return <img className={'pet sprite' + (held ? ' held' : '')} src={`/battle/pets/${unit}.svg`} alt={`${pet.name}, ${ELEMENT[pet.element].name}${held ? '' : ', not earned yet'}`}/>;
}

/** What the companion needs, and how this learner stands, in one sentence. */
function petStatus(boss: Summary, share: number) {
 const pet = boss.companion, need = `${Math.round(share * 100)}% of the cases right on each phase's first try`;
 if (boss.companion_held) return `${pet.name} is with you.`;
 if (boss.state === 'preview') return `${pet.name} joins a learner who beats ${boss.name} with ${need}. Sign in as a learner to try.`;
 if (boss.state === 'locked') return `${pet.name} joins a learner who beats ${boss.name} with ${need}. Your first tries count once you finish the unit.`;
 const tries = boss.first_try;
 if (tries && tries.passed !== null && !tries.earned && tries.rematch) {
  const r = tries.rematch, got = `Your first tries got ${tries.passed} of ${tries.total} cases, and ${pet.name} needs ${need}.`;
  if (r.open) return `${got} Your rematch is open: your next attack on each phase is a new first try.`;
  return `${got} A rematch opens ${when(r.at)}, or sooner: answer ${r.cards_needed} review cards from this unit right in the Practice Arena (${r.cards_right} of ${r.cards_needed} so far).`;
 }
 return `Win ${pet.name} with ${need}. Read the task twice before your first attack: it is the one that counts.`;
}

export function BossList() {
 const [list, setList] = useState<Summary[] | null>(null), [error, setError] = useState('');
 useEffect(() => { api('bosses').then(r => setList(r.bosses)).catch(e => setError((e as Error).message)); }, []);
 if (!list) return <p role="status">{error || 'Loading the bosses…'}</p>;
 return <section className="bosses">
  <h1>Unit bosses</h1>
  <p className="lead">At the end of each unit a Hushwarden guards the way. You fight it with code: every test case your program passes is a hit.</p>
  <p>A boss has one hit for every test case, and some cases are hidden, so only a program that really works can win. Beating a boss when you have finished its unit gives you the unit&apos;s seal, once. Beat it with almost everything right on your first try and its companion joins you too. A boss never gives XP, and losing takes nothing away.</p>
  <ul className="boss-list">{list.map(b => <li key={b.id} className={'boss-card ' + b.state}>
   <CreaturePicture unit={b.unit} tamed={b.state === 'sealed'}/>
   <div><p className="eyebrow">Unit {unitNo(b.unit)} · {b.region}</p><h2><a href={`/bosses?boss=${b.id}`}>{b.name}</a></h2><p>{b.about}</p>
    <p className="muted">{b.phases} phases · {b.hits} hits · {STATE_TEXT[b.state]}</p>
    {b.state === 'sealed' && <p className="seal-chip">{b.seal.title}</p>}
    <p className="pet-line"><PetPicture pet={b.companion} held={b.companion_held}/><span><strong>{b.companion.name}</strong>, {ELEMENT[b.companion.element].name}: {b.companion_held ? 'with you.' : 'not earned yet.'}</span></p></div>
  </li>)}</ul>
 </section>;
}

export default function BossFight({id}: {id: string}) {
 const [boss, setBoss] = useState<Boss | null>(null), [error, setError] = useState('');
 const [phase, setPhase] = useState(0), [code, setCode] = useState(''), [running, setRunning] = useState(false);
 const [result, setResult] = useState<Result | null>(null), [statuses, setStatuses] = useState<Record<string, string>>({});
 const [bolts, setBolts] = useState<string[]>([]), [strikeKey, setStrikeKey] = useState(0);
 // The learner's own avatar stands on their side of the fight (as in the arena), when they have one.
 const [trainer, setTrainer] = useState<Avatar | null>(null);
 useEffect(() => { fetch('/api/profile').then(r => r.ok ? r.json() : null).then(p => { if (p?.avatar) setTrainer(p.avatar); }).catch(() => {}); }, []);
 const [hearts, setHearts] = useState(HEARTS), [down, setDown] = useState(false), [hints, setHints] = useState(0);
 const [won, setWon] = useState<Won[]>([]), [ending, setEnding] = useState<string | null>(null), [petEnding, setPetEnding] = useState<string | null>(null);
 const editor = useRef<HTMLTextAreaElement>(null);

 useEffect(() => { api(`bosses/${id}`).then((b: Boss) => { setBoss(b); setCode(b.phases[0].starter); }).catch(e => setError((e as Error).message)); }, [id]);
 if (!boss) return <p role="status">{error || 'The Hush is gathering…'}</p>;

 const current = boss.phases[phase], finished = won.length === boss.phases.length;
 // Health: one hit per case. Cleared phases are spent; this phase loses one per case passing in the last run.
 const spent = boss.phases.slice(0, won.length).reduce((n, p) => n + p.plan.cases.length, 0);
 const landed = finished ? 0 : current.plan.cases.filter(c => statuses[c.id] === 'passed').length;
 const left = boss.hits - spent - landed;

 async function attack() {
  if (!boss) return;
  setRunning(true); setResult(null); setDown(false);
  try {
   const runner = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ '/check-runner.js' as string);
   const reports: Report[] = await runner.runCases(code, current.plan);
   const runs = runner.forSubmission(reports);
   const judged: Result = await api(`bosses/${boss.id}/check`, {phase_id: current.id, code, runs});
   const byCase = Object.fromEntries((judged.cases ?? []).map(c => [c.id, c.status]));
   setStatuses(byCase); setResult(judged);
   // The program's own output is the attack: each line printed for the first visible case is one bolt.
   const shown = current.plan.cases.find(c => c.visibility === 'visible'), out = reports.find(r => r.id === shown?.id)?.output ?? '';
   const lines = out.split('\n').filter(l => l.trim()).slice(0, 12);
   setBolts(lines.length ? lines : judged.passed ? ['return'] : []); setStrikeKey(k => k + 1);
   // A run that does not clear the phase lets the boss strike back once. Three, and you are knocked down: nothing is lost.
   if (!judged.passed) { const next = hearts - 1; if (next <= 0) { setDown(true); setHearts(HEARTS); } else setHearts(next); }
   if (judged.passed) {
    const record = [...won, {phase_id: current.id, code, runs}];
    setWon(record);
    if (record.length < boss.phases.length) return;
    if (boss.state === 'ready' || boss.state === 'sealed') {
     const sealed = await api(`bosses/${boss.id}/seal`, {phases: record});
     setEnding(sealed.sealed ? (sealed.new ? `You won the ${sealed.seal.title}.` : `You already hold the ${sealed.seal.title}. This win was for practice.`) : 'The seal could not be given. Please try again.');
     if (sealed.sealed) {
      const next = {...boss, state: 'sealed' as State, companion_held: sealed.companion.held, first_try: sealed.first_try};
      setBoss(next);
      setPetEnding(sealed.companion.new ? `${sealed.companion.name} joins you! ${sealed.first_try.passed} of ${sealed.first_try.total} cases right on the first try.` : petStatus(next, boss.first_try_share));
     }
    } else setEnding(boss.state === 'locked' ? `Finish every lesson of unit ${unitNo(boss.unit)}, then beat it again to win the ${boss.seal.title}.` : `Sign in as a learner to win the ${boss.seal.title}.`);
   }
  } catch (e) { setResult({passed: false, result: 'service_error', feedback: (e as Error).message}); }
  finally { setRunning(false); }
 }
 function nextPhase() { const n = phase + 1; setPhase(n); setCode(boss!.phases[n].starter); setStatuses({}); setResult(null); setBolts([]); setHints(0); setHearts(HEARTS); }
 function again() { setPhase(0); setCode(boss!.phases[0].starter); setWon([]); setEnding(null); setStatuses({}); setResult(null); setBolts([]); setHints(0); setHearts(HEARTS); }
 const cleared = !finished && won.length > phase;

 return <section className="boss-fight" aria-labelledby="boss-name">
  <p className="eyebrow"><a href="/bosses">Unit bosses</a> · Unit {unitNo(boss.unit)} · {boss.region}</p>
  <h1 id="boss-name">{boss.name}</h1>
  <p className="lead">{boss.intro}</p>
  <div className="boss-stage">
   <div className="boss-foe">
    <div className={'boss-picture' + (finished ? ' beaten' : '')}><CreaturePicture unit={boss.unit} hurt={landed ? strikeKey : 0} tamed={finished} label={`${boss.name}${finished ? ', beaten' : ''}`}/></div>
    <p className="boss-hp-label">{finished ? 'Beaten' : `${left} of ${boss.hits} hits left`}</p>
    <div className="boss-hp" role="meter" aria-label={`${boss.name} health`} aria-valuemin={0} aria-valuemax={boss.hits} aria-valuenow={left}>
     {Array.from({length: boss.hits}, (_, i) => <span key={i} className={i < left ? 'seg' : 'seg gone'}/>)}
    </div>
   </div>
   <div className="boss-bolts" key={strikeKey} aria-hidden="true">{bolts.map((line, i) => <span key={i} className="bolt">{line}</span>)}</div>
   <div className="boss-hero">{trainer && <AvatarPicture avatar={trainer} label={false} flip className="boss-trainer"/>}<p className="muted">You</p><p className="hearts" aria-label={`${hearts} of ${HEARTS} hearts`}>{Array.from({length: HEARTS}, (_, i) => <span key={i} className={i < hearts ? 'heart' : 'heart lost'}>♥</span>)}</p></div>
  </div>
  <p className="pet-line boss-pet"><PetPicture pet={boss.companion} held={boss.companion_held}/><span><strong>{boss.companion.name}</strong> ({ELEMENT[boss.companion.element].name}). {boss.companion.about} {petStatus(boss, boss.first_try_share)}</span></p>
  <ol className="boss-phases" aria-label="Phases">{boss.phases.map((p, i) => <li key={p.id} className={i < won.length ? 'done' : i === phase ? 'now' : ''}>{p.title}</li>)}</ol>

  {finished ? <div className="boss-end" role="status">
   <h2>{boss.name} is beaten</h2><p>{boss.defeat}</p>{ending ? <p className="seal-chip">{ending}</p> : <p>Claiming the seal…</p>}
   {petEnding && <p className="pet-line"><PetPicture pet={boss.companion} held={boss.companion_held}/><span>{petEnding}</span></p>}
   <p><button className="btn" onClick={again}>Fight again</button> <a className="btn" href="/bosses">All bosses</a></p>
  </div> : <div className="boss-phase">
   <h2>Phase {phase + 1}: {current.title}</h2>
   <p className="boss-attack">{current.attack}</p>
   <Prose text={current.prompt}/>
   <p className="muted">Hidden cases: {current.plan.cases.filter(c => c.visibility === 'hidden').length}. Their data stays secret, so your program must work for any reply.</p>
   <label htmlFor="code" className="visually-hidden">Your attack</label>
   <CodeEditor code={code} onChange={setCode} disabled={running || cleared} errorLine={result?.failed?.line ?? null} describedBy="boss-feedback" editor={editor}/>
   <p className="actions">
    {cleared ? <button className="btn primary" onClick={nextPhase}>Next phase</button>
     : <button className="btn primary" onClick={attack} disabled={running}>{running ? 'Casting…' : 'Attack with this code'}</button>}
    {!cleared && current.hints.length > 0 && <button className="btn" onClick={() => setHints(h => Math.min(h + 1, current.hints.length))} aria-disabled={hints >= current.hints.length}>{hints >= current.hints.length ? 'No more hints' : 'A hint'}</button>}
   </p>
   {hints > 0 && <ol className="boss-hints">{current.hints.slice(0, hints).map(h => <li key={h}>{h}</li>)}</ol>}
   <ul className="boss-cases">{current.plan.cases.map(c => <li key={c.id} className={statuses[c.id] ?? ''}>{c.visibility === 'hidden' ? 'Hidden: ' : ''}{c.description}{statuses[c.id] === 'passed' ? ' · hit' : statuses[c.id] === 'failed' ? ' · missed' : ''}</li>)}</ul>
   <div id="boss-feedback" role="status" aria-live="polite">
    {down && <p className="boss-down">You are knocked down. Nothing is lost: your code is still here. Get up and try again.</p>}
    {result && <p className={result.passed ? 'notice' : 'boss-miss'}>{result.passed ? `Phase cleared! ${result.feedback}` : result.feedback}</p>}
    {result?.first_try && <p className="muted">That was this phase&apos;s first try: {(result.cases ?? []).filter(c => c.status === 'passed').length} of {current.plan.cases.length} cases count toward {boss.companion.name}.</p>}
   </div>
  </div>}
 </section>;
}
