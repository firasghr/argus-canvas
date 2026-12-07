import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { expect } from "@playwright/test";
import { openChatContext } from "./chat-controls.mjs";

const fixture = `
import sys
from pathlib import Path
from argus.cairn import project_snapshot
from argus.cairn.ledger import GraphLedger
from argus.fixture import FIXTURE_NAME, SENTINEL
from argus.models import AgentTask, JobRequest, Run, Scope, State
from argus.review_history import ReviewHistory
from argus.review_knowledge import ReviewKnowledge
from argus.storage import Store

db = Path(sys.argv[1])
store = Store(db)
history = ReviewHistory(store)
project = history.create_project("Persistent intelligence fixture")
session = history.create_session(project, "Defensive source review")
history.append_note(project, session, "A synthetic reviewer recorded alpine documentation.")
other = history.create_project("Other intelligence fixture")
knowledge = ReviewKnowledge(store)
knowledge.save_document(other, "objective", "Alpine cross-project private marker.", 0)
knowledge.save_document(project, "objective", "Record the alpine review objective.", 0)
knowledge.save_document(project, "report", "Draft the alpine report for review.", 0)
workspace = db.parent / "fixture"
workspace.mkdir(exist_ok=True)
(workspace / FIXTURE_NAME).write_bytes(SENTINEL)
run = Run(request=JobRequest(project_id="synthetic-graph-history", idempotency_key="phase-04",
    workspace=workspace, scope=Scope(workspace_roots=(workspace,))), state=State.COMPLETED)
store.create(run, AgentTask(run_id=run.id, adapter="synthetic", objective="Read-only review fixture", state=run.state))
knowledge.link(project, run.id, session)
if len(sys.argv) > 2:
    from uuid import UUID
    extra = next(item for item in history.list_projects() if item["name"] == sys.argv[2])
    knowledge.link(UUID(str(extra["id"])), run.id)
knowledge.append(project, "remediation", "Record the alpine patch validation ticket.", run.id)
ledger_dir = db.parent / "ledger"
ledger_dir.mkdir(mode=0o700, exist_ok=True)
ledger = GraphLedger(ledger_dir / "graph.sqlite3")
graph = {
    "project": {"id":"proj_004","title":"Controlled fixture","status":"active",
        "bootstrap_enabled":False,"created_at":"2026-01-01T00:00:00Z","reason":None},
    "facts":[{"id":"origin","description":"Raw observation retained as digest"},
             {"id":"goal","description":"Track validation in a review"}],
    "intents":[{"id":"i001","from":["origin"],"to":"goal","description":"Document validation",
                "creator":"fixture","worker":None,"last_heartbeat_at":None,
                "created_at":"2026-01-01T00:00:00Z","concluded_at":None},
               {"id":"i002","from":["origin"],"to":None,"description":"Open question",
                "creator":"fixture","worker":None,"last_heartbeat_at":None,
                "created_at":"2026-01-01T00:00:00Z","concluded_at":None}],
    "hints":[],
}
ledger.record(project_snapshot(graph, project_id="proj_004", argus_run_id=run.id))
graph["facts"][0]["description"] = "Revised synthetic observation"
ledger.record(project_snapshot(graph, project_id="proj_004", argus_run_id=run.id))
`;

const attachment = "alpine-remediation.txt";
const body = "Alpine Ticket AT-104. Keep a dated remediation validation note.";
const session = "Defensive source review";
const title = "Persistent intelligence fixture";

export function seedIntelligence(engine, database, linkedProject) {
  const linked = linkedProject ? [linkedProject] : [];
  execFileSync(
    resolve(engine, ".venv/bin/python"),
    ["-c", fixture, database, ...linked],
    {
      cwd: engine,
      env: { ...process.env, PYTHONPATH: "src:." },
    },
  );
}

async function openProject(page, name = title) {
  await page.getByTestId("sidebar-projects-link").click();
  await page
    .getByTestId("projects-page")
    .getByRole("link", { name, exact: true })
    .click();
  await expect(page.getByTestId("project-name")).toHaveText(name);
}

async function openSession(page) {
  await page
    .getByTestId("project-card")
    .getByRole("link", { name: session, exact: true })
    .click();
}

async function search(page, query) {
  const region = page.getByRole("region", { name: "Search project knowledge" });
  await region.getByRole("searchbox").fill(query);
  await region.getByRole("button", { name: "Search", exact: true }).click();
  return region;
}

async function ask(page, question) {
  await openChatContext(page);
  await page
    .getByRole("button", { name: "Choose project sources", exact: true })
    .click();
  const results = await search(page, attachment);
  await results
    .getByRole("checkbox", { name: /Unverified text attachment/ })
    .check();
  await page.getByTestId("chat-input").fill(question);
  await page.getByTestId("chat-input").press("Enter");
  return page.getByTestId("review-discussion-turn").last();
}

