import { useEffect,useRef,useState } from "react";
import { Folder,MessageSquare } from "lucide-react";
import { sidebarNavRowClassName,SIDEBAR_ROW_INTERACTIVE_CLASS } from "#/components/features/sidebar/sidebar-layout";
import { cn } from "./classnames";
import { reviewClient } from "./review-client";
import { ConversationWorkspace } from "./conversation-workspace";
import type { SavedSession } from "./session-archive.mjs";

type Row={id:string;label:string};
export function LocalReviewWorkspace({onExit}:{onExit:()=>void}) {
  const client=useRef<ReturnType<typeof reviewClient>|null>(null);
  const active=useRef(false);
  const generation=useRef(0);
  const [token,setToken]=useState("");
  const [connected,setConnected]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [projects,setProjects]=useState<Row[]>([]);
  const [sessions,setSessions]=useState<Row[]>([]);
  const [project,setProject]=useState<string|null>(null);
  const [session,setSession]=useState<SavedSession|null>(null);
  const [name,setName]=useState("");
  const [title,setTitle]=useState("");
  const [note,setNote]=useState("");
  useEffect(()=>()=>{generation.current++;client.current=null;},[]);

  function exit(){
    generation.current++;client.current=null;setToken("");onExit();
  }
  async function perform(action:(current:()=>boolean)=>Promise<void>) {
    if(active.current)return;
    active.current=true;
    const ticket=++generation.current;
    const current=()=>ticket===generation.current;
    setBusy(true);setError("");
    try{await action(current);}
    catch{if(current())setError("Review request failed. Reload records before retrying a write; it may already have been saved.");}
    finally{if(current()){active.current=false;setBusy(false);}}
  }
  function connect(){
    const credential=token;setToken("");
    void perform(async current=>{
      const next=reviewClient(credential);
      const list=await next.projects();
      const saved=await next.selection();
      if(!current())return;
      let restoredSessions:Row[]=[];
      let restoredSession:SavedSession|null=null;
      if(saved.project_id!==null){
        if(!list.some(item=>item.id===saved.project_id))throw new Error("Invalid saved project");
        restoredSessions=await next.sessions(saved.project_id);
        if(saved.session_id!==null){
          if(!restoredSessions.some(item=>item.id===saved.session_id))throw new Error("Invalid saved session");
          restoredSession=await next.session(saved.project_id,saved.session_id);
        }
      }
      if(current()){
        client.current=next;setProjects(list);setProject(saved.project_id);
        setSessions(restoredSessions);setSession(restoredSession);setConnected(true);
      }
    });
  }
  function selectProject(id:string){
    if(active.current)return;
    setProject(id);setSession(null);setSessions([]);setNote("");
    void perform(async current=>{
      const connection=client.current!;
      const list=await connection.sessions(id);
      if(!current())return;
      await connection.saveSelection(id,null);
      if(current())setSessions(list);
    });
  }
  function selectSession(id:string){
    if(!project||active.current)return;
    setSession(null);setNote("");
    void perform(async current=>{
      const connection=client.current!;
      const next=await connection.session(project,id);
      if(!current())return;
      await connection.saveSelection(project,id);
      if(current())setSession(next);
    });
  }
  function createProject(){
    void perform(async current=>{
      const connection=client.current!;
      await connection.createProject(name);
      const list=await connection.projects();
      if(current()){setProjects(list);setName("");}
    });
  }
  function createSession(){
    if(!project)return;
    void perform(async current=>{
      const connection=client.current!;
      await connection.createSession(project,title);
      const list=await connection.sessions(project);
      if(current()){setSessions(list);setTitle("");}
    });
  }
  function saveNote(){
    if(!project||!session)return;
    const id=session.id;
    void perform(async current=>{
      const connection=client.current!;
      await connection.append(project,id,note);
      if(current())setNote("");
      const next=await connection.session(project,id);
      if(current())setSession(next);
    });
  }
  function clearSelection(){
    if(active.current)return;
    void perform(async current=>{
      await client.current!.saveSelection(null,null);
      if(current()){setProject(null);setSession(null);setSessions([]);setNote("");setTitle("");}
    });
  }
  function reload(){
    void perform(async current=>{
      const connection=client.current!;
      const list=await connection.projects();
      if(!current())return;
      setProjects(list);
      if(!project)return;
      const next=await connection.sessions(project);
      if(!current())return;
      setSessions(next);
      if(!session)return;
      const record=await connection.session(project,session.id);
      if(current())setSession(record);
    });
  }
  const inputClass="w-full border border-border rounded p-2 text-sm";
  return <div className="flex flex-col md:flex-row min-h-0 flex-1 overflow-auto" aria-label="Private local review">
    <aside className="flex flex-col gap-2 border-b md:border-b-0 md:border-r border-border p-3 md:w-64 md:shrink-0 overflow-y-auto" aria-label="Local review projects">
      <h2 className="text-2xs font-medium uppercase tracking-wide text-muted">Private review workspace</h2>
      <button type="button" className="clear-button" onClick={exit}>Return to offline view</button>
      {!connected?<><label className="text-xs">Review credential<input className={inputClass} type="password" autoComplete="off" value={token} maxLength={64} onChange={e=>setToken(e.target.value)}/></label>
        <button type="button" className="clear-button" disabled={busy||!/^[a-f0-9]{64}$/.test(token)} onClick={connect}>Connect to local review service</button>
        <p className="text-xs text-muted">Use the dedicated review credential, not the engine token. No browser storage.</p></>:<>
        <button type="button" className="clear-button" disabled={busy} onClick={reload}>Reload records</button>
        <button type="button" className="clear-button" disabled={busy} onClick={clearSelection}>Clear saved selection</button>
        <label className="text-xs">New project<input className={inputClass} value={name} maxLength={160} disabled={busy} onChange={e=>setName(e.target.value)}/></label>
        <button type="button" className="clear-button" disabled={busy||!name.trim()} onClick={createProject}>Create project</button>
        {projects.map(item=><button key={item.id} type="button" disabled={busy} aria-pressed={item.id===project} className={cn(sidebarNavRowClassName(),item.id===project?SIDEBAR_ROW_INTERACTIVE_CLASS.active:SIDEBAR_ROW_INTERACTIVE_CLASS.idle)} onClick={()=>selectProject(item.id)}><Folder size={16} aria-hidden/><span className="truncate">{item.label}</span></button>)}
        {project&&<><label className="text-xs">New session<input className={inputClass} value={title} maxLength={160} disabled={busy} onChange={e=>setTitle(e.target.value)}/></label>
          <button type="button" className="clear-button" disabled={busy||!title.trim()} onClick={createSession}>Create session</button>
          {sessions.map(item=><button key={item.id} type="button" disabled={busy} aria-pressed={item.id===session?.id} className={cn(sidebarNavRowClassName({indent:true}),item.id===session?.id?SIDEBAR_ROW_INTERACTIVE_CLASS.active:SIDEBAR_ROW_INTERACTIVE_CLASS.idle)} onClick={()=>selectSession(item.id)}><MessageSquare size={16} aria-hidden/><span className="truncate">{item.label}</span></button>)}</>}
      </>}
      {busy&&<p role="status" className="text-xs text-muted">Working with local records…</p>}
      {error&&<p role="alert" className="text-xs">{error}</p>}
    </aside>
    <div className="min-w-0 flex flex-1 flex-col">
      <ConversationWorkspace key={session?.id??"review"} snapshot={null} source={null} onLoadSample={()=>{}} archiveOpen savedSession={session} localReview composer={connected&&session?<div className="rounded-xl border border-border bg-surface p-3 text-sm">
        <label className="block text-xs">Operator review note<textarea className={inputClass} value={note} rows={3} maxLength={8000} disabled={busy} onChange={e=>setNote(e.target.value)}/></label>
        <button type="button" className="clear-button mt-2" disabled={busy||!note.trim()} onClick={saveNote}>Save note</button>
        <p className="text-xs text-muted mt-2">Saved locally. No agent receives or executes this text.</p>
      </div>:undefined}/>
    </div>
  </div>;
}
