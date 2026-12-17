import { chooseChatMode, openChatContext } from "./chat-controls.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { expect } from "@playwright/test";

import { exerciseProduct, verifyProductRecovery } from "./product.mjs";

const fixture = `
import sys
from hashlib import sha256
from pathlib import Path
from argus.controller import Controller
from argus.fixture import FIXTURE_NAME, SENTINEL
from argus.models import AgentTask, Evidence, Finding, JobRequest, Run, Scope, State
from argus.policy import ScopePolicy
from argus.review_history import ReviewHistory
from argus.review_knowledge import ReviewKnowledge
from argus.review_workspace import AssetEdit, ReviewWorkspace
from argus.storage import Store

db = Path(sys.argv[1])
store = Store(db)
history = ReviewHistory(store)
project = history.create_project("Synthetic management review")
session = history.create_session(project, "Budgeted review discussion")
knowledge = ReviewKnowledge(store)
knowledge.save_document(project, "objective", "Review case AM-330 and record whether patch documentation is available.", 0)
workspace = db.parent / "fixture"
workspace.mkdir(exist_ok=True)
(workspace / FIXTURE_NAME).write_bytes(SENTINEL)
ctrl = Controller(store, ScopePolicy((workspace,)))
run = ctrl.create(JobRequest(project_id="synthetic-management-run", idempotency_key="phase-05",
    workspace=workspace, scope=Scope(workspace_roots=(workspace,))))
ctrl.queue(run.id)
ctrl.execute(run.id)
evidence = store.records(run.id, Evidence)[0]
store.add_record(Finding(run_id=run.id, title="Controlled synthetic finding",
    description="Synthetic defensive reporting fixture", severity="info", evidence_ids=(evidence.id,)))
knowledge.link(project, run.id, session)
knowledge.append(project, "remediation", "Record AM-330 as pending independent review.", run.id)

if len(sys.argv) > 2:
    inventory = ReviewWorkspace(store)
    for key, owner, category, severity in (
        ("Billing change record", "Billing operations", "application", "medium"),
        ("Support access documentation", "Support operations", "service", "low"),
        ("Data retention checklist", "Records management", "data", "low"),
        ("Access review sign-off", "Service assurance", "service", "high"),
        ("Invoice change evidence", "Billing operations", "application", "medium"),
        ("Recovery validation receipt", "Continuity review", "data", "medium"),
        ("Dependency review notes", "Release engineering", "repository", "low"),
    ):
        reference = key.lower().replace(" ", "-")
        request = JobRequest(project_id=reference, idempotency_key="visual-review",
            workspace=workspace, scope=Scope(workspace_roots=(workspace,)))
        recorded = Run(request=request, state=State.COMPLETED)
        store.create(recorded, AgentTask(run_id=recorded.id, adapter="synthetic",
            objective="Record a controlled document review", state=recorded.state))
        receipt = Evidence(run_id=recorded.id, kind="normalized_observation", source=key,
            sha256=sha256(f"Controlled review fixture: {key}".encode()).hexdigest(),
            summary="Synthetic governance evidence for screenshot verification.")
        store.add_record(receipt)
        store.add_record(Finding(run_id=recorded.id, title=key,
            description="Synthetic follow-up for documentation review.", severity=severity,
            evidence_ids=(receipt.id,)))
        knowledge.link(project, recorded.id)
        inventory.save_asset(project, None, AssetEdit(name=key, owner=owner,
            reference=f"fixture:{reference}", authorization_reference="Synthetic operator scope",
            category=category, revision=0, linked_run_id=recorded.id))
`;

const project = "Synthetic management review";
const decision = "Follow up on the synthetic AM-330 remediation record.";
const afterSnapshot =
  "This operator note was saved after creating the recovery snapshot.";

export function seedManagement(engine, database) {
  const visual =
    process.env.ARGUS_RICH_VISUAL_FIXTURE === "1" ? ["visual"] : [];
  execFileSync(
    resolve(engine, ".venv/bin/python"),
    ["-c", fixture, database, ...visual],
    {
      cwd: engine,
      env: { ...process.env, PYTHONPATH: "src:." },
    },
  );
}

async function openProject(page, name = project) {
  await page.getByTestId("sidebar-projects-link").click();
  await page
    .getByTestId("projects-page")
    .getByRole("link", { name, exact: true })
    .click();
  await expect(page.getByTestId("project-name")).toHaveText(name);
}

async function openDiscussion(page) {
  await page
    .getByTestId("project-card")
    .getByRole("link", { name: "Budgeted review discussion", exact: true })
    .click();
  await expect(page.getByTestId("chat-input")).toBeVisible();
}

async function write(page, text) {
  await page.getByTestId("chat-input").fill(text);
  await page.getByTestId("chat-input").press("Enter");
}

async function openReport(page) {
  await page
    .getByRole("region", { name: "Evidence references" })
    .getByRole("link", { name: /synthetic-management-run/ })
    .click();
  await page.getByRole("tab", { name: "Report metadata", exact: true }).click();
  await expect(page).toHaveURL(/[?&]tab=report/);
  const report = page.getByRole("region", { name: "Recorded review report" });
  await expect(report).toContainText("Recorded integrity checks passed");
  await expect(report).toContainText("Synthetic evidence");
  await expect(report).toContainText("AM-330 as pending independent review");
  return report;
}

async function settings(page) {
  if (!(await page.getByTestId("app-settings-screen").isVisible())) {
    await page.getByTestId("review-settings-link").click();
    await expect(page.getByTestId("app-settings-screen")).toBeVisible();
  }
}

async function capture(locator, output, mode, type) {
  if (output)
    await locator.screenshot({
      path: join(output, `${mode}-phase05-${type}.png`),
      animations: "disabled",
    });
}

