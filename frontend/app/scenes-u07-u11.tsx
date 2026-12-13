// Lesson scenes for Python units 7 to 11. The kit is scene-kit.tsx; how scenes work is lesson-scenes.tsx.
import type {SceneDef} from './lesson-scenes';
import {type PyNode,type SceneRun,Ground,Hero,Item,Lamp,Note,Tag,bools,clamp,d,fit,isNum,listItems,numOf,ofKind,outLines,parseRepr,pick,plural,show,strOf,toNum,wrap} from './scene-kit';
import {functionsIn} from './scenes-u04-u06';

const IDLE='Run the code to fill this scene.';
/** Modules a program imports, read from its text: import a, from b import c, import d as e. */
function importsIn(code:string|undefined):{module:string;names:string[]}[]{
 if(!code)return [];
 const out:{module:string;names:string[]}[]=[];
 for(const line of code.split('\n')){
  let m=/^\s*import\s+([\w.]+)(?:\s+as\s+(\w+))?/.exec(line);if(m){out.push({module:m[1],names:m[2]?[`as ${m[2]}`]:[]});continue;}
  m=/^\s*from\s+([\w.]+)\s+import\s+(.+)$/.exec(line);if(m)out.push({module:m[1],names:m[2].split(',').map(x=>x.trim()).filter(Boolean)});
 }
 const merged=new Map<string,string[]>();for(const i of out)merged.set(i.module,[...(merged.get(i.module)??[]),...i.names]);
 return [...merged].map(([module,names])=>({module,names}));
}

