import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Activity, Database, FileText, PanelRight, MessageSquare } from "lucide-react";
import { ChatMessageBubble } from "#/components/features/chat/chat-message-bubble";
import { CHAT_BODY_CLASS_NAME, CHAT_SCROLL_CLASS_NAME, CHAT_SCROLL_BOTTOM_PADDING_CLASS_NAME, CHAT_COMPOSER_CLASS_NAME } from "#/components/features/chat/chat-layout";
import { ConversationTabNav } from "#/components/features/conversation/conversation-tabs/conversation-tab-nav";
import { TabContainer } from "#/components/features/conversation/conversation-tabs/conversation-tab-content/tab-container";
import { TabContentArea } from "#/components/features/conversation/conversation-tabs/conversation-tab-content/tab-content-area";
import { Typography } from "#/ui/typography";
import { Divider } from "#/ui/divider";
import { cn } from "./classnames";
import type { Snapshot } from "./snapshot.mjs";
import type { SavedSession } from "./session-archive.mjs";

const tabs = [
  { key: "activity", label: "Activity", icon: Activity },
  { key: "evidence", label: "Evidence", icon: Database },
  { key: "report", label: "Report", icon: FileText },
] as const;
type Tab = typeof tabs[number]["key"];

const sample = [
  { source: "user", message: "Can you explain what the evidence from my sample project actually shows?" },
  { source: "agent", message: "This is an illustrative saved conversation. The sample contains a completed synthetic fixture record and a failed restricted Hermes record. Neither is evidence of a real vulnerability." },
  { source: "user", message: "Does a recorded hash mean the evidence was independently verified?" },
  { source: "agent", message: "No. A stored SHA-256 value is provenance metadata. Verification requires checking the underlying artifact and its origin. This offline preview does not attest either." },
] as const;

export function ConversationWorkspace({snapshot, source, onLoadSample, archiveOpen, savedSession, localReview = false, composer}: { snapshot: Snapshot | null; source: "demo" | "import" | null; onLoadSample: () => void; archiveOpen: boolean; savedSession: SavedSession | null; localReview?: boolean; composer?: ReactNode }) {
  const [tab, setTab] = useState<Tab>("activity");
  const [panelOpen, setPanelOpen] = useState(true);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const chosen = tabs.find((item) => item.key === tab) ?? tabs[0];
  function navigateTabs(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const keys = ["ArrowRight","ArrowLeft","Home","End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    setTab(tabs[next].key);
    buttons.current[next]?.focus();
  }

  return (
    <section className="argus-conversation" aria-label="Conversation workspace">
      <header className="argus-conversation-header flex items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <Typography.H2>{savedSession?.title ?? "Conversation workspace"}</Typography.H2>
          <Typography.Text className="text-muted">{localReview ? "Local review · Operator notes" : archiveOpen ? "Local archive · Recorded history" : "Sample transcript · Offline preview"}</Typography.Text>
        </div>
        <button type="button" aria-label={panelOpen ? "Hide context panel" : "Show context panel"} aria-expanded={panelOpen} onClick={() => setPanelOpen(!panelOpen)} className="button-base p-2 text-muted hover:text-contrast rounded-md"><PanelRight size={18} aria-hidden /></button>
      </header>
      <Divider />
      <div className={cn("argus-conversation-columns", panelOpen && "with-panel")}>
        <div className={CHAT_BODY_CLASS_NAME}>
          <div className={cn(CHAT_SCROLL_CLASS_NAME, CHAT_SCROLL_BOTTOM_PADDING_CLASS_NAME)}>
            <div className="argus-message-column mx-auto flex w-full min-w-0 flex-col gap-2">
              <div className="text-xs text-muted flex gap-2 items-center"><MessageSquare size={14} aria-hidden /> {localReview ? "Saved operator notes — not model output" : archiveOpen ? "Imported text — origin not independently verified" : "Fabricated example — not a live chat"}</div>
              {archiveOpen && !savedSession && <p className="text-muted">Select a project and conversation from the history sidebar.</p>}
              {archiveOpen && savedSession && !savedSession.messages.length && <p className="text-muted">No saved messages.</p>}
              {(archiveOpen ? savedSession?.messages ?? [] : sample).map((item, index) => (
                <ChatMessageBubble key={index} source={item.source}>
                  <div className="text-xs text-muted mb-1">{archiveOpen ? item.source === "user" ? "Recorded user" : "Recorded agent" : item.source === "user" ? "You (sample)" : "ARGUS (sample)"}</div>
                  <div className="min-w-0 text-sm leading-6 whitespace-pre-wrap message-word-break">{item.message}</div>
                </ChatMessageBubble>
              ))}
            </div>
          </div>
          <div className={cn(CHAT_COMPOSER_CLASS_NAME,"argus-message-column mx-auto w-full")}>
            {composer ?? <div className="rounded-xl border border-border bg-surface p-4 text-sm text-muted" role="note">
              {localReview ? "Connect and select a session to save operator notes." : "Conversation history preview only. Live messaging is not connected."}
            </div>}
          </div>
        </div>
        {panelOpen && (
          <aside className="argus-context-panel border-l border-border min-w-0">
            <div className="flex gap-1 p-2" role="tablist" aria-label="Conversation context">
              {tabs.map((item,index) => <ConversationTabNav key={item.key} tabValue={item.key} icon={item.icon} label={item.label} isActive={tab===item.key} isSelected={tab===item.key} tabIndex={tab===item.key ? 0 : -1} onClick={() => setTab(item.key)} onKeyDown={(event)=>navigateTabs(event,index)} buttonRef={(node)=>{buttons.current[index]=node;}} suppressLayoutAnimation />)}
            </div>
            <Divider />
            <TabContentArea>
              <TabContainer label={chosen.label}>
                <div className="argus-context-content p-4 overflow-y-auto text-sm">
                  {!archiveOpen && !snapshot && <button type="button" className="clear-button mb-3" onClick={onLoadSample}>Load sample records</button>}
                  <Typography.H3>{chosen.label}</Typography.H3>
                  <p className="text-muted mt-3">{localReview ? "No evidence or activity links are established for review notes." : archiveOpen ? "No evidence or activity links are established for imported conversation history." : source === "demo" ? "Fabricated sample records (not actual results)." : source === "import" ? "Imported snapshot metadata; not linked to the sample conversation." : "No local snapshot loaded. Import a file in Records or load fabricated sample records here."}</p>
                  {snapshot && tab === "activity" && <ol className="review-timeline mt-4">{snapshot.events.slice().sort((a,b)=>a.sequence-b.sequence).map(event=><li key={event.sequence}><strong>Recorded event #{event.sequence}</strong><time dateTime={event.at}>{event.at}</time></li>)}</ol>}
                  {snapshot && tab === "evidence" && <div className="grid gap-2 mt-4">{snapshot.evidence.map(item=><div className="digest" key={item.id}><span>{item.kind} · Unverified</span><code>{item.sha256}</code></div>)}</div>}
                  {snapshot && tab === "report" && <div className="grid gap-3 mt-4"><p>Imported records: {snapshot.jobs.length}</p><p>Completed records: {snapshot.jobs.filter(job=>job.state==="completed").length}</p><p>Synthetic evidence rows: {snapshot.evidence.length}</p><p className="text-muted">Completion is not security assurance.</p></div>}
                </div>
              </TabContainer>
            </TabContentArea>
          </aside>
        )}
      </div>
    </section>
  );
}