async function verifyPopulatedChat(page, output) {
  const turns = page.getByTestId("review-discussion-turn");
  const editor = page.getByTestId("chat-input");
  const first = turns.first();
  await expect(first.getByRole("table")).toContainText("AT-104");
  const modelButton = page.getByRole("button", { name: "Model and notes" });
  await modelButton.click();
  const modelMenu = page.getByTestId("review-model-menu");
  await expect(
    modelMenu.getByRole("button", { name: /gemma3:1b/ }),
  ).toBeVisible();
  if (output)
    await page.screenshot({
      path: join(output, "desktop-chat-model-menu.png"),
    });
  const alternate = modelMenu.getByRole("button", {
    name: "qwen2.5:0.5b",
    exact: true,
  });
  const switchModel = await alternate.isVisible();
  if (switchModel) {
    await alternate.click();
    await expect(modelButton).toHaveText("qwen2.5:0.5b");
  } else {
    await page.keyboard.press("Escape");
  }
  await editor.fill(
    "What exact ticket ID is recorded in the selected attachment?",
  );
  await editor.press("Shift+Enter");
  await editor.pressSequentially("Reply with the ticket ID only.");
  await expect(editor).toContainText("Reply with the ticket ID only.");
  await editor.press("Enter");
  await expect(turns).toHaveCount(2, { timeout: 100_000 });
  await expect(turns.last()).toHaveAttribute(
    "data-discussion-status",
    "complete",
    {
      timeout: 100_000,
    },
  );
  await expect(turns.last().getByTestId("markdown-renderer")).toContainText(
    /AT-104/i,
  );
  if (switchModel) {
    await expect(
      turns.last().getByTestId("review-response-details"),
    ).toContainText("qwen2.5:0.5b");
    await modelButton.click();
    await modelMenu
      .getByRole("button", { name: "gemma3:1b", exact: true })
      .click();
    await expect(modelButton).toHaveText("gemma3:1b");
  }
  await expect(
    page.getByRole("list", { name: "Selected context" }),
  ).toContainText(attachment);
  await page.getByTestId("right-panel-toggle").click();
  await expect(
    page.getByRole("heading", { name: "Conversation context" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Project knowledge and attachments" }),
  ).toBeVisible();
  await page
    .locator("summary")
    .filter({ hasText: /^Search project knowledge$/ })
    .click();
  const searchResults = await search(page, attachment);
  await expect(
    searchResults.getByRole("link", { name: /Unverified text attachment/ }),
  ).toBeVisible();
  if (output)
    await page.screenshot({ path: join(output, "desktop-chat-context.png") });
  await page.getByTestId("right-panel-toggle").click();
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 1480, height: 950 });
  const originalTheme = await page.evaluate(() =>
    localStorage.getItem("openhands-color-theme"),
  );
  for (const [theme, appearance] of [
    ["light-plus", "light"],
    ["openhands-neutral", "dark"],
  ]) {
    await page.evaluate(
      (value) => localStorage.setItem("openhands-color-theme", value),
      theme,
    );
    await page.reload();
    await expect(
      page.locator(`[data-color-theme=${theme}]`).first(),
    ).toBeVisible();
    await expect(turns).toHaveCount(2);
    await expect(turns.last().getByTestId("agent-message")).toBeVisible();
    if (output)
      await page.screenshot({
        path: join(output, `desktop-chat-ai-${appearance}.png`),
      });
  }
  await page.setViewportSize({ width: 410, height: 840 });
  await expect(editor).toBeVisible();
  const scroll = page.getByTestId("chat-scroll-container");
  const distanceFromLatest = () =>
    scroll.evaluate(
      ({ scrollHeight, clientHeight, scrollTop }) =>
        scrollHeight - clientHeight - scrollTop,
    );
  await expect.poll(distanceFromLatest).toBeLessThanOrEqual(20);
  await scroll.evaluate((element) => {
    element.scrollTop = 0;
  });
  await page.getByRole("button", { name: "Go to latest message" }).click();
  await expect.poll(distanceFromLatest).toBeLessThanOrEqual(20);
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth === innerWidth),
    )
    .toBe(true);
  if (output)
    await page.screenshot({ path: join(output, "desktop-chat-ai-narrow.png") });
  await page.setViewportSize(viewport ?? { width: 1480, height: 950 });
  await page.evaluate((value) => {
    if (value === null) localStorage.removeItem("openhands-color-theme");
    else localStorage.setItem("openhands-color-theme", value);
  }, originalTheme);
  await page.reload();
  const cancelled = await ask(
    page,
    "Give a detailed defensive verification checklist for this synthetic review record.",
  );
  await expect(cancelled.getByText("Generating a response…")).toBeVisible();
  await page.getByTestId("stop-button").click();
  await expect(cancelled).toHaveAttribute(
    "data-discussion-status",
    "cancelled",
  );
}

