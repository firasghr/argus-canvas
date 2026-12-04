import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Activity, Database, FileText, Folder, LayoutDashboard, Shield } from "lucide-react";
import { Typography } from "#/ui/typography";
import { Divider } from "#/ui/divider";
import { BrandBadge } from "#/components/shared/badge";
import "./workspace.css";

const sections = [
  { name: "Overview", icon: LayoutDashboard, detail: "A private workspace for reviewing local records." },
  { name: "Records", icon: Folder, detail: "Saved records will appear after a read-only data source is connected." },
  { name: "Evidence", icon: Database, detail: "Evidence provenance and verification status will be displayed here." },
  { name: "Reports", icon: FileText, detail: "No reports have been imported." },
  { name: "System", icon: Activity, detail: "No backend is connected. Runtime status is unknown." },
] as const;

type Section = (typeof sections)[number]["name"];

function Workspace() {
  const [selected, setSelected] = useState<Section>("Overview");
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
          <Typography.Text className="muted">Offline preview</Typography.Text>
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
          <div className="empty-state">
            <section.icon aria-hidden="true" size={32} />
            <Typography.H2>No connected data</Typography.H2>
            <Typography.Paragraph className="muted">
              This is the isolated interface foundation. It does not start a runtime,
              contact a backend, or represent live security results.
            </Typography.Paragraph>
          </div>
          {selected === "Overview" && (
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
