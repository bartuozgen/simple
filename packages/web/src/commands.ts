export const commands=[
 ['New cell view','Mod+N','File'],['Open file','Mod+O','File'],['Save','F2','File'],['Check and save','Shift+X','File'],['Close file','','File'],['Create symbol from pins','','File'],
 ['Undo','U','Edit'],['Redo','Shift+U','Edit'],['Move','M','Edit'],['Copy','C','Edit'],['Paste','Mod+V','Edit'],['Delete','Delete','Edit'],['Rotate','R','Edit'],['Flip','Shift+R','Edit'],['Deselect all','Mod+D','Edit'],
 ['Select','Esc','View'],['Fit schematic','F','View'],['Zoom in','Mod+Z','View'],['Zoom out','Shift+Z','View'],['Compare old / new','B','View'],['Properties','Q','View'],['Descend','E','View'],['Return to parent','Mod+E','View'],['Toggle library manager','Mod+L','View'],
 ['Wire','W','Create'],['Wire name','L','Create'],['Pin','P','Create'],['Insert symbol','I','Create'],['Markup','','Create'],['Note text','N','Create'],['Line','','Create'],['Box','','Create'],['Arc','','Create'],
 ['Open simulator','','Simulation'],['Simulate','','Simulation'],['Stop simulation','','Simulation'],['Generate netlist','','Simulation'],['Tools','','Simulation'],
 ['Assistant','','Window'],['Waveforms','','Window'],['Run log','','Window'],['Shortcuts','?','Help'],['Command palette','Mod+K','Help']
] as const;
export type Command=typeof commands[number][0];
// Cadence Virtuoso schematic bindkeys. Ctrl+Z zooms in as in Virtuoso; U / Shift+U undo and redo.
export function shortcut(e:KeyboardEvent):Command|undefined {
 if(e.altKey||e.isComposing)return;
 const key=e.key.length===1?e.key.toUpperCase():e.key,mod=e.metaKey||e.ctrlKey;
 if(mod&&key==='S')return 'Save';
 if(mod&&key==='C')return 'Copy';
 if(key==='Backspace')return 'Delete';
 if(!mod&&(key==='['||key===']'))return key===']'?'Zoom in':'Zoom out';
 const chord=(mod?'Mod+':'')+(e.shiftKey&&key!=='?'?'Shift+':'')+(key==='Escape'?'Esc':key);
 return commands.find(c=>c[1]===chord)?.[0];
}
