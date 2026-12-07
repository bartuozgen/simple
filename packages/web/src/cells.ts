import {parseSch,parseAttrs,writeSch,setAttr,type SchDocument} from './coreAdapter';
import {instances,nameOf} from './model';

// Library / cell / view catalog derived from workspace file names.
// A library is a workspace directory (the root directory is named after the workspace).
//   cell.sch          schematic
//   cell.sym          symbol
//   cell_tb.sch       testbench   (also tb_cell.sch)
//   cell.simulator      simulator (simulation setup, JSON)
//   cell.gds/.oas/.mag/.layout   layout
export const viewKinds=['schematic','symbol','testbench','simulator','layout'] as const;
export type ViewKind=typeof viewKinds[number];
export interface CellView {lib:string;cell:string;view:ViewKind;path:string}
export type Catalog=Map<string,Map<string,CellView[]>>;

export function classify(path:string,rootName:string):CellView|undefined{
  const parts=path.split('/'),name=parts.pop()!,lib=parts.length?parts.join('/'):rootName;
  const m=/^(.*)\.([^.]+)$/.exec(name);if(!m)return;
  const stem=m[1]!,ext=m[2]!.toLowerCase();
  if(ext==='sym')return {lib,cell:stem,view:'symbol',path};
  if(ext==='simulator')return {lib,cell:stem,view:'simulator',path};
  if(['gds','oas','mag','layout'].includes(ext))return {lib,cell:stem,view:'layout',path};
  if(ext!=='sch')return;
  const tb=/^(.+?)_(?:tb|testbench)$/i.exec(stem)??/^(?:tb|testbench)_(.+)$/i.exec(stem);
  return tb?{lib,cell:tb[1]!,view:'testbench',path}:{lib,cell:stem,view:'schematic',path};
}
export function catalog(paths:string[],rootName:string):Catalog{
  const out:Catalog=new Map();
  for(const p of paths){const v=classify(p,rootName);if(!v)continue;
    const cells=out.get(v.lib)??new Map<string,CellView[]>();out.set(v.lib,cells);
    const views=cells.get(v.cell)??[];cells.set(v.cell,views);views.push(v);}
  for(const cells of out.values())for(const views of cells.values())views.sort((a,b)=>viewKinds.indexOf(a.view)-viewKinds.indexOf(b.view));
  return new Map([...out].sort(([a],[b])=>a.localeCompare(b)).map(([l,c])=>[l,new Map([...c].sort(([a],[b])=>a.localeCompare(b)))]));
}
export const dirOf=(path:string)=>path.split('/').slice(0,-1).join('/');
export const join=(dir:string,name:string)=>dir?dir+'/'+name:name;
export const viewLabel=(v:ViewKind)=>({schematic:'schematic',symbol:'symbol',testbench:'testbench',simulator:'simulator',layout:'layout'})[v];

// ---- simulator (simulation setup) ----
// Every ngspice analysis as a form. The user picks values; the command line is generated.
export type FieldKind='text'|'number'|'select'|'node'|'source'|'check';
export interface FieldDef {key:string;label:string;kind:FieldKind;default?:string;options?:string[];unit?:string;optional?:boolean;hint?:string;show?(f:Record<string,string>):boolean}
/** A testbench copy, extra netlist lines, and control lines for `{marker}` lines of the analysis. */
export interface Patched {tb:SchDocument;netlist:string[];markers:Record<string,string[]>}
export interface AnalysisDef {type:string;label:string;description:string;keywords:string;fields:FieldDef[];
  /** SPICE control lines, one per line. `{raw}` marks where the analysis writes its own raw file. */
  build(f:Record<string,string>):string;
  /** Changes the testbench copy that is simulated, never the file. */
  patch?(tb:SchDocument,f:Record<string,string>):Patched;
  /** One-line summary when the command is several lines. */
  summary?(f:Record<string,string>):string;
  /** Outputs added with the analysis. */
  outputs?(f:Record<string,string>):{name:string;expression:string;spec?:string}[]}
