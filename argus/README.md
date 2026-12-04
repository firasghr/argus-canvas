# ARGUS offline prototype

> Historical prototype. Follow the [reuse-first frontend product contract](../ARGUS_FRONTEND.md) for the chat-first application. This dashboard is not the final architecture and C4/C5 are not complete product milestones. Its code is retained for reference.

This independent offline frontend build retains the fork's existing MIT-licensed
Typography, Divider and BrandBadge presentation components and uses its pinned
React, Vite, Tailwind and icon dependencies. The new build entry does not import
the Agent Canvas root, agent runtime, desktop bridge, original router, backend
client or telemetry providers. It uses no network data source and declares a
connect-src 'none' content security policy. It does not contain private backend
source, credentials or live data.

From an environment matching upstream's Node/npm pins, install the existing lock
with npm ci and use npm run build:argus followed by npm run preview:argus.
This is not the original Agent Canvas build command. Output goes to dist-argus.
The upstream application and workflows still exist in the fork's source history;
they are not the ARGUS entry point. Do not publish or package them as ARGUS.
No backend or runtime functionality is added here.

Build and browser validation remain pending. The separate entry is the first
presentation-only isolation step, not a completed product or verified sandbox.
The original upstream LICENSE remains intact.

## Offline record data

The local import accepts a JSON object with jobs, evidence and events arrays
containing saved responses from the existing synthetic record endpoints. It
accepts only fixture_check or hermes_research run records and explicitly
synthetic evidence. The reader projects only bounded metadata, dropping
paths, summaries, raw audit details, tokens and unknown fields. It does not
verify origin or evidence bytes. A loaded snapshot is not a live connection.
Limits: 1 MiB UI file size, 100 jobs, 500 evidence rows, 1000 events.

Pure parser checks: node --test argus/snapshot.test.mjs. No runtime required.
Do not commit real snapshots, credentials or private data to the public fork.

## Review workspace

Use Load sample for explicitly fabricated demonstration records, or import a local supported snapshot. The record history supports search, status filters, record-scoped evidence and a sequence-ordered recorded timeline. It is not live agent activity. The source label distinguishes demo data from user-imported metadata. Clear removes the current display state; an outstanding file read cannot restore it. No browser storage or network calls are used. Pure view-model checks: `node --test argus/review.test.mjs`. Build and browser verification still pending.

## Upstream-first interface correction

The ARGUS entry now directly imports the original OpenHands SidebarNavLink,
NavigationProvider, sidebar layout utilities, Typography, Divider and BrandBadge.
It imports the original src/tailwind.css stylesheet and uses the upstream default
Neutral scale. The shell adapts the root-layout/sidebar structure with ARGUS
branding and offline record content. Original files remain intact; the upstream
license applies. The full upstream Sidebar, root providers, conversation runtime,
and Electron process are not mounted, because those also include agent/backend
controls and cloud/telemetry wiring. The local navigation provider selects views
in memory; browser-history and desktop packaging are not implemented here.
This is a first upstream component reuse correction, not full visual parity.
Build, tooltip positioning under the offline CSP, responsive collapse and browser
screenshots remain unverified. No live backend or execution capability is added.

## Chat-first adaptation (2026-12-05)

The new default Chat view uses the original OpenHands chat-layout class constants,
ConversationTabNav, TabContainer and TabContentArea. The article/bubble JSX and
class logic were extracted verbatim in substance from ChatMessage into
ChatMessageBubble, used by both upstream ChatMessage and ARGUS. A panel-ID constant
was extracted from the upstream tab IDs module to avoid importing generated i18n
and store-related definitions in presentation-only tabs. Original theme and sidebar
remain in use. The new workspace composes those pieces with static escaped text;
it does not import ChatInterface, full ChatMessage (which enables HTML for agent
messages), model APIs, tool controls, runtime stores or a send path. Sample dialogue
is fabricated; contextual panel data is explicitly separate from it. No session
persistence or live chat is implemented. The composer is an informative placeholder,
not a functional control. Actual build and browser tests remain pending.

## Project-scoped saved history (Mission 03, presentation slice)

Open a user-supplied JSON history file through the sidebar. Format: `{"version":1,"projects":[{"id":"example","name":"Example project","sessions":[{"id":"session-1","title":"Saved discussion","messages":[{"source":"user","message":"Example text"}]}]}]}`. The archive is an offline presentation contract, not an engine export format or a second database. Choose a project and then one of its sessions; no cross-project fallback or unrelated snapshot evidence is shown. Unknown fields, duplicate IDs, unsupported roles and oversized input are rejected. The source file is retained by the operator; reopening it restores its recorded history, not a running agent or automatic browser session. Clear closes the archive and invalidates outstanding reads. No browser storage, credentials, writes to the archive, or model calls. The existing upstream sidebar row layout and styles and extracted chat bubble are reused; full ProjectSidebar and ProjectConversationList are not mounted because they import backend queries, remote PR status and runtime-specific state. Private engine-backed creation, durable session persistence, authenticated integration, and build/browser verification remain outstanding. Parser tests: `node --test argus/session-archive.test.mjs`.

## Explicit local review connection

The existing offline mode remains available. The Local review connection opens a separate notes-only workspace using the same sidebar styles and conversation presentation. It requests the dedicated private review service on the same loopback origin; no external host, engine API token, model messaging, agent execution, browser storage or automatic retry. The review credential lives only in component memory and is dropped on exit. The CSP now permits same-origin connections. Project/session creation and operator note persistence require the corresponding engine review-service branch; a static preview alone does not provide these endpoints. Build and run from the reviewed engine service, not a public web deployment. After explicit reconnect, the last selected project/session is restored from the private SQLite service. No token or selection is written to browser storage. Clear saved selection removes the remembered IDs. Selection restoration is not agent resumption. Build, browser and integration verification are pending.