export async function exerciseManagement(
  page,
  { mode, output, model, exported, operatorProjectId },
) {
  if (model) {
    await settings(page);
    const chooser = page.getByRole("combobox", {
      name: "Local AI model",
    });
    await chooser.evaluate((element) =>
      element.scrollIntoView({ block: "center" }),
    );
    await chooser.click();
    await page.getByRole("option", { name: "AI is off", exact: true }).click();
    await page.getByRole("button", { name: "Save AI model" }).click();
    await expect(
      page.getByLabel("AI model status", { exact: true }),
    ).toHaveValue("AI is off");
    await chooser.evaluate((element) =>
      element.scrollIntoView({ block: "center" }),
    );
    await chooser.click();
    await page.getByRole("option", { name: model, exact: true }).click();
    await page.getByRole("button", { name: "Save AI model" }).click();
    await expect(
      page.getByLabel("AI model status", { exact: true }),
    ).toHaveValue(`${model} · Ready`);
    if (output) {
      await chooser.scrollIntoViewIfNeeded();
      await page.screenshot({
        path: join(output, `${mode}-phase05-model.png`),
      });
    }
  }

  await openProject(page);
  const budget = page.getByRole("region", {
    name: "Project message limits",
  });
  await budget.getByLabel("Daily message limit").fill("1");
  await budget.getByLabel("Daily output token allowance").fill("160");
  await budget.getByRole("button", { name: "Save discussion budget" }).click();
  await expect(budget).toContainText("Discussion budget saved.");

  if (model) {
    await openDiscussion(page);
    await openChatContext(page);
    await page
      .getByRole("button", { name: "Choose project sources", exact: true })
      .click();
    await page
      .getByRole("checkbox", { name: "Project goal", exact: true })
      .check();
    await write(
      page,
      "Summarize the selected defensive review objective in one sentence.",
    );
    const turn = page.getByTestId("review-discussion-turn");
    await expect(turn).toHaveAttribute("data-discussion-status", "complete", {
      timeout: 100_000,
    });
    await expect(turn).toContainText(/\d+ input tokens · \d+ output tokens/);
    await write(page, "What should the defensive record contain?");
    await expect(
      page.getByText("This project has reached its daily AI limit.", {
        exact: false,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Ask ARGUS", exact: true }),
    ).toBeDisabled();
    await expect(turn).toHaveCount(1);
    if (output && mode === "desktop")
      await page.screenshot({ path: join(output, "desktop-chat-budget.png") });
    await openProject(page);
    await expect(budget).toContainText("160 / 160");
    await expect(budget).toContainText("1 / 1");
    await expect(budget).toContainText(
      "Unknown · Ollama reports token counts only",
    );
  }
  await capture(budget, output, mode, "accounting");
  if (output) await capture(page, output, mode, "accounting-full");

  const report = await openReport(page);
  await report.getByLabel("Review decision note").fill(decision);
  await report.getByRole("button", { name: "Save review decision" }).click();
  await expect(report).toContainText(decision);
  await capture(report, output, mode, "report");
  if (exported) {
    const html = await exported(page);
    assert.match(html, /Recorded integrity: checked/);
    assert.match(html, /Follow up on the synthetic AM-330 remediation record/);
    assert.match(html, /Synthetic evidence/);
  }

  await settings(page);
  await exerciseProduct(page, { output, mode, model, operatorProjectId });
  const data = page.getByRole("region", {
    name: "Backups and recovery",
  });
  await data.getByRole("button", { name: "Create backup" }).click();
  const restoreButtons = data.getByRole("button", {
    name: "Restore as review copy",
  });
  await expect(restoreButtons).toHaveCount(1);
  await data.getByRole("button", { name: "Create backup" }).click();
  await expect(restoreButtons).toHaveCount(2);
  await restoreButtons.first().click();
  await page.getByTestId("confirm-button").click();
  const copy = page.getByTestId("review-recovery-directory");
  await expect(copy).toBeVisible();
  const recovery = await copy.innerText();
  await capture(data, output, mode, "recovery");
  if (output) {
    await data.evaluate((element) =>
      element.scrollIntoView({ block: "start" }),
    );
    await capture(page, output, mode, "recovery-full");
  }
  await data.getByLabel("Keep latest backups").fill("1");
  await data.getByRole("button", { name: "Save backup retention" }).click();
  await data.getByRole("button", { name: /Remove older backups/ }).click();
  await page.getByTestId("confirm-button").click();
  await expect(restoreButtons).toHaveCount(1);
  await openProject(page);
  await openDiscussion(page);
  await chooseChatMode(page, "Add a note");
  await write(page, afterSnapshot);
  await expect(page.getByTestId("user-message").last()).toHaveText(
    afterSnapshot,
  );
  return recovery;
}

export async function verifyManagementRecovery(page, { model }) {
  await openProject(page);
  const budget = page.getByRole("region", {
    name: "Project message limits",
  });
  await expect(budget.getByLabel("Daily message limit")).toHaveValue("1");
  if (model) await expect(budget).toContainText("160 / 160");
  await openDiscussion(page);
  if (model) {
    const turn = page.getByTestId("review-discussion-turn");
    await expect(turn).toHaveAttribute("data-discussion-status", "complete");
    await turn
      .getByTestId("review-references")
      .locator("summary")
      .first()
      .click();
    await expect(turn).toContainText("Review case AM-330");
  }
  await expect(page.getByText(afterSnapshot)).toHaveCount(0);
  await openProject(page);
  await expect(await openReport(page)).toContainText(decision);
  await verifyProductRecovery(page, model);
}