const sweep=(deflt='dec'):FieldDef=>({key:'sweep',label:'Sweep',kind:'select',options:['dec','oct','lin'],default:deflt});
const has=(v?:string)=>!!v&&v.trim()!=='';
const scale:Record<string,number>={t:1e12,g:1e9,meg:1e6,k:1e3,m:1e-3,u:1e-6,n:1e-9,p:1e-12,f:1e-15};
/** A SPICE number such as 2.4G or 10Meg. */
export function spiceNumber(v:string){const m=/^\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(meg|[tgkmunpf])?/i.exec(v);if(!m)return NaN;return Number(m[1])*(m[2]?scale[m[2].toLowerCase()]!:1);}
const out=(f:Record<string,string>,node='out',ref='ref')=>'v('+f[node]+(has(f[ref])?','+f[ref]:'')+')';
export const analysisDefs:AnalysisDef[]=[
  {type:'op',label:'DC operating point',description:'Bias point of every node and device',keywords:'op operating point bias dcop',fields:[],build:()=>'op'},
  {type:'dc',label:'DC sweep',description:'Sweep a source (optionally a second one) and solve DC',keywords:'dc sweep transfer curve iv characteristic',fields:[
    {key:'source',label:'Source',kind:'source'},{key:'start',label:'Start',kind:'number',default:'0'},{key:'stop',label:'Stop',kind:'number',default:'1.8'},{key:'step',label:'Step',kind:'number',default:'10m'},
    {key:'source2',label:'2nd source',kind:'source',optional:true},{key:'start2',label:'2nd start',kind:'number',optional:true},{key:'stop2',label:'2nd stop',kind:'number',optional:true},{key:'step2',label:'2nd step',kind:'number',optional:true}],
    build:f=>['dc',f.source,f.start,f.stop,f.step,...(has(f.source2)?[f.source2,f.start2,f.stop2,f.step2]:[])].join(' ')},
  {type:'ac',label:'AC small-signal',description:'Frequency response around the operating point',keywords:'ac frequency bode gain phase bandwidth small signal',fields:[
    sweep(),{key:'points',label:'Points / decade',kind:'number',default:'20'},{key:'fstart',label:'Start',kind:'number',default:'1',unit:'Hz'},{key:'fstop',label:'Stop',kind:'number',default:'10G',unit:'Hz'}],
    build:f=>['ac',f.sweep,f.points,f.fstart,f.fstop].join(' ')},
  {type:'tran',label:'Transient',description:'Time-domain response',keywords:'tran transient time domain step pulse',fields:[
    {key:'step',label:'Step',kind:'number',default:'1n',unit:'s'},{key:'stop',label:'Stop time',kind:'number',default:'1u',unit:'s'},{key:'start',label:'Start saving',kind:'number',optional:true,unit:'s'},{key:'max',label:'Max step',kind:'number',optional:true,unit:'s'},{key:'uic',label:'Use initial conditions',kind:'check'}],
    build:f=>{const t=['tran',f.step,f.stop];if(has(f.start)||has(f.max))t.push(has(f.start)?f.start!:'0');if(has(f.max))t.push(f.max!);if(f.uic==='true')t.push('uic');return t.join(' ');}},
  {type:'noise',label:'Noise',description:'Output and input-referred noise spectrum',keywords:'noise nf noise figure psd spectral density',fields:[
    {key:'out',label:'Output node',kind:'node',default:'out'},{key:'ref',label:'Reference node',kind:'node',optional:true},{key:'source',label:'Input source',kind:'source'},
    sweep(),{key:'points',label:'Points / decade',kind:'number',default:'20'},{key:'fstart',label:'Start',kind:'number',default:'1',unit:'Hz'},{key:'fstop',label:'Stop',kind:'number',default:'1G',unit:'Hz'},{key:'summary',label:'Points per summary',kind:'number',optional:true}],
    build:f=>['noise',out(f),f.source,f.sweep,f.points,f.fstart,f.fstop,...(has(f.summary)?[f.summary]:[])].join(' ')},
  {type:'tf',label:'Transfer function',description:'DC small-signal gain, input and output resistance',keywords:'tf transfer function gain input resistance output impedance',fields:[
    {key:'out',label:'Output node',kind:'node',default:'out'},{key:'ref',label:'Reference node',kind:'node',optional:true},{key:'source',label:'Input source',kind:'source'}],
    build:f=>['tf',out(f),f.source].join(' ')},
  {type:'pz',label:'Pole-zero',description:'Poles and zeros of a transfer function',keywords:'pz pole zero stability',fields:[
    {key:'in',label:'Input +',kind:'node',default:'in'},{key:'inref',label:'Input −',kind:'node',default:'0'},{key:'out',label:'Output +',kind:'node',default:'out'},{key:'outref',label:'Output −',kind:'node',default:'0'},
    {key:'transfer',label:'Transfer',kind:'select',options:['vol','cur'],default:'vol'},{key:'find',label:'Find',kind:'select',options:['pz','pol','zer'],default:'pz'}],
    build:f=>['pz',f.in,f.inref,f.out,f.outref,f.transfer,f.find].join(' ')},
  {type:'sens',label:'Sensitivity',description:'Sensitivity of an output to every device parameter',keywords:'sens sensitivity',fields:[
    {key:'out',label:'Output node',kind:'node',default:'out'},{key:'ref',label:'Reference node',kind:'node',optional:true},{key:'ac',label:'AC sensitivity',kind:'check'},
    sweep(),{key:'points',label:'Points / decade',kind:'number',default:'10'},{key:'fstart',label:'Start',kind:'number',default:'1',unit:'Hz'},{key:'fstop',label:'Stop',kind:'number',default:'1G',unit:'Hz'}],
    build:f=>['sens',out(f),...(f.ac==='true'?['ac',f.sweep,f.points,f.fstart,f.fstop]:[])].join(' ')},
  {type:'disto',label:'Distortion',description:'Small-signal harmonic and intermodulation distortion',keywords:'disto distortion harmonic intermodulation hd2 hd3 im3',fields:[
    sweep(),{key:'points',label:'Points / decade',kind:'number',default:'10'},{key:'fstart',label:'Start',kind:'number',default:'1k',unit:'Hz'},{key:'fstop',label:'Stop',kind:'number',default:'100Meg',unit:'Hz'},{key:'f2',label:'f2 / f1',kind:'number',optional:true}],
    build:f=>['disto',f.sweep,f.points,f.fstart,f.fstop,...(has(f.f2)?[f.f2]:[])].join(' ')},
  {type:'sp',label:'S-parameters',description:'S-parameters between port sources (portnum set on vsources)',keywords:'sp s-parameter s11 s21 rf port network',fields:[
    sweep(),{key:'points',label:'Points / decade',kind:'number',default:'20'},{key:'fstart',label:'Start',kind:'number',default:'100Meg',unit:'Hz'},{key:'fstop',label:'Stop',kind:'number',default:'10G',unit:'Hz'}],
    build:f=>['sp',f.sweep,f.points,f.fstart,f.fstop].join(' ')},
  {type:'pss',label:'Periodic steady state',description:'Steady state of an oscillator or driven circuit (shooting)',keywords:'pss periodic steady state oscillator rf harmonic',fields:[
    {key:'freq',label:'Frequency guess',kind:'number',default:'1G',unit:'Hz'},{key:'tstab',label:'Stabilization',kind:'number',default:'100n',unit:'s'},{key:'node',label:'Oscillation node',kind:'node',default:'out'},
    {key:'points',label:'Points',kind:'number',default:'1024'},{key:'harmonics',label:'Harmonics',kind:'number',default:'10'},{key:'iter',label:'Max iterations',kind:'number',default:'150'},{key:'coeff',label:'Steady coefficient',kind:'number',default:'1e-3'}],
    build:f=>['pss',f.freq,f.tstab,'v('+f.node+')',f.points,f.harmonics,f.iter,f.coeff].join(' ')},
  {type:'fft',label:'FFT spectrum',description:'Transient, then the spectrum of a node (large signal)',keywords:'fft spectrum harmonics large signal frequency domain sfdr',fields:[
    {key:'node',label:'Node',kind:'node',default:'out'},{key:'step',label:'Step',kind:'number',default:'1n',unit:'s'},{key:'stop',label:'Stop time',kind:'number',default:'10u',unit:'s'},
    {key:'start',label:'Start (settled)',kind:'number',optional:true,unit:'s'},{key:'window',label:'Window',kind:'select',options:['hanning','blackman','hamming','rectangular','flattop','gaussian'],default:'hanning'}],
    summary:f=>'tran to '+f.stop+', spectrum of v('+f.node+'), '+f.window,
    build:f=>['tran '+f.step+' '+f.stop+(has(f.start)?' '+f.start:''),'linearize v('+f.node+')','set specwindow='+f.window,'fft v('+f.node+')'].join('\n')},
  {type:'fourier',label:'Fourier / THD',description:'Transient, then harmonics and THD of a node at a fundamental',keywords:'fourier thd harmonic distortion large signal four',fields:[
    {key:'node',label:'Node',kind:'node',default:'out'},{key:'f0',label:'Fundamental',kind:'number',default:'1Meg',unit:'Hz'},{key:'step',label:'Step',kind:'number',default:'1n',unit:'s'},{key:'stop',label:'Stop time',kind:'number',default:'10u',unit:'s'}],
    summary:f=>'harmonics of v('+f.node+') at '+f.f0,
    build:f=>['tran '+f.step+' '+f.stop,'fourier '+f.f0+' v('+f.node+')'].join('\n')},
  {type:'sweep',label:'Parametric sweep',description:'Repeat an analysis for each value of a design variable',keywords:'parametric sweep param alter corner foreach variable step',fields:[
    {key:'param',label:'Variable',kind:'text',default:'w'},{key:'values',label:'Values',kind:'text',default:'1u 2u 4u',hint:'space separated'},
    {key:'analysis',label:'Analysis',kind:'select',options:['op','ac','tran','dc'],default:'ac'},
    {key:'source',label:'Source',kind:'source',show:f=>f.analysis==='dc'},{key:'start',label:'Start',kind:'number',default:'0',show:f=>f.analysis!=='op'},
    {key:'stop',label:'Stop',kind:'number',default:'1G',show:f=>f.analysis!=='op'},{key:'step',label:'Step / points',kind:'number',default:'20',show:f=>f.analysis!=='op'}],
    summary:f=>f.param+' = '+f.values+', '+f.analysis+' each',
    build:f=>{const inner=f.analysis==='op'?'op':f.analysis==='ac'?'ac dec '+f.step+' '+(f.start==='0'?'1':f.start)+' '+f.stop:f.analysis==='tran'?'tran '+f.step+' '+f.stop:'dc '+f.source+' '+f.start+' '+f.stop+' '+f.step;
      return ['set appendwrite','foreach ohmbench_value '+f.values,'alterparam '+f.param+' = $ohmbench_value','reset',inner,'write {raw} all','end','unset appendwrite'].join('\n');}},
  {type:'iip3',label:'IIP3 (two-tone)',description:'Two tones into a source, FFT of a node, IM3 and input intercept point',keywords:'iip3 ip3 oip3 im3 intermodulation two tone linearity rf large signal',fields:[
    {key:'source',label:'Input source',kind:'source'},{key:'node',label:'Output node',kind:'node',default:'out'},
    {key:'f1',label:'Tone 1',kind:'number',default:'2.4G',unit:'Hz'},{key:'df',label:'Spacing',kind:'number',default:'10Meg',unit:'Hz'},
    {key:'amp',label:'Amplitude / tone',kind:'number',default:'10m',unit:'V'},{key:'rs',label:'Source R',kind:'number',default:'50',unit:'Ω'},
    {key:'settle',label:'Settling',kind:'number',default:'20n',unit:'s'},{key:'periods',label:'Beat periods',kind:'number',default:'4'},{key:'step',label:'Step',kind:'number',optional:true,unit:'s'}],
    // The source becomes a subcircuit: the original source in series with two tones that are off
    // except while this analysis runs, so AC and other transients still see the original input.
    patch:(tb,f)=>{let found=false,original='',sub='',dev='';
      const records=tb.records.map(r=>{if(r.kind!=='instance'||nameOf(r)!==f.source)return r;
        if(!/(^|\/)vsource\.sym$/.test(r.symbol))throw Error('IIP3 needs a vsource as input, not '+r.symbol);found=true;
        original=parseAttrs(r.props).value??'0';sub='ob_twotone_'+f.source!.toLowerCase();dev='x'+f.source!.toLowerCase();
        return {...r,props:setAttr(setAttr(r.props,'name','X'+f.source),'value',sub),dirty:true};});
      if(!found)throw Error('IIP3: no source named '+f.source+' in the testbench');
      const sin=/\bsin\s*\(([^)]*)\)/i.exec(original)?.[1]?.trim().split(/[\s,]+/);
      const f2=String(spiceNumber(f.f1!)+spiceNumber(f.df!)),at=(d:string,args:string)=>'alter @v.'+dev+'.'+d+'[sin] = [ '+args+' ]';
      return {tb:parseSch(writeSch({...tb,records})),
        netlist:['.subckt '+sub+' p m','v0 p a '+original,'v1 a b dc 0 sin(0 0 '+f.f1+')','v2 b m dc 0 sin(0 0 '+f2+')','.ends'],
        markers:{'tones on':[...(sin?[at('v0','0 0 '+(sin[2]??'1G'))]:[]),at('v1','0 '+f.amp+' '+f.f1),at('v2','0 '+f.amp+' '+f2)],
          'tones off':[...(sin?[at('v0',sin.join(' '))]:[]),at('v1','0 0 '+f.f1),at('v2','0 0 '+f2)]}};},
    // ngspice forgets vectors of an earlier plot after fft, so frequencies are written as numbers.
    summary:f=>'two tones '+f.f1+' + '+f.df+' into '+f.source+', IM3 at v('+f.node+')',
    build:f=>{const v='v('+f.node+')';return ['{tones on}','let ob_stop = '+f.settle+' + '+f.periods+'/('+f.df+')',
      'let ob_step = '+(has(f.step)?f.step:'1/(20*('+f.f1+'+'+f.df+'))'),'tran $&ob_step $&ob_stop '+f.settle,'{tones off}','linearize '+v,'set specwindow=hanning','fft '+v,
      'let ob_bin = frequency[1]-frequency[0]','let ob_i1 = floor(('+f.f1+')/ob_bin+0.5)','let ob_i3 = floor(('+f.f1+'-'+f.df+')/ob_bin+0.5)',
      'let p1_db = db('+v+'[ob_i1])','let im3_db = db('+v+'[ob_i3])','let pin_dbm = 10*log10(('+f.amp+')^2/(8*'+f.rs+')/1m)',
      'let iip3_dbm = pin_dbm + (p1_db - im3_db)/2','let oip3_dbm = iip3_dbm + p1_db - pin_dbm'].join('\n');},
    outputs:()=>[{name:'iip3',expression:'iip3_dbm'},{name:'oip3',expression:'oip3_dbm'},{name:'im3_dbc',expression:'im3_db - p1_db'}]},
];
export const analysisTypes=analysisDefs.map(d=>d.type);
export type AnalysisType=string;
export const defOf=(type:string)=>analysisDefs.find(d=>d.type===type);
export interface SimulatorAnalysis {id:string;type:AnalysisType;enabled:boolean;fields:Record<string,string>}
export interface SimulatorOutput {name:string;analysis:AnalysisType;kind:'measure'|'expression';expression:string;spec:string}
export interface SimulatorSetup {
  version:2;testbench:string;models:string;
  analyses:SimulatorAnalysis[];
  variables:{name:string;value:string}[];
  outputs:SimulatorOutput[];
  temperature:string;
}
export function newAnalysis(type:string,fill:{nets?:string[];sources?:string[]}={}):SimulatorAnalysis{
  const d=defOf(type)!,fields:Record<string,string>={};
  for(const f of d.fields){if(f.kind==='node'&&fill.nets?.length&&!f.optional){fields[f.key]=f.default&&fill.nets.includes(f.default)?f.default:fill.nets.find(n=>n!=='0')??'0';continue;}fields[f.key]=f.default??(f.optional?'':f.kind==='source'?fill.sources?.[0]??'':f.kind==='node'?fill.nets?.[0]??'':f.kind==='check'?'false':'');}
  return {id:Math.random().toString(36).slice(2,9),type,enabled:true,fields};
}
export const summaryOf=(a:SimulatorAnalysis)=>defOf(a.type)?.summary?.(a.fields)??commandOf(a);
export const visibleFields=(a:SimulatorAnalysis)=>(defOf(a.type)?.fields??[]).filter(f=>!f.show||f.show(a.fields));
export function missingFields(a:SimulatorAnalysis){return visibleFields(a).filter(f=>!f.optional&&f.kind!=='check'&&!has(a.fields[f.key])).map(f=>f.label);}
export const commandOf=(a:SimulatorAnalysis)=>defOf(a.type)?.build(a.fields).split('\n').map(l=>l.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n')??'';
/** Adds an analysis with its default outputs. */
export function addAnalysis(s:SimulatorSetup,type:string,hints:{nets?:string[];sources?:string[]}={},fields:Record<string,string>={}):SimulatorSetup{
  const a=newAnalysis(type,hints);a.fields={...a.fields,...fields};
  const taken=new Set(s.outputs.map(o=>o.name));
  const outs=(defOf(type)!.outputs?.(a.fields)??[]).filter(o=>!taken.has(o.name)).map(o=>({name:o.name,analysis:type,kind:'expression' as const,expression:o.expression,spec:o.spec??''}));
  return {...s,analyses:[...s.analyses,a],outputs:[...s.outputs,...outs]};
}
export function emptySetup(testbench=''):SimulatorSetup{return {version:2,testbench,models:'',analyses:[],variables:[],outputs:[],temperature:'27'};}
export function parseSetup(text:string):SimulatorSetup{
  const raw=JSON.parse(text) as Partial<SimulatorSetup>,base=emptySetup(raw.testbench??'');
  const analyses=(raw.analyses??[]).filter(a=>a&&defOf(a.type)&&a.fields).map(a=>({...newAnalysis(a.type),...a,fields:{...newAnalysis(a.type).fields,...a.fields}}));
  return {...base,...raw,version:2,analyses,variables:raw.variables??[],outputs:raw.outputs??[],models:raw.models??'',temperature:raw.temperature??'27'};
}
export const writeSetup=(s:SimulatorSetup)=>JSON.stringify(s,null,2)+'\n';

// SPICE lines for a setup. Measures and expressions run after their analysis and print `name = value`.
export function compileSetup(s:SimulatorSetup,markers:Record<string,Record<string,string[]>>={}):string[]{
  const lines=['* ohmbench simulator'];
  if(s.models.trim())lines.push(...s.models.split(/\r?\n/).filter(l=>l.trim()));
  for(const v of s.variables)if(v.name.trim())lines.push('.param '+v.name.trim()+'='+v.value.trim());
  if(s.temperature.trim())lines.push('.temp '+s.temperature.trim());
  const enabled=s.analyses.filter(a=>a.enabled);
  if(!enabled.length)return lines;
  lines.push('.control');
  enabled.forEach((a,i)=>{
    const raw='ohmbench_'+a.type+'_'+i+'.raw',cmd=commandOf(a);
    lines.push(...cmd.replaceAll('{raw}',raw).split('\n').flatMap(l=>{const m=/^\{(.+)\}$/.exec(l);return m?markers[a.id]?.[m[1]!]??['* '+m[1]]:[l];}));
    for(const o of s.outputs.filter(o=>o.analysis===a.type&&o.name.trim()&&o.expression.trim())){
      if(o.kind==='measure')lines.push('meas '+a.type+' '+o.name.trim()+' '+o.expression.trim());
      else lines.push('let '+o.name.trim()+' = '+o.expression.trim(),'print '+o.name.trim());
    }
    if(!cmd.includes('{raw}'))lines.push('write '+raw+' all');
  });
  lines.push('quit','.endc');
  return lines;
}
// The testbench with the setup as a hidden code block. The schematic file itself is never changed.
export function deck(tb:SchDocument,s:SimulatorSetup):SchDocument{
  const netlist:string[]=[],markers:Record<string,Record<string,string[]>>={};
  for(const a of s.analyses)if(a.enabled){const p=defOf(a.type)?.patch;if(p){const r=p(tb,a.fields);tb=r.tb;netlist.push(...r.netlist);markers[a.id]=r.markers;}}
  const props=setAttr(setAttr(setAttr('','name','OHMBENCH_SIMULATOR'),'only_toplevel','true'),'value',[...netlist,...compileSetup(s,markers)].join('\n'));
  const text=writeSch(tb).replace(/\n*$/,'\n')+'C {devices/code.sym} -100000 -100000 0 0 {'+props+'}\n';
  return parseSch(text);
}
export function checkSpec(spec:string,value:number|undefined){
  if(value==null)return '';
  const m=/^\s*(<=|>=|<|>|=)\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)\s*$/i.exec(spec);
  if(!m)return '';const n=Number(m[2]);
  return (m[1]==='<'?value<n:m[1]==='>'?value>n:m[1]==='<='?value<=n:m[1]==='>='?value>=n:value===n)?'pass':'fail';
}

