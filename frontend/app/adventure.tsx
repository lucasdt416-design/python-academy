'use client';
import {Fragment, type ReactNode, useEffect, useRef, useState} from 'react';
import {type Catalog,type Course,type Unit,unitNumber} from './catalog-data';
import CodeEditor,{goToLine} from './code-editor';
import {type ErrorHint,type Explanation,HINT_TEXT,type HintStep,OUTLINE_AFTER,RESULTS,type Result,STATE_LABELS,type Sample,checkLine,explain,nextHint,parseError,pythonMessage} from './feedback';
import LessonArt,{CARD_TYPES,Icon,hasArt} from './lesson-art';
import LessonScene from './lesson-scenes';
import LessonBattle from './lesson-battle';
import {Prose, prose} from './prose';
import SelfReviewPanel,{type SelfReview} from './self-review';
import Stepper from './stepper';
import LivePlay from './live-play';
import {StoryOutro,StoryStrip} from './story-scene';
import type {SceneRun} from './scene-kit';

type Lesson = {id:string;title:string;concept:string;badge:string;description:string;learnTitle:string;learn:string;detail:string;example:string;exampleFiles?:Record<string,string>;challengeFiles?:Record<string,string>;exampleModules?:Record<string,string>;challengeModules?:Record<string,string>;exampleOutput:string;exampleNote:string;question:string;options:string[];answer:number;why:string;guided:string;starter:string;challenge:string;hints:string[];inputs:string[];exampleInputs:string[];errorHints?:ErrorHint[];similarExample?:Sample|null;otherWays?:Sample[];course?:string;unit?:string;check?:string;selfReview?:SelfReview};
/** A browser check (ENG-03): what GET /api/checks/<lesson> gives, and what public/check-runner.js reports per case. Hidden cases come without expected output. */
type PlanCase={id:string;visibility:'visible'|'hidden';description:string;inputs:string[];files?:Record<string,string>;expected?:string;returns?:{value:unknown};test_should?:'pass'|'fail'};
type Plan={time_limit_ms:number;output_limit:number;cases:PlanCase[]};
type CaseReport={id:string;status:string;output:string;errorType:string|null;line:number|null;message:string|null;shown?:string};
type Place={course:Course;unit:Unit};
/** The released unit holding this lesson, or the first released unit when there is none (the lesson page's default). */
function findUnit(catalog:Catalog,lessonId:string|null):Place|null{
 const units=catalog.courses.flatMap(course=>course.units.filter(u=>u.status==='released').map(unit=>({course,unit})));
 return units.find(p=>p.unit.lessons.some(l=>l.id===lessonId))??units[0]??null;
}
/** What the Output panel shows after a browser check: each visible case's output. Hidden cases are not shown. */
function caseOutput(plan:Plan,reports:CaseReport[]){
 const stopped:Record<string,string>={timeout:`(stopped: still running after ${plan.time_limit_ms/1000} seconds)`,not_run:'(not run)',unavailable:'(Python could not start)',error:'(Python stopped)',no_function:'(that function is not defined)',bad_signature:'(that function takes different arguments)',not_comparable:'(this check cannot compare the returned value)'};
 return plan.cases.filter(c=>c.visibility==='visible').map(c=>{const r=reports.find(x=>x.id===c.id);if(c.test_should&&(r?.status==='ok'||r?.status==='error'))return `With ${c.description}:\n${r.status==='ok'?'(your tests all passed)':'(a test stopped here)'}`;const printed=(r?.output??'').replace(/\n$/,'');return `With ${c.description}:\n${[printed,r?.shown!=null?`Returned: ${r.shown}`:'',r?.status==='output_limit'?'(stopped: too much output)':r&&r.status!=='ok'?stopped[r.status]??'':''].filter(Boolean).join('\n')||'(nothing printed)'}`;}).join('\n\n');
}
const stages=['Discover','See it work','Predict','Try it','Your challenge'];
/** What the last run showed: a check result, a run with no check, or a Python error explained (app/feedback.ts).
 * tag: the Python error type or check rule it was about, so the hint tagged for it is offered first. */
