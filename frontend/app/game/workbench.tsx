'use client';
// The lamp's workbench: where a lesson's code happens inside the game. You stand at the lamp; its little
// speaker carries the guide's voice, its glass shows what your program prints, and the lamp itself
// flickers while Python runs, sputters when it stops, and catches when the check passes.
//
// Three modes, one per code card of the lesson:
//   example   the guide's program, run for you; the output appears in the glass line by line
//   try       the same program to change and run as often as you like; nothing is checked
//   challenge your own program; Run checks it exactly as the lesson page does (POST /api/attempts, or
//             /api/check when not signed in), with the browser check's cases when the lesson has one
// The check, the hint ladder and the error explanations are the lesson page's own (app/feedback.ts),
// so the game is never easier or looser than the page.
import {Fragment, useEffect, useRef, useState} from 'react';
import CodeEditor from '../code-editor';
import {type Explanation, HINT_TEXT, type HintStep, OUTLINE_AFTER, RESULTS, type Result, checkLine, explain, nextHint, parseError, pythonMessage} from '../feedback';
import {Prose, prose} from '../prose';
import {sfx} from '../sound';
import type {GameLesson} from './lesson-data';

export type BenchMode = 'example' | 'try' | 'challenge';
/** How the bench was left: the check passed, on to the next step, walked away, or asked for the full page. */
export type BenchEnd = 'passed' | 'next' | 'left' | 'full';
type Lamp = 'dark' | 'flicker' | 'sputter' | 'lit';
type Report = {state: Result | 'ran'; text: string; explanation?: Explanation; python?: string};
type PlanCase = {id: string; visibility: 'visible' | 'hidden'; description: string; inputs: string[]; expected?: string; test_should?: 'pass' | 'fail'};
type Plan = {time_limit_ms: number; output_limit: number; cases: PlanCase[]};
type CaseReport = {id: string; status: string; output: string; errorType: string | null; line: number | null; message: string | null; shown?: string};

/** Code between backticks in an error explanation, shown as code (as on the lesson page). */
const withCode = (text: string) => text.split('`').map((part, i) => i % 2 ? <code key={i}>{part}</code> : <Fragment key={i}>{part}</Fragment>);
const STEPS = ['Learn', 'Watch', 'Predict', 'Tinker', 'Relight'];
const draftKey = (id: string, mode: BenchMode) => `game.bench.${id}.${mode}`;
const readDraft = (id: string, mode: BenchMode) => { try { return localStorage.getItem(draftKey(id, mode)); } catch { return null; } };
const writeDraft = (id: string, mode: BenchMode, code: string) => { try { localStorage.setItem(draftKey(id, mode), code); } catch { /* private mode */ } };

async function api(path: string, data?: unknown) {
 const r = await fetch('/api/' + path, {method: data === undefined ? 'GET' : 'POST', headers: data === undefined ? {} : {'Content-Type': 'application/json'}, body: data === undefined ? undefined : JSON.stringify(data)});
 const body = await r.json();
 if (!r.ok) throw Error(typeof body.detail === 'string' ? body.detail : 'Your program could not be checked. Please try again.');
 return body;
}