// ---- assistant access: the simulator setup as text, and `!sim` commands that change it ----
export const simHelp=`Simulator commands (the simulator view is separate from the schematic; never draw analyses on the schematic):
!sim analysis TYPE key=value ...   add an analysis, or change the first one of that type. TYPES: ${analysisDefs.map(d=>d.type).join(', ')}
!sim enable TYPE | !sim disable TYPE | !sim remove TYPE
!sim var NAME=VALUE | !sim unvar NAME      design variables (.param), use {NAME} in device values
!sim output NAME TYPE "EXPRESSION" [spec="> 6"] [measure]   scalar output after analysis TYPE, e.g. vecmax(db(v(out))); with measure it is a .meas body such as "when v(out)=0.5"
!sim unoutput NAME | !sim temp 27 | !sim testbench PATH | !sim model ".model nch nmos level=1"
!sim run    save and run the setup
Analysis fields: ${analysisDefs.map(d=>d.type+'('+d.fields.map(f=>f.key).join(',')+')').join(' ')}`;
function tokens(line:string){const out:string[]=[];const re=/(\w+=)?"((?:[^"\\]|\\.)*)"|\S+/g;let m;
  while((m=re.exec(line)))out.push(m[2]!==undefined?(m[1]??'')+m[2].replace(/\\"/g,'"'):m[0]);return out;}
export function describeSetup(path:string,s:SimulatorSetup,hints?:{nets:string[];sources:string[]}){
  const lines=['Simulator view '+path+' (testbench '+(s.testbench||'none')+', temperature '+s.temperature+'):'];
  if(hints)lines.push('Testbench nets: '+hints.nets.join(' ')+'; sources: '+(hints.sources.join(' ')||'none'));
  lines.push(...s.analyses.map(a=>'- '+a.type+(a.enabled?'':' (disabled)')+' '+Object.entries(a.fields).filter(([,v])=>v!=='').map(([k,v])=>k+'='+v).join(' ')));
  if(!s.analyses.length)lines.push('- no analyses yet');
  for(const v of s.variables)lines.push('var '+v.name+'='+v.value);
  for(const o of s.outputs)lines.push('output '+o.name+' '+o.analysis+' '+JSON.stringify(o.expression)+(o.spec?' spec="'+o.spec+'"':'')+(o.kind==='measure'?' measure':''));
  if(s.models.trim())lines.push('models: '+s.models.trim().split('\n').join(' | '));
  return lines.join('\n');
}
/** Applies one `!sim` command. Returns the new setup and whether it asked to run. Throws on a bad command. */
export function applySimCommand(s:SimulatorSetup,command:string,hints:{nets?:string[];sources?:string[]}={}):{setup:SimulatorSetup;run:boolean}{
  const [verb,...args]=tokens(command.replace(/^!?sim\s*/,''));
  const typed=(t?:string)=>{if(!t||!defOf(t))throw Error('Unknown analysis '+(t??'')+'. Use one of '+analysisTypes.join(', '));return t;};
  const pairs=(list:string[])=>Object.fromEntries(list.filter(a=>a.includes('=')).map(a=>{const i=a.indexOf('=');return [a.slice(0,i),a.slice(i+1)];}));
  switch(verb){
    case 'analysis':{const t=typed(args[0]),f=pairs(args.slice(1)),known=new Set(defOf(t)!.fields.map(x=>x.key));
      const bad=Object.keys(f).filter(k=>!known.has(k));if(bad.length)throw Error(t+' has no field '+bad.join(', ')+'. Fields: '+[...known].join(', '));
      const i=s.analyses.findIndex(a=>a.type===t);
      if(i<0)return {setup:addAnalysis(s,t,hints,f),run:false};
      return {setup:{...s,analyses:s.analyses.map((a,j)=>j===i?{...a,enabled:true,fields:{...a.fields,...f}}:a)},run:false};}
    case 'enable':case 'disable':{const t=typed(args[0]);if(!s.analyses.some(a=>a.type===t))throw Error('No '+t+' analysis');
      return {setup:{...s,analyses:s.analyses.map(a=>a.type===t?{...a,enabled:verb==='enable'}:a)},run:false};}
    case 'remove':{const t=typed(args[0]);return {setup:{...s,analyses:s.analyses.filter(a=>a.type!==t),outputs:s.outputs.filter(o=>o.analysis!==t)},run:false};}
    case 'var':{const f=pairs(args);if(!Object.keys(f).length)throw Error('Write !sim var NAME=VALUE');
      const vars=[...s.variables];for(const [name,value] of Object.entries(f)){const i=vars.findIndex(v=>v.name===name);if(i<0)vars.push({name,value});else vars[i]={name,value};}
      return {setup:{...s,variables:vars},run:false};}
    case 'unvar':return {setup:{...s,variables:s.variables.filter(v=>!args.includes(v.name))},run:false};
    case 'output':{const [name,t,expression,...rest]=args;if(!name||!expression)throw Error('Write !sim output NAME TYPE "EXPRESSION"');typed(t);
      const o:SimulatorOutput={name,analysis:t!,kind:rest.includes('measure')?'measure':'expression',expression,spec:pairs(rest).spec??''};
      return {setup:{...s,outputs:s.outputs.some(x=>x.name===name)?s.outputs.map(x=>x.name===name?o:x):[...s.outputs,o]},run:false};}
    case 'unoutput':return {setup:{...s,outputs:s.outputs.filter(o=>!args.includes(o.name))},run:false};
    case 'temp':if(!args[0])throw Error('Write !sim temp 27');return {setup:{...s,temperature:args[0]},run:false};
    case 'testbench':if(!args[0])throw Error('Write !sim testbench PATH');return {setup:{...s,testbench:args[0]},run:false};
    case 'model':if(!args.length)throw Error('Write !sim model ".model ..."');return {setup:{...s,models:[s.models.trim(),args.join(' ')].filter(Boolean).join('\n')},run:false};
    case 'run':return {setup:s,run:true};
    default:throw Error('Unknown simulator command '+(verb??''));
  }
}
