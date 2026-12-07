import {useEffect,useMemo,useRef,useState} from 'react';
import {api,ApiError} from './api';
import {summaryOf,addAnalysis,analysisDefs,applySimCommand,checkSpec,visibleFields,commandOf,compileSetup,defOf,emptySetup,missingFields,parseSetup,writeSetup,type AnalysisType,type FieldDef,type SimulatorAnalysis,type SimulatorSetup} from './cells';
import {parseSch,parseAttrs,type SchDocument} from './coreAdapter';
import {instances,nameOf} from './model';
import {fmt} from './waves';
import {quiet} from './look';
const Chevron=()=><svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M3.5 2 6.5 5 3.5 8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>;

interface Loaded {setup:SimulatorSetup;saved:string;mtime:number|null;revision?:string}
export type SimInbox={kind:'probe';name:string;signal:string}|{kind:'cmd';text:string};
export interface SimulatorRun {running:boolean;measures:Record<string,number>;failed?:string;done:boolean}
// Probed signal as a scalar output for the given analysis.
const probeExpression=(signal:string,a:AnalysisType)=>a==='op'?signal:a==='ac'||a==='sp'?'vecmax(db('+signal+'))':'vecmax('+signal+')';
// Nets and sources of a testbench, offered in analysis forms.
export function hintsOf(doc:SchDocument){
  const nets=new Set<string>(),sources:string[]=[];
  for(const r of instances(doc)){const a=parseAttrs(r.props);
    if(/(^|\/)(vsource|isource|sqwsource|vsource_arith|bsource|ammeter)\.sym$/.test(r.symbol))sources.push(nameOf(r));
    if(a.lab&&!/\[/.test(a.lab))nets.add(a.lab);}
  nets.add('0');return {nets:[...nets].sort((a,b)=>a==='0'?1:b==='0'?-1:a.localeCompare(b)),sources};
}

// ADE-style simulation environment. The setup lives in its own <cell>.simulator file;
// running it netlists the chosen testbench and adds the analyses at simulation time only.
export function Simulator({path,cell,testbenches,run,result,openView,report,connected,onTestbench,inbox,consumed,loadDoc,onSetup}:{
  path:string;cell:string;testbenches:string[];connected:boolean;
  run(setup:SimulatorSetup):Promise<void>;result?:SimulatorRun;
  openView(path:string):void;report(s:string):void;onTestbench(tb:string):void;
  inbox:SimInbox[];consumed():void;loadDoc(path:string):Promise<SchDocument>;onSetup?(setup:SimulatorSetup,hints:{nets:string[];sources:string[]}):void;
}){
  const [state,setState]=useState<Loaded|null>(null),[error,setError]=useState('');
  const [showDeck,setShowDeck]=useState(false),[picker,setPicker]=useState(false),[query,setQuery]=useState(''),[hints,setHints]=useState<{nets:string[];sources:string[]}>({nets:[],sources:[]});
  const searchRef=useRef<HTMLInputElement>(null);
  // In the quiet look analyses fold to one row; the one just added opens.
  const [openIds,setOpenIds]=useState<Set<string>>(new Set());
  const isOpen=(id:string)=>!quiet||openIds.has(id);
  const toggle=(id:string)=>setOpenIds(o=>{const n=new Set(o);if(n.has(id))n.delete(id);else n.add(id);return n;});
  useEffect(()=>{let live=true;setState(null);setError('');
    api<{text:string;mtime:number;revision:string}>('file?path='+encodeURIComponent(path)).then(f=>{if(live)setState({setup:parseSetup(f.text),saved:f.text,mtime:f.mtime,revision:f.revision});})
      .catch(e=>{if(!live)return;if(e instanceof ApiError&&e.status===404){const setup=emptySetup(testbenches[0]??'');setState({setup,saved:'',mtime:null});}else setError(String(e));});
    return()=>{live=false;};},[path]);
  const setup=state?.setup;
  useEffect(()=>{if(!setup?.testbench)return;onTestbench(setup.testbench);let live=true;
    loadDoc(setup.testbench).then(d=>{if(live)setHints(hintsOf(d));}).catch(()=>{if(live)setHints({nets:[],sources:[]});});return()=>{live=false;};},[setup?.testbench]);
  const pendingRun=useRef(false);
  useEffect(()=>{if(!state||!inbox.length)return;
    // Probes from the schematic and `!sim` commands from the assistant, in arrival order.
    let next=state.setup;
    for(const item of inbox){
      if(item.kind==='probe'){const a=next.analyses.find(x=>x.enabled)?.type??'ac';if(next.outputs.some(o=>o.name===item.name))continue;
        next={...next,outputs:[...next.outputs,{name:item.name,analysis:a,kind:'expression',expression:probeExpression(item.signal,a),spec:''}]};continue;}
      try{const r=applySimCommand(next,item.text,hints);next=r.setup;if(r.run)pendingRun.current=true;}catch(e){report(item.text+': '+(e instanceof Error?e.message:String(e)));}
    }
    const changed=next;setState(s=>s&&{...s,setup:changed});
    consumed();},[inbox,state===null]);
  useEffect(()=>{if(state)onSetup?.(state.setup,hints);},[state?.setup,hints]);
  useEffect(()=>{if(pendingRun.current&&state){pendingRun.current=false;void simulate();}},[state?.setup]);
  useEffect(()=>{if(picker)searchRef.current?.focus();},[picker]);
  const found=useMemo(()=>{const q=query.trim().toLowerCase();return analysisDefs.filter(d=>!q||[d.type,d.label,d.description,d.keywords].join(' ').toLowerCase().includes(q));},[query]);
  if(error)return <div className="simulator"><p className="simerror" role="alert">{error}</p></div>;
  if(!state||!setup)return <div className="simulator"><p className="hint">Loading simulator…</p></div>;
  const dirty=writeSetup(setup)!==state.saved;
  const change=(fn:(s:SimulatorSetup)=>SimulatorSetup)=>setState(s=>s&&{...s,setup:fn(s.setup)});
  async function save(){if(!state)return;const text=writeSetup(state.setup);
    const r=await api<{mtime:number;revision:string}>('file','PUT',{path,text,baseMtime:state.mtime,baseRevision:state.revision});
    setState(s=>s&&{...s,saved:text,mtime:r.mtime,revision:r.revision});report('Saved '+path);}
  async function simulate(){try{if(!setup)return;if(!setup.testbench)throw Error('Choose a testbench.');
    const on=setup.analyses.filter(a=>a.enabled);if(!on.length)throw Error('Add and enable at least one analysis.');
    for(const a of on){const miss=missingFields(a);if(miss.length)throw Error(defOf(a.type)!.label+': fill '+miss.join(', ')+'.');}
    if(dirty)await save();await run(setup);}catch(e){report(e instanceof Error?e.message:String(e));}}
  const patch=(id:string,fn:(a:SimulatorAnalysis)=>SimulatorAnalysis)=>change(s=>({...s,analyses:s.analyses.map(a=>a.id===id?fn(a):a)}));
  function add(type:string){if(!state)return;const next=addAnalysis(state.setup,type,hints),id=next.analyses.at(-1)!.id;setState(s=>s&&{...s,setup:next});setOpenIds(o=>new Set([...o,id]));setPicker(false);setQuery('');}
  function field(a:SimulatorAnalysis,f:FieldDef){
    const value=a.fields[f.key]??'',set=(v:string)=>patch(a.id,x=>({...x,fields:{...x.fields,[f.key]:v}}));
    const label=a.type+' '+f.label;
    if(f.kind==='check')return <label className="afield check" key={f.key}><input type="checkbox" aria-label={label} checked={value==='true'} onChange={e=>set(String(e.target.checked))}/>{f.label}</label>;
    const input=f.kind==='select'?<select aria-label={label} value={value} onChange={e=>set(e.target.value)}>{f.options!.map(o=><option key={o}>{o}</option>)}</select>
      :f.kind==='node'?<><input className="mono" aria-label={label} list={'nets-'+a.id+f.key} value={value} placeholder={f.optional?'optional':'net'} onChange={e=>set(e.target.value)}/>
        <datalist id={'nets-'+a.id+f.key}>{hints.nets.map(o=><option key={o} value={o}/>)}</datalist></>
      :f.kind==='source'?<select aria-label={label} value={value} onChange={e=>set(e.target.value)}>{f.optional&&<option value="">—</option>}{!f.optional&&!value&&<option value="">Choose…</option>}
        {[...new Set([...hints.sources,...(value?[value]:[])])].map(o=><option key={o}>{o}</option>)}</select>
      :<input className="mono" aria-label={label} value={value} placeholder={f.optional?'optional':''} onChange={e=>set(e.target.value)}/>;
    return <label className={'afield'+(!f.optional&&!value?' need':'')} key={f.key}><span>{f.label}{f.unit&&<i> {f.unit}</i>}</span>{input}</label>;
  }
  const measures=result?.measures??{};
  const status=result?.running?'Running…':result?.failed?'Failed':result?.done?'Done':'Not run';
  const outputTypes=[...new Set(setup.analyses.map(a=>a.type))];
  return <div className="simulator" data-testid="simulator">
    <div className="mbar">
      <label className="mfield">Testbench<select aria-label="Testbench" value={setup.testbench} onChange={e=>change(s=>({...s,testbench:e.target.value}))}>
        <option value="">Choose…</option>{[...new Set([...testbenches,setup.testbench].filter(Boolean))].map(t=><option key={t} value={t}>{t}</option>)}</select></label>
      {setup.testbench&&<button className="btn link" onClick={()=>openView(setup.testbench)}>Open</button>}
      <label className="mfield">Temp<input aria-label="Temperature" value={setup.temperature} onChange={e=>change(s=>({...s,temperature:e.target.value}))} size={4}/>°C</label>
      <div className="spacer"/>
      <span className={'mstatus '+(result?.failed?'fail':result?.running?'run':result?.done?'ok':'')}>{status}</span>
      <button className="btn" onClick={()=>setShowDeck(v=>!v)} aria-pressed={showDeck}>Netlist cmds</button>
      <button className="btn" disabled={!dirty} onClick={()=>void save().catch(e=>report(String(e)))}>Save{dirty?' •':''}</button>
      <button className="btn primary" data-testid="simulator-run" disabled={!connected||result?.running} onClick={()=>void simulate()}>▶ Run</button>
    </div>
    <div className="mgrid">
      <section className="tbcard wide analyses"><div className="cardh">Analyses <span className="hint">{setup.analyses.filter(a=>a.enabled).length} enabled</span><div className="spacer"/><button className="btn" data-testid="add-analysis" onClick={()=>setPicker(v=>!v)} aria-expanded={picker}>＋ Add analysis</button></div>
        {picker&&<div className="apicker">
          <input ref={searchRef} className="search" aria-label="Search analyses" placeholder="Search: transient, noise, pole, s-parameter…" value={query} onChange={e=>setQuery(e.target.value)}
            onKeyDown={e=>{if(e.key==='Enter'&&found[0]){e.preventDefault();add(found[0].type);}if(e.key==='Escape'){setPicker(false);setQuery('');}}}/>
          <div className="alist">{found.map(d=><button key={d.type} onClick={()=>add(d.type)}><span className={'atag t-'+d.type}>{d.type}</span><b>{d.label}</b><span className="hint">{d.description}</span></button>)}
          {!found.length&&<p className="hint">No analysis matches “{query}”.</p>}</div></div>}
        {setup.analyses.map(a=>{const d=defOf(a.type)!;return <div className={'acard'+(a.enabled?'':' off')+(isOpen(a.id)?' open':'')} key={a.id}>
          <div className="acardh"><input type="checkbox" aria-label={'Enable '+d.label} checked={a.enabled} onChange={e=>patch(a.id,x=>({...x,enabled:e.target.checked}))}/>
            {quiet?<button className="toggle" aria-expanded={isOpen(a.id)} onClick={()=>toggle(a.id)}><Chevron/><span className={'atag t-'+a.type}>{a.type}</span><b>{d.label}</b><code className="acmd" title={commandOf(a)}>{summaryOf(a)}</code></button>
              :<><span className={'atag t-'+a.type}>{a.type}</span><b>{d.label}</b><code className="acmd" title={commandOf(a)}>{summaryOf(a)}</code></>}
            <button className="btn link" aria-label={'Remove '+d.label} onClick={()=>change(s=>({...s,analyses:s.analyses.filter(x=>x.id!==a.id)}))}>×</button></div>
          {d.fields.length>0&&isOpen(a.id)&&<div className="afields">{visibleFields(a).map(f=>field(a,f))}</div>}</div>;})}
        {!setup.analyses.length&&!picker&&<p className="hint">No analyses yet. Use <b>Add analysis</b> to choose one.</p>}
      </section>
      <section className="tbcard vars"><div className="cardh">Design variables <div className="spacer"/><button className="btn link" onClick={()=>change(s=>({...s,variables:[...s.variables,{name:'',value:''}]}))}>＋ Add</button></div>
        <table className="tt"><tbody>{setup.variables.map((v,i)=><tr key={i}>
          <td><input className="mono" aria-label="Variable name" placeholder="name" value={v.name} onChange={e=>change(s=>({...s,variables:s.variables.map((x,j)=>j===i?{...x,name:e.target.value}:x)}))}/></td>
          <td><input className="mono" aria-label="Variable value" placeholder="value" value={v.value} onChange={e=>change(s=>({...s,variables:s.variables.map((x,j)=>j===i?{...x,value:e.target.value}:x)}))}/></td>
          <td><button className="btn link" aria-label="Remove variable" onClick={()=>change(s=>({...s,variables:s.variables.filter((_,j)=>j!==i)}))}>×</button></td></tr>)}
          {!setup.variables.length&&<tr><td className="hint">No variables</td></tr>}</tbody></table>
      </section>
      <section className="tbcard models"><div className="cardh">Model definitions <span className="hint">.model / .include / .lib</span></div>
        <textarea className="mono mmodels" aria-label="Model definitions" rows={Math.min(8,Math.max(3,setup.models.split('\n').length))} value={setup.models} onChange={e=>change(s=>({...s,models:e.target.value}))}/>
      </section>
      <section className="tbcard wide outputs"><div className="cardh">Outputs <span className="hint">right-click a net or instance on the schematic to add one</span><div className="spacer"/><button className="btn link" onClick={()=>change(s=>({...s,outputs:[...s.outputs,{name:'',analysis:s.analyses.find(a=>a.enabled)?.type??'ac',kind:'expression',expression:'',spec:''}]}))}>＋ Add</button></div>
        <table className="tt"><thead><tr>{['Name','Analysis','Type','Expression','Spec','Value','',''].map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>
        {setup.outputs.map((o,i)=>{const set=(p:Partial<typeof o>)=>change(s=>({...s,outputs:s.outputs.map((x,j)=>j===i?{...x,...p}:x)}));
          const value=result?.done&&!result.failed?measures[o.name]??measures[o.name.toLowerCase()]:undefined,verdict=checkSpec(o.spec,value);
          return <tr key={i}>
          <td><input className="mono" aria-label="Output name" value={o.name} onChange={e=>set({name:e.target.value})}/></td>
          <td><select aria-label="Output analysis" value={o.analysis} onChange={e=>set({analysis:e.target.value})}>{[...new Set([...outputTypes,o.analysis])].map(t=><option key={t}>{t}</option>)}</select></td>
          <td><select aria-label="Output type" value={o.kind} onChange={e=>set({kind:e.target.value as 'measure'|'expression'})}><option value="expression">expr</option><option value="measure">meas</option></select></td>
          <td className="grow"><input className="mono" aria-label="Output expression" placeholder={o.kind==='measure'?'when vdb(out)=-3':'mag(v(out)[0])'} value={o.expression} onChange={e=>set({expression:e.target.value})}/></td>
          <td><input className="mono" aria-label="Output spec" placeholder="> 10" size={7} value={o.spec} onChange={e=>set({spec:e.target.value})}/></td>
          <td className="num mono">{fmt(value)}</td>
          <td>{verdict&&<span className={'verdict '+verdict}>{verdict}</span>}</td>
          <td><button className="btn link" aria-label="Remove output" onClick={()=>change(s=>({...s,outputs:s.outputs.filter((_,j)=>j!==i)}))}>×</button></td></tr>;})}
        {!setup.outputs.length&&<tr><td colSpan={8} className="hint">No outputs</td></tr>}</tbody></table>
      </section>
      {showDeck&&<section className="tbcard wide deck"><div className="cardh">Generated simulator commands <span className="hint">added to {setup.testbench||'the testbench'} at run time</span></div><pre className="netlist">{compileSetup(setup).join('\n')}</pre></section>}
    </div>
    <div className="mfoot hint">{cell} · simulator · {path}</div>
  </div>;
}
