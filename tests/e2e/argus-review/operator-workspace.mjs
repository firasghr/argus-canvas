import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { expect } from "@playwright/test";

const fixture = `
import sys
from pathlib import Path
from argus.models import Action, AgentTask, JobRequest, Run, Scope, State
from argus.review_history import ReviewHistory
from argus.review_knowledge import ReviewKnowledge
from argus.storage import Store

path = Path(sys.argv[1])
store = Store(path)
history = ReviewHistory(store)
project = history.create_project("Synthetic operator fixture")
session = history.create_session(project, "Recorded operator note")
history.append_note(project, session, "Synthetic record saved for workspace verification.")
request = JobRequest(
    project_id="synthetic-ops", idempotency_key="synthetic-source", workspace=path.parent,
    scope=Scope(workspace_roots=(path.parent,)), action=Action.HERMES_RESEARCH,
)
source = Run(request=request, state=State.COMPLETED)
assessment = Run(
    request=request.model_copy(update={
        "action": Action.ACTIVE_VALIDATION,
        "idempotency_key": f"mission-b-v1:{source.id}:" + "a" * 64,
    }),
    state=State.FAILED, error="execution_interrupted",
)
store.create(source, AgentTask(run_id=source.id, adapter="hermes", objective="Synthetic history", state=source.state))
store.create(assessment, AgentTask(run_id=assessment.id, adapter="strix", objective="Synthetic history", state=assessment.state))
with store.transaction() as db:
    Store._event(db, assessment.id, "approval_requested", "test", {})
    Store._event(db, assessment.id, "strix_recovery", "test", {"resubmitted": False})
knowledge = ReviewKnowledge(store)
knowledge.link(project, source.id)
knowledge.link(project, assessment.id)
print(project)
`;

export function seedOperatorWorkspace(engine, database) {
  return execFileSync(
    resolve(engine, ".venv/bin/python"),
    ["-c", fixture, database],
    {
      cwd: engine,
      env: { ...process.env, PYTHONPATH: "src:." },
      encoding: "utf8",
    },
  ).trim();
}

async function screenshot(locator, output, mode, name) {
  if (output)
    await locator.screenshot({
      path: join(output, `${mode}-${name}.png`),
      animations: "disabled",
    });
}

export async function checkOperatorHealth(
  page,
  { mode, ledger, ollama, output },
) {
  await page.getByTestId("review-settings-link").click();
  const health = page.getByRole("region", { name: "System status" });
  await expect(health).toContainText(
    mode === "desktop" ? "Desktop review service" : "Combined local service",
  );
  const status = (name) =>
    health.getByRole("listitem").filter({ hasText: name });
  await expect(status("Engine ·")).toContainText("Review database query");
  await expect(status("Hermes")).toContainText("Historical verification");
  await expect(status("Strix")).toContainText("Live runtime status unchecked");
  await expect(status("Cairn")).toContainText(
    ledger ? "Ledger readable" : "Installation unknown",
  );
  if (ollama === "available")
    await expect(status("Ollama")).toContainText("Model installed");
  if (ollama === "unavailable")
    await expect(status("Ollama")).toContainText("Unavailable");
  if (ollama === "disabled")
    await expect(status("Ollama")).toContainText("Unconfigured");
  await screenshot(health, output, mode, "health");
}

const savedName = "Synthetic workspace archive";

export async function openArchivedFixture(page) {
  await page.getByTestId("sidebar-projects-link").click();
  await page.getByRole("button", { name: "Archived projects" }).click();
  await page.getByRole("link", { name: savedName }).click();
  await expect(page.getByTestId("project-name")).toHaveText(savedName);
  await expect(
    page.getByText(
      "This project is archived. You can still open and export its history.",
    ),
  ).toBeVisible();
}

export async function exerciseOperatorWorkspace(page, { mode, output }) {
  await page.getByTestId("sidebar-projects-link").click();
  await page.getByRole("link", { name: "Synthetic operator fixture" }).click();
  await page.getByTestId("project-edit").click();
  await page.getByTestId("edit-project-name").fill(savedName);
  await page
    .getByLabel("Project summary")
    .fill("Synthetic project metadata for product verification.");
  await page.getByTestId("edit-project-save").click();
  await expect(page.getByTestId("project-name")).toHaveText(savedName);
  await page
    .locator("summary")
    .filter({ hasText: /^Operator workspace$/ })
    .click();
  const assets = page.getByRole("region", { name: "Assets" });
  await assets.getByRole("button", { name: "Add asset" }).click();
  const asset = page.getByRole("dialog", { name: "Add asset" });
  await asset.getByLabel("Asset name").fill("Synthetic staging metadata");
  await asset.getByLabel("Asset identifier").fill("fixture:public-record");
  await asset
    .getByLabel("Permission reference")
    .fill("Synthetic change ticket 03");
  await asset.getByRole("button", { name: "Save asset" }).click();
  await expect(assets).toContainText("Synthetic change ticket 03");
  await assets.getByRole("button", { name: "Edit asset" }).click();
  const edit = page.getByRole("dialog", { name: "Edit asset" });
  await edit.getByLabel("Retire from active use").check();
  await edit.getByRole("button", { name: "Save asset" }).click();
  await page
    .getByRole("dialog", { name: "Retire asset?" })
    .getByRole("button", { name: "Retire asset", exact: true })
    .click();
  await expect(assets).toContainText("Retired");
  await screenshot(assets, output, mode, "assets");

  const history = page.getByRole("region", { name: "Operational history" });
  await expect(history).toContainText("Strix recovery");
  await expect(history).toContainText("Asset retired");
  const runs = history.getByLabel("Inspect a linked run");
  const assessment = runs
    .locator("option")
    .filter({ hasText: "active validation" });
  await runs.selectOption({ label: await assessment.innerText() });
  const run = history.getByRole("region", { name: "Recorded run history" });
  await expect(run).toContainText("Recorded mission source");
  await expect(
    run.getByRole("region", { name: "Authorization history" }),
  ).toContainText("Approval requested");
  await expect(run).toContainText("execution interrupted");
  await expect(
    run.getByRole("button", { name: /Approve|Deny|Execute/ }),
  ).toHaveCount(0);
  await screenshot(history, output, mode, "operations");
  if (output)
    await page.screenshot({ path: join(output, `${mode}-workspace.png`) });

  await page.getByTestId("project-edit").click();
  await page.getByRole("button", { name: "Archive project" }).click();
  await page.getByRole("button", { name: "Archive project" }).click();
  await expect(page.getByTestId("projects-page")).toBeVisible();
  await expect(page.getByRole("link", { name: savedName })).toHaveCount(0);
  await openArchivedFixture(page);
  await page
    .locator("summary")
    .filter({ hasText: /^Operator workspace$/ })
    .click();
  await expect(page.getByRole("button", { name: "Add asset" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Assets" })).toContainText(
    "Synthetic staging metadata",
  );
  await expect(
    page.getByRole("button", { name: "Export project history" }),
  ).toBeVisible();
  await page
    .getByTestId("project-page")
    .getByRole("link", { name: "Recorded operator note", exact: true })
    .click();
  await expect(page.getByTestId("user-message")).toHaveText(
    "Synthetic record saved for workspace verification.",
  );
  await expect(page.getByTestId("chat-input")).toHaveCount(0);
}
