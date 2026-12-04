import { Folder, MessageSquare } from "lucide-react";
import { sidebarNavRowClassName, SIDEBAR_ROW_INTERACTIVE_CLASS } from "#/components/features/sidebar/sidebar-layout";
import { cn } from "./classnames";
import type { SessionArchive } from "./session-archive.mjs";

export function SessionHistory({archive,projectId,sessionId,error,loading,onOpen,onClear,onProject,onSession}: {
  archive: SessionArchive | null; projectId: string | null; sessionId: string | null;
  error: string; loading: boolean; onOpen: (file: File) => void; onClear: () => void;
  onProject: (id: string) => void; onSession: (id: string) => void;
}) {
  const project = archive?.projects.find(item=>item.id===projectId);
  return <section className="flex min-h-0 flex-1 flex-col border-t border-border mt-2 px-2.5 pt-3" aria-label="Project and conversation history">
    <h2 className="text-2xs font-medium uppercase tracking-wide text-muted">Projects · Local history</h2>
    <label className="file-label mt-2">
      <span>Open saved history</span>
      <input type="file" accept=".json,application/json" onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value="";if(file)onOpen(file);}} />
    </label>
    {(archive || loading || error) && <button type="button" className="clear-button mt-2" onClick={onClear}>Close history</button>}
    {loading && <p role="status" className="text-muted text-xs">Reading local history…</p>}
    {error && <p role="alert" className="text-xs">{error}</p>}
    {!archive && !loading && <p className="text-xs text-muted mt-2">Open a local archive to review saved conversations. Nothing is uploaded or stored in the browser.</p>}
    {archive && <div className="min-h-0 overflow-y-auto overscroll-contain custom-scrollbar-always max-h-64 md:max-h-none">
      {!archive.projects.length && <p className="text-xs text-muted">No saved projects.</p>}
      {archive.projects.map(item=><button type="button" key={item.id} aria-pressed={projectId===item.id}
        className={cn(sidebarNavRowClassName(),projectId===item.id?SIDEBAR_ROW_INTERACTIVE_CLASS.active:SIDEBAR_ROW_INTERACTIVE_CLASS.idle)}
        onClick={()=>onProject(item.id)}><Folder size={16} aria-hidden className="shrink-0"/><span className="truncate">{item.name}</span></button>)}
      {project && <div className="mt-2" aria-label="Selected project conversations">
        <h3 className="text-xs text-muted px-2.5">Conversations</h3>
        {!project.sessions.length && <p className="text-xs text-muted px-2.5">No saved conversations.</p>}
        {project.sessions.map(item=><button type="button" key={item.id} aria-pressed={sessionId===item.id}
          className={cn(sidebarNavRowClassName({indent:true}),sessionId===item.id?SIDEBAR_ROW_INTERACTIVE_CLASS.active:SIDEBAR_ROW_INTERACTIVE_CLASS.idle)}
          onClick={()=>onSession(item.id)}><MessageSquare size={16} aria-hidden className="shrink-0"/><span className="truncate">{item.title}</span></button>)}
      </div>}
    </div>}
  </section>;
}