// ---------- Unit 7 ----------
const importScene:SceneDef={title:'The toolbox',draw:r=>{
 const imports=importsIn(r?.code).slice(0,4),lines=outLines(r).slice(0,4);
 return {say:r?`${imports.length?`Tools borrowed: ${imports.map(i=>i.names.length?`${i.module} (${i.names.join(', ')})`:i.module).join('; ')}. `:'Nothing imported. '}${lines.length?`Printed: ${lines.join(', ')}.`:''}`:'A pegboard of tools, waiting to be borrowed with import.',svg:<>
  <Ground tone="sand"/>
  <rect className="f-cream s-ink" x="12" y="12" width="296" height="138" rx="8"/>
  {Array.from({length:24},(_,i)=><circle key={i} className="f-ink" cx={26+(i%12)*24} cy={i<12?22:140} r="1.6"/>)}
  {imports.map((imp,i)=><g key={imp.module+i} className={'drop '+d(i*2)}>
   <rect className="f-slate s-ink-s" x={24+(i%2)*144} y={34+Math.floor(i/2)*62} width="128" height="30" rx="6"/><text className="mono f-white" x={88+(i%2)*144} y={54+Math.floor(i/2)*62} fontSize="14" textAnchor="middle">{fit(imp.module,14)}</text>
   {imp.names.slice(0,2).map((n,j)=><text key={n} className="mono f-ink" x={88+(i%2)*144} y={78+Math.floor(i/2)*62+j*13} fontSize="11" textAnchor="middle">{fit(n,18)}</text>)}
  </g>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const PIPS:Record<number,[number,number][]>={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};
function Die({x,y,value,className}:{x:number;y:number;value:string;className?:string}){
 const n=Number(value),pips=Number.isInteger(n)?PIPS[n]:undefined;
 return <g className={className}><rect className="f-white s-ink" x={x-17} y={y-17} width="34" height="34" rx="7"/>
  {pips?pips.map(([a,b],i)=><circle key={i} className="f-ink" cx={x+a*9} cy={y+b*9} r="3"/>):<text className="mono f-ink" x={x} y={y+5} fontSize="13" textAnchor="middle">{fit(value,4)}</text>}</g>;
}
const randomScene:SceneDef={title:"The riddle keeper's dice",draw:r=>{
 const lines=outLines(r),nums=lines.filter(isNum),rolls=nums.length>1?nums.slice(0,-1):nums,total=nums.length>1?nums.at(-1):undefined,others=lines.filter(l=>!isNum(l)).slice(0,3);
 return {say:r?`${rolls.length?`Rolled ${rolls.join(', ')}`:'No rolls'}${total!==undefined?`, total ${total}`:''}.${others.length?` Also printed: ${others.join(' / ')}.`:''}`:'Dice, waiting to be rolled.',svg:<>
  <Ground tone="slate"/>
  <path className="f-moss s-ink" d="M60 132h200v22H60z"/>
  {rolls.slice(0,5).map((v,i,a)=><g key={i} transform={`translate(${160-(a.length-1)*24+i*48} 76) scale(1.4)`}><Die x={0} y={0} value={v} className={'drop '+d(i)}/></g>)}
  {total!==undefined&&<Tag x={270} y={30} text={`total ${fit(total,6)}`} tone="clay" className={'pop '+d(rolls.length+1)}/>}
  {(()=>{const list=others.map(l=>parseRepr(l)).find(v=>v?.t==='list'),pickd=others.find(l=>!l.startsWith('['));return <>
   {pickd&&<g className={'pop '+d(rolls.length+1)}><path className="s-ink" d="M44 120V38"/><path className="f-cream s-ink" d="M44 30h56l10 10-10 10H44z"/><text className="mono f-ink" x="72" y="44" fontSize="11" textAnchor="middle">{fit(pickd,7)}</text></g>}
   {list&&listItems(list).slice(0,4).map((c,i)=><g key={i} className={'slide '+d(rolls.length+2+i)}><rect className="f-white s-ink-s" x={196+i*28} y={22+i*3} width="40" height="54" rx="5"/><text className="mono f-ink" x={216+i*28} y={52+i*3} fontSize="10" textAnchor="middle">{fit(show(c),5)}</text></g>)}
   {list&&<text className="mono f-ink" x="246" y="104" fontSize="10" textAnchor="middle">shuffled</text>}
  </>;})()}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const mathScene:SceneDef={title:'As the crow flies',draw:r=>{
 const call=/hypot\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/.exec(r?.code??'');
 const e=toNum(r?.inputs[0])??numOf(pick(r?.vars,['east','a','x']))??(call?Number(call[1]):null),n=toNum(r?.inputs[1])??numOf(pick(r?.vars,['north','b','y']))??(call?Number(call[2]):null),lines=outLines(r).slice(0,5);
 const has=e!==null&&n!==null,size=has?Math.max(e!,n!,1):1,u=Math.min(24,120/size),ox=24,oy=150;
 return {say:r?has?`${e} east and ${n} north: ${+Math.hypot(e!,n!).toFixed(2)} as the crow flies, ${Math.abs(e!)+Math.abs(n!)} along the grid.`:`Printed: ${lines.join(', ')||'nothing'}.`:'A map grid, with a straight path and a grid path to the treasure.',svg:<>
  <Ground tone="sand"/>
  {has&&<>{Array.from({length:Math.min(size,12)+1},(_,i)=><g key={i}><path className="s-ink-s scene-grid" d={`M${ox+i*u} ${oy}V${oy-Math.min(size,12)*u}`}/><path className="s-ink-s scene-grid" d={`M${ox} ${oy-i*u}H${ox+Math.min(size,12)*u}`}/></g>)}
   <path className={'s-clay-w drop '+d(1)} d={`M${ox} ${oy}h${e!*u}v${-n!*u}`}/><path className={'s-moss-w drop '+d(3)} d={`M${ox} ${oy}L${ox+e!*u} ${oy-n!*u}`}/>
   <Item x={ox+e!*u} y={oy-n!*u+6} name="treasure" className={'pop '+d(4)}/><Hero x={ox} y={oy} className="hero-small"/></>}
  {!has&&<><rect className="f-white s-ink" x="196" y="16" width="112" height={Math.max(30,lines.length*20+12)} rx="6"/>
  {lines.map((l,i)=><text key={i} className={'mono f-ink type '+d(5+i)} x="206" y={36+i*20} fontSize="11">{fit(l,14)}</text>)}</>}
  {has&&<g className={'pop '+d(5)}><text className="mono f-moss" x="196" y="40" fontSize="12">straight line</text><text className="mono f-moss" x="196" y="58" fontSize="16">{+Math.hypot(e!,n!).toFixed(2)}</text>
   <text className="mono f-clay" x="196" y="92" fontSize="12">along the grid</text><text className="mono f-clay" x="196" y="110" fontSize="16">{Math.abs(e!)+Math.abs(n!)}</text>
   <text className="mono f-ink" x="196" y="140" fontSize="10">{e} east, {n} north</text></g>}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const DATE=/^(\d{4})-(\d{2})-(\d{2})/;
const datetimeScene:SceneDef={title:'The calendar',draw:r=>{
 const lines=outLines(r),dates=lines.map(l=>DATE.exec(l)).filter(Boolean).map(m=>new Date(Date.UTC(+m![1],+m![2]-1,+m![3])));
 const first=dates[0],month=first?new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),1)):null;
 const days=month?new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0)).getUTCDate():0,offset=month?(month.getUTCDay()+6)%7:0;
 const marked=new Set(dates.filter(x=>month&&x.getUTCMonth()===month.getUTCMonth()&&x.getUTCFullYear()===month.getUTCFullYear()).map(x=>x.getUTCDate()));
 const inCode=[...(r?.code??'').matchAll(/date\((\d{4}),\s*(\d{1,2}),\s*(\d{1,2})\)/g)].map(m=>({y:+m[1],m:+m[2]-1,d:+m[3]}));
 const ringed=new Set(inCode.filter(x=>month&&x.m===month.getUTCMonth()&&x.y===month.getUTCFullYear()).map(x=>x.d));
 const later=dates.length-marked.size,name=month?month.toLocaleString('en',{month:'long',year:'numeric',timeZone:'UTC'}):'';
 return {say:dates.length?`${name}: ${plural(marked.size,'date')} printed${ringed.size?`, ${plural(ringed.size,'date')} from the code ringed`:''}${later?`, and ${later} in a later month`:''}. Weekend columns are shaded.`:r?`Printed: ${lines.slice(0,4).join(', ')||'nothing'}.`:'A calendar page, waiting for dates.',svg:<>
  <Ground/>
  <rect className="f-white s-ink" x="16" y="10" width="218" height="150" rx="8"/>
  <text className="serif f-ink" x="26" y="28" fontSize="12">{name||'calendar'}</text>
  <rect className="f-amber-l" x={26+5*29} y="34" width="58" height="122" rx="4"/>
  {['M','T','W','T','F','S','S'].map((x,i)=><text key={i} className="mono f-ink" x={40+i*29} y="46" fontSize="9" textAnchor="middle">{x}</text>)}
  {Array.from({length:days},(_,i)=>{const k=i+offset,x=40+(k%7)*29,y=64+Math.floor(k/7)*18,on=marked.has(i+1);return <g key={i}>{ringed.has(i+1)&&!on&&<circle className="s-plum-s" cx={x} cy={y-4} r="8"/>}{on&&<circle className={'f-clay pop '+d(i/3)} cx={x} cy={y-4} r="8"/>}<text className={'mono '+(on?'f-white':'f-ink')} x={x} y={y} fontSize="9" textAnchor="middle">{i+1}</text></g>;})}
  {month&&<g className={'pop '+d(10)}><circle className="f-clay" cx="248" cy="40" r="6"/><text className="mono f-ink" x="258" y="44" fontSize="10">printed</text>
   {ringed.size>0&&<><circle className="s-plum-s" cx="248" cy="62" r="6"/><text className="mono f-ink" x="258" y="66" fontSize="10">in code</text></>}</g>}
  {later>0&&<text className="mono f-ink" x="244" y="150" fontSize="9">+{later} later</text>}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const ownModules:SceneDef={title:'Two files',draw:r=>{
 const imports=importsIn(r?.code).filter(i=>!['math','random','datetime','json','csv','re'].includes(i.module.split('.')[0])),main=functionsIn(r?.code),lines=outLines(r).slice(0,4);
 const mod=imports[0];
 return {say:r?`main.py ${mod?`imports ${mod.module}${mod.names.length?` for ${mod.names.join(', ')}`:''}`:'imports no file of its own'}${main.length?` and defines ${main.map(f=>f.name).join(', ')}`:''}. Printed: ${lines.join(', ')||'nothing'}.`:'Two files: the program, and the helper it imports.',svg:<>
  <Ground tone="slate"/>
  <path className="f-white s-ink" d="M18 20h96l18 18v110H18z"/><text className="mono f-ink" x="28" y="38" fontSize="11">main.py</text>
  {lines.map((l,i)=><text key={i} className={'mono f-clay type '+d(3+i)} x="28" y={64+i*16} fontSize="9">{fit(l,16)}</text>)}
  <path className="f-cream s-ink" d="M188 20h96l18 18v110H188z"/><text className="mono f-ink" x="198" y="38" fontSize="11">{fit(mod?`${mod.module}.py`:'helper.py',14)}</text>
  {(mod?.names.length?mod.names:['…']).slice(0,4).map((n,i)=><text key={n} className="mono f-plum" x="198" y={64+i*16} fontSize="10">def {fit(n,10)}</text>)}
  {mod&&<path className={'s-moss-w drop '+d(1)} d="M186 80h-48l8-8m-8 8l8 8"/>}
  {mod&&<text className="mono f-moss" x="162" y="104" fontSize="9" textAnchor="middle">import</text>}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

export const UNIT_7_TO_11:Record<string,SceneDef>={
 'py.import':importScene,'py.random':randomScene,'py.math-module':mathScene,'py.datetime':datetimeScene,'py.own-modules':ownModules,
};
void bools;void clamp;void Lamp;void listItems;void parseRepr;void show;void strOf;void wrap;void ofKind;

// ---------- Unit 8 ----------
type AssertLine={line:number;text:string;call:string;expected:string};
/** Every assert in the program, with its line number, split at == into the call and what it expects. */
function assertsIn(code:string|undefined):AssertLine[]{
 if(!code)return [];
 return code.split('\n').map((l,i)=>({l:l.trim(),line:i+1})).filter(x=>x.l.startsWith('assert ')).map(({l,line})=>{const body=l.slice(7).split(/,\s*(?=["'(\w]+[^=]*$)/)[0];const [call,expected]=body.split(/\s*==\s*/);return {line,text:body,call:call??body,expected:expected??''};});
}
type Verdict='passed'|'failed'|'not run';
function verdicts(r:SceneRun|null,asserts:AssertLine[]):Verdict[]{
 if(!r)return asserts.map(()=>'not run');
 const at=r.error==='AssertionError'?r.errorLine??null:null,stoppedOther=!!r.error&&r.error!=='AssertionError';
 return asserts.map(a=>at!==null?(a.line<at?'passed':a.line===at?'failed':'not run'):stoppedOther?(r.errorLine&&a.line<r.errorLine?'passed':'not run'):'passed');
}
const MARK:Record<Verdict,string>={passed:'✓',failed:'✗','not run':'·'};
const assertTests:SceneDef={title:'The test report',draw:r=>{
 const asserts=assertsIn(r?.code).slice(0,7),v=verdicts(r,asserts),lines=outLines(r).slice(0,2);
 const failed=v.indexOf('failed');
 return {say:r?asserts.length?`${v.filter(x=>x==='passed').length} of ${asserts.length} tests passed${failed>=0?`; the test on line ${asserts[failed].line} failed, so the ones after it did not run`:''}.${lines.length?` Printed: ${lines.join(', ')}.`:''}`:'No assert lines yet.':'A report card that ticks off each assert.',svg:<>
  <Ground tone="sand"/>
  <rect className="f-white s-ink" x="14" y="10" width="292" height={Math.min(150,Math.max(44,asserts.length*19+22))} rx="8"/>
  {asserts.map((a,i)=><g key={i} className={'slide '+d(i)}>
   <text className={'mono '+(v[i]==='failed'?'f-clay':v[i]==='passed'?'f-moss':'f-ink scene-faint')} x="26" y={32+i*19} fontSize="13" fontWeight="700">{MARK[v[i]]}</text>
   <text className={'mono '+(v[i]==='not run'?'f-ink scene-faint':'f-ink')} x="44" y={32+i*19} fontSize="10">{fit(a.text,38)}</text>
  </g>)}
  {r&&!asserts.length&&<text className="mono f-ink" x="160" y="86" fontSize="11" textAnchor="middle">no assert lines yet</text>}
  {r?.label&&<text className="mono f-ink" x="300" y="154" fontSize="9" textAnchor="end">{fit(r.label,40)}</text>}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

function kindOf(a:AssertLine):string{
 const arg=/\((.*)\)/.exec(a.call)?.[1]??'';
 if(/\[\s*\]|\(\s*\)|""|''/.test(arg))return 'empty';
 if(/-\d/.test(arg))return 'negative';
 if(/^\[[^,]*\]$/.test(arg.trim()))return 'single';
 if(/\./.test(a.expected))return 'decimal';
 if(/^0$|\b0\b/.test(arg))return 'zero';
 return 'typical';
}
const testCases:SceneDef={title:'The case table',draw:r=>{
 const asserts=assertsIn(r?.code).slice(0,6),v=verdicts(r,asserts),kinds=asserts.map(kindOf),covered=new Set(kinds);
 return {say:r?asserts.length?`Cases: ${asserts.map((a,i)=>`${a.call} (${kinds[i]})`).join(', ')}. Kinds covered: ${[...covered].join(', ')}.`:'No assert lines yet.':'A table of test cases, each sorted by the kind of case it is.',svg:<>
  <Ground/>
  <rect className="f-white s-ink" x="10" y="10" width="300" height="150" rx="8"/><path className="s-ink-s" d="M10 30h300M180 10v150M250 10v150"/>
  <text className="mono f-ink" x="18" y="24" fontSize="9">call</text><text className="mono f-ink" x="188" y="24" fontSize="9">expects</text><text className="mono f-ink" x="258" y="24" fontSize="9">kind</text>
  {asserts.map((a,i)=><g key={i} className={'slide '+d(i)}>
   <text className={'mono '+(v[i]==='failed'?'f-clay':'f-ink')} x="18" y={48+i*19} fontSize="10">{MARK[v[i]]} {fit(a.call,24)}</text>
   <text className="mono f-ink" x="188" y={48+i*19} fontSize="10">{fit(a.expected,9)}</text>
   <rect className={(kinds[i]==='typical'?'f-cream':'f-amber-l')+' s-ink-s'} x="256" y={38+i*19} width="48" height="14" rx="4"/><text className="mono f-ink" x="280" y={48+i*19} fontSize="8" textAnchor="middle">{kinds[i]}</text>
  </g>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const boundaries:SceneDef={title:'Edges on the line',draw:r=>{
 const asserts=assertsIn(r?.code),v=verdicts(r,asserts),points=asserts.map((a,i)=>({n:Number(/\((-?\d+)/.exec(a.call)?.[1]),v:v[i],exp:a.expected})).filter(p=>Number.isFinite(p.n)).slice(0,14);
 const ns=points.map(p=>p.n),lo=ns.length?Math.min(...ns)-2:0,hi=ns.length?Math.max(...ns)+2:10,X=(n:number)=>20+(n-lo)/(hi-lo||1)*280;
 return {say:points.length?`Tested at ${points.map(p=>p.n).join(', ')}. Pairs of neighbouring numbers test both sides of an edge.`:r?'No numbers tested yet.':'A number line where each test is a pin.',svg:<>
  <Ground tone="slate"/>
  <path className="s-ink" d="M14 110H306"/>
  {points.map((p,i)=>{const pair=points.some(q=>Math.abs(q.n-p.n)===1);return <g key={i} className={'drop '+d(i)}>
   <path className={(p.v==='failed'?'f-clay':pair?'f-amber':'f-white')+' s-ink-s'} d={`M${X(p.n)} 108l-6-14h12z`}/><circle className={(p.v==='failed'?'f-clay':pair?'f-amber':'f-white')+' s-ink-s'} cx={X(p.n)} cy="88" r="6"/>
   <text className="mono f-ink" x={X(p.n)} y={i%2?134:148} fontSize="9" textAnchor="middle">{p.n}</text>
  </g>;})}
  <text className="mono f-ink" x="20" y="30" fontSize="9">gold pins: an edge tested from both sides</text>
  {!r&&<Note text={IDLE}/>}
 </>};
}};

type Sig={name:string;params:{name:string;hint:string}[];returns:string};
function signatures(code:string|undefined):Sig[]{
 if(!code)return [];
 return [...code.matchAll(/^def\s+(\w+)\s*\(([^)]*)\)\s*(?:->\s*([^:]+))?:/gm)].map(m=>({name:m[1],params:m[2].split(',').map(p=>p.trim()).filter(Boolean).map(p=>{const [n,h]=p.split(':');return {name:n.split('=')[0].trim(),hint:(h??'').split('=')[0].trim()};}),returns:(m[3]??'').trim()}));
}
const typeHints:SceneDef={title:'Labelled parcels',draw:r=>{
 const sig=signatures(r?.code)[0],lines=outLines(r).slice(0,2);
 return {say:sig?`${sig.name}() takes ${sig.params.map(p=>`${p.name}${p.hint?` labelled ${p.hint}`:' with no label'}`).join(', ')||'nothing'}${sig.returns?`, and is labelled to return ${sig.returns}`:', with no label on what it returns'}.`:r?'No function with a def line yet.':'Parcels going into a function, each with a label for its type.',svg:<>
  <Ground tone="sand"/>
  {sig&&<>
   {sig.params.slice(0,3).map((p,i)=><g key={p.name} className={'slide '+d(i)}><rect className="f-cream s-ink" x="14" y={22+i*40} width="80" height="30" rx="4"/><path className="s-ink-s" d={`M14 ${32+i*40}h80`}/><text className="mono f-ink" x="54" y={46+i*40} fontSize="10" textAnchor="middle">{fit(p.name,10)}</text>
    {p.hint?<Tag x={128} y={37+i*40} text={fit(p.hint,9)} tone="moss"/>:<text className="mono f-clay" x="110" y={41+i*40} fontSize="9">no label</text>}</g>)}
   <rect className="f-plum s-ink" x="166" y="40" width="70" height="80" rx="8"/><text className="mono f-white" x="201" y="84" fontSize="10" textAnchor="middle">{fit(sig.name,9)}</text>
   <path className="s-ink" d="M236 80h20"/>{sig.returns?<Tag x={282} y={80} text={fit(sig.returns,8)} tone="clay" className={'pop '+d(4)}/>:<text className="mono f-clay" x="262" y="84" fontSize="9">no label</text>}
  </>}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const refactor:SceneDef={title:'Tidiness meter',draw:r=>{
 const code=(r?.code??'').split('\n').map(l=>l.trim()).filter(l=>l&&!l.startsWith('#')),counts=new Map<string,number>();
 code.forEach(l=>counts.set(l,(counts.get(l)??0)+1));
 const repeated=[...counts].filter(([l,n])=>n>1&&l.length>6).reduce((a,[,n])=>a+n,0),fns=signatures(r?.code).length,lines=outLines(r).slice(0,5);
 const bar=(v:number,max:number)=>clamp(v/max*180,2,180);
 return {say:r?`${code.length} lines of code, ${repeated} of them repeats, ${plural(fns,'function')}. Printed: ${lines.join(' / ')||'nothing'}.`:'Meters for the length of the code and how much of it repeats.',svg:<>
  <Ground/>
  {[['lines',code.length,60,'f-slate'],['repeats',repeated,20,'f-clay'],['functions',fns,5,'f-moss']].map(([label,v,max,tone],i)=><g key={label as string}>
   <text className="mono f-ink" x="16" y={38+i*40} fontSize="12">{label as string}</text>
   <rect className="f-white s-ink-s" x="96" y={24+i*40} width="182" height="20" rx="5"/><rect className={(tone as string)+' grow '+d(i)} x="97" y={25+i*40} width={bar(v as number,max as number)} height="18" rx="4"/>
   <text className="mono f-ink" x="286" y={39+i*40} fontSize="12">{v as number}</text></g>)}

  {!r&&<Note text={IDLE}/>}
 </>};
}};
Object.assign(UNIT_7_TO_11,{'py.assert-tests':assertTests,'py.test-cases':testCases,'py.boundaries':boundaries,'py.type-hints':typeHints,'py.refactor':refactor});

// ---------- Unit 9 ----------
const firstFile=(r:SceneRun|null):[string,string]|null=>{const e=Object.entries(r?.files??{});return e[0]??null;};
const writes=(code:string|undefined)=>[...(code??'').matchAll(/open\(\s*["']([^"']+)["']\s*,\s*["'](w|a)["']/g)].map(m=>m[1]);
const textFiles:SceneDef={title:'The notebook',draw:r=>{
 const file=firstFile(r),rows=file?file[1].split('\n'):[],shown=(rows.at(-1)===''?rows.slice(0,-1):rows).slice(0,8),out=outLines(r).slice(0,5),made=[...new Set(writes(r?.code))];
 return {say:file?`${file[0]} holds ${plural(shown.length,'line')}${shown.some(l=>!l.trim())?', some of them blank':''}. ${made.length?`The program writes ${made.join(', ')}. `:''}Printed: ${out.join(', ')||'nothing'}.`:r?`Printed: ${out.join(', ')||'nothing'}.`:'A notebook page for the file, and a new page for anything the program writes.',svg:<>
  <Ground tone="sand"/>
  <rect className="f-white s-ink" x="12" y="10" width="150" height="152" rx="6"/><text className="mono f-ink" x="22" y="26" fontSize="10">{fit(file?.[0]??'no file',20)}</text><path className="s-clay-w scene-faint" d="M32 32v126"/>
  {shown.map((l,i)=><g key={i} className={'type '+d(i)}><path className="s-moss-s scene-faint" d={`M14 ${46+i*15}h146`}/><text className={'mono '+(l.trim()?'f-ink':'f-clay')} x="38" y={43+i*15} fontSize="10">{l.trim()?fit(l,16):'(blank)'}</text></g>)}
  {made.slice(0,1).map(name=><g key={name} className={'pop '+d(shown.length+1)}><rect className="f-cream s-ink" x="176" y="14" width="132" height="44" rx="6"/><text className="mono f-ink" x="186" y="32" fontSize="10">new: {fit(name,12)}</text><text className="mono f-moss" x="186" y="48" fontSize="9">written by the program</text></g>)}
  <rect className="f-ink" x="176" y="66" width="132" height="96" rx="6"/>
  {out.map((l,i)=><text key={i} className={'mono f-amber-l type '+d(shown.length+2+i)} x="184" y={84+i*16} fontSize="10">{fit(l,17)}</text>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

function jsonOf(text:string|undefined):unknown{try{return text===undefined?undefined:JSON.parse(text);}catch{return undefined;}}
const jsonScene:SceneDef={title:'The save crystal',draw:r=>{
 const file=firstFile(r),before=jsonOf(file?.[1]) as Record<string,unknown>|undefined,afterLine=outLines(r).find(l=>l.trim().startsWith('{')),after=jsonOf(afterLine) as Record<string,unknown>|undefined;
 const keys=[...new Set([...Object.keys(before??{}),...Object.keys(after??{})])].slice(0,5),txt=(v:unknown)=>v===undefined?'—':JSON.stringify(v);
 return {say:before||after?`${before?'':'The saved text holds '}${keys.map(k=>{const a=txt(before?.[k]),b=txt(after?.[k]);return !before||a===b||!after?`${k}: ${after?b:a}`:`${k}: ${a} became ${b}`;}).join('; ')}.`:r?`Printed: ${outLines(r).slice(0,3).join(' / ')||'nothing'}.`:'A saved game, before and after the program changes it.',svg:<>
  <Ground tone="slate"/>
  <text className="mono f-ink" x="20" y="22" fontSize="10">{before?`${fit(file![0],14)} before`:after?'nothing saved before':'before'}</text><text className="mono f-ink" x="168" y="22" fontSize="10">{before?'after':'saved text'}</text>
  {keys.map((k,i)=>{const a=txt(before?.[k]),b=txt(after?.[k]),changed=!!after&&!!before&&a!==b;return <g key={k} className={'slide '+d(i)}>
   {before&&<><rect className="f-white s-ink-s" x="14" y={30+i*26} width="140" height="22" rx="4"/><text className="mono f-ink" x="20" y={45+i*26} fontSize="9">{fit(k,7)}: {fit(a,13)}</text></>}
   {after&&<><path className="s-ink-s" d={`M156 ${41+i*26}h8`}/><rect className={(changed?'f-amber-l':'f-white')+' s-ink-s'} x="166" y={30+i*26} width="140" height="22" rx="4"/><text className="mono f-ink" x="172" y={45+i*26} fontSize="9">{fit(k,7)}: {fit(b,13)}</text></>}
  </g>;})}
  {!before&&!after&&r&&outLines(r).slice(0,4).map((l,i)=><text key={i} className={'mono f-ink type '+d(i)} x="20" y={44+i*18} fontSize="10">{fit(l,44)}</text>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

/** Rows of a CSV text, with quoted values kept whole, as the csv module reads them. */
function csvRows(text:string):string[][]{
 const rows:string[][]=[];
 for(const line of text.split('\n').filter(l=>l.trim())){const row:string[]=[];let cur='',q=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){q=!q;continue;}if(c===','&&!q){row.push(cur);cur='';continue;}cur+=c;}row.push(cur);rows.push(row);}
 return rows;
}
const csvScene:SceneDef={title:'The score table',draw:r=>{
 const file=firstFile(r),rows=file?csvRows(file[1]).slice(0,7):[],out=outLines(r),totals=out.map(l=>/^([^,]+),(-?\d+)$/.exec(l)).filter(Boolean).map(m=>[m![1],Number(m![2])] as [string,number]),top=out.at(-1);
 const cols=rows[0]?.length??0,wide=!totals.length,w=cols?Math.min(wide?100:70,(wide?280:190)/cols):60,rh=wide?26:20,fs=wide?12:9,x0=wide?160-cols*w/2:10,max=Math.max(1,...totals.map(t=>t[1]));
 return {say:rows.length?`A table of ${plural(rows.length-1,'row')}${totals.length?`; totals ${totals.map(([t,n])=>`${t} ${n}`).join(', ')}`:''}${top&&!/,/.test(top)?`; top player ${top}`:''}.`:r?`Printed: ${out.slice(0,3).join(' / ')||'nothing'}.`:'A table read from a CSV file, and the totals worked out from it.',svg:<>
  <Ground/>
  {rows.map((row,i)=><g key={i} className={'type '+d(i)}>{row.slice(0,4).map((v,j)=><g key={j}><rect className={(i===0?'f-cream':row.includes(top??'\u0000')?'f-amber-l':'f-white')+' s-ink-s'} x={x0+j*w} y={12+i*rh} width={w} height={rh}/><text className="mono f-ink" x={x0+5+j*w} y={12+i*rh+rh/2+fs/3} fontSize={fs} fontWeight={i===0?700:400}>{fit(v,Math.floor(w/(fs*0.62)))}</text></g>)}</g>)}
  {totals.slice(0,5).map(([t,n],i)=><g key={t}><text className="mono f-ink" x="214" y={24+i*24} fontSize="9">{fit(t,8)}</text><rect className={'f-moss grow '+d(rows.length+i)} x="214" y={28+i*24} width={Math.max(3,n/max*90)} height="8" rx="2"/><text className="mono f-ink" x={218+Math.max(3,n/max*90)} y={36+i*24} fontSize="8">{n}</text></g>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const missingData:SceneDef={title:'The repair kit',draw:r=>{
 const file=firstFile(r),out=outLines(r),rows=file?file[1].split('\n'):[],lines=(rows.at(-1)===''?rows.slice(0,-1):rows).slice(0,7),newGame=out.includes('new game')||/\bno\b.*\byet\b/.test(out.join(' '));
 const kind=(l:string)=>!l.trim()?'blank':/^\s*-?\d+\s*$/.test(l)?'good':/=/.test(l)&&/^\s*-?\d+\s*$/.test(l.split('=').slice(1).join('='))?'good':'bad';
 return {say:file?`${lines.map(l=>`${JSON.stringify(l)} is ${kind(l)==='good'?'usable':kind(l)==='blank'?'blank':'damaged'}`).join('; ')}.${newGame?' A file was missing, so the program started fresh.':''}`:r?newGame?'The file was missing, so the program started fresh with its defaults.':`Printed: ${out.slice(0,3).join(' / ')}.`:'Each line of a file checked: usable, blank or damaged.',svg:<>
  <Ground tone="sand"/>
  {file?<><rect className="f-white s-ink" x="12" y="10" width="170" height={Math.max(40,lines.length*19+26)} rx="6"/><text className="mono f-ink" x="22" y="26" fontSize="10">{fit(file[0],22)}</text>
   {lines.map((l,i)=>{const k=kind(l);return <g key={i} className={'slide '+d(i)}><text className={'mono '+(k==='good'?'f-moss':k==='bad'?'f-clay':'f-ink scene-faint')} x="22" y={46+i*19} fontSize="12" fontWeight="700">{k==='good'?'✓':k==='bad'?'✗':'·'}</text><text className="mono f-ink" x="38" y={46+i*19} fontSize="10">{l.trim()?fit(l,18):'(blank)'}</text></g>;})}</>
   :r&&<g className="pop"><path className="f-white s-ink scene-dashed" d="M30 20h100l20 20v100H30z"/><text className="mono f-clay" x="90" y="90" fontSize="11" textAnchor="middle">missing</text></g>}
  {r&&(()=>{const good=lines.filter(l=>kind(l)==='good').length,bad=lines.filter(l=>kind(l)==='bad').length;return <g className={'pop '+d(lines.length+1)}>
   {file&&<Tag x={250} y={40} text={`${good} usable`} tone="moss"/>}{file&&bad>0&&<Tag x={250} y={76} text={`${bad} damaged`} tone="clay"/>}
   {newGame&&<Tag x={250} y={file?112:60} text="started fresh" tone="white"/>}</g>;})()}
  {!r&&<Note text={IDLE}/>}
 </>};
}};
Object.assign(UNIT_7_TO_11,{'py.text-files':textFiles,'py.json':jsonScene,'py.csv':csvScene,'py.missing-data':missingData});

// ---------- Unit 10 ----------
const stringMethods:SceneDef={title:'The word workshop',draw:r=>{
 const raw=r?.inputs.length?r.inputs.slice(0,2):ofKind(r?.vars,['str']).slice(0,2).map(([,v])=>show(v)),out=outLines(r).slice(0,4);
 return {say:r?`${raw.length?`Went in: ${raw.map(x=>JSON.stringify(x)).join(' and ')}. `:''}Came out: ${out.map(x=>JSON.stringify(x)).join(', ')||'nothing'}.`:'Raw text goes in on the left; tidied text comes out on the right.',svg:<>
  <Ground tone="sand"/>
  {raw.map((t,i)=><g key={i} className={'slide '+d(i)}><rect className="f-white s-ink-s" x="12" y={24+i*40} width="120" height="26" rx="5"/><text className="mono f-clay scene-pre" x="18" y={41+i*40} fontSize="10">{fit(JSON.stringify(t),17)}</text></g>)}
  <path className="f-slate s-ink" d="M140 30h40v100h-40z"/>{['strip','lower','split','join'].map((m,i)=><text key={m} className="mono f-white" x="160" y={50+i*22} fontSize="8" textAnchor="middle">{m}()</text>)}
  <path className="s-ink" d="M132 80h8M180 80h8"/>
  {out.map((t,i)=><g key={i} className={'pop '+d(2+i)}><rect className="f-cream s-ink-s" x="190" y={18+i*34} width="120" height="26" rx="5"/><text className="mono f-ink scene-pre" x="196" y={35+i*34} fontSize="10">{fit(t,17)}</text></g>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const PAT=/re\.(?:search|fullmatch|match|findall|sub)\(\s*r?["']([^"']+)["']/;
const regexBasics:SceneDef={title:'The highlighter',draw:r=>{
 const pattern=PAT.exec(r?.code??'')?.[1],texts=ofKind(r?.vars,['str']).map(([,v])=>show(v)),lines=(r?.inputs.length?r.inputs.slice(r.inputs[0]&&isNum(r.inputs[0])?1:0):texts.length?texts:outLines(r)).slice(0,6);
 let re:RegExp|null=null;try{re=pattern?new RegExp(pattern.replace(/\\d/g,'[0-9]'),'g'):null;}catch{re=null;}
 const marks=(t:string)=>{if(!re)return [{t,hit:false}];const parts:{t:string;hit:boolean}[]=[];let last=0;for(const m of t.matchAll(re)){if(!m[0])break;parts.push({t:t.slice(last,m.index),hit:false},{t:m[0],hit:true});last=(m.index??0)+m[0].length;}parts.push({t:t.slice(last),hit:false});return parts;};
 return {say:r?`${pattern?`The pattern ${pattern} is highlighted wherever it matches. `:''}${lines.map(l=>JSON.stringify(l)).join(', ')||'No text.'}`:'Lines of text, with every match of the pattern highlighted.',svg:<>
  <Ground/>
  {pattern&&<Tag x={160} y={20} text={fit(pattern,34)} tone="moss" className="drop"/>}
  {lines.slice(0,4).map((l,i)=><text key={i} className={'mono f-ink type '+d(i+1)} x="18" y={62+i*26} fontSize="14" xmlSpace="preserve">{marks(fit(l,32)).map((p,j)=>p.hit?<tspan key={j} className="f-clay scene-hit" fontWeight="700">{p.t}</tspan>:<tspan key={j}>{p.t}</tspan>)}</text>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const regexGroups:SceneDef={title:'Sorting into bins',draw:r=>{
 const out=outLines(r),pairs=out.map(l=>/^(\w+) at (\d\d:\d\d)$/.exec(l)??/^(\w+)\s+(-?\d+)$/.exec(l)).filter(Boolean).slice(0,6),rest=out.filter(l=>!pairs.some(p=>p![0]===l)).slice(0,4);
 return {say:r?`${pairs.length?`Caught: ${pairs.map(p=>`${p![1]} with ${p![2]}`).join(', ')}. `:''}${rest.length?`Also printed: ${rest.join(' / ')}.`:''}`:'Two bins, one for each group the pattern catches.',svg:<>
  <Ground tone="slate"/>
  <path className="f-cream s-ink" d="M14 30h130v86H14z"/><path className="f-amber-l s-ink" d="M176 30h130v86H176z"/>
  <text className="mono f-ink" x="79" y="24" fontSize="9" textAnchor="middle">group: name</text><text className="mono f-ink" x="241" y="24" fontSize="9" textAnchor="middle">group: number or time</text>
  {pairs.map((p,i)=><g key={i} className={'drop '+d(i)}><text className="mono f-ink" x="24" y={52+i*16} fontSize="12">{fit(p![1],14)}</text><text className="mono f-ink" x="186" y={52+i*16} fontSize="12">{fit(p![2],14)}</text></g>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const validateFormats:SceneDef={title:'The form checker',draw:r=>{
 const out=outLines(r),rows=out.map(l=>/^(.*)\s(True|False)$/.exec(l)).filter(Boolean).slice(0,6) as RegExpExecArray[],fns=functionsIn(r?.code).map(f=>f.name);
 return {say:r?rows.length?rows.map(m=>`${m[1]}: ${m[2]==='True'?'accepted':'refused'}`).join('; ')+'.':r.returned!==undefined?`The checked call returned ${r.returned}.`:`Functions: ${fns.join(', ')||'none yet'}.`:'A form whose fields are stamped accepted or refused.',svg:<>
  <Ground tone="sand"/>
  <rect className="f-white s-ink" x="30" y="10" width="260" height={Math.min(150,Math.max(44,rows.length*22+24))} rx="8"/>
  {rows.map((m,i)=><g key={i} className={'slide '+d(i)}><rect className="f-cream s-ink-s" x="44" y={22+i*22} width="150" height="18" rx="3"/><text className="mono f-ink" x="50" y={35+i*22} fontSize="10">{fit(m[1],22)}</text>
   <g className={'pop '+d(i+2)}><rect className={(m[2]==='True'?'f-moss':'f-clay')+' s-ink-s'} x="204" y={22+i*22} width="72" height="18" rx="9"/><text className="mono f-white" x="240" y={35+i*22} fontSize="9" textAnchor="middle">{m[2]==='True'?'accepted':'refused'}</text></g></g>)}
  {!rows.length&&r&&<>{fns.map((f,i)=><text key={f} className="mono f-plum" x="46" y={36+i*20} fontSize="11">def {f}()</text>)}{r.returned!==undefined&&<Tag x={160} y={130} text={`returned ${fit(r.returned,10)}`} tone={r.returned==='True'?'moss':'clay'} className="pop"/>}</>}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

// ---------- Unit 11 ----------
function objectsOf(r:SceneRun|null){
 const out:{name:string;cls:string;fields:[string,string][]}[]=[];
 for(const [k,v] of ofKind(r?.vars,['object','list'])){
  if(v.t==='object')out.push({name:k,cls:v.cls,fields:Object.entries(v.fields).map(([f,x])=>[f,show(x,true)])});
  else if(v.t==='list')v.items.forEach((x,i)=>{if(x.t==='object')out.push({name:`${k}[${i}]`,cls:x.cls,fields:Object.entries(x.fields).map(([f,y])=>[f,show(y,true)])});});
 }
 return out;
}
function ObjectCard({x,y,o,className}:{x:number;y:number;o:{name:string;cls:string;fields:[string,string][]};className?:string}){
 return <g className={className}><rect className="f-white s-ink" x={x} y={y} width="96" height={26+Math.min(4,o.fields.length)*14} rx="6"/><rect className="f-plum" x={x} y={y} width="96" height="18" rx="6"/>
  <text className="mono f-white" x={x+6} y={y+13} fontSize="9">{fit(`${o.name}: ${o.cls}`,15)}</text>
  {o.fields.slice(0,4).map(([f,v],i)=><text key={f} className="mono f-ink" x={x+6} y={y+32+i*14} fontSize="8">{fit(f,7)} <tspan className="f-clay">{fit(v,8)}</tspan></text>)}</g>;
}
const classesScene:SceneDef={title:'The hero cards',draw:r=>{
 const objs=objectsOf(r).slice(0,6),classes=ofKind(r?.vars,['class']).map(([k])=>k),out=outLines(r).slice(0,4);
 return {say:objs.length?`${plural(objs.length,'object')} made: ${objs.map(o=>`${o.name} (${o.fields.map(([f,v])=>`${f} ${v}`).join(', ')})`).join('; ')}.`:r?`${classes.length?`Class ${classes.join(', ')} defined. `:''}Printed: ${out.join(' / ')||'nothing'}.`:'A card for each object your program makes, with its attributes.',svg:<>
  <Ground/>
  {objs.length<=3?<g transform={`translate(${160-objs.length*102*0.7} 14) scale(1.4)`}>{objs.map((o,i)=><ObjectCard key={o.name} x={i*102} y={0} o={o} className={'pop '+d(i*2)}/>)}</g>
   :objs.map((o,i)=><ObjectCard key={o.name} x={10+(i%3)*102} y={10+Math.floor(i/3)*84} o={o} className={'pop '+d(i*2)}/>)}
  {!objs.length&&r&&out.map((l,i)=><text key={i} className={'mono f-ink type '+d(i)} x="18" y={34+i*20} fontSize="10">{fit(l,44)}</text>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const methodsScene:SceneDef={title:'Health and potions',draw:r=>{
 const out=outLines(r),states=out.map(l=>/(\d+)\/(\d+)(?:.*?(\d+))?/.exec(l)).filter(Boolean).slice(0,8) as RegExpExecArray[],objs=objectsOf(r).slice(0,3);
 return {say:states.length?`Health after each command: ${states.map(m=>m[1]).join(', ')}.`:objs.length?`${objs.map(o=>`${o.name}: ${o.fields.map(([f,v])=>`${f} ${v}`).join(', ')}`).join('; ')}.`:r?`Printed: ${out.slice(0,3).join(' / ')||'nothing'}.`:'A health bar that changes with every method call.',svg:<>
  <Ground tone="slate"/>
  {states.map((m,i)=>{const h=Number(m[1]),max=Number(m[2])||10,p=m[3];return <g key={i} className={'grow '+d(i)}>
   <rect className="f-white s-ink-s" x={18+i*36} y="40" width="24" height="100" rx="4"/><rect className={h>3?'f-moss':'f-clay'} x={20+i*36} y={138-h/max*96} width="20" height={h/max*96} rx="3"/>
   <text className="mono f-ink" x={30+i*36} y="156" fontSize="9" textAnchor="middle">{h}</text>{p!==undefined&&<text className="mono f-plum" x={30+i*36} y="32" fontSize="9" textAnchor="middle">{'●'.repeat(Number(p))||'○'}</text>}
  </g>;})}
  {!states.length&&<g transform={`translate(${160-objs.length*102*0.7} 20) scale(1.4)`}>{objs.map((o,i)=><ObjectCard key={o.name} x={i*102} y={0} o={o} className={'pop '+d(i)}/>)}</g>}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const compositionScene:SceneDef={title:'The hero and the pack',draw:r=>{
 const out=outLines(r),tried=out.map(l=>/^(.*) (added|too heavy|True|False)$/.exec(l)).filter(Boolean).slice(0,6) as RegExpExecArray[],carries=out.find(l=>/ carries /.test(l)),objs=objectsOf(r);
 const ok=(m:RegExpExecArray)=>m[2]==='added'||m[2]==='True',packItems=tried.filter(ok).map(m=>m[1]),fromVars=objs.find(o=>o.fields.some(([f])=>f==='pack'));
 return {say:tried.length?`${tried.map(m=>`${m[1]} ${ok(m)?'fits':'does not fit'}`).join(', ')}.${carries?` ${carries}.`:''}`:fromVars?`${fromVars.name} has a pack.`:r?`Printed: ${out.slice(0,3).join(' / ')||'nothing'}.`:'A hero, a pack inside the hero, and items inside the pack.',svg:<>
  <Ground tone="sand"/>
  <Hero x={50} y={150}/>{carries&&<Tag x={50} y={70} text={fit(carries.split(' carries')[0],10)} tone="clay"/>}
  <path className="f-clay s-ink" d="M100 70q0-20 24-20h80q24 0 24 20v84H100z"/><text className="mono f-white" x="164" y="66" fontSize="9" textAnchor="middle">pack{carries?` · ${carries.split(' carries ')[1]}`:''}</text>
  {packItems.map((n,i)=><g key={i} className={'drop '+d(i)}><Item x={124+(i%3)*36} y={104+Math.floor(i/3)*34} name={n} size={.9}/><text className="mono f-white" x={124+(i%3)*36} y={116+Math.floor(i/3)*34} fontSize="8.5" textAnchor="middle">{fit(n,6)}</text></g>)}
  {tried.filter(m=>!ok(m)).map((m,i)=><g key={i} className={'slide '+d(tried.length+i)}><Item x={268} y={60+i*36} name={m[1]}/><text className="mono f-clay" x="268" y={72+i*36} fontSize="8" textAnchor="middle">{fit(m[1],8)}: too heavy</text></g>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};
Object.assign(UNIT_7_TO_11,{'py.string-methods':stringMethods,'py.regex-basics':regexBasics,'py.regex-groups':regexGroups,'py.validate-formats':validateFormats,'py.classes':classesScene,'py.methods':methodsScene,'py.composition':compositionScene});

// ---------- Choosing a shape, and the final project's brief ----------
const entriesOf=(n:PyNode|undefined):[string,PyNode][]=>n&&n.t==='dict'?n.entries.map(([k,v])=>[show(k),v] as [string,PyNode]):[];
const whenNotOop:SceneDef={title:'Three shapes',draw:r=>{
 const obj=objectsOf(r)[0],dict=ofKind(r?.vars,['dict'])[0],fn=ofKind(r?.vars,['function'])[0],last=outLines(r).at(-1);
 const d1=dict?entriesOf(dict[1]):[],f=fn?.[1].t==='function'?fn[1]:null;
 return {say:r?[obj?`${obj.name} is an object of class ${obj.cls}, holding ${obj.fields.map(([k,v])=>`${k} ${v}`).join(', ')}`:'',dict?`${dict[0]} is a dictionary holding ${d1.map(([k,v])=>`${k} ${show(v,true)}`).join(', ')}`:'',f?`${f.name}() is a plain function of ${f.params.join(' and ')||'nothing'}${last&&isNum(last)?`, and it gave ${last}`:''}`:''].filter(Boolean).join('; ')+'.':'The same facts in three shapes: a class, a dictionary and a function.',svg:<>
  <Ground tone="sand"/>
  {['class','dictionary','function'].map((t,i)=><text key={t} className="mono f-ink" x={58+i*102} y="22" fontSize="11" textAnchor="middle">{t}</text>)}
  <g className="pop">{obj?<ObjectCard x={10} y={32} o={obj}/>:<rect className="f-white s-ink-s scene-dashed" x="10" y="32" width="96" height="60" rx="6"/>}</g>
  <g className={'pop '+d(2)}><rect className="f-cream s-ink" x="112" y="32" width="96" height={Math.max(40,d1.length*16+20)} rx="6"/>
   {d1.slice(0,5).map(([k,v],i)=><text key={k} className="mono f-ink" x="120" y={50+i*16} fontSize="9">{fit(k,7)}: <tspan className="f-clay">{fit(show(v,true),7)}</tspan></text>)}</g>
  <g className={'pop '+d(4)}><rect className="f-white s-ink" x="214" y="32" width="96" height="40" rx="6"/>
   {f&&<><text className="mono f-plum" x="222" y="50" fontSize="10">def {fit(f.name,7)}()</text><text className="mono f-ink" x="222" y="64" fontSize="9">{fit(f.params.join(', '),14)}</text></>}
   {f&&last&&isNum(last)&&<Tag x={262} y={96} text={`gave ${fit(last,6)}`} tone="moss"/>}</g>
  {[['data + actions,','many copies'],['just data,','no actions'],['just an action,','in and out']].map(([a,b],i)=><g key={i} className={'type '+d(6+i)}><text className="mono f-moss" x={58+i*102} y="128" fontSize="10" textAnchor="middle">{a}</text><text className="mono f-moss" x={58+i*102} y="142" fontSize="10" textAnchor="middle">{b}</text></g>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const finalBrief:SceneDef={title:'The brief board',draw:r=>{
 const brief=ofKind(r?.vars,['dict'])[0],e=Object.fromEntries(entriesOf(brief?.[1])),items=(k:string)=>listItems(e[k]).map(x=>show(x));
 const project=e.project?show(e.project):'',who=e.for?show(e.for):'',must=items('must'),later=items('not yet'),steps=items('milestones');
 return {say:brief?`${project||'A project'}${who?` for ${who}`:''}. Must: ${must.join(', ')||'nothing yet'}. Not yet: ${later.join(', ')||'nothing'}.${steps.length?` Milestones: ${steps.join(', ')}.`:''}`:r?'No brief stored yet.':'A board for the brief: what it must do, and what waits.',svg:<>
  <Ground tone="sand"/>
  <rect className="f-cream s-ink" x="12" y="10" width="296" height="146" rx="8"/>
  {project&&<Tag x={160} y={28} text={fit(project,20)} tone="clay" className="drop"/>}
  {who&&<text className={'mono f-ink type '+d(1)} x="160" y="56" fontSize="10" textAnchor="middle">for {fit(who,36)}</text>}
  <text className="mono f-moss" x="24" y="76" fontSize="10">must</text>
  {must.slice(0,4).map((m,i)=><text key={i} className={'mono f-ink slide '+d(2+i)} x="22" y={94+i*16} fontSize="9">✓ {fit(m,30)}</text>)}
  <text className="mono f-clay" x="214" y="76" fontSize="10">{steps.length?'milestones':'not yet'}</text>
  {(steps.length?steps:later).slice(0,4).map((m,i)=><text key={i} className={'mono f-ink slide '+d(4+i)} x="214" y={94+i*16} fontSize="9">{steps.length?`${i+1}.`:'·'} {fit(m,14)}</text>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};
Object.assign(UNIT_7_TO_11,{'py.when-not-oop':whenNotOop,'py.final-brief':finalBrief});

// ---------- The lessons added for the final projects: py.game-loop (unit 6), py.save-between-runs (unit 9),
// py.multiline-strings and py.escaping (unit 10), py.final-milestones and py.final-review (unit 12) ----------
const gameLoop:SceneDef={title:'The score track',draw:r=>{
 const moves=(r?.inputs??[]).slice(0,6),lines=outLines(r);
 const scores=lines.filter(l=>/^Score:/.test(l)).map(l=>l.replace(/^Score:\s*/,'')),win=lines.find(l=>/win/i.test(l)),over=lines.includes('Game over');
 let s=0;const steps=moves.map(m=>m==='rest'?{m,kind:'rest' as const}:m==='stop'?{m,kind:'stop' as const}:{m,kind:'move' as const,score:scores[s++]});
 return {say:r?`Moves: ${moves.join(', ')||'none'}. ${scores.length?`Score went ${scores.join(', then ')}. `:''}${win?win+' ':''}${over?'Game over.':''}`.trim():'A track of turns: each move scores, rest skips a turn, and the game ends on a win or a stop.',svg:<>
  <Ground/>
  <path className="s-ink-s scene-dashed" d="M20 120H300"/>
  {steps.map((st,i)=><g key={i} className={'drop '+d(i*2)}>
   <rect className={(st.kind==='rest'?'f-white':st.kind==='stop'?'f-slate':'f-amber-l')+' s-ink'} x={18+i*48} y="98" width="40" height="40" rx="8"/>
   <text className="mono f-ink" x={38+i*48} y="122" fontSize="12" textAnchor="middle">{fit(st.m,5)}</text>
   {st.kind==='move'&&st.score&&<text className={'mono f-moss type '+d(i*2+1)} x={38+i*48} y="88" fontSize="11" textAnchor="middle">{fit(st.score,5)}</text>}
  </g>)}
  {win&&<g className={'pop '+d(moves.length*2)}><path className="s-ink" d="M286 96V40"/><path className="f-clay s-ink" d="M286 40l26 10-26 10z"/></g>}
  {over&&<Tag x={160} y={30} text="Game over" tone="clay" className={'drop '+d(moves.length*2+1)}/>}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const saveRuns:SceneDef={title:'The save chest',draw:r=>{
 const lines=outLines(r),best=lines.map(l=>/Best so far:\s*(.+)$/.exec(l)?.[1]).find(Boolean),fresh=lines.some(l=>/New best/i.test(l)),score=r?.inputs?.[0];
 return {say:r?`Score ${score??'?'}.${fresh?' A new best!':''} Saved to the file: best ${best??'?'}.`:'A chest that keeps the best score between runs.',svg:<>
  <Ground tone="sand"/>
  <g className="pop"><rect className="f-clay s-ink" x="168" y="80" width="120" height="62" rx="8"/><path className="f-clay s-ink" d="M168 80q60-40 120 0z"/><rect className="f-amber s-ink-s" x="220" y="92" width="16" height="14" rx="3"/></g>
  {score!==undefined&&<Tag x={70} y={60} text={`score ${fit(score,6)}`} tone="cream" className={'slide '+d(1)}/>}
  {best&&<g className={'drop '+d(3)}><rect className="f-white s-ink" x="184" y="30" width="88" height="34" rx="5"/><text className="mono f-ink" x="228" y="45" fontSize="9" textAnchor="middle">best.json</text><text className="mono f-moss" x="228" y="58" fontSize="12" textAnchor="middle">{fit(best,8)}</text></g>}
  {fresh&&<g className={'pop '+d(5)}><circle className="f-amber s-ink" cx="70" cy="118" r="18"/><text className="mono f-ink" x="70" y="122" fontSize="11" textAnchor="middle">best!</text></g>}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const multiline:SceneDef={title:'The template press',draw:r=>{
 const lines=outLines(r).slice(0,5),replies=(r?.inputs??[]).slice(0,3);
 return {say:r?`${replies.length?`Filled with ${replies.join(', ')}: `:''}${lines.join(' / ')}`:'A template with gaps in braces, waiting to be filled.',svg:<>
  <Ground tone="sand"/>
  <rect className="f-white s-ink scene-dashed" x="12" y="16" width="120" height="120" rx="6"/>
  {['{name}','{count}','{place}'].map((g,i)=><text key={g} className="mono f-plum" x="24" y={44+i*30} fontSize="11">{g}</text>)}
  {replies.map((x,i)=><g key={i} className={'slide '+d(i*2)}><path className="s-ink-s" d={`M96 ${40+i*30}h46`}/><Tag x={150} y={40+i*30} text={fit(x,10)} tone="cream"/></g>)}
  <g className={'drop '+d(6)}><rect className="f-cream s-ink" x="188" y="16" width="120" height="120" rx="6"/>
   {lines.map((l,i)=><text key={i} className={'mono f-ink type '+d(7+i)} x="196" y={40+i*22} fontSize="9">{fit(l,19)}</text>)}</g>
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const escaping:SceneDef={title:'The safe page',draw:r=>{
 const reply=r?.inputs?.[0]??'',line=outLines(r)[0]??'',shown=line.replace(/^<h1>|<\/h1>$/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
 return {say:r?`Typed: ${reply}. Sent to the page: ${line}. The browser shows it as text: ${shown}.`:'A browser window that shows visitors’ words as words, never as code.',svg:<>
  <Ground tone="slate"/>
  {reply&&<Tag x={160} y={26} text={fit(reply,30)} tone="cream" className="slide"/>}
  {line&&<text className={'mono f-clay type '+d(2)} x="160" y="58" fontSize="9" textAnchor="middle">{fit(line,44)}</text>}
  <g className={'drop '+d(4)}><rect className="f-white s-ink" x="40" y="72" width="240" height="72" rx="6"/><rect className="f-cream s-ink-s" x="40" y="72" width="240" height="14" rx="6"/>
   {[52,62,72].map(x=><circle key={x} className="f-clay" cx={x} cy="79" r="2.5"/>)}
   {shown&&<text className="mono f-ink" x="160" y="118" fontSize="13" textAnchor="middle">{fit(shown,26)}</text>}</g>
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const milestones:SceneDef={title:'The milestone board',draw:r=>{
 const rows=outLines(r).map(l=>/^\[(x| )\]\s*(.*)$/.exec(l)).filter(Boolean).map(m=>({done:m![1]==='x',name:m![2]})).slice(0,5),tally=outLines(r).find(l=>/ of .* done$/.test(l));
 return {say:r?`${rows.map(x=>`${x.name}: ${x.done?'done':'not yet'}`).join('; ')}.${tally?` ${tally}.`:''}`:'A checklist of milestones, each something you can run and show.',svg:<>
  <Ground tone="sand"/>
  <rect className="f-cream s-ink" x="12" y="12" width="296" height="130" rx="8"/>
  {rows.map((x,i)=><g key={i} className={'slide '+d(i*2)}><rect className={(x.done?'f-moss':'f-white')+' s-ink-s'} x="26" y={24+i*22} width="14" height="14" rx="3"/>{x.done&&<path className="s-cream-w" d={`M29 ${31+i*22}l3 4 6-8`}/>}
   <text className={'mono '+(x.done?'f-ink':'f-clay')} x="48" y={35+i*22} fontSize="10">{fit(x.name,36)}</text></g>)}
  {tally&&<Tag x={160} y={160} text={fit(tally,24)} tone="moss" className={'drop '+d(rows.length*2)}/>}
  {!r&&<Note text={IDLE}/>}
 </>};
}};

const review:SceneDef={title:'The test bench',draw:r=>{
 const asserts=(r?.code??'').split('\n').filter(l=>/^\s*assert\b/.test(l)).slice(0,5),passed=!!r&&!r.error,last=outLines(r).at(-1);
 return {say:r?(passed?`${plural(asserts.length,'test')} ran, and all passed${last?`: ${last}`:''}.`:`A test stopped the run: ${r.error}${r.errorLine?` on line ${r.errorLine}`:''}.`):'A bench of tests, each one an assert, run before every demo.',svg:<>
  <Ground/>
  <rect className="f-white s-ink" x="12" y="14" width="296" height="122" rx="8"/>
  {asserts.map((a,i)=><g key={i} className={'slide '+d(i*2)}>
   <circle className={(passed?'f-moss':'f-white')+' s-ink-s'} cx="28" cy={32+i*22} r="7"/>{passed&&<path className="s-cream-w" d={`M24 ${32+i*22}l3 3 5-6`}/>}
   <text className="mono f-ink" x="42" y={36+i*22} fontSize="9">{fit(a.trim(),44)}</text></g>)}
  {r&&<Tag x={160} y={158} text={passed?fit(last??'all passed',22):'a test failed'} tone={passed?'moss':'clay'} className={'drop '+d(asserts.length*2)}/>}
  {!r&&<Note text={IDLE}/>}
 </>};
}};
Object.assign(UNIT_7_TO_11,{'py.game-loop':gameLoop,'py.save-between-runs':saveRuns,'py.multiline-strings':multiline,'py.escaping':escaping,'py.final-milestones':milestones,'py.final-review':review});

const htmlText:SceneDef={title:'The guide pages',draw:r=>{
 const lines=outLines(r),title=lines.map(l=>/^<h1>(.*)<\/h1>$/.exec(l)?.[1]).find(Boolean),links=lines.map(l=>/<a href="([^"]*)">([^<]*)<\/a>/.exec(l)).filter(Boolean).slice(0,4).map(m=>({href:m![1],text:m![2]})),para=lines.map(l=>/^<p>(.*)<\/p>$/.exec(l)?.[1]).find(Boolean);
 return {say:r?`${title?`A page headed ${title}`:'A page'}${para?`, saying: ${para}`:''}${links.length?`, linking to ${links.map(x=>`${x.text} (${x.href})`).join(', ')}`:''}.`:'Pages built as text: a heading, a paragraph, and links between pages.',svg:<>
  <Ground tone="slate"/>
  <g className="drop"><rect className="f-white s-ink" x="12" y="14" width="140" height="124" rx="6"/><rect className="f-cream s-ink-s" x="12" y="14" width="140" height="14" rx="6"/>
   {title&&<text className="mono f-ink" x="82" y="48" fontSize="13" textAnchor="middle">{fit(title,16)}</text>}
   {para&&<text className={'mono f-ink type '+d(1)} x="20" y="70" fontSize="8">{fit(para,26)}</text>}
   {links.map((x,i)=><text key={i} className={'mono f-plum type '+d(2+i)} x="22" y={70+i*16} fontSize="10">• {fit(x.text,16)}</text>)}</g>
  {links.map((x,i)=><g key={i} className={'slide '+d(4+i*2)}><path className="s-ink-s scene-dashed" d={`M150 ${66+i*16}L200 ${30+i*30}`}/><rect className="f-cream s-ink-s" x="200" y={18+i*30} width="108" height="24" rx="4"/><text className="mono f-ink" x="208" y={34+i*30} fontSize="9">{fit(x.href,15)}</text></g>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};
Object.assign(UNIT_7_TO_11,{'py.html-as-text':htmlText});

const commandLoop:SceneDef={title:'The order desk',draw:r=>{
 const cmds=(r?.inputs??[]).slice(0,5),lines=outLines(r).slice(0,5);
 return {say:r?`${cmds.map((c,i)=>`${c}: ${lines[i]??'…'}`).join('; ')}.`:'A desk that reads each command: the first word says what to do, the rest says what to do it to.',svg:<>
  <Ground tone="sand"/>
  {cmds.map((c,i)=>{const [w,...rest]=c.split(' ');return <g key={i} className={'slide '+d(i*2)}>
   <rect className="f-white s-ink-s" x="12" y={12+i*28} width="130" height="22" rx="5"/>
   <text className="mono f-plum" x="20" y={27+i*28} fontSize="10">{fit(w,8)}</text><text className="mono f-ink" x={24+Math.min(w.length,8)*6.2} y={27+i*28} fontSize="10">{fit(rest.join(' '),12)}</text>
   <path className="s-ink-s" d={`M146 ${23+i*28}h20`}/>
   {lines[i]!==undefined&&<text className={'mono f-moss type '+d(i*2+1)} x="172" y={27+i*28} fontSize="10">{fit(lines[i],20)}</text>}
  </g>;})}
  {!r&&<Note text={IDLE}/>}
 </>};
}};
Object.assign(UNIT_7_TO_11,{'py.command-loop':commandLoop});

const appStructure:SceneDef={title:'Two workrooms',draw:r=>{
 const replies=(r?.inputs??[]).slice(1,6),lines=outLines(r).slice(0,4);
 return {say:r?`main.py asked for ${plural(replies.length,'score')}${replies.length?` (${replies.join(', ')})`:''}; scores.py worked out the answers; main.py printed: ${lines.join(', ')}.`:'Two rooms: one talks to the player, the other only works things out.',svg:<>
  <Ground tone="sand"/>
  <rect className="f-white s-ink" x="12" y="20" width="132" height="116" rx="8"/><text className="mono f-plum" x="78" y="38" fontSize="11" textAnchor="middle">main.py</text>
  <rect className="f-cream s-ink" x="176" y="20" width="132" height="116" rx="8"/><text className="mono f-moss" x="242" y="38" fontSize="11" textAnchor="middle">scores.py</text>
  {replies.map((x,i)=><g key={i} className={'slide '+d(i)}><Tag x={210+(i%3)*30} y={62+Math.floor(i/3)*28} text={fit(x,4)} tone="white"/></g>)}
  {r&&<path className={'s-ink-s scene-dashed drop '+d(replies.length)} d="M176 110H144"/>}
  {lines.map((l,i)=><text key={i} className={'mono f-ink type '+d(replies.length+1+i)} x="22" y={66+i*18} fontSize="10">{fit(l,18)}</text>)}
  {!r&&<Note text={IDLE}/>}
 </>};
}};
Object.assign(UNIT_7_TO_11,{'py.app-structure':appStructure});
