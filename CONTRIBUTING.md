# Contributing to ARGUS Canvas

Start from the frozen Canvas reference in the [README](README.md) and cite the paired Engine revision where relevant. Keep UI, presentation, and Electron supervision here. Put authoritative data validation, policy, and state transitions in Engine.

1. Use a narrow branch such as `docs/repository-consolidation` or `fix/review-navigation`. Link the issue or accepted scope and keep dependency pins unchanged unless the work explicitly requires them.
2. Use Node and npm from the repository pins and install with `npm ci`. Refer to [repository guidance](AGENTS.md) for dependency updates, compatible shared frontend changes, and the existing upstream workflow.
3. For functional changes, document the relevant test commands and show the affected running workflow using the frozen acceptance evidence as context. For docs-only work, verify links and prove the path diff excludes runtime, locks, tests and existing verification artifacts.
4. Use the draft PR template and leave its `HUMAN:` section to the human contributor. Keep the upstream review validator and issue-label requirements intact. The optional [ARGUS review checklist](.github/PULL_REQUEST_TEMPLATE/argus.md) supplements that workflow.
5. Preserve evidence, attribution, and old refs until the owner approves a specific consolidation action. Keep raw logs, local database files, tokens, and private evidence out of public issues.

[Development notes](docs/DEVELOPMENT.md) · [ARGUS project guide](docs/ARGUS_PROJECT_GUIDE.md) · [Verification index](docs/verification/argus-native-review/README.md)
