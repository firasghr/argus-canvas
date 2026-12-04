# ARGUS frontend — reuse-first product contract

Owner decision: 2026-12-05. Applies to the ARGUS adaptation branch, not the upstream project's releases. The private product brief is authoritative for product-specific requirements. This public document contains only frontend design and contribution guidance.

## Product direction

Chat-first, project-scoped workspace for reviewing local records, documents, evidence and reports. Preserve the familiar OpenHands interface: conversation and session history, project navigation, message presentation, contextual panels, theme, responsive behavior, accessibility, usage/settings presentation and compatible desktop chrome. The current offline dashboard is a prototype, not the final app.

## Mandatory implementation approach

- Begin from existing OpenHands source, not a new visual design. Inspect actual upstream files and imports.
- Reuse the largest compatible presentation components and layouts. Keep existing styling and interactions wherever supported; change names, branding, content and data boundaries only as needed.
- Prefer adaptation to rewriting. For any replacement, record original source path, concrete incompatibility, what was kept, and what changed. Do not create a second design system, redundant backend or parallel execution runtime.
- Keep original source, MIT license, other required notices, lockfile, and applicable upstream tests. Do not enable release or cloud workflows simply because they exist.
- Separate visual components from privileged dependencies. No original execution controls, shell/browser tools, cloud backend, telemetry, automation/plugin execution, or privileged bridge may be implicitly mounted in the ARGUS entry. Read-only data adapters require review. No secrets, real records, private backend code or private credentials in this public fork.
- Do not claim functionality from a visually rendered mock. Verify actual built dependency graph, navigation, accessibility, isolated context, data handling and network behavior. Distinguish static illustrations, recorded metadata, live connection and verified runtime results.
- Report reused upstream source paths, any actual rewrites, verified behavior and unresolved constraints at the end of each work batch.

## Work sequence

1. Reuse existing conversation presentation and contextual panels for record discussion; preserve layout and appearance.
2. Reuse project and session navigation/history presentation with local, scoped records.
3. Adapt evidence, reports, recorded activity, status and approved configuration/usage views; unsupported data stays explicitly unavailable.
4. Verify real frontend build and browser behavior; capture actual screenshots; evaluate compatible desktop packaging.

No unrestricted agent/runtime integration is implied by this design contract. A live chat/data connection is not implemented in the prototype and requires separate reviewed interfaces.

## Branch and status

- `main`: pinned original OpenHands reference, 2c4f474509b1d9c7ce89f3420dcd33bbf3269396.
- `argus-ui`: active adaptation branch.
- `argus-ui-initial`: preserved earlier prototype.
- `argus/`: offline record prototype and its documentation, useful as a reference, not the final product.
- `argus/previews/`: clearly labeled static source-based illustrations, not verified screenshots.

Preserve branch history. Do not blindly replace or delete upstream source. Prefer a coherent vertical slice over repeated micro-redesigns. The next milestone is reuse of the upstream conversation presentation, not packaging the dashboard as finished.
