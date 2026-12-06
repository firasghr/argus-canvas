# Final ARGUS chat refinement

This updates [Canvas draft #14](https://github.com/firasghr/argus-canvas/pull/14) from `71680bd88151cb47efa171b940fe347e5f93097b`, paired with [Engine draft #71](https://github.com/firasghr/argus-agentic-security/pull/71) at `b2fc2529fef3ec6ee76a7c8acd85d483430ae30e`. The Canvas draft head identifies the exact refinement revision.

- Project Chat opens the most recently updated active conversation. New projects see a welcome screen. Active and archived conversation navigation lives in the project sidebar.
- ARGUS uses the OpenHands conversation frame, chat input, message copy controls, suggestions, scrolling hook, and Markdown renderer. The composer opens in Ask ARGUS mode. The paperclip opens the one context menu for saved sources, recorded evidence, and supported local text files. The compact model menu selects an installed Ollama model and contains the secondary note action and remaining allowance.
- New text attachments are saved in the current project through the existing review API. Removing a chip changes the next prompt's selection. The model menu uses the existing app-wide preference. Project documents remain an explicit selection on each question.
- The right panel shows selected context, linked conversation evidence, project knowledge search, and the existing conversation inspector. It uses the original desktop drawer and narrow-screen panel route.
- Model replies use formatted Markdown with inert links and images. Raw HTML and rendered diagrams are disabled for review replies. Each compact reference disclosure shows the supplied excerpt and metadata from Engine. Answer mentions and unmatched numeric citations are shown separately. The model name and token counts are in Details.

## Local model investigation

The evaluation seeded an isolated SQLite project with a synthetic UTF-8 attachment. It resolved the selection through the existing Engine discussion contract, checked that the complete excerpt appeared in the actual provider message, and checked the same excerpt in the recorded source. Both models ran five tasks against the same source, once with the production prompt and once with an experimental clarification of the JSON fields. All 20 requests used the existing Ollama streaming provider and its current inference settings.

| Task                   | gemma3:1b, production prompt                                                    | qwen2.5:0.5b, production prompt                                                                            |
| ---------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Comprehension          | Returned the correct ticket and owner, with an unsupported citation numbered 2. | Returned the correct ticket and owner.                                                                     |
| Summarization          | Correctly described the fix as unverified.                                      | Correctly described the fix as unverified.                                                                 |
| Attribution            | Named the requested remediation validation note and cited reference 1.          | Omitted the requested citation and named the ticket instead of the validation note.                        |
| Markdown               | Rendered a table with the correct ticket and owner, plus an unsupported row.    | Returned the correct values inside a code fence and incorrectly said the ticket had not been provided.     |
| Attachment recognition | Responded to the excerpt but added a vulnerability absent from the source.      | Described the ticket and verification status using the excerpt, with loose wording about the owner's role. |

The packaged app also reproduced the reported symptom. Gemma returned the ticket `AT-104` from the selected attachment and then asked for the attachment in the same answer. Expanding the supplied reference showed the excerpt. Qwen read the same ticket correctly on the follow-up. The experimental prompt improved some direct answers and degraded other tasks. These results show that the local models can misunderstand the supplied context even when the transport delivers it. The reviewed Engine prompt stays pinned for this candidate. Model citations still require verification against the supplied references.

## Reproduce on Apple Silicon

Use the paired checkouts, Canvas's pinned Node/npm, ARM64 uv, and the [local review build instructions](../../ARGUS_NATIVE_REVIEW.md). With `gemma3:1b` available on a cloud-disabled Ollama loopback process, run the production smoke suite from Canvas.

Start the local model service in a separate terminal. Install the two test models if missing.

```sh
OLLAMA_NO_CLOUD=1 OLLAMA_HOST=127.0.0.1:11485 ollama serve
```

```sh
OLLAMA_HOST=127.0.0.1:11485 ollama pull gemma3:1b
OLLAMA_HOST=127.0.0.1:11485 ollama pull qwen2.5:0.5b
```

```sh
ARGUS_ENGINE_DIR=../engine npm run build:argus:desktop
codesign --verify --deep --strict dist-argus-desktop/mac-arm64/ARGUS.app
ARGUS_DESKTOP_TEST_MODEL_PORT=11485 ARGUS_SCREENSHOTS_DIR=/tmp/argus-final-chat \
  node tests/e2e/argus-review/desktop-smoke.mjs
```

The smoke suite builds an isolated synthetic review profile. Screenshots of the populated conversation contain locally generated responses to synthetic evidence. The Markdown unit tests check tables, fenced code, and inert rendering separately from the model's ability to follow formatting instructions.

## Verification

| Check                                      | Result                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Production build and Apple Silicon package | Built and launched the packaged `ARGUS.app`. The local ad hoc signature passed `codesign --verify --deep --strict`.                                                                                                                                                                                                            |
| Packaged desktop smoke                     | Passed with real Ollama inference. Exercised the welcome and composer, text upload, source selection and excerpts, both local models, multi-turn discussion, Markdown, streaming and stop, conversation switching and lifecycle, budget gating, offline model operation, restart, review service recovery and process cleanup. |
| Production browser smoke                   | Passed in Chromium with real local Ollama, one SQLite owner and separate Engine and review listeners. Exercised streaming, usage, stopping, restart, project isolation, provider failure and the conversation lifecycle.                                                                                                       |
| Visual inspection                          | Inspected the packaged welcome, populated chat, expanded reference, dark and light themes and narrow chat. Window resizing also ran in the packaged smoke suite.                                                                                                                                                               |
| Canvas checks                              | TypeScript and 98 focused tests across six files passed. Changed-source ESLint reported five existing warnings and zero errors.                                                                                                                                                                                                |

The packaged workspace walkthrough passed across all eight sections, linked reports, Settings and project switching in light and dark. The reopening assertion checks that Chat goes directly to the most recent active conversation.

The local screenshots are in `ui-review/chat-refinement` beside the two repositories. The original native integration and release gates in the paired acceptance drafts remain open. This is a locally built package for owner review.