export async function exerciseIntelligence(page, { mode, output, model }) {
  const inventory = page.getByRole("region", {
    name: "Available integrations",
  });
  if (!(await inventory.isVisible()))
    await page.getByTestId("review-settings-link").click();
  await expect(inventory).toContainText("Cairn ledger inspection");
  await expect(inventory).toContainText("Read scoped ledger receipts");
  await expect(inventory.getByRole("button")).toHaveCount(0);
  if (output) {
    await inventory.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: join(output, `${mode}-capabilities.png`),
    });
  }

  await openProject(page);
  const attachments = page.getByRole("region", {
    name: "Local text attachments",
  });
  await attachments.getByLabel("Choose a local text file").setInputFiles({
    name: attachment,
    mimeType: "text/plain",
    buffer: Buffer.from(body),
  });
  await attachments.getByRole("button", { name: "Attach text file" }).click();
  await attachments.locator("summary").filter({ hasText: attachment }).click();
  await expect(attachments).toContainText(body);
  const matches = await search(page, "alpine");
  for (const label of [
    "Project goal",
    "Report draft",
    "Fix record",
    "Conversation note",
    "Unverified text attachment",
  ]) {
    await expect(
      matches.getByRole("link", { name: new RegExp(label) }),
    ).toBeVisible();
  }
  await expect(matches).not.toContainText("cross-project private marker");
  if (output)
    await matches.screenshot({ path: join(output, `${mode}-knowledge.png`) });

  await page.getByRole("link", { name: /synthetic-graph-history/ }).click();
  const graph = page.getByRole("region", { name: "Knowledge graph sources" });
  await expect(graph).toContainText("origin → goal");
  await expect(graph).toContainText("Open relation");
  await expect(graph).toContainText("Superseded receipt");
  await expect(graph).toContainText(
    "Changed fact digests since the previous receipt · origin",
  );
  await expect(
    page.getByRole("region", { name: "Linked fixes" }),
  ).toBeVisible();
  if (output)
    await graph.screenshot({ path: join(output, `${mode}-graph.png`) });
  await page.goBack();

  if (model) {
    await openSession(page);
    await expect(
      page.getByRole("textbox", { name: "Ask ARGUS..." }),
    ).toBeVisible();
    const turn = await ask(
      page,
      mode === "desktop"
        ? "Use a Markdown table with two columns, Record and Value. Quote the ticket ID and the defensive record named in the selected attachment. Cite the source without adding details."
        : "What ticket ID and defensive record are supplied by the selected attachment? Cite the source.",
    );
    await expect(turn).toHaveAttribute("data-discussion-status", "complete", {
      timeout: 100_000,
    });
    await expect(turn.getByTestId("agent-message")).toContainText(
      /AT-104|validation note/i,
    );
    await turn
      .getByTestId("review-references")
      .locator("summary")
      .first()
      .click();
    await expect(turn).toContainText(body);
    await expect(turn).not.toContainText("cross-project private marker");
    if (output) {
      await turn.getByText(body, { exact: true }).scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(output, `${mode}-attribution.png`) });
    }
    if (mode === "desktop") await verifyPopulatedChat(page, output);
  }

  await openProject(page, "Other intelligence fixture");
  const isolated = await search(page, attachment);
  await expect(
    isolated.getByText("No matching project knowledge."),
  ).toBeVisible();
}

export async function verifyIntelligenceAfterRestart(
  page,
  { model, offline, archive, exported },
) {
  await openProject(page);
  const persisted = await search(page, "AT-104");
  await expect(
    persisted.getByRole("link", { name: /Unverified text attachment/ }),
  ).toBeVisible();
  if (exported) {
    const snapshot = await exported(page);
    assert.equal(snapshot.attachments[0].body, body);
    assert.equal(
      snapshot.evidence_references[0].cairn.changed_fact_ids[0],
      "origin",
    );
    if (model)
      assert.equal(
        snapshot.sessions[0].messages.at(-1).sources[0].excerpt,
        body,
      );
  }
  if (model) {
    await openSession(page);
    const complete = page.getByTestId("review-discussion-turn").first();
    await complete
      .getByTestId("review-references")
      .locator("summary")
      .first()
      .click();
    await expect(complete).toContainText(body);
    if (offline) {
      const turns = page.getByTestId("review-discussion-turn");
      const priorTurns = await turns.count();
      await ask(
        page,
        "How would a reviewer check that the documented remediation was applied?",
      );
      await expect(
        page.getByRole("button", { name: "Ask ARGUS", exact: true }),
      ).toBeDisabled();
      await expect(turns).toHaveCount(priorTurns);
      await expect(complete).toContainText(body);
    }
  }
  if (archive) {
    await openProject(page);
    await page.getByTestId("project-edit").click();
    await page.getByRole("button", { name: "Archive project" }).click();
    await page.getByRole("button", { name: "Archive project" }).click();
    await page.getByRole("button", { name: "Archived projects" }).click();
    await page
      .getByTestId("projects-page")
      .getByRole("link", { name: title, exact: true })
      .click();
    const archived = await search(page, attachment);
    await expect(
      archived.getByRole("link", { name: /Unverified text attachment/ }),
    ).toBeVisible();
    await expect(page.getByLabel("Choose a local text file")).toHaveCount(0);
    await openSession(page);
    await expect(page.getByTestId("chat-input")).toHaveCount(0);
  }
}
