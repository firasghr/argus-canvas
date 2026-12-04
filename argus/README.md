# ARGUS presentation entry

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
