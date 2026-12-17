export const intelligenceCopy = {
  search: "Search project knowledge",
  searchSubmit: "Search",
  searchFailed: "Project search could not be completed.",
  noMatches: "No matching project knowledge.",
  loading: "Loading project knowledge…",
  next: "Next results",
  previous: "Previous results",
  attachments: "Local text attachments",
  attachmentHelp:
    "UTF-8 text only (.txt, .md, .csv, .json, .log), up to 12 KB each. Imported text is unverified.",
  attachmentLabel: "Choose a local text file",
  attachmentAdd: "Attach text file",
  attachmentInvalid:
    "Choose a nonempty supported UTF-8 document of up to 12 KB.",
  attachmentFailed:
    "The file could not be attached. Check the project and attachment limit.",
  attachmentReadFailed: "The saved attachment could not be read.",
  sourcePicker: "Choose project sources",
  sourcePickerHelp:
    "Choose up to four sources. Only the text shown here is shared with the local model for this question.",
  sourceLabel: "Selected project sources",
  reference: "reference",
  references: "references",
  partialContext: "Partial source text",
  truncatedContextHelp:
    "Only excerpts of the marked sources were sent. Review the original text before relying on the answer.",
  noSourceNumbers: "No matching bracketed citations",
  checkSourcesHelp:
    "Open the supplied records to check the answer. A matching citation alone would not verify a claim.",
  providedSources: "Provided to ARGUS",
  selectedSources: "Selected for this question",
  modelMention: "Mentioned in the answer",
  unmatchedReferences: (numbers: string) =>
    `Answer mentions ${numbers} without a matching reference.`,
  technicalDetails: "Technical details",
  digestLabel: "SHA-256",
  clearSources: "Clear selected sources",
  question: "Question about selected project sources",
  sources: "Sources used for this answer",
  attemptedSources: "Sources selected for this question",
  legacySources:
    "Detailed attribution was unavailable when this turn was recorded.",
  excerpt: "Excerpt",
  earlierRevision:
    "This reference identifies the version used at the time of discussion.",
  unresolvedQuestion: "No completed response",
  cairnRelations: "Recorded fact relationships",
  cairnUnresolved: "Open relation · destination unavailable",
  cairnSuperseded: "Superseded receipt",
  cairnChanged: "Changed fact digests since the previous receipt",
  cairnLimit: "Showing a bounded set of recorded relations and changes.",
  linkedRemediation: "Linked fixes",
  cairnLimits:
    "A digest change does not establish a contradiction. The recorded ledger has no adjudicated contradictions or current-freshness verdict.",
  capabilityTitle: "Available integrations",
  capabilityNotice:
    "Inspection only. No approved runtime skills are exposed in this review profile.",
  capabilityFailed: "The review capability inventory could not be loaded.",
  capabilityAvailable: "Available",
  capabilityUnavailable: "Unavailable",
  permission: "Permissions",
} as const;

export const knowledgeKindLabels = {
  objective: "Project goal",
  report: "Report draft",
  note: "Project note",
  remediation: "Fix record",
  attachment: "Unverified text attachment",
  assessment: "Imported claim",
  conversation_note: "Conversation note",
  discussion_question: "Question for ARGUS",
  model_response: "Model-generated suggestion",
  evidence_receipts: "Evidence records",
  prior_exchange: "Prior operator and model exchange",
} as const;

export const reviewCapabilityLabels: Record<string, string> = {
  project_review: "Project knowledge",
  record_inspection: "Recorded Engine evidence",
  cairn_projection: "Cairn ledger inspection",
  local_discussion: "Local evidence discussion",
};

export const reviewPermissionLabels: Record<string, string> = {
  read_project: "Read project data",
  write_review_metadata: "Write review metadata",
  export_project: "Export project history",
  read_engine_records: "Read recorded Engine metadata",
  read_scoped_ledger: "Read scoped ledger receipts",
  read_selected_context: "Read explicitly selected sources",
  local_text_inference: "Run local text inference",
};
