import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {connect,loadSymbol,writeSch,applyOps,type SchDocument,type SchRecord,type SymbolDef,type EditOp} from './coreAdapter';
import {attrs} from './attrs';
import {api,type Netlist} from './api';
import {blank,copyRecords,transformSelection,edit,instances,makeSymbol,nameOf,paste,type Library} from './model';
import {useFiles} from './files';
import {useSession} from './session';
import {Schematic,type CanvasHandle} from './Schematic';
import {ToolMenu} from './ToolMenu';
import {Assistant} from './Assistant';
import {symbolReference} from './coreAdapter';
import {devicePoints} from './probe';
import {Dialog,Preview,Splitter,opFields,usePreference} from './components';
import {commands,shortcut,type Command} from './commands';
import {blocks,blockText} from './environment';
import {Simulator,hintsOf,type SimInbox} from './Simulator';
import {LayoutView} from './Layout';
import {catalog,classify,deck,describeSetup,dirOf,emptySetup,join,parseSetup,simHelp,type ViewKind,type SimulatorSetup} from './cells';
import {parseSch} from './coreAdapter';
import {Waveform} from './Waveform';
import {fmt,initialSignal} from './waves';
import type {Point} from './geometry';
import type {Mode} from './tools';
const EMPTY:SchDocument={records:[],trailing:''};
const NO_OPS:EditOp[]=[];
const LIB:Library=new Map();
const base=(path:string)=>path.split('/').pop()||path;
const cell=(path:string)=>base(path).replace(/\.(sch|sym)$/,'');
const toolModes:Partial<Record<Command,Mode>>={Select:'select',Wire:'wire',Move:'move',Markup:'pen',Line:'line',Box:'box',Arc:'arc',};
type Modal='commands'|'shortcuts'|'files'|'new'|'symbol'|'library'|'tools'|'';
type Tab='schematic'|'simulator'|'layout';
const legacyAnalyses=(doc:SchDocument)=>blocks(doc).some(r=>/^\s*\.?(op|ac|dc|tran|noise)\b/im.test(blockText(r)));
declare global { interface Window {__ohmbench?:{getDoc():SchDocument|null;getSelection():string[];worldToScreen(x:number|Point,y?:number):Point}} }
export function App(){
  const [status,report]=useState('Ready'),[startupLogs,setStartupLogs]=useState<Record<string,string>>({}),file=useFiles(report),{path}=file,doc=file.file?.doc??EMPTY;
  const safely=(fn:()=>unknown)=>{try{Promise.resolve(fn()).catch(e=>report(e instanceof Error?e.message:String(e)));}catch(e){report(e instanceof Error?e.message:String(e));}};
  const service=useSession(report,(p,m)=>{const f=file.get(p);if(f&&f.mtime!==m)report(base(p)+' changed on disk. Save checks the disk version.');},remoteCommand,command=>simCommand.current(command));
  const ws=service.workspace,files=ws?.files.filter(f=>f.kind!=='other')??[],autostart=useRef(false);
  useEffect(()=>{if(ws&&!autostart.current){autostart.current=true;const requested=ws.initialFile??new URLSearchParams(location.search).get('file');const first=files.find(f=>f.path===requested)??files.find(f=>f.kind==='sch')??files[0];if(first)safely(()=>file.open(first.path));}},[ws]);
  const skin='a',[leftOpen,setLeftOpen]=usePreference<boolean>('left-open',true),[lw,setLw]=usePreference('left-width',220 as number),[rw,setRw]=usePreference('right-width',400 as number),[dh,setDh]=usePreference('dock-height',240 as number);
  const requestedView=useRef<Tab>('schematic');
  const [tab,setTab]=useState<Tab>('schematic'),[viewPath,setViewPath]=useState(''),[extraTabs,setExtraTabs]=useState<string[]>([]),[simulatorTb,setSimulatorTb]=useState(''),[expanded,setExpanded]=useState<Record<string,boolean>>({}),[hier,setHier]=useState<Record<string,{name:string;symbol:string}[]>>({}),[newLib,setNewLib]=useState(''),[newView,setNewView]=useState<ViewKind>('schematic'),[right,setRight]=useState('Assistant'),[dock,setDock]=useState('Waveforms'),[menu,setMenu]=useState('');
  const simCommand=useRef<(command:string)=>void>(()=>{}),liveSetups=useRef<Record<string,{setup:SimulatorSetup;hints?:{nets:string[];sources:string[]}}>>({});
  const rootName=ws?base(ws.root):'workspace',cat=useMemo(()=>catalog(ws?.files.map(f=>f.path)??[],rootName),[ws,rootName]);
  const activePath=tab==='schematic'?path:viewPath,activeView=activePath?classify(activePath,rootName):undefined;
  const [modal,setModal]=useState<Modal>(''),[search,setSearch]=useState(''),[selected,setSelected]=useState<string[]>([]),[net,setNet]=useState('');
  const [marks,setMarks]=useState<Point[][]>([]),[symbol,setSymbol]=useState(''),[refs,setRefs]=useState<string[]>([]),[preview,setPreview]=useState('');
  const [libCache,setLibCache]=useState<Record<string,Library>>({}),cache=useRef(new Map<string,Promise<void>>());
  const resolved=libCache[path]??LIB;
  const lib=useMemo(()=>{let expanded:Map<string,SymbolDef>|undefined;doc.records.forEach((r,i)=>{const embed=doc.records[i+1];if(r.kind==='instance'&&embed?.kind==='embedded'){expanded??=new Map(resolved);expanded.set('#embedded/'+r.id,loadSymbol(r.symbol,path,{records:embed.records,trailing:''}));}});return expanded??resolved;},[resolved,doc,path]);
  const canvas=useRef<CanvasHandle>(null),clipboard=useRef<SchRecord[]>([]),parents=useRef<string[]>([]);
  const [signals,setSignals]=useState<string[]>([]),[datasetIndex,setDatasetIndex]=useState(0),[old,setOld]=useState(false);
  const [accepted,setAccepted]=useState<{path:string;before:SchDocument;after:SchDocument;ops:EditOp[]}|null>(null);
  const [netlists,setNetlists]=useState<Record<string,{result:Netlist;doc:SchDocument}>>({}),[format,setFormat]=useState('spice');
  const [formKey,setFormKey]=useState(''),[formValue,setFormValue]=useState('');
  const [libError,setLibError]=useState(''),[modalError,setModalError]=useState('');
  const load=useCallback((ref:string,from:string)=>{
    const pending=cache.current;const key=JSON.stringify([from,ref]);const prior=cache.current.get(key);if(prior)return prior;
    const promise=api<{path:string;text:string}>('symbol?ref='+encodeURIComponent(ref)+'&from='+encodeURIComponent(from)).then(data=>{
      if(cache.current!==pending)return;
      const def=loadSymbol(ref,data.path,data.text);setLibCache(prev=>({...prev,[from]:new Map(prev[from]??[]).set(ref,def)}));
    }).catch(e=>{pending.delete(key);throw e;});cache.current.set(key,promise);return promise;
  },[]);
  const chat=service.chat(path),proposal=chat.proposal,[careful,setCareful]=usePreference<boolean>('assistant-careful',false),[review,setReview]=usePreference<boolean>('assistant-review',false);
  // Edits that are applied at once go on top of whatever was drawn while the assistant was answering.
  const stale=review&&!!proposal&&proposal.base!==doc;
  const ops=proposal?.ops??(accepted?.path===path&&accepted.after===doc?accepted.ops:NO_OPS);
  const before=proposal?doc:(ops.length?accepted?.before:undefined);
  const projected=useMemo(()=>{if(!proposal||stale)return {doc};try{return {doc:applyOps(doc,proposal.ops,r=>lib.get(r)??null,path)};}catch(e){return {doc,error:String(e)};}},[proposal,doc,lib,path,stale]);
  function acceptEdits(){if(proposal&&!stale&&!projected.error){file.commit(projected.doc);setAccepted({path,before:doc,after:projected.doc,ops:proposal.ops});chat.clear();setOld(false);
    const known=new Set(doc.records.map(r=>r.id)),added=instances(projected.doc).filter(r=>!known.has(r.id));
    requestAnimationFrame(()=>{const view=canvas.current,box=document.querySelector('[data-testid=schematic-canvas]')?.getBoundingClientRect();
      if(view&&box&&added.some(r=>{const p=view.worldToScreen(r);return p.x<box.left+20||p.x>box.right-20||p.y<box.top+20||p.y>box.bottom-20;}))view.fit();});}}
  useEffect(()=>{const turn=chat.finished;if(!turn||review&&turn.ops.length)return;
    if(turn.ops.length){if(stale||projected.error)return;acceptEdits();}else chat.clear();
    if(turn.simulate)startSimulation(projected.doc);
  },[chat.finished,review,stale,projected.error]);
  const visible=old&&before&&!stale?before:projected.doc;
  const refsKey=useMemo(()=>JSON.stringify([...new Set(instances(visible).filter(r=>!lib.has('#embedded/'+r.id)).map(symbolReference))]),[visible,lib]);
  useEffect(()=>{let active=true;setLibError('');const list=JSON.parse(refsKey) as string[];
    void Promise.allSettled(list.map(ref=>load(ref,path))).then(res=>{const missing=list.filter((_,i)=>res[i]?.status==='rejected');if(active&&missing.length)setLibError('Unresolved symbols: '+missing.join(', '));});return()=>{active=false;};
  },[path,refsKey,load,ws?.pdk]);
  const topology=useMemo(()=>{if(visible===EMPTY)return {};try{return {value:connect(visible,r=>lib.get(r)??null,path)};}catch(e){return {error:String(e)};}},[visible,lib,path]);
  const connectivity=topology.value;
  const runPath=tab==='simulator'?simulatorTb:path,run=service.runs[service.runIds[runPath]??''],dataset=run?.datasets[datasetIndex],matchingRun=run?.doc===doc;
  const named=useMemo(()=>instances(doc),[doc]),selection=useMemo(()=>visible.records.filter(r=>selected.includes(r.id)),[visible,selected]);
  const focus=selection[0],device=focus?.kind==='instance'?focus:undefined;
  const properties=useMemo(()=>focus&&'props' in focus?attrs(focus.props):{},[focus]);
  const data=useMemo(()=>matchingRun&&run?.op?devicePoints(run.op.devices,named.map(nameOf)):undefined,[matchingRun,run?.op,named]);
  const deviceName=device?nameOf(device):'';
  const op=data?.[deviceName]??Object.entries(data??{}).find(([k])=>k.toLowerCase()===deviceName.toLowerCase())?.[1];
  useLayoutEffect(()=>{setSelected([]);setNet('');setMarks([]);setOld(false);setSignals([]);setDatasetIndex(0);setTab(requestedView.current);requestedView.current='schematic';},[path]);
  useEffect(()=>{setDatasetIndex(0);setSignals([]);},[run?.id]);
  useEffect(()=>{if(dataset)setDock('Waveforms');},[dataset]);
  useEffect(()=>{if(dataset){setSignals(old=>{const kept=old.filter(n=>dataset.variables.some(v=>v.name===n));const first=initialSignal(dataset);return kept.length?kept:first?[first]:[];});}},[dataset]);
  useEffect(()=>{window.__ohmbench={getDoc:()=>file.file?.doc??null,getSelection:()=>selected.slice(),worldToScreen:(x,y)=>canvas.current!.worldToScreen(typeof x==='number'?{x,y:y??0}:x)};return()=>{delete window.__ohmbench;};},[file.file,selected]);
  function commit(next:SchDocument){if(!path)return;if(proposal||old){report('Finish comparing or resolve the proposal before editing.');return;}file.commit(next);}
  function dialog(m:Modal){setSearch('');setModal(m);setMenu('');setModalError('');}
  function openView(p:string,trail:string[]=[]){const v=classify(p,rootName);
    if(v&&(v.view==='simulator'||v.view==='layout')){setExtraTabs(t=>t.includes(p)?t:[...t,p]);setViewPath(p);setTab(v.view);return;}
    requestedView.current='schematic';setTab('schematic');parents.current=trail;safely(()=>file.open(p));}
  function open(p:string){openView(p);dialog('');}
  // The simulator view the assistant sees and edits: the open one, else the one of the open cell.
  function simulatorPath(){if(tab==='simulator'&&viewPath)return viewPath;const v=classify(path,rootName);return v?join(dirOf(path),v.cell+'.simulator'):'';}
  async function simulatorContext(){const sp=simulatorPath();if(!sp)return '';
    let live=liveSetups.current[sp];
    if(!live){let setup:SimulatorSetup;try{setup=parseSetup((await api<{text:string}>('file?path='+encodeURIComponent(sp))).text);}catch{setup=emptySetup(testbenchesFor(path)[0]??'');}
      let hints;try{if(setup.testbench)hints=hintsOf(file.get(setup.testbench)?.doc??parseSch((await api<{text:string}>('file?path='+encodeURIComponent(setup.testbench))).text));}catch{/* no testbench yet */}
      live={setup,hints};}
    return simHelp+'\n\n'+describeSetup(sp,live.setup,live.hints);}
  simCommand.current=command=>{const sp=simulatorPath();setInbox(x=>[...x,{kind:'cmd',text:command}]);if(sp&&!(tab==='simulator'&&viewPath===sp))openView(sp);};
  function simulatorFor(from:string){const v=classify(from,rootName);if(!v){report('Open a cell view first.');return;}openView(join(dirOf(from),v.cell+'.simulator'));}
  function testbenchesFor(p:string){const v=classify(p,rootName);if(!v)return [];const cells=cat.get(v.lib);const own=cells?.get(v.cell)??[];
    const all=[...cells?.values()??[]].flat();return [...new Set([...own.filter(x=>x.view==='testbench'),...all.filter(x=>x.view==='testbench'),...own.filter(x=>x.view==='schematic')].map(x=>x.path))];}
  async function runSimulator(setup:SimulatorSetup){const tb=setup.testbench;if(!service.connected)throw Error('Connect to the local server to simulate.');
    const tbDoc=file.get(tb)?.doc??parseSch((await api<{text:string}>('file?path='+encodeURIComponent(tb))).text);
    setSimulatorTb(tb);setDock('Run log');setStartupLogs(old=>({...old,[tb]:''}));
    try{await service.simulate(tb,tbDoc,deck(tbDoc,setup));}catch(e){setStartupLogs(old=>({...old,[tb]:String(e)}));throw e;}}
  function simulateHere(){if(tab==='simulator'){document.querySelector<HTMLButtonElement>('[data-testid=simulator-run]')?.click();return;}
    if(!path||path.endsWith('.sym')){report('Open a schematic or testbench to simulate.');return;}
    if(legacyAnalyses(doc))startSimulation(doc);else simulatorFor(path);}
  async function placeSymbol(ref:string){await load(ref,path);setSymbol(ref);canvas.current?.choose('place');}
  function child(symbol:string,from=path){const target=symbol.replace(/\.sym$/,'.sch'),local=from.split('/').slice(0,-1).concat(target).join('/');
    const exact=files.find(f=>f.path===local)??files.find(f=>f.path===target||f.path.endsWith('/'+target));
    if(exact)return exact.path;const candidates=files.filter(f=>base(f.path)===base(target));return candidates.length===1?candidates[0]!.path:undefined;}
  function descend(ref?:string){const target=ref&&child(ref);if(!target){report('No matching child schematic in this workspace.');return;}parents.current.push(path);setTab('schematic');safely(()=>file.open(target));}
  async function generate(){if(!path)return;setRight('Netlist');const result=await api<Netlist>('netlist','POST',{path,text:writeSch(doc),format});setNetlists(n=>({...n,[path]:{result,doc}}));}
  function plot(n:string){setNet(n);const variable=dataset?.variables.find(v=>[n,'v('+n+')'].some(k=>k.toLowerCase()===v.name.toLowerCase()));if(variable){setSignals(s=>[...new Set([...s,variable.name])]);setDock('Waveforms');}}
  async function insert(){if(!path)return;dialog('library');setRefs([]);setPreview('');try{const groups=await api<{library:string;refs:string[]}[]>('symbols');const list=[...new Set(groups.flatMap(g=>g.refs))].sort();setRefs(list);setPreview(list[0]??'');}catch(e){setModalError(String(e));}}
  useEffect(()=>{if(modal==='library'&&preview)safely(()=>load(preview,path));},[modal,preview,path,load]);
  const options=refs.filter(r=>r.toLowerCase().includes(search.toLowerCase())).slice(0,250);
  function startSimulation(doc:SchDocument){if(!service.connected){report('Connect to the local server to simulate.');return;}if(run&&!run.done)return;setDock('Run log');setStartupLogs(old=>({...old,[path]:''}));
    safely(async()=>{try{await service.simulate(path,doc);}catch(e){setStartupLogs(old=>({...old,[path]:String(e)}));report(String(e));
      const result=await api<Netlist>('netlist','POST',{path,text:writeSch(doc),format:'spice'});setNetlists(n=>({...n,[path]:{result,doc}}));}});}
  function runCommand(c:Command){
    setMenu('');setModal('');
    const mode=toolModes[c];if(mode){canvas.current?.choose(mode);return;}
    if(c==='Command palette'){dialog('commands');return;}if(c==='Shortcuts'){dialog('shortcuts');return;}
    if((c==='Create symbol from pins'&&path.endsWith('.sym'))){report('Open a schematic to generate its symbol.');return;}
    if(c==='New cell view'){setNewLib(activeView?.lib??rootName);dialog('new');return;}if(c==='Toggle library manager'){setLeftOpen(v=>!v);return;}if(c==='Zoom in'||c==='Zoom out'){canvas.current?.zoomBy(c==='Zoom in'?1.4:1/1.4);return;}if(c==='Deselect all'){setSelected([]);return;}if(c==='Open file'){dialog('files');return;}if(c==='Tools'){dialog('tools');return;}
    if(c==='Assistant'||c==='Properties'){setRight(c);return;}if(c==='Waveforms'||c==='Run log'){setDock(c);return;}
    if(!path){report('Open or create a schematic first.');return;}
    if(c==='Open simulator'){simulatorFor(path);return;}if(c==='Wire name'){safely(()=>placeSymbol('devices/lab_pin.sym'));return;}
    if(c==='Pin'){if(path.endsWith('.sym'))canvas.current?.choose('pin');else safely(()=>placeSymbol('devices/iopin.sym'));return;}if(c==='Note text'){canvas.current?.choose('text');return;}if(c==='Insert symbol'){void insert();return;}
    if(c==='Save'||c==='Check and save'){safely(async()=>{await file.save();await service.refreshWorkspace();if(c==='Check and save'&&path.endsWith('.sch'))await generate();});return;}
    if(c==='Close file'){file.close(path);return;}if(c==='Create symbol from pins'){dialog('symbol');setSearch(path.replace(/\.sch$/,'.sym'));return;}
    if(c==='Compare old / new'){if(ops.length)setOld(v=>!v);return;}
    if(c==='Fit schematic'){canvas.current?.fit();return;}if(c==='Descend'){descend(device?.symbol);return;}
    if(c==='Return to parent'){const parent=parents.current.pop();if(parent){setTab('schematic');safely(()=>file.open(parent));}return;}
    if(c==='Generate netlist'){safely(generate);return;}
    if(c==='Simulate'){simulateHere();return;}
    if(c==='Stop simulation'){if(run&&!run.done)safely(()=>service.stopRun(run.id));return;}
    if(c==='Copy'&&!selected.length)return;clipboard.current=c==='Copy'?copyRecords(doc,selected):clipboard.current;
    if(proposal||old){report('Resolve the schematic comparison before editing.');return;}
    if(c==='Undo'||c==='Redo'){file.history(c==='Redo');return;}
    if(c==='Delete'&&selected.length){commit(edit(doc,[{op:'delete',ids:selected}],lib,path));setSelected([]);return;}
    if(c==='Paste'||c==='Copy'){const source=c==='Paste'?clipboard.current:copyRecords(doc,selected);if(source.length){const result=paste(doc,source);commit(result.doc);setSelected(result.ids);}return;}
    if(c==='Rotate'||c==='Flip')commit(transformSelection(doc,selected,c));
  }
  useEffect(()=>{const handle=(e:KeyboardEvent)=>{const t=e.target as HTMLElement;if(t.closest('input,textarea,select,dialog,[contenteditable=true]')||document.querySelector('dialog[open]'))return;const c=shortcut(e);if(c){e.preventDefault();safely(()=>runCommand(c));}};window.addEventListener('keydown',handle);return()=>window.removeEventListener('keydown',handle);});
  function changeProp(key:string,value:string){if(!device||!key)return;commit(edit(doc,[{op:'set_prop',instance:nameOf(device),key,value}],lib,path));}
  async function remoteCommand([verb,subject,instance,key,value]:string[]):Promise<string>{
    if(verb==='load'&&subject){
      const target=ws&&subject.startsWith(ws.root+'/')?subject.slice(ws.root.length+1):subject;
      await file.open(target);return target;
    }
    if(!file.file)throw Error('No open file');
    if(verb==='get'&&subject==='current_name')return path;
    if(verb==='zoom_full'){canvas.current?.fit();return path;}
    if(verb==='save'){await file.save();if(file.get(path)?.saved!==doc)throw Error('File was not saved');return path;}
    if(verb==='simulate')return await service.simulate(path,doc)??'';
    if(verb==='netlist'){const result=await api<Netlist>('netlist','POST',{path,text:writeSch(doc),format:'spice'});setNetlists(n=>({...n,[path]:{result,doc}}));return result.file;}
    const r=named.find(r=>nameOf(r)===instance||r.id===instance);
    if(subject!=='instance'||!r)throw Error('Unknown instance');
    if(verb==='select'){setSelected([r.id]);return nameOf(r);}
    if(verb==='getprop'&&key)return attrs(r.props)[key]??'';
    if(verb==='setprop'&&key&&value!==undefined){
      if(proposal||old)throw Error('Finish the active comparison before editing');
      file.commit(edit(doc,[{op:'set_prop',instance:r.id,key,value}],lib,path));return value;
    }
    throw Error('Unsupported command');
  }
  const sections=(title:string,content:React.ReactNode)=><section className="tree"><h2>{title}</h2>{content}</section>;
  const tabButton=(v:string,on:boolean,fn:()=>void,test?:string)=><button key={v} role="tab" aria-selected={on} onClick={fn} data-testid={test}>{v}</button>;
  const launch=(c:Command)=>safely(()=>runCommand(c));
  const errors=netlists[path]?.doc===doc?netlists[path]?.result.diagnostics??[]:connectivity?.diagnostics??[];
  const activeRun=!!run&&!run.done;
  function createFile(e:React.FormEvent){e.preventDefault();setModalError('');
    if(modal==='symbol'){let key=search.trim();if(!key)return;if(!key.endsWith('.sym'))key+='.sym';
      if(key.startsWith('/')||key.split('/').some(s=>!s||s==='.'||s==='..')||files.some(f=>f.path===key)){setModalError('Choose an unused workspace-relative file name.');return;}
      try{file.create(key,makeSymbol(doc,lib));parents.current=[];dialog('');}catch(e){setModalError(String(e));}return;}
    const name=search.trim(),libName=newLib||rootName;if(!/^[A-Za-z_][\w-]*$/.test(name)){setModalError('Cell names use letters, digits, _ and -.');return;}
    const dir=libName===rootName?'':libName,key=join(dir,name+{schematic:'.sch',testbench:'_tb.sch',symbol:'.sym',simulator:'.simulator',layout:'.gds'}[newView]);
    if(ws?.files.some(f=>f.path===key)||file.get(key)){setModalError(key+' already exists.');return;}
    try{if(newView==='simulator'){openView(key);dialog('');return;}
      const source=file.get(join(dir,name+'.sch'))?.doc;
      file.create(key,newView==='symbol'&&source?makeSymbol(source,lib):blank());parents.current=[];setTab('schematic');dialog('');}catch(e){setModalError(String(e));}}
  const fileRows=(filter:string)=>files.filter(f=>f.path.toLowerCase().includes(filter.toLowerCase())).map(f=><button key={f.path} aria-current={f.path===path} onClick={()=>open(f.path)} title={f.path}>{cell(f.path)} <span className="v">{f.kind}</span>{file.get(f.path)?.doc!==file.get(f.path)?.saved&&<span className="dot"/>}</button>);
  const hierTop=tab==='schematic'&&path.endsWith('.sch')?parents.current[0]??path:'';
  useEffect(()=>{if(!hierTop)return;let live=true;const list=(d:SchDocument)=>instances(d).map(r=>({name:nameOf(r),symbol:r.symbol}));
    void (async()=>{const seen=new Set<string>(),queue=[hierTop],next:Record<string,{name:string;symbol:string}[]>={};
      while(queue.length&&seen.size<80){const p=queue.shift()!;if(seen.has(p))continue;seen.add(p);
        let items=file.get(p)?list(file.get(p)!.doc):undefined;
        if(!items){try{items=list(parseSch((await api<{text:string}>('file?path='+encodeURIComponent(p))).text));}catch{items=[];}}
        next[p]=items;for(const i of items){const c=child(i.symbol,p);if(c)queue.push(c);}}
      if(live)setHier(next);})();return()=>{live=false;};},[hierTop,doc,ws]);
  const toggle=(key:string,open:boolean)=>setExpanded(x=>({...x,[key]:!open}));
  function hierRows(p:string,label:string,depth:number,trail:string[],key:string):React.ReactNode[]{
    const kids=(hier[p]??[]).flatMap(i=>{const c=child(i.symbol,p);return c&&!trail.includes(c)?[{...i,c}]:[];});
    const open=expanded['h:'+key]??depth<3,here=p===path&&trail.join('>')===parents.current.join('>');
    return [<button key={key} className="lmrow" style={{paddingLeft:10+depth*14}} aria-current={here} aria-expanded={kids.length?open:undefined}
      onClick={()=>openView(p,trail)} title={p}><span className="car" onClick={e=>{e.stopPropagation();toggle('h:'+key,open);}}>{kids.length?(open?'▾':'▸'):'·'}</span><span className="ico cell">◆</span>{label}<span className="v">{cell(p)}</span></button>,
      ...(open?kids.flatMap(k=>hierRows(k.c,k.name,depth+1,[...trail,p],key+'/'+k.name)):[])];
  }
  const [menuAt,setMenuAt]=useState<{kind:'net'|'instance';name:string;symbol?:string;x:number;y:number}|null>(null),[inbox,setInbox]=useState<SimInbox[]>([]);
  useEffect(()=>{if(!menuAt)return;const close=()=>setMenuAt(null);window.addEventListener('pointerdown',close);window.addEventListener('blur',close);return()=>{window.removeEventListener('pointerdown',close);window.removeEventListener('blur',close);};},[menuAt]);
  const probeSignal=(t:{kind:'net'|'instance';name:string;symbol?:string})=>t.kind==='net'?'v('+t.name+')':/vsource|ammeter/.test(t.symbol??'')?'i('+t.name+')':/[np]mos|fet/.test(t.symbol??'')?'@'+t.name.toLowerCase()+'[id]':'v('+t.name+')';
  function probe(t:{kind:'net'|'instance';name:string;symbol?:string}){const sig=probeSignal(t),variable=dataset?.variables.find(v=>v.name.toLowerCase()===sig.toLowerCase()||t.kind==='instance'&&v.name.toLowerCase().includes(t.name.toLowerCase()));
    if(t.kind==='net')setNet(t.name);
    if(variable){setSignals(s=>[...new Set([...s,variable.name])]);setDock('Waveforms');report('Probing '+variable.name);}else report(dataset?'No '+sig+' in the simulation results.':'Run a simulation to probe '+sig+'.');}
  function toSimulator(t:{kind:'net'|'instance';name:string;symbol?:string}){const sig=probeSignal(t);setInbox(x=>[...x,{kind:'probe',name:(t.kind==='net'?'v_':'i_')+t.name.replace(/\W/g,'_').toLowerCase(),signal:sig}]);simulatorFor(path);}
  return <main className="app" data-testid="workbench">
    <div className="menubar">{['File','Edit','View','Create','Simulation','Window','Help'].map(m=><div className="menuitem" key={m}><button aria-expanded={menu===m} onClick={()=>setMenu(menu===m?'':m)}>{m}</button>{menu===m&&<div className="menulist">{commands.filter(c=>c[2]===m).map(c=><button key={c[0]} onClick={()=>launch(c[0])}>{c[0]}<kbd>{c[1]}</kbd></button>)}</div>}</div>)}</div>
  <header className="hdr"><b className="brand" aria-label="ohmbench">Ω</b><nav className="crumb" aria-label="Breadcrumb"><span className="dim">{activeView?.lib??rootName}</span><span className="sep">/</span><b>{activeView?.cell??'ohmbench'}</b><span className="sep">/</span><span className="dim">{activeView?.view??'—'}</span></nav>
  {ops.length>0&&<span className="hpill">{proposal?'Proposed changes':'Applied changes'}</span>}<div className="spacer"/>
  {ws?.pdks?.length?<select aria-label="Process design kit" value={ws.pdk??''} onChange={e=>{const pdk=e.target.value;safely(async()=>{
    await api('workspace/pdk','POST',{pdk});cache.current=new Map();setLibCache({});setNetlists({});service.resetPdk();await service.refreshWorkspace();
  });}}><option value="" disabled>Select PDK</option>{ws.pdks.map(name=><option key={name}>{name}</option>)}</select>:<span className="pdk">{ws?.pdk||'PDK —'}</span>}<button className="hbtn" data-testid="command-palette" onClick={()=>dialog('commands')}>Commands <kbd>⌘/Ctrl K</kbd></button><button className="hbtn" onClick={()=>dialog('tools')}>Tools</button>
  <button className="hbtn primary" data-testid="simulate" disabled={!service.connected||service.starting||tab==='layout'||tab==='schematic'&&(!path||path.endsWith('.sym'))} onClick={()=>launch(activeRun?'Stop simulation':'Simulate')}>{activeRun?'■ Stop':service.starting?'Starting…':tab==='simulator'?'▶ Run':'▶ Simulate'}</button></header>
  <div className="main" style={{gridTemplateColumns:(leftOpen?'clamp(170px,'+lw+'px,24vw) 4px':'34px 0px')+' minmax(0,1fr) 4px clamp(250px,'+rw+'px,29vw)'}}>
  {leftOpen?<aside className="pane left" aria-label="Library manager">
  <div className="lmhead"><b>Library Manager</b><button className="iconbtn" aria-label="Collapse library manager" title="Collapse (Ctrl+L)" onClick={()=>setLeftOpen(false)}>«</button></div>
  <section className="tree lm" data-testid="library-manager">{[...cat].map(([libName,cells])=>{const lk='l:'+libName,lo=expanded[lk]??true;return <div key={libName}>
    <button className="lmrow lib" aria-expanded={lo} onClick={()=>toggle(lk,lo)}><span className="car">{lo?'▾':'▸'}</span><span className="ico lib">▤</span>{libName}<span className="v">{cells.size}</span></button>
    {lo&&[...cells].map(([cellName,views])=>{const ck='c:'+libName+'/'+cellName,co=expanded[ck]??views.some(v=>v.path===activePath);return <div key={cellName}>
      <button className="lmrow cell" aria-expanded={co} onClick={()=>toggle(ck,co)}><span className="car">{co?'▾':'▸'}</span><span className="ico cell">◆</span>{cellName}</button>
      {co&&views.map(v=><button key={v.path} className="lmrow lmview" aria-current={v.path===activePath} onClick={()=>openView(v.path)} title={v.path}><span className={'vbadge vb-'+v.view}>{v.view.slice(0,3)}</span>{v.view}{file.get(v.path)&&file.get(v.path)?.doc!==file.get(v.path)?.saved&&<span className="dot"/>}</button>)}
    </div>;})}</div>;})}
  {!cat.size&&<p className="hint sidehint">{ws?'No cell views':'Workspace unavailable'}</p>}
  <button className="sideact" data-testid="new-file" onClick={()=>launch('New cell view')}>＋ New cell view</button></section>
  <section className="tree lm"><button className="lmhead2" aria-expanded={expanded.hier??true} onClick={()=>toggle('hier',expanded.hier??true)}><span className="car">{(expanded.hier??true)?'▾':'▸'}</span>Hierarchy</button>
  {(expanded.hier??true)&&(hierTop?hierRows(hierTop,cell(hierTop),0,[],'top'):<p className="hint sidehint">Open a schematic</p>)}
  {(expanded.hier??true)&&!!parents.current.length&&<button className="lmrow" onClick={()=>launch('Return to parent')}>↑ Return to parent <kbd>Ctrl E</kbd></button>}</section>
  </aside>:<aside className="pane left rail" aria-label="Library manager collapsed"><button className="iconbtn" aria-label="Expand library manager" title="Library Manager (Ctrl+L)" onClick={()=>setLeftOpen(true)}>»</button><span className="railtitle">Library Manager</span></aside>}
  <Splitter label="Resize design pane" onDelta={d=>setLw(x=>Math.max(145,Math.min(innerWidth*.21,x+d)))}/>
  <section className="pane center"><div className="tabs" role="tablist" aria-label="Open views">{[...file.files.map(f=>f.path),...extraTabs].map(p=>{const v=classify(p,rootName)?.view??'schematic',f=file.get(p),on=p===activePath&&(tab==='schematic')===!extraTabs.includes(p);
    return <div key={p} role="tab" aria-selected={on} className="vtab" title={p} data-testid={extraTabs.includes(p)?'view-tab':'file-tab'} onClick={()=>{if(extraTabs.includes(p))openView(p);else{safely(()=>file.open(p));setTab('schematic');}}}>
      <span className={'vbadge vb-'+v}>{v.slice(0,3)}</span><span className="tname">{cell(p)}</span>{f&&f.doc!==f.saved&&<span className="dot"/>}
      <button className="tx" aria-label={'Close '+base(p)} onClick={e=>{e.stopPropagation();if(extraTabs.includes(p)){setExtraTabs(t=>t.filter(x=>x!==p));if(p===viewPath)setTab('schematic');}else file.close(p);}}>×</button></div>;})}</div>
  {tab==='schematic'&&<div className="vhead"><span className={'vbadge vb-'+(activeView?.view??'schematic')}>{(activeView?.view??'schematic').slice(0,3)}</span><span className="t">{activeView?.view??'schematic'}</span><span className="meta">{path||'No open file'}</span><div className="spacer"/><button className="btn" onClick={()=>launch('Fit schematic')} title="Fit schematic (F)">Fit</button><button className="btn" disabled={!ops.length} aria-pressed={old} data-testid="compare" onClick={()=>setOld(v=>!v)}>Compare{ops.length?(old?' · Old':' · New'):''} <kbd>B</kbd></button><button className="btn" data-testid="save" disabled={!path||file.file?.doc===file.file?.saved} onClick={()=>launch('Save')}>Save <kbd>F2</kbd></button></div>}
  <div className="editorzone" hidden={tab!=='schematic'}><Schematic probe={t=>setMenuAt(t)} descend={sym=>{if(!child(sym))return false;descend(sym);return true;}} ref={canvas} doc={visible} lib={lib} path={path} skin={skin} selection={selected} select={setSelected} commit={commit} error={report} insert={()=>safely(insert)} symbol={symbol} connectivity={connectivity} net={net} pickNet={plot} changes={stale?NO_OPS:ops} before={before} proposed={!old} op={data??{}} nodes={matchingRun?run?.op?.nodes:undefined} marks={marks} mark={stroke=>setMarks(s=>[...s,stroke])} properties={()=>setRight('Properties')}/>
  {!path&&<div className="start"><b>Open a schematic</b><div className="actions"><button className="btn" onClick={()=>dialog('files')}>Browse files</button><button className="btn primary" onClick={()=>dialog('new')}>New schematic</button></div></div>}
  {path.endsWith('.sym')&&<div className="symboltools">{(['Line','Box','Arc','Pin','Note text'] as const).map(c=><button className="btn" key={c} onClick={()=>launch(c)}>{c}</button>)}</div>}
  {device&&<div className="insp"><div className="id"><b>{deviceName}</b><span>{cell(device.symbol)}</span></div><div className="grid">{opFields(op,device?.symbol).map(v=><div key={v.key}><i>{v.key}</i>{v.text}</div>)}</div></div>}
  </div>
  {tab==='simulator'&&viewPath&&<Simulator key={viewPath} path={viewPath} cell={activeView?.cell??''} testbenches={testbenchesFor(viewPath)} connected={service.connected} run={runSimulator} openView={p=>openView(p)} report={report} onTestbench={setSimulatorTb} inbox={inbox} consumed={()=>setInbox([])} onSetup={(s,h)=>{liveSetups.current[viewPath]={setup:s,hints:h};}} loadDoc={async p=>file.get(p)?.doc??parseSch((await api<{text:string}>('file?path='+encodeURIComponent(p))).text)}
    result={run&&simulatorTb?{running:!run.done,done:!!run.done,measures:run.measures,failed:startupLogs[simulatorTb]||run.error||(run.exitCode?'Exit '+run.exitCode:undefined)}:startupLogs[simulatorTb]?{running:false,done:true,measures:{},failed:startupLogs[simulatorTb]}:undefined}/>}
  {tab==='layout'&&viewPath&&<LayoutView path={viewPath} cell={activeView?.cell??''} tools={service.tools} connected={service.connected} launch={(id,action,p)=>{safely(async()=>{await service.tool(id,action,p);setDock('Tool log');});}}/>}
  {menuAt&&<div className="ctxmenu" role="menu" style={{left:menuAt.x,top:menuAt.y}} onPointerDown={e=>e.stopPropagation()}>
    <div className="ctxhead">{menuAt.kind==='net'?'Net ':'Instance '}<b>{menuAt.name}</b></div>
    <button role="menuitem" onClick={()=>{probe(menuAt);setMenuAt(null);}}>Probe <span className="hint mono">{probeSignal(menuAt)}</span></button>
    <button role="menuitem" onClick={()=>{toSimulator(menuAt);setMenuAt(null);}}>Add to simulator outputs</button>
    {menuAt.kind==='instance'&&<button role="menuitem" onClick={()=>{const r=named.find(r=>nameOf(r)===menuAt.name);if(r){setSelected([r.id]);setRight('Properties');}setMenuAt(null);}}>Properties <kbd>Q</kbd></button>}
    {menuAt.kind==='instance'&&<button role="menuitem" onClick={()=>{const r=named.find(r=>nameOf(r)===menuAt.name);setMenuAt(null);if(r)descend(r.symbol);}}>Descend <kbd>E</kbd></button>}
  </div>}
  <Splitter label="Resize waveform dock" vertical onDelta={d=>setDh(x=>Math.max(92,Math.min(innerHeight*.45,x-d)))}/>
  <section className="dock" style={{flexBasis:'min('+dh+'px,32vh)'}}><div className="rtabs" role="tablist" aria-label="Simulation results">{['Waveforms','Run log','Tool log'].map(v=>tabButton(v,dock===v,()=>setDock(v)))}<div className="spacer"/>{!!run?.datasets.length&&<select aria-label="Waveform dataset" value={datasetIndex} onChange={e=>setDatasetIndex(Number(e.target.value))}>{run.datasets.map((d,i)=><option value={i} key={i}>{d.plot}</option>)}</select>}</div>
  {(startupLogs[runPath]||run?.exitCode)?<div className="simerror" role="alert">Simulation failed · {startupLogs[runPath]||run?.error||'Exit '+run?.exitCode}</div>:run?.warning?<div className="simerror simwarn" role="status">Finished with a problem · {run.warning}</div>:null}
  {dock==='Waveforms'?<Waveform data={dataset} names={signals} setNames={setSignals} skin={skin}/>:dock==='Tool log'?<><select aria-label="Tool job" value={service.jobId} onChange={e=>service.setJobId(e.target.value)}>{Object.keys(service.jobs).map(j=><option key={j}>{j}</option>)}</select><pre className="log">{service.jobs[service.jobId]?.join('\n')||'No tool output'}</pre></>:<div className="log" role="log">{startupLogs[runPath]&&<p>{startupLogs[runPath]}</p>}{errors.map((d,i)=><button key={'diagnostic'+i} onClick={()=>{setSelected(d.recordIds);setRight('Properties');}}>{d.message}</button>)}{run?.lines.length?run.lines.map((line,i)=>{const r=named.find(r=>line.toLowerCase().split(/[^\w.]+/).includes(nameOf(r).toLowerCase()));return r?<button key={i} onClick={()=>{setSelected([r.id]);setRight('Properties');}}>{line}</button>:<div key={i}>{line}</div>;}):'No simulation output'}</div>}</section></section>
  <Splitter label="Resize inspector pane" onDelta={d=>setRw(x=>Math.max(250,Math.min(innerWidth*.29,x-d)))}/>
  <aside className="pane right"><div className="rtabs" role="tablist" aria-label="Inspector">{['Assistant','Properties','Netlist'].map(v=>tabButton(v,right===v,()=>setRight(v),v.toLowerCase()+'-tab'))}</div>
  {right==='Assistant'?<Assistant account={service.account} messages={chat.messages} pending={chat.pending} connected={service.connected} path={path} mentions={[...new Set([...named.map(nameOf),...(connectivity?.nets.map(n=>n.name)??[])])]} selected={selection.map(r=>r.kind==='instance'?nameOf(r):r.id)} marks={marks.length} clearMarks={()=>setMarks([])} auth={service.auth} refresh={()=>safely(service.refreshAccount)} login={method=>safely(()=>service.login(method))} send={text=>safely(()=>/^(undo|geri al)[.!]?$/i.test(text)?file.history(false):service.send(path,doc,text,[...selected,...marks.map(stroke=>'markup:'+JSON.stringify(stroke))],run?.id,careful,r=>lib.get(r)??null,simulatorContext))} stop={()=>safely(service.stopChat)} changes={chat.finished&&(review||stale||projected.error)?chat.finished.ops.length:0} stale={stale||!!projected.error} careful={careful} setCareful={setCareful} review={review} setReview={setReview} accept={()=>{const simulate=chat.finished?.simulate;acceptEdits();if(simulate)startSimulation(projected.doc);}} discard={()=>{chat.clear();setOld(false);}}/>:
  right==='Properties'?<div className="inspectbody"><label className="field">Device<select aria-label="Inspect device" value={device?.id??''} onChange={e=>setSelected(e.target.value?[e.target.value]:[])}><option value="">Select a device</option>{named.map(r=><option key={r.id} value={r.id}>{nameOf(r)}</option>)}</select></label>{focus?<><h3>{device?deviceName:focus.kind}</h3><div className="hint mono">{device?.symbol??focus.id}</div><h4>Attributes</h4>{Object.entries(properties).map(([k,v])=><label className="field" key={focus.id+k+v}><span>{k}</span><textarea aria-label={k} rows={v.includes('\n')?4:1} defaultValue={v} readOnly={!device} onBlur={e=>{if(v!==e.target.value)safely(()=>changeProp(k,e.target.value));}}/></label>)}
  {device&&<form className="fieldadd" onSubmit={e=>{e.preventDefault();if(/^[\w:]+$/.test(formKey)){safely(()=>changeProp(formKey,formValue));setFormKey('');setFormValue('');}}}><input aria-label="Attribute name" placeholder="Attribute" required value={formKey} onChange={e=>setFormKey(e.target.value)}/><input aria-label="Attribute value" placeholder="Value" value={formValue} onChange={e=>setFormValue(e.target.value)}/><button className="btn">Add</button></form>}
  {device&&<><h4>Operating point</h4>{opFields(op,device?.symbol).map(f=><div className="kv" key={f.key}><span>{f.key}</span>{f.text}</div>)}</>}</>:<p>Select a device, wire, or drawing on the schematic.</p>}
  {connectivity?.nets.length? <><h4>Nets</h4><select aria-label="Highlight net" value={net} onChange={e=>plot(e.target.value)}><option value="">Select a net</option>{connectivity.nets.map(n=><option key={n.name}>{n.name}</option>)}</select></>:null}</div>:
  <div className="inspectbody"><div className="actions"><select aria-label="Netlist format" value={format} onChange={e=>setFormat(e.target.value)}>{['spice','spectre','verilog','vhdl','tedax'].map(n=><option key={n}>{n}</option>)}</select><button className="btn" disabled={!path} onClick={()=>safely(generate)}>Generate</button></div>{errors.map((err,i)=><button className="diagnostic" key={i} onClick={()=>setSelected(err.recordIds)}>{err.severity} · {err.message}</button>)}<pre className="netlist">{netlists[path]?.doc===doc?netlists[path]?.result.text:'Generate a netlist for the current document.'}</pre></div>}</aside></div>
  <footer className="status"><span className="w">{service.connected?'Connected':'Offline'}</span><span className="statusmsg" role="status" title={status}>{projected.error||libError||topology.error||status}</span><div className="spacer"/><span>{errors.length>0&&<button onClick={()=>setRight('Netlist')}>{errors.length} diagnostics</button>} {named.length} instances</span><span>{selected.length} selected</span><span>Grid 10</span><button onClick={()=>dialog('shortcuts')}>Shortcuts ?</button></footer>
  {modal&&<Dialog title={{commands:'Command palette',shortcuts:'Keyboard shortcuts',files:'Open file',new:'New cell view',symbol:'Create symbol from schematic pins',library:'Insert symbol',tools:'External tools'}[modal]} close={()=>dialog('')}>
  {['commands','files','library'].includes(modal)&&<input className="search" autoFocus value={search} aria-label="Search" placeholder="Search…" onChange={e=>{setSearch(e.target.value);if(modal==='library')setPreview(refs.find(r=>r.toLowerCase().includes(e.target.value.toLowerCase()))??'');}}/>}
  {modal==='commands'&&<div className="choices">{commands.filter(c=>c[0].toLowerCase().includes(search.toLowerCase())).map(c=><button onClick={()=>launch(c[0])} key={c[0]}>{c[0]}<kbd>{c[1]}</kbd></button>)}</div>}
  {modal==='shortcuts'&&<div className="choices">{commands.filter(c=>c[1]).map(c=><div key={c[0]}>{c[0]}<kbd>{c[1]}</kbd></div>)}<div>Zoom at cursor<kbd>Wheel / Pinch</kbd></div><div>Pan<kbd>Space + drag · Shift + wheel</kbd></div><div>Wire elbow<kbd>Tab</kbd></div><div>Move schematic cursor<kbd>Arrows · Shift for 100</kbd></div><div>Select or place at cursor<kbd>Enter</kbd></div><div>Move waveform cursor<kbd>Left / Right</kbd></div></div>}
  {modal==='files'&&<div className="choices">{fileRows(search)}{!files.length&&<p>No workspace files available.</p>}</div>}
  {modal==='new'&&<form onSubmit={createFile} className="newcv"><label>Library<select value={newLib||rootName} onChange={e=>setNewLib(e.target.value)}>{[...new Set([rootName,...cat.keys()])].map(l=><option key={l}>{l}</option>)}</select></label>
    <label>Cell<input autoFocus required className="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="lna"/></label>
    <label>View<select value={newView} onChange={e=>setNewView(e.target.value as ViewKind)}>{(['schematic','symbol','testbench','simulator'] as const).map(v=><option key={v}>{v}</option>)}</select></label>
    <button className="btn primary">Create</button></form>}
  {modal==='symbol'&&<form onSubmit={createFile}><label>Workspace file name<input autoFocus required className="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="cell.sym"/></label><button className="btn primary">Create</button></form>}
  {modal==='library'&&<><div className="library"><div className="choices">{options.map(r=><button aria-current={preview===r} key={r} onClick={()=>setPreview(r)}>{r}</button>)}</div><div><Preview refName={preview} lib={lib}/><div className="hint">{preview}</div></div></div><button className="btn primary" disabled={!lib.has(preview)} onClick={()=>{setSymbol(preview);dialog('');canvas.current?.choose('place');}}>Place symbol</button></>}
  {modal==='tools'&&<ToolMenu tools={service.tools} workspace={ws} path={path} runId={run?.id} hasWave={!!run?.datasets.length} connected={service.connected} launch={async(id,action,input,extracted,setup)=>{
    const wave=(id==='gaw'||id==='gtkwave')&&run?.datasets.length&&input===path;
    let target=wave?undefined:input;
    if((id==='ngspice'||id==='xyce')&&input.endsWith('.sch')){
      const current=file.get(input);
      const result=await api<Netlist>('netlist','POST',{path:input,format:'spice',text:current?writeSch(current.doc):undefined});
      const errors=result.diagnostics.filter(d=>d.severity==='error');if(errors.length)throw Error(errors.map(d=>d.message).join('\n'));target=result.file;
    }
    await service.tool(id,action,target,wave?run?.id:undefined,extracted,setup);dialog('');setDock('Tool log');
  }}/>}
  {modalError&&<p role="alert">{modalError}</p>}</Dialog>}
  {file.conflict&&<Dialog title="File changed on disk" close={()=>file.setConflict(null)}><p>{file.conflict.path} {file.conflict.disk?'has a different disk version. Reload it or replace that version with your open schematic.':'was removed from disk. You can recreate it from your open schematic.'}</p><div className="actions"><button className="btn" onClick={()=>file.setConflict(null)}>Keep editing</button>{file.conflict.disk&&<button className="btn" onClick={()=>safely(()=>file.resolve('reload'))}>Reload disk version</button>}<button className="btn" onClick={()=>safely(()=>file.resolve('overwrite'))}>{file.conflict.disk?'Overwrite':'Recreate file'}</button></div></Dialog>}
  </main>;
}