export default function Workbench({lesson, mode, guide, pal, lampNo, lamps, preview, unitNo, onSaved, onEnd}: {
 lesson: GameLesson; mode: BenchMode; guide: string; pal: string; lampNo: number; lamps: number;
 preview: boolean; unitNo: number; onSaved: () => void; onEnd: (e: BenchEnd) => void;
}) {
 const start = mode === 'challenge' ? lesson.starter : lesson.example;
 const [code, setCode] = useState(() => (mode === 'example' ? null : readDraft(lesson.id, mode)) ?? start);
 const [replies, setReplies] = useState<string[]>(() => mode === 'challenge' ? lesson.inputs.map(() => '') : [...lesson.exampleInputs]);
 const [output, setOutput] = useState<string | null>(null), [shown, setShown] = useState(0);
 const [running, setRunning] = useState(false), [lamp, setLamp] = useState<Lamp>('dark');
 const [report, setReport] = useState<Report | null>(null), [errorLine, setErrorLine] = useState<number | null>(null);
 const [hints, setHints] = useState<HintStep[]>([]), [failed, setFailed] = useState(0), [tag, setTag] = useState<string | null>(null);
 const [cases, setCases] = useState<{c: PlanCase; status: string}[]>([]), [passed, setPassed] = useState(false), [ran, setRan] = useState(false);
 const editor = useRef<HTMLTextAreaElement>(null), worker = useRef<Worker | null>(null), version = useRef(0), first = useRef<HTMLButtonElement>(null);
 const context = {code, unit: unitNo};

 useEffect(() => { first.current?.focus(); return () => { worker.current?.terminate(); version.current++; }; }, []);
 // the glass shows output a line at a time, like the lamp is saying it
 const lines = output === null ? [] : output.replace(/\n$/, '').split('\n');
 useEffect(() => { if (shown >= lines.length) return; const t = window.setTimeout(() => setShown(n => n + 1), 260); return () => window.clearTimeout(t); }, [shown, lines.length]);
 useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && document.activeElement !== editor.current) { e.preventDefault(); leave(); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });

 function leave() { worker.current?.terminate(); version.current++; onEnd(passed ? 'passed' : 'left'); }
 function edit(v: string) {
  setCode(v); setPassed(false); if (mode !== 'example') writeDraft(lesson.id, mode, v);
  if (report?.state !== 'execution_error') setReport(null);
  if (errorLine && code.split('\n')[errorLine - 1] !== v.split('\n')[errorLine - 1]) setErrorLine(null);
 }
 function begin() { worker.current?.terminate(); setRunning(true); setLamp('flicker'); setReport(null); setErrorLine(null); setOutput(null); setShown(0); setCases([]); sfx('blip'); return ++version.current; }
 function stopped(e: Explanation, python?: string) { setReport({state: 'execution_error', text: e.text, explanation: e, python}); setErrorLine(e.line); setLamp('sputter'); sfx('miss'); }

 /** One run in a fresh worker (public/python-worker.js), with the same 15 second limit as the lesson page. */
 function runOnce(runCode: string, inputs: string[]): Promise<{output?: string; error?: string; errorType?: string | null; outputLimit?: boolean} | 'timeout'> {
  return new Promise(res => {
   const w = new Worker('/python-worker.js'); worker.current = w;
   const t = window.setTimeout(() => { w.terminate(); res('timeout'); }, 15000);
   w.onerror = () => { window.clearTimeout(t); w.terminate(); res({error: 'Python could not start.', errorType: null}); };
   w.onmessage = ({data}) => { window.clearTimeout(t); w.terminate(); res(data); };
   w.postMessage({code: runCode, inputs, files: undefined, modules: undefined});
  });
 }

 async function run() {
  const v = begin(), runCode = code, inputs = [...replies];
  try {
   if (mode === 'challenge' && lesson.check === 'browser-tests') return await runCases(v, runCode);
   const data = await runOnce(runCode, inputs);
   if (v !== version.current) return;
   if (data === 'timeout') { setOutput('(stopped: still running after 15 seconds)'); stopped(explain({stop: 'timeout'}, context)); failedRun(); return; }
   setOutput(data.output || (data.error ? '(Nothing printed before Python stopped.)' : '(Nothing printed.)'));
   if (data.error) { const err = data.outputLimit ? null : parseError(data.error, data.errorType ?? null); stopped(explain(err ?? {stop: 'output_limit'}, context), pythonMessage(data.error)); setTag(err?.type ?? null); failedRun(); return; }
   setRan(true);
   // A run is not a check: printing something never looks like a pass.
   if (mode !== 'challenge') { setLamp('lit'); setReport({state: 'ran', text: mode === 'example' ? lesson.exampleNote : 'It ran. Nothing is checked here: compare the glass with what you meant, change something, and run it again.'}); return; }
   show(await api(preview ? 'check' : 'attempts', {lesson_id: lesson.id, code: runCode, output: data.output, inputs}), v);
  } catch (e) { if (v === version.current) { setReport({state: 'service_error', text: (e as Error).message}); setLamp('dark'); } }
  finally { if (v === version.current) setRunning(false); }
 }

 /** A browser check (docs/plan/browser-checks.md): the cases run here; only their reports go to the API. */
 async function runCases(v: number, runCode: string) {
  const plan: Plan = await api(`checks/${lesson.id}`);
  const runner = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ '/check-runner.js' as string);
  const reports: CaseReport[] = await runner.runCases(runCode, plan, {modules: {}});
  if (v !== version.current) return;
  const visible = plan.cases.filter(c => c.visibility === 'visible');
  setOutput(visible.map(c => { const r = reports.find(x => x.id === c.id); const printed = (r?.output ?? '').replace(/\n$/, ''); return `With ${c.description}:\n${[printed, r?.shown != null ? `Returned: ${r.shown}` : ''].filter(Boolean).join('\n') || '(nothing printed)'}`; }).join('\n\n'));
  const result = await api(preview ? 'check' : 'attempts', {lesson_id: lesson.id, code: runCode, output: reports[0]?.output ?? '', inputs: [], runs: runner.forSubmission(reports)});
  if (v !== version.current) return;
  const f = result.failed, r = reports.find(x => x.id === f?.id) ?? reports.find(x => x.status === 'error'), limits = {seconds: plan.time_limit_ms / 1000, limit: plan.output_limit.toLocaleString('en-US')};
  const python = f?.reason === 'timeout' ? {explanation: explain({stop: 'timeout'}, context, limits)}
   : f?.reason === 'output_limit' ? {explanation: explain({stop: 'output_limit'}, context, limits)}
   : f?.reason === 'error' ? {explanation: explain({type: f.error_type, line: f.line, message: r?.message ?? ''}, context), message: r?.message ?? undefined} : null;
  if (Array.isArray(result.cases)) setCases(visible.map(c => ({c, status: result.cases.find((x: {id: string}) => x.id === c.id)?.status ?? 'not_run'})));
  show(result, v, python);
 }

 /** A check's result. Only "passed" with passed: true lights the lamp; an unknown state is the check being unavailable. */
 function show(result: {result: string; passed?: boolean; feedback?: string; rule?: string; failed?: {error_type?: string; reason?: string; line?: number | null} | null}, v: number, python?: {explanation: Explanation; message?: string} | null) {
  if (v !== version.current) return;
  const state: Result = (RESULTS as readonly string[]).includes(result.result) ? result.result as Result : 'service_error', ok = state === 'passed' && result.passed === true;
  setTag(state === 'needs_work' ? result.rule ?? result.failed?.error_type ?? null : state === 'execution_error' ? result.failed?.error_type ?? null : null);
  if (state === 'execution_error' && python) stopped(python.explanation, python.message);
  else { setReport({state, text: state === result.result ? result.feedback ?? '' : 'Unable to check this right now. Your code is unchanged; please try again in a moment.'}); setErrorLine(checkLine(result)); }
  setPassed(ok);
  if (ok) { setLamp('lit'); setFailed(0); sfx('fanfare'); if (!preview) onSaved(); }
  else if (state === 'needs_work' || state === 'execution_error') { setLamp('sputter'); failedRun(); if (state === 'needs_work') sfx('miss'); }
  else setLamp('dark');
 }
 function failedRun() { if (mode === 'challenge') setFailed(n => n + 1); }

 const next = mode === 'challenge' ? nextHint(lesson.hints, lesson.errorHints ?? [], tag, hints.map(h => h.key), lesson.similarExample) : null;
 const step = mode === 'example' ? 1 : mode === 'try' ? 3 : 4;
 const say = mode === 'example' ? `Watch what this program does. Press Run and read the glass.` : mode === 'try' ? lesson.guided : lesson.challenge;
 const labels = mode === 'challenge' ? lesson.inputs : lesson.exampleInputs.map((_, i) => `Reply ${i + 1}`);

 return <div className={'gw-bench lamp-' + lamp} role="dialog" aria-modal="true" aria-label={`Lamp ${lampNo} of ${lamps}: ${lesson.title}`}>
  <div className="gw-bench-frame">
   <header className="gw-bench-top">
    <div className="gw-bench-lamp" aria-hidden="true"><i className="glass"/><i className="post"/><i className="glow"/></div>
    <div className="gw-bench-title"><p className="gw-bench-kicker">Lamp {lampNo} of {lamps} · {lesson.concept}</p><h2>{lesson.title}</h2></div>
    <ol className="gw-bench-steps" aria-label="This lesson">{STEPS.map((s, i) => <li key={s} className={i < step ? 'done' : i === step ? 'now' : ''} aria-current={i === step ? 'step' : undefined}>{s}</li>)}</ol>
    <button type="button" className="gw-bench-leave" onClick={leave}>{passed ? 'Back to the lane' : 'Leave the lamp'}</button>
   </header>

   <div className="gw-bench-body">
    <section className="gw-bench-talk" aria-label={guide}>
     <p className="gw-who">{mode === 'challenge' ? 'Your quest' : guide}</p>
     <Prose className="gw-bench-say" text={say}/>
     {mode === 'challenge' && cases.length > 0 && <ul className="gw-bench-cases">{cases.map(({c, status}) => <li key={c.id} className={status === 'passed' ? 'ok' : status === 'not_run' ? '' : 'no'}>{status === 'passed' ? '✓' : status === 'not_run' ? '·' : '✗'} {c.description}</li>)}</ul>}
     {hints.length > 0 && <ol className="gw-bench-hints" aria-live="polite">{hints.map(h => <li key={h.key}><strong>{pal}: {h.label}.</strong> {prose(h.text)}{h.code && <pre><code>{h.code}</code></pre>}</li>)}</ol>}
    </section>

    <section className="gw-bench-code" aria-label="The lamp’s program">
     <p className="gw-bench-label" id="bench-code-label">{mode === 'example' ? `${guide}’s program` : mode === 'try' ? 'Change it, then run it' : 'Your program'}</p>
     <CodeEditor code={code} onChange={edit} disabled={mode === 'example' || running} errorLine={errorLine} describedBy="bench-code-label" editor={editor}/>
     {labels.length > 0 && <div className="gw-bench-replies">{labels.map((label, i) => <label key={i}><span>{label}</span><input value={replies[i] ?? ''} readOnly={mode === 'example'} onChange={e => setReplies(r => r.map((x, k) => k === i ? e.target.value : x))}/></label>)}<small>What the person types when input() asks.</small></div>}
    </section>

    <section className="gw-bench-glass" aria-label="The lamp’s glass" aria-live="polite">
     <p className="gw-bench-label">The glass</p>
     <pre className="gw-bench-out">{output === null ? (running ? 'The wick crackles…' : 'Dark. Run the program to see what the lamp says.') : lines.slice(0, Math.max(shown, report?.state === 'execution_error' ? lines.length : shown)).join('\n')}</pre>
     {report && <div className={'gw-bench-report ' + report.state}>
      {report.explanation ? <><strong>{report.explanation.title}</strong>{report.explanation.where && <small> · {report.explanation.where}</small>}<p>{withCode(report.text)}</p>{report.python && <details><summary>Python’s own message</summary><code>{report.python}</code></details>}</>
       : <p>{report.state === 'passed' ? <strong>The lamp catches! </strong> : report.state === 'needs_work' ? <strong>Not yet. </strong> : null}{report.text}</p>}
     </div>}
     {passed && (lesson.otherWays?.length ?? 0) > 0 && <details className="gw-bench-ways"><summary>{HINT_TEXT.otherWays}</summary>{lesson.otherWays!.map(w => <figure key={w.code}><pre><code>{w.code}</code></pre><figcaption>{w.note}</figcaption></figure>)}</details>}
    </section>
   </div>

   <footer className="gw-bench-actions">
    {!passed && <button type="button" ref={first} className="gw-bench-run" onClick={() => void run()} disabled={running}>{running ? 'Running…' : mode === 'challenge' ? '▶ Run and light the lamp' : '▶ Run'}</button>}
    {mode === 'challenge' && !passed && <button type="button" className={'gw-bench-hint' + (failed >= OUTLINE_AFTER && next ? ' suggested' : '')} aria-disabled={!next} onClick={() => { if (next) { setHints(h => [...h, next]); sfx('select'); } }}>{next ? `Ask ${pal}: ${next.button.replace(/^Show /, '')}` : HINT_TEXT.done}</button>}
    {mode === 'example' && <button type="button" className="gw-bench-go" disabled={!ran} onClick={() => onEnd('next')}>Got it</button>}
    {mode === 'try' && <button type="button" className="gw-bench-go" onClick={() => onEnd('next')}>On to the lamp</button>}
    {mode === 'challenge' && passed && <button type="button" ref={first} className="gw-bench-go" autoFocus onClick={() => onEnd('passed')}>Back to the lane</button>}
    {mode === 'challenge' && !passed && <button type="button" className="gw-bench-full" onClick={() => onEnd('full')}>Open the full lesson page</button>}
    {mode === 'challenge' && failed >= OUTLINE_AFTER && next && <p className="gw-bench-nudge">{HINT_TEXT.suggested}</p>}
   </footer>
  </div>
 </div>;
}
