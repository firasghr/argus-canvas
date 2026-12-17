export const managementCopy = {
  ollamaProvider: "Ollama",
  checkingModels: "Checking local models…",
  modelCheckFailed: "Check failed",
  offlineProvider: "Offline",
  modelMissing: "Selected model missing",
  settingsReadError:
    "Cannot read Engine settings. Check the review connection and refresh.",
  offlineHelp:
    "Start Ollama on the configured port, then refresh. Notes and saved records remain available.",
  emptyInventory:
    "No eligible models found. Install a local text model in Ollama, then refresh.",
  missingHelp:
    "Choose an installed model or turn AI off. Your saved conversations will stay here.",
  preparingHtml: "Preparing HTML…",
  reportLoading: "Loading report and evidence references…",
  modelSetupHelp:
    "Choose an installed Ollama model to ask ARGUS about selected project records. You can save notes without an AI model.",
  usageSettingsHelp: "Set daily message limits in each project.",
  projectLimitsLink: "View project limits",
  messagesRemaining: "Messages remaining today",
  reportLoadFailed: "Could not open this report.",
  reportExportFailed: "Could not export this report. Try exporting again.",
  localModel: "Local AI model",
  modelHelp:
    "Only installed local models are listed. Questions and selected records go to the local Ollama service.",
  modelSave: "Save AI model",
  modelUnavailable: "Local model inventory is unavailable.",
  refreshModels: "Refresh AI models",
  modelSaved: "Local model selection saved.",
  modelSaveFailed:
    "Model selection could not be saved. Refresh the inventory and try again.",
  providerCharges: "Provider charges",
  chargesUnknown: "Unknown · Ollama reports token counts only",
  projectAccounting: "Project message limits",
  turnLimit: "Daily message limit",
  allocationLimit: "Daily output token allowance",
  attemptsUsed: "Started today (UTC)",
  outputAllocated: "Output tokens allocated today (UTC)",
  resets: "Next reset",
  engineUnits: "Linked Engine operation units",
  budgetHelp:
    "Started requests consume their allowance even if they fail or stop. Actual provider token counts appear separately.",
  budgetSave: "Save discussion budget",
  budgetSaved: "Discussion budget saved.",
  budgetExhausted:
    "This project has reached its daily AI limit. Check the project limits or wait for them to reset.",
  failed: "The review service could not complete this request.",
  data: "Backups and recovery",
  backup: "Create backup",
  backupHelp:
    "Backups include the local SQLite database, including archived projects. Restoring creates a separate private review database.",
  archived: "Archived projects retained",
  noBackups: "No backups yet.",
  retained: "Keep latest backups",
  retentionSave: "Save backup retention",
  prune: "Remove older backups",
  prunePrompt:
    "Permanently remove the listed older backups? The saved retention count determines which copies are kept.",
  pruneDone: "Older backups removed.",
  recover: "Restore as review copy",
  recoverPrompt:
    "Create a separate recovery database from this backup? Open it in a separate review instance after checking the restored directory.",
  recovered: "Recovery copy created",
  recoveryHelp:
    "Directory relative to the active database directory. Use it as ARGUS_DESKTOP_DATA_DIR for a separate desktop review instance.",
  report: "Recorded review report",
  integrity: "Report reconstruction",
  replayOutcome: "Recorded outcome",
  reportMeaning:
    "Finding status is a stored claim. Independent validation has its own evidence gates.",
  reportExport: "Export HTML report",
  findings: "Recorded findings",
  noFindings: "No recorded findings.",
  evidenceLinks: "Evidence and provenance",
  synthetic: "Synthetic evidence",
  recordedEvidence: "Recorded evidence",
  incompleteLinks: "Incomplete evidence references",
  truncated: "Showing a bounded subset of stored records.",
  remediation: "Fix history",
  decisions: "Review decisions",
  decisionNote: "Review decision note",
  decisionChoice: "Decision",
  saveDecision: "Save review decision",
  decisionSaved: "Review decision saved.",
  closeReview: "Close review",
} as const;

export const integrityLabels = {
  checked: "Recorded integrity checks passed",
  rejected: "Stored records did not pass integrity checks",
  scope_unavailable: "Reviewed workspace scope unavailable",
  unsupported: "Integrity replay unavailable for this record",
  changed: "Record changed during replay. Refresh to check again.",
} as const;

export const dispositionLabels = {
  follow_up: "Follow-up needed",
  remediation_review: "Remediation review",
  close_review: managementCopy.closeReview,
} as const;
