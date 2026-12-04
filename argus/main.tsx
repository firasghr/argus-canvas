import { useRef, useState } from "react";
import { parseSnapshot, type Snapshot } from "./snapshot.mjs";
import { selectRecords, recordDetail } from "./review.mjs";
import { demoSnapshot } from "./demo";
import { createRoot } from "react-dom/client";
import { Activity, ChevronLeft, ChevronRight, Database, FileText, Folder, LayoutDashboard, MessageSquare, Shield } from "lucide-react";
import { SidebarNavLink } from "#/components/features/sidebar/sidebar-nav-link";
import { NavigationProvider } from "#/context/navigation-context";
import { sidebarHeaderRowClassName, sidebarNavListClassName, SIDEBAR_ICON_BUTTON_CLASS, SIDEBAR_ICON_SLOT_CLASS } from "#/components/features/sidebar/sidebar-layout";
import { cn } from "./classnames";
import { Typography } from "#/ui/typography";
import { Divider } from "#/ui/divider";
import { BrandBadge } from "#/components/shared/badge";
import { ConversationWorkspace } from "./conversation-workspace";
import { parseSessionArchive, selectSession, type SessionArchive } from "./session-archive.mjs";
import { SessionHistory } from "./session-history";
import { LocalReviewWorkspace } from "./local-review-workspace";
import "./workspace.css";

const sections = [
  { name: "Chat", icon: MessageSquare, detail: "Review a conversation and its supporting records." },
  { name: "Overview", icon: LayoutDashboard, detail: "A private workspace for reviewing local records." },
  { name: "Records", icon: Folder, detail: "Review saved synthetic run metadata from a local file." },
  { name: "Evidence", icon: Database, detail: "Review recorded synthetic evidence hashes and verification limits." },
  { name: "Reports", icon: FileText, detail: "Review aggregate counts from the imported snapshot." },
  { name: "System", icon: Activity, detail: "No backend is connected. Runtime status is unknown." },
] as const;

type Section = (typeof sections)[number]["name"];