type Report={state:Result|'ran';text:string;explanation?:Explanation;python?:string;tag?:string|null};
/** Code between backticks in a message, shown as code. */
function withCode(text:string):ReactNode[]{return text.split('`').map((part,i)=>i%2?<code key={i}>{part}</code>:part);}
async function api(path:string,data?:unknown){
 const response=await fetch('/api/'+path,{method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
 const result=await response.json();if(!response.ok)throw Error(typeof result.detail==='string'?result.detail:'Your practice could not be checked. Please try again.');return result;
}

/** Worked-example markers (docs/design/prototype, #lesson card 2): which print() line made which output line.
 * Only when that is certain: top-level code with no blocks, one print() per line, and as many prints as
 * output lines. Anything else (a loop, an if, end=, a print spread over lines) gets no markers. */
export function exampleMarks(code:string,output:string):{code:(number|null)[];output:(number|null)[]}|null{
 const out=output.replace(/\n$/,'');
 if(!out||code.includes('"""')||code.includes("'''"))return null;
 const outLines=out.split('\n'),marks:(number|null)[]=[];let prints=0;
 for(const line of code.split('\n')){
  const text=line.trim();
  if(!text||text.startsWith('#')){marks.push(null);continue;}
  if(/^\s/.test(line)||text.endsWith('\\')||text.includes(';'))return null;
  if(/^(if|elif|else|for|while|def|class|try|except|finally|with|match|case|import|from|async|lambda)\b/.test(text))return null;
  if(text.includes('print')){
   if(!/^print\(.*\)\s*(#.*)?$/.test(text)||/\b(end|sep|file)\s*=|\\n|print\(.*print\(/.test(text))return null;
   marks.push(++prints);continue;
  }
  marks.push(null);
 }
 return prints&&prints===outLines.length?{code:marks,output:outLines.map((_,i)=>i+1)}:null;
}
/** Code or output, with a marker number beside the lines in marks. The numbers are CSS generated content,
 * so the element's text stays exactly the code or output. */
function Marked({text,marks,className}:{text:string;marks:(number|null)[]|null;className:string}){
 if(!marks)return <pre className={className}><code>{text}</code></pre>;
 const lines=text.split('\n');
 return <pre className={className+' marked'}><code>{lines.map((line,i)=>{const mark=marks[i]??null;return <Fragment key={i}><span className={mark?`mark m${(mark-1)%3+1}`:undefined} data-mark={mark??undefined}>{line}</span>{i<lines.length-1?'\n':''}</Fragment>;})}</code></pre>;
}
/** A value as Python would show it, for "returns" on the quest ticket. */
function pyRepr(value:unknown):string{
 if(value===null||value===undefined)return 'None';
 if(value===true)return 'True';
 if(value===false)return 'False';
 if(typeof value==='string')return "'"+value.replace(/\\/g,'\\\\').replace(/'/g,"\\'")+"'";
 if(Array.isArray(value))return '['+value.map(pyRepr).join(', ')+']';
 if(typeof value==='object')return '{'+Object.entries(value as Record<string,unknown>).map(([k,v])=>pyRepr(k)+': '+pyRepr(v)).join(', ')+'}';
 return String(value);
}
function Expected({c}:{c:PlanCase}){
 if(c.returns)return <span className="expect">returns <code>{pyRepr(c.returns.value)}</code></span>;
 if(typeof c.expected==='string')return c.expected.replace(/\n$/,'')===''?<span className="expect">prints nothing</span>:<code className="expect">{c.expected.replace(/\n$/,'')}</code>;
 if(c.test_should)return <span className="expect">{c.test_should==='pass'?'your tests pass':'your tests catch the bug'}</span>;
 return null;
}
/** The challenge's quest ticket: the check's visible cases with what they should give, and the hidden
 * cases only as a count, locked. Hidden cases' expected output never reaches the browser (the API leaves
 * it out), and this never shows anything of a hidden case but that it exists. statuses: from the last check. */
export function QuestTicket({plan,statuses}:{plan:Plan;statuses:Record<string,string>}){
 const visible=plan.cases.filter(c=>c.visibility==='visible'),hidden=plan.cases.length-visible.length;
 if(!plan.cases.length)return null;
 return <section className="ticket" aria-labelledby="ticket-title"><h3 id="ticket-title">Done when your program gives</h3><ul className="cases">
  {visible.map(c=>{const state=statuses[c.id];return <li key={c.id} className={'case-visible'+(state==='passed'?' ok':state==='failed'?' bad':'')}>
   <span className="box" aria-hidden="true">{state==='passed'?<Icon name="check"/>:state==='failed'?'×':null}</span>
   <span>{c.description}{state==='passed'?<span className="visually-hidden">: passed</span>:state==='failed'?<span className="visually-hidden">: not yet</span>:null}</span><Expected c={c}/></li>;})}
  {hidden>0&&<li className="case-hidden locked"><span className="box" aria-hidden="true"><Icon name="lock"/></span><span className="hid">{hidden} more {hidden===1?'case':'cases'} you can’t see</span></li>}
 </ul></section>;
}

function LessonFiles({files,sample=false}:{files:Record<string,string>;sample?:boolean}){
 return <section className="lesson-files" aria-labelledby="lesson-files-title"><h3 id="lesson-files-title">{sample?'A sample of the files your program gets':'Files your program can open'}</h3><p className="muted">Files here are temporary. Your program can read and change them while it runs, then they are gone, and nothing is saved.{sample?' The check also tries other files you cannot see.':''}</p>{Object.entries(files).map(([name,text])=><figure key={name}><figcaption><code>{name}</code></figcaption><pre className="output" tabIndex={0}>{text}</pre></figure>)}</section>;
}
export default function Adventure({preview,onSaved,lessonId}:{preview:boolean;onSaved:()=>void;lessonId?:string}){
 const [lessons,setLessons]=useState<Lesson[]>([]),[selected,setSelected]=useState(0),[stage,setStage]=useState(0),[code,setCode]=useState(''),[output,setOutput]=useState(''),[report,setReport]=useState<Report|null>(null),[errorLine,setErrorLine]=useState<number|null>(null),[error,setError]=useState(''),[prediction,setPrediction]=useState<number|null>(null),[shownHints,setShownHints]=useState<HintStep[]>([]),[failedRuns,setFailedRuns]=useState(0),[replies,setReplies]=useState<string[]>([]),[done,setDone]=useState<string[]>([]),[running,setRunning]=useState(false),[passed,setPassed]=useState(false),[drafts,setDrafts]=useState<Record<string,string>>({}),[place,setPlace]=useState<Place|null>(null),[menuOpen,setMenuOpen]=useState(false),[tab,setTab]=useState(''),[plans,setPlans]=useState<Record<string,Plan|null>>({}),[caseStatus,setCaseStatus]=useState<Record<string,string>>({}),[scene,setScene]=useState<SceneRun|null>(null),[stepping,setStepping]=useState(false),[causes,setCauses]=useState<{id:string;line:number;text:string}[]>([]),[live,setLive]=useState(false);
 const worker=useRef<Worker|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),heading=useRef<HTMLHeadingElement>(null),editor=useRef<HTMLTextAreaElement>(null),version=useRef(0);
 const lesson=lessons[selected];
 // ENG-08b: the learner's own extra files on this card, by name, and what each holds now. '' is the program itself.
 const cardModules=stage===3?lesson?.exampleModules:stage===4?lesson?.challengeModules:undefined;
 const moduleCode=(name:string)=>drafts[lesson.id+':'+stage+':'+name]??cardModules?.[name]??'';
 const ownFiles=()=>Object.fromEntries(Object.keys(cardModules??{}).map(name=>[name,moduleCode(name)]));
 useEffect(()=>{
  let active=true;
  const query=new URLSearchParams(location.search),wanted=lessonId??query.get('lesson');
  // Lessons come one unit at a time (UI-05): the catalog says which unit holds the lesson. If the
  // catalog or that route is unavailable (for example an older API during a deploy), unit 1 comes
  // from /api/lessons as before.
  (async()=>{
   let items:Lesson[],where:Place|null=null;
   try{where=findUnit(await api('catalog') as Catalog,wanted);if(!where)throw Error();items=await api(`units/${where.unit.id}/lessons`);if(!Array.isArray(items)||!items.length)throw Error();}
   catch{items=await api('lessons');where=null;api('catalog').then((catalog:Catalog)=>{if(active)setPlace(findUnit(catalog,items[0].id));}).catch(()=>{});}
   if(!active)return;
   setLessons(items);if(where)setPlace(where);const index=Math.max(0,items.findIndex(l=>l.id===wanted));setSelected(index);setCode(items[index].example);setReplies(items[index].exampleInputs);if(preview){const target=Number(query.get('card'));if(target>=1&&target<=5)setStage(target-1);if(target===5)setCode(items[index].starter);}
  })().catch(()=>{if(active)setError('Lessons could not load. Please reload to try again.');});
  if(!preview)api('progress').then(x=>{if(active)setDone(x)}).catch(()=>setError('Saved progress could not load. Your lessons are still available.'));
  return()=>{active=false;worker.current?.terminate();if(timer.current)clearTimeout(timer.current);version.current++;};
 },[preview,lessonId]);
 // The challenge's quest ticket needs the check's cases: the same plan a run fetches, without hidden expected output.
 useEffect(()=>{
  if(!lesson||stage!==4||lesson.check!=='browser-tests'||lesson.id in plans)return;
  let live=true;const id=lesson.id;
  api(`checks/${id}`).then(p=>{if(live)setPlans(old=>({...old,[id]:Array.isArray(p?.cases)?p:null}));}).catch(()=>{if(live)setPlans(old=>({...old,[id]:null}));});
  return()=>{live=false;};
 },[lesson?.id,stage]);// eslint-disable-line react-hooks/exhaustive-deps
 function stop(){worker.current?.terminate();worker.current=null;if(timer.current)clearTimeout(timer.current);timer.current=null;setRunning(false);version.current++;}
 function focusCard(){requestAnimationFrame(()=>heading.current?.focus());}
 function address(index:number,card:number){window.history.replaceState({},'',preview?`/preview?lesson=${lessons[index].id}&card=${card+1}`:`/learn/${lessons[index].id}`);}
 function clear(){setReport(null);setErrorLine(null);setCaseStatus({});setScene(null);setStepping(false);setLive(false);setCauses([]);}
 /** A likely cause from /api/insights, for a run that did not pass. Offered, never claimed; failures are ignored. */
 function lookForCauses(runVersion:number,lessonId:string,code:string){fetch('/api/insights',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lesson_id:lessonId,code})}).then(r=>r.ok?r.json():null).then(b=>{if(version.current===runVersion&&Array.isArray(b?.insights))setCauses(b.insights);}).catch(()=>{});}
 function move(card:number){stop();setTab('');setStage(card);clear();setError('');setOutput('');setShownHints([]);setFailedRuns(0);setPassed(false);if(card===4)setCode(drafts[lesson.id+':4']??lesson.starter);else if(card===3)setCode(drafts[lesson.id+':3']??lesson.example);address(selected,card);focusCard();}
 function choose(index:number){stop();setTab('');setMenuOpen(false);setSelected(index);setStage(0);setCode(lessons[index].example);setReplies(lessons[index].exampleInputs);setOutput('');setError('');clear();setShownHints([]);setFailedRuns(0);setPrediction(null);setPassed(false);address(index,0);focusCard();}
 function edit(value:string){
  setStepping(false);setLive(false);
  // A check result is about the code that was checked, so it goes. A Python error stays until the next
  // run, but its highlight goes once that line changes (lesson-feedback.md section 5).
  if(report?.state!=='execution_error')setReport(null);
  if(errorLine&&(code.split('\n')[errorLine-1]!==value.split('\n')[errorLine-1]||code.split('\n').length!==value.split('\n').length))setErrorLine(null);
  setCode(value);setPassed(false);setCaseStatus({});setDrafts(old=>({...old,[lesson.id+':'+stage]:value}));
 }
 /** An edit to one of the learner's own files: like edit(), without touching the program's error line. */
 function editModule(name:string,value:string){if(report?.state!=='execution_error')setReport(null);setPassed(false);setDrafts(old=>({...old,[lesson.id+':'+stage+':'+name]:value}));}
 /** Tabs for the files (WAI-ARIA tabs): the arrow keys, Home and End move between them. */
 function tabKeys(event:React.KeyboardEvent<HTMLDivElement>){
  const names=['',...Object.keys(cardModules??{})],at=names.indexOf(tab);
  const to={ArrowRight:at+1,ArrowLeft:at-1,Home:0,End:names.length-1}[event.key];
  if(to===undefined)return;event.preventDefault();const name=names[(to+names.length)%names.length];setTab(name);
  requestAnimationFrame(()=>document.getElementById('tab-'+(name||'main'))?.focus());
 }
 function stopped(explanation:Explanation,python?:string,tag?:string|null){setReport({state:'execution_error',text:explanation.text,explanation,python,tag});setErrorLine(explanation.line);}
 // Runs on the challenge card that Python stopped or the check did not pass, in a row (decision 25).
 function failed(challenge:boolean){if(challenge)setFailedRuns(n=>n+1);}
 /** The worked example, run for real so its scene can be drawn. Nothing is checked or saved. */
 function playExample(){
  stop();setRunning(true);setScene(null);
  const runVersion=version.current,w=new Worker('/python-worker.js');worker.current=w;
  const done=()=>{w.terminate();worker.current=null;if(timer.current)clearTimeout(timer.current);timer.current=null;setRunning(false);};
  timer.current=setTimeout(()=>{if(version.current===runVersion)done();},15000);
  w.onerror=()=>{if(version.current===runVersion){done();setError('Python could not start. Check your connection and try again.');}};
  w.onmessage=({data})=>{if(version.current!==runVersion)return;done();setScene({output:data.output??'',inputs:lesson.exampleInputs,vars:data.vars??null,error:data.error?(data.errorType??'an error'):null,code:lesson.example,files:lesson.exampleFiles,key:Date.now()});};
  w.postMessage({code:lesson.example,inputs:lesson.exampleInputs,files:lesson.exampleFiles,modules:lesson.exampleModules});
 }
 async function run(){
  stop();setRunning(true);clear();setError('');setOutput('Starting Python…');setPassed(false);
  const runVersion=version.current,runCode=code,runModules=ownFiles(),runInputs=[...replies],runLesson=lesson.id,challenge=stage===4,context={code:runCode,unit:place?unitNumber(place.unit):1};
  if(challenge&&lesson.check==='browser-tests')return runChecks(runVersion,runCode,runLesson,context,runModules);
  const w=new Worker('/python-worker.js');worker.current=w;
  timer.current=setTimeout(()=>{if(version.current!==runVersion)return;stop();setOutput('Execution stopped after 15 seconds.');stopped(explain({stop:'timeout'},context));failed(challenge);},15000);
  w.onerror=()=>{if(version.current!==runVersion)return;stop();setOutput('Python could not start. Check your connection and try again.');};
  w.onmessage=async({data})=>{
   if(version.current!==runVersion)return;
   w.terminate();worker.current=null;if(timer.current)clearTimeout(timer.current);timer.current=null;
   // What printed before an error stays visible; the error itself is explained below the output.
   setOutput(data.output||(data.error?'(Nothing printed before Python stopped.)':'(No output yet.)'));
   const stoppedAt=data.error&&!data.outputLimit?parseError(data.error,data.errorType):null;
   setScene({output:data.output??'',inputs:runInputs,vars:data.vars??null,error:data.error?(data.errorType??'an error'):null,code:runCode,errorLine:stoppedAt?.line??null,message:stoppedAt?pythonMessage(data.error).split('\n').at(-1):undefined,files:lesson.exampleFiles,key:Date.now()});
   if(data.error){setRunning(false);lookForCauses(runVersion,runLesson,runCode);const error=data.outputLimit?null:parseError(data.error,data.errorType);stopped(explain(error??{stop:'output_limit'},context),pythonMessage(data.error),error?.type);failed(challenge);return;}
   // A run is not a check: printing something must never look like a pass.
   if(!challenge){setRunning(false);setReport({state:'ran',text:'Your code ran. This card has no check: compare the output with the task, then try another change.'});return;}
   try{
    const result=await api(preview?'check':'attempts',{lesson_id:runLesson,code:runCode,output:data.output,inputs:runInputs});
    if(version.current!==runVersion)return;
    show(result,runLesson);
   }catch(e){if(version.current===runVersion)setError((e as Error).message);}
   finally{if(version.current===runVersion)setRunning(false);}
  };
  w.postMessage({code:runCode,inputs:runInputs,files:lesson.exampleFiles,modules:runModules});
 }
 /** Shows a check result. Only the result state counts as a pass; an unknown state is shown as the
  * check being unavailable. A Python error explained in the browser replaces the check's own words. */
 function show(result:any,runLesson:string,python?:{explanation:Explanation;message?:string}|null){
  const state:Result=RESULTS.includes(result.result)?result.result:'service_error',ok=state==='passed'&&result.passed===true;
  const tag=state==='needs_work'?result.rule??result.failed?.error_type??null:state==='execution_error'?result.failed?.error_type??null:null;
  if(state==='execution_error'&&python)stopped(python.explanation,python.message,tag);
  else{setReport({state,tag,text:state===result.result?result.feedback:'Unable to assess this right now. Your code is unchanged; please try again in a moment.'});setErrorLine(checkLine(result));}
  setPassed(ok);
  if(Array.isArray(result.cases))setCaseStatus(Object.fromEntries(result.cases.map((c:{id:string;status:string})=>[c.id,c.status])));
  if(ok)setFailedRuns(0);else if(state==='needs_work'||state==='execution_error'){failed(true);lookForCauses(version.current,runLesson,code);}
  if(ok)setDone(old=>old.includes(runLesson)?old:[...old,runLesson]);
  if(!preview)onSaved();
 }
 /** A challenge with a browser check (ENG-03, docs/plan/browser-checks.md): the cases run here, in a
  * fresh worker per run (public/check-runner.js), and only the reported output, status, error type
  * and line go to the API, which compares them with the expected output. Python's message stays here. */
 async function runChecks(runVersion:number,runCode:string,runLesson:string,context:{code:string;unit:number},runModules:Record<string,string>){
  setOutput('Running the test cases…');
  try{
   // The plan the quest ticket already fetched for this lesson, if any; otherwise fetch it now.
   const plan:Plan=plans[runLesson]??await api(`checks/${runLesson}`);
   const runner=await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ '/check-runner.js' as string);
   // The learner's own files go to the worker only: the API gets the reports, as for the program.
   const reports:CaseReport[]=await runner.runCases(runCode,plan,{modules:runModules});
   if(version.current!==runVersion)return;
   setOutput(caseOutput(plan,reports));
   const shown=plan.cases.find(c=>c.visibility==='visible'&&!c.test_should)??plan.cases.find(c=>c.visibility==='visible'),shownReport=reports.find(x=>x.id===shown?.id);
   if(shown&&shownReport)setScene({output:shownReport.output??'',inputs:shown.inputs,vars:null,error:shownReport.status==='error'?shownReport.errorType??'an error':null,errorLine:shownReport.line,message:shownReport.message??undefined,files:shown.files,label:`With ${shown.description}`,code:runCode,returned:shownReport.shown,key:Date.now()});
   const result=await api(preview?'check':'attempts',{lesson_id:runLesson,code:runCode,output:reports[0]?.output??'',inputs:[],runs:runner.forSubmission(reports)});
   if(version.current!==runVersion)return;
   const failedCase=result.failed,report=reports.find(r=>r.id===failedCase?.id)??reports.find(r=>r.status==='error'),limits={seconds:plan.time_limit_ms/1000,limit:plan.output_limit.toLocaleString('en-US')};
   const python=failedCase?.reason==='timeout'?{explanation:explain({stop:'timeout'},context,limits)}
    :failedCase?.reason==='output_limit'?{explanation:explain({stop:'output_limit'},context,limits)}
    :failedCase?.reason==='error'?{explanation:explain({type:failedCase.error_type,line:failedCase.line,message:report?.message??''},context),message:report?.message??undefined}:null;
   show(result,runLesson,python);
  }catch(e){if(version.current===runVersion)setError((e as Error).message);}
  finally{if(version.current===runVersion)setRunning(false);}
 }
 if(!lesson)return <section className="card" role="status">{error||'Preparing your adventure…'}</section>;
 const completed=lessons.filter(l=>done.includes(l.id)).length;
 // aria-disabled, not disabled, on the last hint button, so keyboard focus is not lost when it changes.
 // The hint button gets a gentle outline after OUTLINE_AFTER failed runs: no popup, no movement.
 const next=nextHint(lesson.hints,lesson.errorHints??[],report?.tag??null,shownHints.map(h=>h.key),lesson.similarExample),outlined=failedRuns>=OUTLINE_AFTER&&next!==null,otherWays=lesson.otherWays??[];
 // Unit 1 keeps its own words and pictures; later units use their catalog title and summary.
 const unitOne=!place||place.unit.id==='py.u01',storyUnit=place?.unit.id??'py.u01',checked=stage===4&&lesson.check==='browser-tests',unitNo=place?unitNumber(place.unit):1;
 const marks=stage===1?exampleMarks(lesson.example,lesson.exampleOutput):null,plan=stage===4?plans[lesson.id]??null:null;
 return <section className="adventure" aria-label={unitOne?'Build Your Own Adventure':place.unit.title}>
  {place&&<nav className="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/courses">Courses</a></li><li><a href={`/courses/${place.course.id}`}>{place.course.title}</a></li><li aria-current="page">Unit {unitNumber(place.unit)}: {place.unit.title}</li></ol></nav>}
  {preview&&<div className="preview-banner" role="note"><strong>Content preview</strong><span>Jump to any lesson or card. Practice and badges stay in this session; they are not saved.</span><a href="/">Return to your account</a></div>}
  <div className="lesson-layout">
  <nav className="unit-nav" aria-label="Lessons in this unit">
   <button className="unit-nav-toggle" aria-expanded={menuOpen} aria-controls="unit-lessons" onClick={()=>setMenuOpen(open=>!open)}><span><strong>Lesson {selected+1} of {lessons.length}</strong> · {completed} complete</span><span aria-hidden="true">{menuOpen?'▴':'▾'}</span></button>
   <div id="unit-lessons" className={menuOpen?'unit-nav-body open':'unit-nav-body'}>
    <p className="kicker">unit {unitNo}</p><p className="unit-nav-title">{place?.unit.title??'Build Your Own Adventure'}</p>
    <progress className="meter" value={completed} max={lessons.length} aria-label="Unit progress"/><p className="unit-nav-count">{completed} of {lessons.length} lessons complete</p>
    <ol className="unit-lessons">{lessons.map((item,index)=>{const finished=done.includes(item.id),current=index===selected;return <li key={item.id}><a href={preview?`/preview?lesson=${item.id}`:`/learn/${item.id}`} className={'unit-lesson'+(finished?' done':'')+(current?' current':'')+(hasArt(item.id)?'':' no-art')} aria-current={current?'page':undefined} onClick={event=>{event.preventDefault();choose(index);}}>{hasArt(item.id)&&<LessonArt lesson={item.id} label={false}/>}<span className="unit-lesson-text">{item.title}<small>{item.concept}</small>{finished&&<span className="unit-lesson-done" aria-hidden="true"><Icon name="check"/>Done</span>}</span><span className="visually-hidden">{finished?'Completed':current?'Current lesson':'Not started'}</span></a></li>;})}</ol>
    {place&&<a className="unit-nav-course" href={`/courses/${place.course.id}`}>All units in {place.course.title}</a>}
   </div>
  </nav>
  <div className="lesson-main">
  {stage===0&&<StoryStrip unit={storyUnit} lesson={lesson.id} firstLesson={selected===0}/>}
  <div className={'lhead'+(hasArt(lesson.id)?'':' no-art')}><div>
   <p className="kicker">unit {unitNo} · lesson {selected+1} of {lessons.length}</p>
   <h1>{lesson.title}</h1>
   <p className="lmeta"><span className="concept">{lesson.concept}</span><span className="quest-line">Quest {selected+1} of {lessons.length} · {lesson.badge}</span></p>
   <p className="xpbox"><strong>{completed*100} XP</strong>{completed} of {lessons.length} badges earned{preview?' · preview session':''}</p>
  </div>{hasArt(lesson.id)&&<LessonArt lesson={lesson.id}/>}</div>
  <ol className="path" aria-label="Card progress">{stages.map((name,i)=>{
   const inner=<><span className="pi" aria-hidden="true"><Icon name={i<stage?'check':CARD_TYPES[i].icon}/></span><span><span className="visually-hidden">{i+1}. </span>{name}</span></>;
   return <li key={name} className={i<stage?'done':i===stage?'cur':undefined}>{preview?<button type="button" className="stop-label" aria-current={stage===i?'step':undefined} onClick={()=>move(i)}>{inner}</button>:<span className="stop-label" aria-current={stage===i?'step':undefined}>{inner}</span>}</li>;})}</ol>
  <LessonBattle unit={storyUnit} stage={stage} passed={passed&&stage===4}/>
  <article className="quest-card" aria-label="Current learning card">
   <div className={'card-tab ct-'+CARD_TYPES[stage].type}>{stages[stage]}<span className="of">Card {stage+1} of 5</span></div>
   <div className={'card-body'+(stage>=3?' with-editor':'')}>
   <div className="teaching-panel">
    <h2 ref={heading} tabIndex={-1}>{stage===0?lesson.learnTitle:stage===1?'Watch the story take shape':stage===2?'What do you think happens?':stage===3?'Make one small change':'Make it your own'}</h2>
    {stage===0&&<><Prose className="lead" text={lesson.learn}/><Prose text={lesson.detail}/></>}
    {stage===1&&<><p>Read this working example, one line at a time.</p><Marked className="example-code" text={lesson.example} marks={marks?.code??null}/>{lesson.inputs.length>0&&<p className="reply-note">Player replies: {lesson.exampleInputs.join(' → ')}</p>}<div className="see-grid"><div className="see-code"><h3>What appears on screen</h3><Marked className="output" text={lesson.exampleOutput} marks={marks?.output??null}/>{marks&&<p className="visually-hidden">The numbers beside the code and the output match each print() line with the line it shows.</p>}<p className="note-callout">{prose(lesson.exampleNote)}</p></div><div className="see-scene"><LessonScene lesson={lesson.id} run={scene} action={<button type="button" className="btn small" disabled={running} onClick={playExample}>{running?'Running…':scene?'Run it again':'Run the example'}</button>}/></div></div><button type="button" className="btn small watch" onClick={()=>setStepping(s=>!s)} aria-expanded={stepping}>{stepping?'Hide the steps':'Watch it run, step by step'}</button>{stepping&&<Stepper code={lesson.example} inputs={lesson.exampleInputs} files={lesson.exampleFiles} modules={lesson.exampleModules} onClose={()=>setStepping(false)}/>}{lesson.exampleFiles&&<LessonFiles files={lesson.exampleFiles}/>}</>}
    {stage===2&&<><pre className="example-code"><code>{lesson.example}</code></pre><fieldset className="prediction"><legend>{lesson.question}</legend>{lesson.options.map((option,index)=><button key={option} type="button" className={'tile'+(prediction===index?(index===lesson.answer?' right':' wrong'):'')} aria-pressed={prediction===index} onClick={()=>setPrediction(index)}><span className="ltr" aria-hidden="true">{'ABCDEFGH'[index]}</span><span>{option}</span></button>)}</fieldset>{prediction!==null&&<p className="feedback" role="status">{prediction===lesson.answer?'That’s it! ':'Let’s look again. '}{lesson.why}</p>}</>}
    {stage===3&&<><Prose className="lead" text={lesson.guided}/><p>The working example is in your editor. Experiment freely—you can always reset it.</p>{lesson.exampleFiles&&<LessonFiles files={lesson.exampleFiles}/>}</>}
    {stage===4&&<><Prose className="lead" text={lesson.challenge}/>{plan&&<QuestTicket plan={plan} statuses={caseStatus}/>}{stage===4&&<section className="hint-ladder" aria-labelledby="hints-title"><h3 id="hints-title">Hints</h3><ol aria-live="polite">{shownHints.map(hint=><li className="hint" key={hint.key}><strong>{hint.label}.</strong> {hint.text}{hint.code&&<pre className="example-code"><code>{hint.code}</code></pre>}</li>)}</ol><button className={outlined?'suggested':undefined} aria-disabled={!next} aria-describedby={outlined?'hint-suggested':undefined} onClick={()=>{if(next)setShownHints(old=>[...old,next]);}}>{next?next.button:HINT_TEXT.done}</button>{outlined&&<p id="hint-suggested" className="visually-hidden">{HINT_TEXT.suggested}</p>}{!next&&<p className="muted">{HINT_TEXT.noAnswer}</p>}</section>}<p className="reward-note">{lesson.selfReview?<>Record your review to earn the {lesson.badge} badge and 100 XP. They are kept as self-reported: nothing checked the work itself.</>:<>Complete the challenge to earn the {lesson.badge} badge and 100 XP. Badges mark practice, not mastery.</>}</p>{lesson.challengeFiles&&<LessonFiles files={lesson.challengeFiles} sample/>}</>}
   </div>
   {stage===4&&lesson.selfReview&&<section className="editor-panel" aria-label="Your review"><SelfReviewPanel key={lesson.id} lessonId={lesson.id} review={lesson.selfReview} preview={preview} onRecorded={()=>{setPassed(true);if(!preview)setDone(old=>old.includes(lesson.id)?old:[...old,lesson.id]);}}/></section>}
   {stage>=3&&!(stage===4&&lesson.selfReview)&&<section className="editor-panel" aria-label="Python playground"><div className="editor-top">{cardModules?<div className="file-tabs" role="tablist" aria-label="Your files" onKeyDown={tabKeys}>{['',...Object.keys(cardModules)].map(name=><button key={name||'main'} id={'tab-'+(name||'main')} role="tab" aria-selected={tab===name} aria-controls="code-panel" tabIndex={tab===name?0:-1} onClick={()=>setTab(name)}>{name||'main.py'}</button>)}</div>:<span>story.py</span>}<span>Python playground</span></div><div id="code-panel" {...(cardModules?{role:'tabpanel','aria-labelledby':'tab-'+(tab||'main')}:{})}><label htmlFor="code">Your Python code{tab?`: ${tab}`:''}</label><CodeEditor code={tab?moduleCode(tab):code} onChange={value=>tab?editModule(tab,value):edit(value)} disabled={running} errorLine={tab?null:errorLine} describedBy={report?'editor-help code-feedback':'editor-help'} editor={editor}/></div><p id="editor-help" className="muted">Tab inserts four spaces. To leave the editor, press Esc and then Tab, or Shift + Tab to go back.</p>
    {checked&&<p className="reply-note">This challenge runs your program with its own replies, including some you cannot see, and checks what it prints.</p>}
    {lesson.inputs.length>0&&!checked&&!live&&<fieldset className="player-replies"><legend>Player replies</legend><p>input() reads these in order. Prompts ask for your replies; only print() messages appear in Output.</p>{lesson.inputs.map((label,i)=><label key={label} htmlFor={'reply-'+i}>{label}<input id={'reply-'+i} maxLength={500} disabled={running} value={replies[i]??''} onChange={e=>{setReplies(old=>old.map((v,j)=>j===i?e.target.value:v));setPassed(false);if(report?.state!=='execution_error')setReport(null);}}/></label>)}</fieldset>}
    <div className="actions"><button className="primary" disabled={running} onClick={run}>{running?'Running…':stage===4?'Run & check challenge':'Run Python →'}</button>{running&&<button onClick={()=>{stop();setOutput('Execution stopped.');}}>Stop</button>}<button disabled={running} onClick={()=>{if(tab)editModule(tab,cardModules?.[tab]??'');else edit(stage===4?lesson.starter:lesson.example);setOutput('');clear();}}>Reset code</button><button type="button" className="watch" disabled={running} aria-expanded={stepping} onClick={()=>{setLive(false);setStepping(s=>!s);}}>{stepping?'Hide the steps':'Watch it run'}</button>{/\binput\s*\(/.test(code)&&<button type="button" className="watch" disabled={running} aria-expanded={live} onClick={()=>{setStepping(false);setLive(l=>!l);}}>{live?'Stop playing':'Play it live'}</button>}</div>
    {live&&<LivePlay program={code} files={lesson.exampleFiles} modules={ownFiles()} unit={place?unitNumber(place.unit):1}/>}
    {stepping&&(()=>{const sample=checked?plan?.cases.find(c=>c.visibility==='visible'&&!c.test_should):undefined;return <Stepper code={code} inputs={checked?sample?.inputs??[]:replies} files={checked?sample?.files:lesson.exampleFiles} modules={ownFiles()} onClose={()=>setStepping(false)}/>;})()}{!live&&<><h3>Output</h3><pre className="output execution-output" aria-live="polite">{output||'Your story will appear here.'}</pre></>}
    <div id="code-feedback" className={'result'+(report?' '+report.state.replace('_','-'):'')} role="status">{report&&<><p className="result-state">{STATE_LABELS[report.state]}</p>{report.explanation?<><p className="result-title">{withCode(report.explanation.title)}</p>{report.explanation.where&&<p className="result-where">{report.explanation.where}</p>}<p>{withCode(report.explanation.text)}</p></>:<p>{report.text}</p>}</>}</div>
    {report&&(errorLine||report.python)&&<div className="result-actions">{errorLine&&<button onClick={()=>{setTab('');requestAnimationFrame(()=>editor.current&&goToLine(editor.current,errorLine));}}>Go to line {errorLine}{cardModules?' of main.py':''}</button>}{report.python&&<details><summary>Show Python’s message</summary><pre className="python-message">{report.python}</pre></details>}</div>}
    {causes.length>0&&<section className="likely-cause" aria-labelledby="cause-title"><h3 id="cause-title">A likely cause</h3><p className="muted">Spotted by reading your code. It may be wrong; the check decides.</p><ul>{causes.map(c=><li key={c.id}><p>{withCode(c.text)}</p><button type="button" className="btn small" onClick={()=>{setTab('');requestAnimationFrame(()=>editor.current&&goToLine(editor.current,c.line));}}>Go to line {c.line}</button></li>)}</ul></section>}
    {scene&&<LessonScene lesson={lesson.id} run={scene}/>}
    {passed&&stage===4&&otherWays.length>0&&<section className="other-ways" aria-labelledby="other-ways-title"><h3 id="other-ways-title">{HINT_TEXT.otherWays}</h3><p className="muted">{HINT_TEXT.otherWaysIntro}</p>{otherWays.map(way=><figure key={way.code}><pre className="example-code"><code>{way.code}</code></pre><figcaption>{way.note}</figcaption></figure>)}</section>}
    {error&&<p className="notice" role="alert">{error}</p>}
   </section>}
   </div>
   {passed&&stage===4&&<div className="badge-earned" role="status"><span className="badge-icon" aria-hidden="true">✦</span><div><strong>{lesson.badge} badge earned!</strong><p>{done.includes(lesson.id)?'100 XP for this quest. Repeating it does not add extra XP.':''}{preview?' Preview badge: not saved.':lesson.selfReview?' Your review is saved, as self-reported.':' Your practice is saved.'}</p>{!preview&&<p><a className="btn small" href="/play">Back to the world: see what woke up</a></p>}</div></div>}
   <div className="card-controls"><button disabled={stage===0||running} onClick={()=>move(stage-1)}>← Back</button><span>{stage===2&&prediction!==lesson.answer?'Choose the right answer to go on.':''}</span>{stage<4?<button className="primary" disabled={running||(stage===2&&prediction!==lesson.answer)} onClick={()=>move(stage+1)}>{stage===3?'Start my challenge':'Continue →'}</button>:<button className="primary" disabled={!passed||running} onClick={()=>selected<lessons.length-1?choose(selected+1):move(0)}>{selected<lessons.length-1?'Next quest →':'Revisit this quest'}</button>}</div>
  </article>
  {completed===lessons.length&&(unitOne||place.unit.complete===true)&&<StoryOutro unit={storyUnit}/>}
  {completed===lessons.length&&(unitOne?<section className="chapter-complete"><h2>You made an adventure.</h2><p>Five badges. Four Python skills. Keep remixing your story, or invite someone to play it.</p></section>:place.unit.complete===true?<section className="chapter-complete"><h2>Unit complete.</h2><p>You finished every lesson in {place.unit.title}. <a href={`/courses/${place.course.id}`}>See the course</a> for what comes next.</p></section>
   :<section className="chapter-complete"><h2>You finished every lesson released so far.</h2><p>That is all of {place.unit.title} for now. <a href={`/courses/${place.course.id}`}>See the course</a> for what comes next.</p></section>)}
  </div>
  </div>
 </section>;
}
