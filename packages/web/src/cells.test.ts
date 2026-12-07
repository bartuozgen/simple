import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {analysisDefs,applySimCommand,describeSetup,catalog,classify,compileSetup,deck,emptySetup,missingFields,newAnalysis,parseSetup} from './cells';
import {parseSch,writeSch} from './coreAdapter';

it('groups workspace files into library, cell and view', ()=>{
  const cat=catalog(['rc.sch','rc.sym','rc_tb.sch','rc.simulator','rf/lna.sch','rf/tb_lna.sch','rf/lna.gds','notes.txt'],'ws');
  expect([...cat.keys()]).toEqual(['rf','ws']);
  expect(cat.get('ws')!.get('rc')!.map(v=>v.view)).toEqual(['schematic','symbol','testbench','simulator']);
  expect(cat.get('rf')!.get('lna')!.map(v=>v.view)).toEqual(['schematic','testbench','layout']);
  expect(classify('notes.txt','ws')).toBeUndefined();
});

it('builds every analysis command from its form without typing syntax', ()=>{
  for(const d of analysisDefs){const a=newAnalysis(d.type,{nets:['out','0'],sources:['Vin']});
    expect(missingFields(a)).toEqual([]);expect(d.build(a.fields).length).toBeGreaterThan(0);}
  const tran=newAnalysis('tran');tran.fields.max='1p';
  expect(analysisDefs.find(d=>d.type==='tran')!.build(tran.fields)).toBe('tran 1n 1u 0 1p');
  expect(analysisDefs.find(d=>d.type==='noise')!.build(newAnalysis('noise',{nets:['out','0'],sources:['Vin']}).fields)).toBe('noise v(out) Vin dec 20 1 1G');
});

it('adds the simulator setup to the testbench deck only', ()=>{
  const setup=parseSetup(readFileSync('examples/rc_lowpass.simulator','utf8'));
  const lines=compileSetup(setup);
  expect(lines).toContain('ac dec 100 10 10Meg');
  expect(lines).toContain('meas ac corner when vm(out)=0.70710678');
  const tb=parseSch(readFileSync('examples/rc_lowpass.sch','utf8')),run=deck(tb,setup);
  expect(writeSch(tb)).not.toContain('OHMBENCH_SIMULATOR');
  expect(writeSch(run)).toContain('OHMBENCH_SIMULATOR');
  expect(compileSetup(emptySetup())).toEqual(['* ohmbench simulator','.temp 27']);
});

it('lets the assistant edit the simulator setup with !sim commands', ()=>{
  let s=emptySetup('tb.sch');
  for(const c of ['!sim analysis ac fstop=1G','!sim analysis fft node=out stop=20u','!sim var rl=2k','!sim output gain ac "vecmax(db(v(out)))" spec="> 6"','!sim disable fft','!sim temp 85'])
    s=applySimCommand(s,c,{nets:['out','0'],sources:['Vin']}).setup;
  expect(s.analyses.map(a=>[a.type,a.enabled])).toEqual([['ac',true],['fft',false]]);
  expect(s.analyses[0]!.fields.fstop).toBe('1G');
  expect(s.outputs[0]).toEqual({name:'gain',analysis:'ac',kind:'expression',expression:'vecmax(db(v(out)))',spec:'> 6'});
  expect(applySimCommand(s,'!sim run').run).toBe(true);
  expect(()=>applySimCommand(s,'!sim analysis xyz')).toThrow(/Unknown analysis/);
  expect(describeSetup('a.simulator',s)).toContain('output gain ac');
  const sweep=applySimCommand(s,'!sim analysis sweep param=rl values="1k 2k"').setup;
  const lines=compileSetup(sweep);
  expect(lines).toContain('foreach ohmbench_value 1k 2k');
  expect(lines.filter(l=>l.startsWith('write ohmbench_sweep'))).toHaveLength(1);
});

it('measures IIP3 with two tones on a copy of the testbench', ()=>{
  const tb=parseSch(readFileSync('examples/rf_demo/rf_rx_tb.sch','utf8'));
  const s=applySimCommand(emptySetup('rf_demo/rf_rx_tb.sch'),'!sim analysis iip3 source=Vrf node=xdut.lna_out',{nets:['if_out','0'],sources:['Vrf']}).setup;
  expect(s.outputs.map(o=>o.name)).toEqual(['iip3','oip3','im3_dbc']);
  const run=writeSch(deck(tb,s));
  expect(run).toContain('name=XVrf');expect(run).toContain('.subckt ob_twotone_vrf p m');
  expect(run).toContain('alter @v.xvrf.v2[sin] = [ 0 10m 2410000000 ]');
  expect(writeSch(tb)).not.toContain('XVrf');
  const lines=compileSetup(s);
  expect(lines).toContain('fft v(xdut.lna_out)');expect(lines).toContain('let iip3 = iip3_dbm');
  expect(()=>deck(tb,applySimCommand(emptySetup(),'!sim analysis iip3 source=Vnope').setup)).toThrow(/no source named/);
});