function RecordBrowser({snapshot}: {snapshot: Snapshot}) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const rows = selectRecords(snapshot, query, state);
  const current = rows.find((job) => job.id === selectedId) ?? rows[0];
  const detail = current ? recordDetail(snapshot, current.id) : null;
  return (
    <div className="record-panel">
      <Typography.H2>Record history</Typography.H2>
      <div className="review-filters">
        <label>Search records<input type="search" value={query} maxLength={100} placeholder="ID, action or status" onChange={(event) => setQuery(event.target.value)} /></label>
        <label>Status<select value={state} onChange={(event) => setState(event.target.value)}>
          {["all","created","queued","running","awaiting_approval","completed","failed","cancelled"].map((value) => <option key={value} value={value}>{value.replaceAll("_"," ")}</option>)}
        </select></label>
      </div>
      <p className="muted" role="status">{rows.length} of {snapshot.jobs.length} imported records</p>
      <div className="review-layout">
        <div className="review-list" aria-label="Imported records">
          {!rows.length && <p className="muted">No matching records.</p>}
          {rows.map((job) => (
            <button key={job.id} type="button" className="review-row" aria-pressed={current?.id === job.id} onClick={() => setSelectedId(job.id)}>
              <span>{job.action === "fixture_check" ? "Synthetic fixture" : "Restricted Hermes record"}</span>
              <span className="muted">{job.id.slice(0,8)} · {job.updatedAt.slice(0,10)}</span>
              <span className="state-label">{job.state.replaceAll("_"," ")}</span>
            </button>
          ))}
        </div>
        {detail && <section className="record-card review-detail" aria-label="Selected record">
          <Typography.H2>Record inspector</Typography.H2>
          <dl className="record-fields">
            <dt>Record ID</dt><dd><code>{detail.job.id}</code></dd>
            <dt>Recorded state</dt><dd>{detail.job.state}</dd>
            <dt>Created</dt><dd>{detail.job.createdAt}</dd>
            <dt>Updated</dt><dd>{detail.job.updatedAt}</dd>
            <dt>Revision</dt><dd>{detail.job.revision}</dd>
            <dt>Local operation units</dt><dd>{detail.job.spentUnits} / {detail.job.budgetUnits}</dd>
          </dl>
          <Divider />
          <Typography.H3>Recorded event timeline</Typography.H3>
          {!detail.events.length && <p className="muted">No imported events for this record.</p>}
          <ol className="review-timeline">{detail.events.map((event) => <li key={event.sequence}><strong>Event #{event.sequence}</strong><time dateTime={event.at}>{event.at}</time></li>)}</ol>
          <Divider />
          <Typography.H3>Associated evidence</Typography.H3>
          {!detail.evidence.length && <p className="muted">No imported evidence for this record.</p>}
          {detail.evidence.map((item) => <div className="digest" key={item.id}><span>{item.kind} · Unverified</span><code>{item.sha256}</code></div>)}
          <p className="muted">Historical snapshot only. Timestamps and digests are not independently attested.</p>
        </section>}
      </div>
    </div>
  );
}

function RecordViews({ snapshot, section }: {snapshot: Snapshot; section: Section}) {
  const completed = snapshot.jobs.filter((job) => job.state === "completed").length;
  if (section === "Overview" || section === "Reports") {
    return (
      <div className="record-panel">
        <Typography.H2>{section === "Reports" ? "Imported record summary" : "Snapshot overview"}</Typography.H2>
        <div className="overview-grid">
          {[
            ["Imported runs", snapshot.jobs.length],
            ["Completed runs", completed],
            ["Synthetic evidence rows", snapshot.evidence.length],
            ["Recorded events", snapshot.events.length],
          ].map(([label, value]) => (
            <div className="metric" key={label}><Typography.Text>{label}</Typography.Text><strong>{value}</strong></div>
          ))}
        </div>
        <Typography.Paragraph className="muted">
          Counts describe this imported file only. Completion does not establish security.
          No independent verification or live execution is attested by these records.
        </Typography.Paragraph>
      </div>
    );
  }
  if (section === "Records") return <RecordBrowser snapshot={snapshot} />;
  if (section === "Evidence") {
    return (
      <div className="record-panel">
        <Typography.H2>Synthetic evidence</Typography.H2>
        {!snapshot.evidence.length && <Typography.Paragraph>No evidence in this snapshot.</Typography.Paragraph>}
        {snapshot.evidence.map((item) => (
          <article className="record-card" key={item.id}>
            <div className="record-heading"><Typography.H3>{item.kind}</Typography.H3><span className="state-label">Unverified</span></div>
            <dl className="record-fields">
              <dt>Run ID</dt><dd><code>{item.runId}</code></dd>
              <dt>Recorded SHA-256</dt><dd><code>{item.sha256}</code></dd>
              <dt>Recorded at</dt><dd>{item.collectedAt}</dd>
              <dt>Origin</dt><dd>Synthetic — imported metadata</dd>
            </dl>
          </article>
        ))}
        <Typography.Paragraph className="muted">Hashes are displayed as recorded; underlying evidence bytes are not checked.</Typography.Paragraph>
      </div>
    );
  }
  return (
    <div className="record-panel">
      <Typography.H2>Offline workspace</Typography.H2>
      <Typography.Paragraph>No runtime is connected. Imported records do not establish current availability or authorization.</Typography.Paragraph>
    </div>
  );
}

function Workspace() {
  const [selected, setSelected] = useState<Section>("Chat");
  const [reviewMode, setReviewMode] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState("");
  const [source, setSource] = useState<"demo" | "import" | null>(null);
  const [snapshotVersion, setSnapshotVersion] = useState(0);
  const [loading, setLoading] = useState(false);
  const generation = useRef(0);
  const [archive, setArchive] = useState<SessionArchive | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState("");
  const [historyLoading, setHistoryLoading] = useState(false);
  const historyGeneration = useRef(0);
  function clearHistory() {
    historyGeneration.current++;
    setArchive(null);
    setProjectId(null);
    setSessionId(null);
    setHistoryError("");
    setHistoryLoading(false);
  }
  async function openHistory(file: File) {
    clearHistory();
    const ticket = historyGeneration.current;
    setHistoryLoading(true);
    setSelected("Chat");
    try {
      if (file.size > 1024 * 1024) throw new Error("File too large");
      const next = parseSessionArchive(JSON.parse(await file.text()));
      if (historyGeneration.current !== ticket) return;
      setArchive(next);
    } catch {
      if (historyGeneration.current === ticket) setHistoryError("Invalid project history file. Choose a supported archive under 1 MiB.");
    } finally {
      if (historyGeneration.current === ticket) setHistoryLoading(false);
    }
  }
  const activeSession = selectSession(archive, projectId, sessionId);
  const archiveMode = archive !== null || historyLoading || !!historyError;
  async function importFile(file: File) {
    const ticket = ++generation.current;
    setSnapshot(null);
    setSource(null);
    setError("");
    setLoading(true);
    try {
      if (file.size > 1024 * 1024) throw new Error("File too large");
      const next = parseSnapshot(JSON.parse(await file.text()));
      if (ticket === generation.current) {
        setSnapshot(next);
        setSource("import");
        setSnapshotVersion(ticket);
      }
    } catch {
      if (ticket === generation.current) setError("Could not import this file. Choose a supported synthetic snapshot under 1 MiB.");
    } finally {
      if (ticket === generation.current) setLoading(false);
    }
  }
  function loadDemo() {
    const ticket = ++generation.current;
    setSnapshot(parseSnapshot(demoSnapshot));
    setSource("demo");
    setSnapshotVersion(ticket);
    setError("");
    setLoading(false);
  }
  function clearSnapshot() {
    generation.current++;
    setSnapshot(null);
    setSource(null);
    setLoading(false);
    setError("");
  }
  const section = sections.find((item) => item.name === selected) ?? sections[0];
  return (
    <NavigationProvider value={{
      currentPath: selected === "Chat" ? "/" : "/" + selected.toLowerCase(),
      conversationId: null,
      isNavigating: false,
      navigate: (to) => {
        const next = sections.find((item) => (item.name === "Chat" ? "/" : "/" + item.name.toLowerCase()) === to);
        if (next) { setReviewMode(false); setSelected(next.name); }
      },
    }}>
    <div className="app-shell-safe-area argus-shell flex flex-col md:flex-row bg-canvas-base">
      <aside aria-label="Workspace navigation" data-collapsed={collapsed} className={cn("argus-rail relative flex bg-canvas-base flex-col min-h-0 sidebar-text-scale md:border-r md:border-border", collapsed ? "md:w-15 md:min-w-15 md:px-2.5" : "md:w-[300px] md:min-w-[300px] pb-2 md:pl-2.5 md:pr-0")}>
        <div className={sidebarHeaderRowClassName(collapsed)}>
          <span className={SIDEBAR_ICON_SLOT_CLASS}><Shield aria-hidden="true" size={18} className="text-logo" /></span>
          {!collapsed && <span className="text-sm font-semibold text-contrast">ARGUS</span>}
          <button type="button" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)} className={cn(SIDEBAR_ICON_BUTTON_CLASS,"ml-auto hidden md:inline-flex text-muted hover:text-contrast hover:bg-surface-raised")}>
            {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>
        <nav aria-label="Workspace" className={cn(sidebarNavListClassName(collapsed),"argus-nav")}>
          {sections.map(({ name, icon: Icon }) => (
            <SidebarNavLink key={name} to={name === "Chat" ? "/" : "/" + name.toLowerCase()} label={name} end collapsed={collapsed} icon={<Icon aria-hidden="true" size={18} />} />
          ))}
        </nav>
        {!collapsed && !reviewMode && <button type="button" className="clear-button mx-2.5 mt-2" onClick={()=>{clearHistory();setReviewMode(true);setSelected("Chat");}}>Local review connection</button>}
        {!collapsed && !reviewMode && <SessionHistory archive={archive} projectId={projectId} sessionId={sessionId} error={historyError} loading={historyLoading}
          onOpen={(file) => void openHistory(file)} onClear={clearHistory}
          onProject={(id) => { setProjectId(id); setSessionId(null); setSelected("Chat"); }}
          onSession={(id) => { setSessionId(id); setSelected("Chat"); }} />}
        <div className="mt-auto px-2.5 py-3 hidden md:grid gap-2">
          <Divider />
          {!collapsed && <Typography.Text className="text-muted">{snapshot ? "Local snapshot loaded" : "Offline preview"}</Typography.Text>}
        </div>
      </aside>
      <main className="content min-w-0 flex-1">
        <header className="topbar">
          <Typography.Text className="muted">Workspace / {selected}</Typography.Text>
          <div className="header-modes"><span className="state-label">{reviewMode ? "LOCAL REVIEW MODE" : "OFFLINE"}</span><BrandBadge className="mode-badge">{reviewMode ? "NOTES ONLY" : "READ ONLY"}</BrandBadge></div>
        </header>
        <Divider />
        {reviewMode ? <LocalReviewWorkspace onExit={()=>setReviewMode(false)} /> : selected === "Chat" ? <ConversationWorkspace key={archiveMode ? projectId + ":" + sessionId : "sample"} snapshot={archiveMode ? null : snapshot} source={archiveMode ? null : source} onLoadSample={loadDemo} archiveOpen={archiveMode} savedSession={activeSession} /> : <section className="page">
          <Typography.H1>{selected}</Typography.H1>
          <Typography.Paragraph className="muted">{section.detail}</Typography.Paragraph>
          <div className="import-controls">
            <label className="file-label">
              <span>Import local snapshot</span>
              <input type="file" accept=".json,application/json" onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void importFile(file);
              }} />
            </label>
            <button type="button" className="clear-button" onClick={loadDemo}>Load sample</button>
            <button type="button" className="clear-button" onClick={clearSnapshot} disabled={!snapshot && !loading && !error}>Clear</button>
          </div>
          <div role="status" aria-live="polite" className="muted">{loading ? "Reading local file…" : snapshot ? source === "demo" ? "Illustrative sample — fabricated records, not actual results." : "Offline snapshot loaded — not a live connection." : ""}</div>
          {error && <div role="alert" className="import-error">{error}</div>}
          {snapshot ? <RecordViews key={snapshotVersion} snapshot={snapshot} section={selected} /> : <div className="empty-state">
            <section.icon aria-hidden="true" size={32} />
            <Typography.H2>No imported records</Typography.H2>
            <Typography.Paragraph className="muted">
              Import a local synthetic-record snapshot to review its metadata. No file is uploaded or sent to a backend.
            </Typography.Paragraph>
          </div>}
          {!snapshot && selected === "Overview" && (
            <div className="overview-grid">
              {sections.filter((item) => item.name !== "Overview").map(({ name, icon: Icon }) => (
                <button className="overview-card" type="button" key={name} onClick={() => setSelected(name)}>
                  <Icon size={20} aria-hidden="true" />
                  <Typography.Text>{name}</Typography.Text>
                  <Typography.Text className="muted">Not connected</Typography.Text>
                </button>
              ))}
            </div>
          )}
        </section>}
        <footer className="footer">ARGUS records workspace · {reviewMode ? "Local review mode" : "Offline"} · No execution controls</footer>
      </main>
    </div>
    </NavigationProvider>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing ARGUS root");
createRoot(root).render(<Workspace />);
