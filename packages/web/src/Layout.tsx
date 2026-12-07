import type {Tool} from './api';

// Layout view. Drawing happens in the layout tool (KLayout or Magic); this view opens the cell's layout there.
export function LayoutView({path,cell,tools,connected,launch}:{path:string;cell:string;tools:Tool[];connected:boolean;launch(id:string,action:string,path:string):void}){
  const layoutTools=tools.filter(t=>t.id==='klayout'||t.id==='magic');
  return <div className="layoutview" data-testid="layout-view">
    <div className="lvcanvas"><div className="lvcard">
      <b>{cell}</b><span className="hint mono">{path}</span>
      <p className="hint">Layout editing runs in the layout tool. Opening the view starts it with this cell.</p>
      <div className="actions">{layoutTools.map(t=>t.actions.map(a=><button key={t.id+a} className="btn primary" disabled={!connected||!t.available} title={t.available?t.path??'':'Not installed'} onClick={()=>launch(t.id,a,path)}>{t.label} · {a}</button>))}
      {!layoutTools.length&&<span className="hint">No layout tool reported by the server.</span>}</div>
    </div></div>
  </div>;
}
