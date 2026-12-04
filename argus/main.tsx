import { useRef, useState } from "react";
import { parseSnapshot, type Snapshot } from "./snapshot.mjs";
import { createRoot } from "react-dom/client";
import { Activity, Database, FileText, Folder, LayoutDashboard, Shield } from "lucide-react";
import { Typography } from "#/ui/typography";
import { Divider } from "#/ui/divider";
import { BrandBadge } from "#/components/shared/badge";
import "./workspace.css";

const sections = [
  { name: "Overview", icon: LayoutDashboard, detail: "A private workspace for reviewing local records." },
  { name: "Records", icon: Folder, detail: "Review saved synthetic run metadata from a local file." },
  { name: "Evidence", icon: Database, detail: "Review recorded synthetic evidence hashes and verification limits." },
  { name: "Reports", icon: FileText, detail: "Review aggregate counts from the imported snapshot." },
  { name: "System", icon: Activity, detail: "No backend is connected. Runtime status is unknown." },
] as const;

type Section = (typeof sections)[number]["name"];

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
  if (section === "Records") {
    return (
      <div className="record-panel">
        <Typography.H2>Imported runs</Typography.H2>
        {!snapshot.jobs.length && <Typography.Paragraph>No records in this snapshot.</Typography.Paragraph>}
        {snapshot.jobs.map((job) => (
          <article className="record-card" key={job.id}>
            <div className="record-heading"><Typography.H3>{job.action === "fixture_check" ? "Synthetic fixture" : "Restricted Hermes record"}</Typography.H3><span className="state-label">{job.state}</span></div>
            <dl className="record-fields">
              <dt>Record ID</dt><dd><code>{job.id}</code></dd>
              <dt>Updated</dt><dd>{job.updatedAt}</dd>
              <dt>Revision</dt><dd>{job.revision}</dd>
              <dt>Local operation units</dt><dd>{job.spentUnits} / {job.budgetUnits}</dd>
              <dt>Imported events</dt><dd>{snapshot.events.filter((event) => event.runId === job.id).length}</dd>
            </dl>
          </article>
        ))}
      </div>
    );
  }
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
  const [selected, setSelected] = useState<Section>("Overview");
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const generation = useRef(0);
  async function importFile(file: File) {
    const ticket = ++generation.current;
    setSnapshot(null);
    setError("");
    setLoading(true);
    try {
      if (file.size > 1024 * 1024) throw new Error("File too large");
      const next = parseSnapshot(JSON.parse(await file.text()));
      if (ticket === generation.current) setSnapshot(next);
    } catch {
      if (ticket === generation.current) setError("Could not import this file. Choose a supported synthetic snapshot under 1 MiB.");
    } finally {
      if (ticket === generation.current) setLoading(false);
    }
  }
  function clearSnapshot() {
    generation.current++;
    setSnapshot(null);
    setLoading(false);
    setError("");
  }
  const section = sections.find((item) => item.name === selected) ?? sections[0];
  return (
    <div className="workspace">
      <aside className="rail">
        <div className="brand">
          <Shield aria-hidden="true" size={24} />
          <span>ARGUS</span>
        </div>
        <Typography.H3 className="rail-caption">LOCAL WORKSPACE</Typography.H3>
        <Divider />
        <nav aria-label="Workspace">
          {sections.map(({ name, icon: Icon }) => (
            <button
              type="button"
              key={name}
              aria-current={selected === name ? "page" : undefined}
              className="navigation-item"
              onClick={() => setSelected(name)}
            >
              <Icon aria-hidden="true" size={18} />
              <span>{name}</span>
            </button>
          ))}
        </nav>
        <div className="rail-footer">
          <Divider />
          <Typography.Text className="muted">{snapshot ? "Local snapshot loaded" : "Offline preview"}</Typography.Text>
        </div>
      </aside>
      <main className="content">
        <header className="topbar">
          <Typography.Text className="muted">Workspace / {selected}</Typography.Text>
          <BrandBadge className="mode-badge">READ ONLY</BrandBadge>
        </header>
        <Divider />
        <section className="page">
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
            <button type="button" className="clear-button" onClick={clearSnapshot} disabled={!snapshot && !loading && !error}>Clear</button>
          </div>
          <div role="status" aria-live="polite" className="muted">{loading ? "Reading local file…" : snapshot ? "Offline snapshot loaded — not a live connection." : ""}</div>
          {error && <div role="alert" className="import-error">{error}</div>}
          {snapshot ? <RecordViews snapshot={snapshot} section={selected} /> : <div className="empty-state">
            <section.icon aria-hidden="true" size={32} />
            <Typography.H2>No imported records</Typography.H2>
            <Typography.Paragraph className="muted">
              Import a local synthetic-record snapshot to review its metadata. No file is uploaded or sent to a backend.
            </Typography.Paragraph>
          </div>}
          {!snapshot && selected === "Overview" && (
            <div className="overview-grid">
              {sections.slice(1).map(({ name, icon: Icon }) => (
                <button className="overview-card" type="button" key={name} onClick={() => setSelected(name)}>
                  <Icon size={20} aria-hidden="true" />
                  <Typography.Text>{name}</Typography.Text>
                  <Typography.Text className="muted">Not connected</Typography.Text>
                </button>
              ))}
            </div>
          )}
        </section>
        <footer className="footer">ARGUS interface foundation · No execution controls</footer>
      </main>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing ARGUS root");
createRoot(root).render(<Workspace />);
