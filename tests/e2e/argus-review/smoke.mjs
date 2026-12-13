import { chooseChatMode, openChatContext } from "./chat-controls.mjs";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { exerciseDiscussionOutcomes } from "./discussion-outcomes.mjs";
import { exerciseConversationLifecycle } from "./conversation-lifecycle.mjs";
import {
  checkOperatorHealth,
  exerciseOperatorWorkspace,
  seedOperatorWorkspace,
} from "./operator-workspace.mjs";
import {
  exerciseIntelligence,
  seedIntelligence,
  verifyIntelligenceAfterRestart,
} from "./intelligence.mjs";
import {
  exerciseManagement,
  seedManagement,
  verifyManagementRecovery,
} from "./management.mjs";

const canvas = fileURLToPath(new URL("../../../", import.meta.url));
const engine = resolve(
  process.env.ARGUS_ENGINE_DIR ?? resolve(canvas, "../engine"),
);
const python = resolve(engine, ".venv/bin/python");
const dist = resolve(canvas, "dist-argus");
const state = await realpath(
  await mkdtemp(resolve(tmpdir(), "argus-review-e2e-")),
);
const database = resolve(state, "argus.sqlite3");
const evidence = process.env.ARGUS_SCREENSHOTS_DIR;
const model = process.env.ARGUS_REVIEW_OLLAMA_MODEL;
const env = { ...process.env, PYTHONPATH: "src:." };
delete env.ARGUS_API_TOKEN;
delete env.ARGUS_REVIEW_TOKEN;

const fixture = `
import sys
from pathlib import Path
from argus.cairn import project_snapshot
from argus.cairn.ledger import GraphLedger
from argus.controller import Controller
from argus.fixture import FIXTURE_NAME, SENTINEL
from argus.models import JobRequest, Scope
from argus.policy import ScopePolicy
from argus.review_history import ReviewHistory
from argus.storage import Store

db = Path(sys.argv[1])
store = Store(db)
history = ReviewHistory(store)
project = history.create_project("Prior review")
session = history.create_session(project, "Existing session")
history.append_note(project, session, "Existing operator note")
workspace = db.parent / "fixture"
workspace.mkdir()
(workspace / FIXTURE_NAME).write_bytes(SENTINEL)
controller = Controller(store, ScopePolicy((workspace,)))
run = controller.create(JobRequest(project_id="synthetic-fixture-run", idempotency_key="ui-smoke", workspace=workspace, scope=Scope(workspace_roots=(workspace,))))
controller.queue(run.id)
controller.execute(run.id)
ledger_dir = db.parent / "ledger"
ledger_dir.mkdir(mode=0o700)
(db.parent / "cairn").mkdir(mode=0o700)
cairn_id = "proj_001"
wire = {
    "project": {"id": cairn_id, "title": "Synthetic review fixture", "status": "active", "bootstrap_enabled": False, "created_at": "2026-01-01T00:00:00Z", "reason": None},
    "facts": [{"id": "origin", "description": "Synthetic raw observation not visible"}, {"id": "goal", "description": "Record a defensive check"}],
    "intents": [], "hints": [],
}
GraphLedger(ledger_dir / "graph.sqlite3").record(project_snapshot(wire, project_id=cairn_id, argus_run_id=run.id))
`;

const reservations = [createServer(), createServer()];
await Promise.all(
  reservations.map((socket) => {
    const listening = once(socket, "listening");
    socket.listen(0, "127.0.0.1");
    return listening;
  }),
);
const [port, controlPort] = reservations.map((socket) => socket.address().port);
await Promise.all(
  reservations.map((socket) => {
    const closed = once(socket, "close");
    socket.close();
    return closed;
  }),
);
const base = `http://127.0.0.1:${port}`;
const controlBase = `http://127.0.0.1:${controlPort}`;
const controlKey = randomBytes(32).toString("hex");
const reviewKeys = [
  randomBytes(32).toString("hex"),
  randomBytes(32).toString("hex"),
];
let child;
let browser;
let serviceLog = "";
let recoveredDirectory;

async function startService(
  key,
  modelPort = env.ARGUS_REVIEW_OLLAMA_PORT ?? "11434",
  servingDatabase = database,
) {
  child = spawn(
    python,
    [
      "-m",
      "argus.cli",
      "serve",
      "--database",
      servingDatabase,
      "--workspace-root",
      resolve(state, "fixture"),
      "--review-dist",
      dist,
      "--review-port",
      String(port),
      "--port",
      String(controlPort),
      "--cairn-socket",
      resolve(state, "cairn/review.sock"),
      "--cairn-token-file",
      resolve(state, "cairn/access.token"),
      "--cairn-ledger",
      resolve(state, "ledger/graph.sqlite3"),
    ],
    {
      cwd: engine,
      env: {
        ...env,
        ARGUS_REVIEW_TOKEN: key,
        ARGUS_API_TOKEN: controlKey,
        ARGUS_REVIEW_OLLAMA_PORT: modelPort,
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  child.stdout.on("data", (data) => {
    serviceLog += data;
  });
  child.stderr.on("data", (data) => {
    serviceLog += data;
  });
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (child.exitCode !== null) break;
    try {
      const response = await fetch(`${base}/review-api/selection`);
      if (response.status === 401) {
        const health = await fetch(`${controlBase}/health`, {
          headers: { Authorization: `Bearer ${controlKey}` },
        });
        if (health.ok) return;
      }
    } catch {
      // Wait for the actual review service to bind.
    }
    await setTimeout(100);
  }
  throw new Error(
    `Combined Engine and review service did not start.\n${serviceLog}`,
  );
}

async function stopService() {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, "exit");
  child.kill("SIGTERM");
  await exited;
}

async function saveScreenshot(page, name, mask = []) {
  if (evidence)
    await page.screenshot({
      path: resolve(evidence, `argus-${name}.png`),
      animations: "disabled",
      mask,
      maskColor: "#b9b4aa",
    });
}

async function signIn(page, key) {
  await page.getByLabel("Review credential").fill(key);
  await page.getByRole("button", { name: "Connect to ARGUS" }).click();
}

async function ask(page, question) {
  await page.getByTestId("chat-input").fill(question);
  await page.getByRole("button", { name: "Ask ARGUS" }).click();
}

async function createProject(page, name) {
  await page.getByTestId("sidebar-projects-link").click();
  if (name === "Review walkthrough") {
    await expect(page.getByTestId("projects-list")).toBeVisible();
    await saveScreenshot(page, "projects");
  }
  await page.getByTestId("new-project-button").click();
  await page.getByTestId("new-project-name").fill(name);
  if (name === "Review walkthrough")
    await saveScreenshot(page, "project-create");
  await page.getByTestId("new-project-create").click();
  await expect(page.getByTestId("project-name")).toHaveText(name);
  return new URL(page.url()).pathname.split("/").pop();
}

async function createSession(page, title) {
  await page.getByRole("button", { name: "New chat" }).click();
  const modal = page.getByRole("dialog", { name: "New chat" });
  await modal.getByRole("textbox", { name: "Conversation title" }).fill(title);
  await modal.getByRole("button", { name: "New chat" }).click();
  await expect(page.getByTestId("chat-input")).toBeVisible();
  await expect(page).toHaveTitle(`${title} | ARGUS`);
  return new URL(page.url()).pathname.split("/").pop();
}

try {
  if (evidence) await mkdir(evidence, { recursive: true });
  const seed = spawnSync(python, ["-c", fixture, database], {
    cwd: engine,
    env,
    encoding: "utf8",
  });
  assert.equal(
    seed.status,
    0,
    seed.stderr || String(seed.error ?? "Fixture setup failed"),
  );
  const operatorProjectId = seedOperatorWorkspace(engine, database);
  seedIntelligence(engine, database);
  seedManagement(engine, database);
  await startService(reviewKeys[0]);
  assert.equal((await fetch(`${base}/server/index.js`)).status, 404);
  for (const [url, wrongKey, expected] of [
    [`${base}/review-api/selection`, controlKey, 401],
    [`${controlBase}/health`, reviewKeys[0], 401],
    [`${base}/health`, controlKey, 404],
    [`${controlBase}/review-api/selection`, reviewKeys[0], 404],
  ]) {
    assert.equal(
      (await fetch(url, { headers: { Authorization: `Bearer ${wrongKey}` } }))
        .status,
      expected,
    );
  }

  const lockProbe = spawnSync(
    python,
    [
      "-m",
      "argus.cli",
      "backup",
      "--database",
      database,
      "--destination",
      resolve(state, "backup.sqlite3"),
    ],
    { cwd: engine, env, encoding: "utf8" },
  );
  assert.notEqual(lockProbe.status, 0);
  assert.match(lockProbe.stderr, /BlockingIOError/);

  browser = await chromium.launch({
    executablePath: process.env.ARGUS_BROWSER,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    locale: "en-US",
  });
  page.setDefaultTimeout(12_000);
  await page.addInitScript(() => {
    if (!localStorage.getItem("openhands-color-theme"))
      localStorage.setItem("openhands-color-theme", "paper");
    window.addEventListener("securitypolicyviolation", (event) => {
      console.error(`CSP violation: ${event.effectiveDirective}`);
    });
  });
  const unexpected = [];
  const recordRequests = [];
  page.on("pageerror", (error) => unexpected.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("401"))
      unexpected.push(message.text());
  });
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/review-api/records"))
      recordRequests.push(url.pathname);
    if (
      url.origin !== base ||
      /^\/(api|sockets|mars)(\/|$)/.test(url.pathname) ||
      /^\/(server_info|health|alive|ready|openapi\.json)$/.test(url.pathname)
    )
      unexpected.push(`Unexpected request: ${url.origin}${url.pathname}`);
  });
  page.on("websocket", () =>
    unexpected.push("WebSocket opened in review mode"),
  );

  const document = await page.goto(base);
  const csp = document.headers()["content-security-policy"];
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /script-src 'self' 'sha256-/);
  assert.doesNotMatch(
    csp.match(/script-src [^;]+/)[0],
    /'unsafe-inline'|'unsafe-eval'/,
  );
  assert.match(csp, /frame-ancestors 'none'/);
  await signIn(page, "0".repeat(64));
  await expect(page.getByRole("alert")).toHaveText(
    "The review credential was rejected.",
  );
  await signIn(page, reviewKeys[0]);
  await expect(page.getByTestId("root-layout")).toBeVisible();
  await expect(page.getByText("What would you like to review?")).toBeVisible();
  await saveScreenshot(page, "home");
  const sidebarToggle = page.getByTestId("sidebar-collapse-toggle");
  await sidebarToggle.click();
  await expect(sidebarToggle).toHaveAttribute("aria-pressed", "true");
  await sidebarToggle.focus();
  await sidebarToggle.press("Enter");
  await expect(sidebarToggle).toHaveAttribute("aria-pressed", "false");
  await page.getByText("Existing session", { exact: true }).click();
  await expect(page.getByTestId("user-message")).toHaveText(
    "Existing operator note",
  );

  const first = await createProject(page, "Review walkthrough");
  const session = await createSession(page, "Evidence discussion");
  await chooseChatMode(page, "Add a note");
  await expect(page.getByTestId("review-chat-welcome")).toBeVisible();
  await saveScreenshot(page, "conversation-empty");
  const note = "Operator reviewed the sample receipt.";
  await page.getByTestId("chat-input").fill(note);
  await page.getByTestId("chat-input").press("Enter");
  await expect(page.getByTestId("user-message")).toHaveText(note);
  await expect(page.getByText("Your note", { exact: true })).toBeVisible();
  await saveScreenshot(page, "conversation");
  const deepLink = page.url();

  await page.reload();
  await expect(page.getByTestId("review-connection")).toBeVisible();
  await signIn(page, reviewKeys[0]);
  await expect(page.getByTestId("user-message")).toHaveText(note);
  assert.equal(page.url(), deepLink);
  const isolatedDraft = "A draft from the first project";
  await page.getByTestId("chat-input").fill(isolatedDraft);
  await page.getByTestId("project-sidebar-name").click();
  await expect(page.getByTestId("project-card")).toHaveText(
    /Evidence discussion/,
  );
  await saveScreenshot(page, "project");

  const second = await createProject(page, "Separate review");
  await expect(page.getByTestId("project-card")).toHaveCount(0);
  await page.getByRole("link", { name: "ARGUS", exact: true }).click();
  await page.getByTestId("chat-input").fill("Separate session");
  await page.getByTestId("chat-input").press("Enter");
  const homeSessionDialog = page.getByRole("dialog", {
    name: "New chat",
  });
  await expect(
    homeSessionDialog.getByRole("textbox", { name: "Conversation title" }),
  ).toHaveValue("Separate session");
  await homeSessionDialog.getByLabel("Choose a project").selectOption(second);
  await homeSessionDialog.getByRole("button", { name: "New chat" }).click();
  await expect(page).toHaveTitle("Separate session | ARGUS");
  await expect(page.getByTestId("chat-input")).toHaveText("");
  await expect(page.getByTestId("user-message")).toHaveCount(0);
  assert.equal(
    (
      await fetch(`${base}/review-api/projects/${second}/sessions/${session}`, {
        headers: { Authorization: `Bearer ${reviewKeys[0]}` },
      })
    ).status,
    404,
  );

  await page.keyboard.press("Control+k");
  await page.locator("#command-menu-search").fill("Evidence discussion");
  await page.getByRole("option", { name: /Evidence discussion/ }).click();
  await expect(page.getByTestId("user-message")).toHaveText(note);
  assert.equal(new URL(page.url()).pathname, `/conversations/${session}`);
  await expect(page.getByTestId("chat-input")).toHaveText(isolatedDraft);
  await page.getByTestId("chat-input").fill("");
  await page.getByTestId("right-panel-toggle").click();
  await expect(
    page.getByText("No evidence is linked to this conversation."),
  ).toBeVisible();
  await expect(
    page.getByText("synthetic-fixture-run", { exact: true }),
  ).toHaveCount(0);
  assert.deepEqual(recordRequests, []);
  await saveScreenshot(page, "session-panel");
  await page.getByRole("link", { name: "Open recorded runs" }).click();
  await expect(page).toHaveURL(`${base}/records`);
  await page.getByRole("button", { name: /synthetic-fixture-run/ }).click();
  await expect(
    page.getByText("Verified synthetic fixture", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("tabpanel")
    .getByText("Technical details", { exact: true })
    .first()
    .click();
  await expect(page.getByText(/SHA-256 [0-9a-f]{64}/)).toBeVisible();
  await expect(
    page.getByText(/Exact synthetic sentinel verified locally/),
  ).toHaveCount(0);
  await saveScreenshot(page, "evidence");
  await page.getByRole("tab", { name: "Evidence" }).press("ArrowRight");
  await expect(
    page.getByRole("tabpanel").getByText("created", { exact: true }),
  ).toBeVisible();
  await saveScreenshot(page, "activity");
  await page.getByRole("tab", { name: "Report metadata" }).click();
  await expect(
    page.getByText("Findings marked validated in storage"),
  ).toBeVisible();
  await saveScreenshot(page, "record-report");

  await page.goBack();
  await expect(page).toHaveURL(deepLink);
  // History can update before the conversation and its resize listeners mount.
  await expect(page.getByTestId("user-message")).toHaveText(note);
  await expect(page.getByTestId("right-panel-toggle")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByTestId("sidebar-mobile-menu-toggle")).toBeVisible();
  await expect(page.getByTestId("right-panel-toggle")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  const draftBox = page.getByTestId("chat-input");
  const draft = "Independent synthetic draft 7842";
  await draftBox.fill(draft);
  await saveScreenshot(page, "draft-before-panel");
  await page.getByTestId("right-panel-toggle").click();
  await expect(page).toHaveURL(/\/panel$/);
  await expect(
    page.getByRole("heading", { name: "Conversation evidence" }),
  ).toBeVisible();
  await expect(
    page.getByText("synthetic-fixture-run", { exact: true }),
  ).toHaveCount(0);
  await page.getByTestId("conversation-mobile-panel-back").click();
  await expect(draftBox).toBeVisible();
  await expect(draftBox).toHaveText(draft);
  await saveScreenshot(page, "draft-after-panel");
  await page.getByTestId("right-panel-toggle").click();
  await expect(page).toHaveURL(/\/panel$/);
  await page.goBack();
  await expect(draftBox).toHaveText(draft);
  await expect
    .poll(
      async () => (await page.getByTestId("chat-input").boundingBox())?.y ?? 0,
    )
    .toBeGreaterThan(640);
  await page.getByTestId("sidebar-mobile-menu-toggle").click();
  await expect(
    page.getByRole("dialog", { name: "Sidebar navigation" }),
  ).toBeVisible();
  await saveScreenshot(page, "mobile");
  await page.getByTestId("sidebar-mobile-drawer-close").click();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page
    .getByTestId("sidebar-projects-link")
    .filter({ visible: true })
    .click();
  await expect(page.getByTestId("projects-list")).toBeVisible();
  await page.goBack();
  await expect(draftBox).toHaveText(draft);
  await draftBox.fill("");

  const objective = "Record how the synthetic digest was confirmed.";
  const projectNote = "Operator reviewed the fixture provenance.";
  const remediation =
    "Compare the expected digest again after the defensive change.";
  const report =
    "Draft: the synthetic fixture was verified. Cairn observations remain unverified.";
  await page.getByTestId("project-sidebar-name").first().click();
  const knowledge = page.getByRole("region", {
    name: "Project knowledge",
    exact: true,
  });
  await knowledge.getByLabel("Project goal").fill(objective);
  await knowledge.getByRole("button", { name: "Save project goal" }).click();
  const references = knowledge.getByRole("region", {
    name: "Evidence references",
  });
  await references
    .getByRole("button", { name: "Link from recorded runs" })
    .click();
  const chooser = references.getByRole("combobox", {
    name: "Choose an evidence record",
  });
  const fixtureOption = chooser.getByRole("option", {
    name: /synthetic-fixture-run/,
  });
  await expect(fixtureOption).toHaveCount(1);
  const linkedRun = await fixtureOption.getAttribute("value");
  await chooser.selectOption(linkedRun);
  await references.getByLabel("Link to a review session").selectOption(session);
  await references
    .getByRole("button", { name: "Link record", exact: true })
    .click();
  await expect(
    references.getByRole("link", { name: "Evidence discussion" }),
  ).toBeVisible();
  const journal = knowledge.getByRole("region", { name: "Project journal" });
  await journal.getByLabel("Project note", { exact: true }).fill(projectNote);
  await journal.getByRole("button", { name: "Add to journal" }).click();
  await expect(journal.getByText(projectNote)).toBeVisible();
  await journal
    .getByRole("combobox", { name: "Project journal" })
    .selectOption("remediation");
  await journal.getByLabel("Fix summary").fill(remediation);
  await journal.getByLabel("Related evidence").selectOption(linkedRun);
  await journal.getByRole("button", { name: "Add to journal" }).click();
  await expect(journal.getByText(remediation)).toBeVisible();
  await knowledge.getByLabel("Report draft", { exact: true }).fill(report);
  await knowledge.getByRole("button", { name: "Save report draft" }).click();
  await expect(
    knowledge.getByRole("button", { name: "Save report draft" }),
  ).toBeDisabled();
  if (evidence) {
    const viewport = page.viewportSize();
    await page.setViewportSize({ ...viewport, height: 1500 });
    await knowledge.screenshot({
      path: resolve(evidence, "argus-project-knowledge.png"),
      animations: "disabled",
    });
    await page.setViewportSize(viewport);
  }
  await references.getByRole("link", { name: /synthetic-fixture-run/ }).click();
  const cairn = page.getByRole("region", { name: "Knowledge graph sources" });
  await expect(
    cairn.getByText("Recorded observation · Unverified"),
  ).toBeVisible();
  await expect(cairn.getByText(/origin · SHA-256 [0-9a-f]{64}/)).toBeVisible();
  await expect(
    cairn.getByText("Synthetic raw observation not visible"),
  ).toHaveCount(0);
  await expect(
    page.getByText("Verified synthetic fixture", { exact: true }),
  ).toBeVisible();
  await saveScreenshot(page, "project-record-provenance");
  await page.goBack();
  await references.getByRole("link", { name: "Evidence discussion" }).click();
  await expect(page).toHaveURL(deepLink);
  const evidencePanel = page.getByRole("heading", {
    name: "Conversation evidence",
  });
  if (!(await evidencePanel.isVisible()))
    await page.getByTestId("right-panel-toggle").click();
  await expect(
    page.getByRole("link", {
      name: `Conversation evidence · ${linkedRun.slice(0, 8)}`,
      exact: true,
    }),
  ).toBeVisible();
  await page.getByTestId("right-panel-toggle").click();
  const isolated = await fetch(
    `${base}/review-api/projects/${second}/knowledge/records/${linkedRun}`,
    {
      headers: { Authorization: `Bearer ${reviewKeys[0]}` },
    },
  );
  assert.equal(isolated.status, 404);

  const discussionTurns = page.getByTestId("review-discussion-turn");
  if (model) {
    await openChatContext(page);
    await page
      .getByRole("button", { name: "Choose evidence", exact: true })
      .click();
    const picker = page.getByRole("combobox", {
      name: "Choose an evidence record",
    });
    const runOption = picker.getByRole("option", {
      name: /synthetic-fixture-run/,
    });
    await expect(runOption).toHaveCount(1);
    const runId = await runOption.getAttribute("value");
    await picker.selectOption(runId);
    const invalidQuestion = "q".repeat(2001);
    await ask(page, invalidQuestion);
    await expect(
      page.getByText("Use up to 2,000 characters per question."),
    ).toBeVisible();
    await expect(draftBox).toHaveText(invalidQuestion);
    await ask(
      page,
      "What does this synthetic receipt establish, and what would confirm a defensive fix?",
    );
    await page
      .locator(
        '[data-discussion-status="pending"] [data-testid="agent-message"]',
      )
      .waitFor({ timeout: 100_000 });
    await expect(
      discussionTurns.first().getByTestId("agent-message"),
    ).toHaveText(/.{24,}/s, { timeout: 100_000 });
    await expect(discussionTurns.first()).toContainText(
      /\d+ input tokens · \d+ output tokens/,
      { timeout: 100_000 },
    );
    await expect(discussionTurns.first()).toContainText(
      `Model response · ${model}`,
    );
    await expect(
      discussionTurns.first().getByTestId("agent-message"),
    ).toContainText(/synthetic|digest|evidence|fix/i);
    await expect(draftBox).toHaveText("");
    await saveScreenshot(page, "discussion", [
      page.getByTestId("agent-message"),
    ]);

    await page.setViewportSize({ width: 390, height: 844 });
    await ask(
      page,
      "Describe the limits of this receipt and give a thorough defensive verification checklist.",
    );
    await expect(
      discussionTurns.last().getByText("Generating a response…"),
    ).toBeVisible();
    await page.getByTestId("right-panel-toggle").click();
    await expect(
      page.getByRole("heading", { name: "Conversation evidence" }),
    ).toBeVisible();
    await page.getByTestId("conversation-mobile-panel-back").click();
    await page.getByTestId("stop-button").click();
    await page.setViewportSize({ width: 1440, height: 1000 });
    await expect(discussionTurns.last()).toContainText(
      "Response stopped. Your question was saved.",
    );
    await expect(
      discussionTurns.last().getByTestId("agent-message"),
    ).toHaveCount(0);
    assert.equal(
      (
        await fetch(
          `${base}/review-api/projects/${second}/sessions/${session}?timeline=true`,
          {
            headers: { Authorization: `Bearer ${reviewKeys[0]}` },
          },
        )
      ).status,
      404,
    );
  }

  const saved = await fetch(`${base}/review-api/selection`, {
    headers: { Authorization: `Bearer ${reviewKeys[0]}` },
  });
  assert.deepEqual(await saved.json(), {
    project_id: first,
    session_id: session,
  });
  const clientStorage = await page.evaluate(() =>
    JSON.stringify([localStorage, sessionStorage, document.cookie]),
  );
  assert.ok(!clientStorage.includes(reviewKeys[0]));
  assert.ok(!clientStorage.includes(controlKey));

  await stopService();
  await startService(reviewKeys[1]);
  // The open document still has the stale key. Navigate within the existing
  // app and force a fresh foreground request to exercise the 401 boundary.
  await page.keyboard.press("Control+k");
  await page.getByRole("option", { name: /Recorded runs/ }).click();
  await expect(page.getByTestId("review-connection")).toBeVisible();
  await page.goto(base);
  await signIn(page, reviewKeys[1]);
  await expect(page).toHaveURL(deepLink);
  await expect(page.getByTestId("user-message").first()).toHaveText(note);
  if (model) {
    await expect(
      discussionTurns.first().getByTestId("agent-message"),
    ).toBeVisible();
    await expect(discussionTurns.last()).toContainText(
      "Response stopped. Your question was saved.",
    );
    await openChatContext(page);
    await page.getByRole("button", { name: "Resume discussion" }).click();
    await ask(
      page,
      "What should a defender document after confirming the fix for this synthetic example?",
    );
    await expect(discussionTurns.last()).toContainText(
      /\d+ input tokens · \d+ output tokens/,
      { timeout: 100_000 },
    );

    await exerciseIntelligence(page, {
      mode: "browser",
      output: evidence,
      model,
    });
    recoveredDirectory = await exerciseManagement(page, {
      operatorProjectId,
      mode: "browser",
      output: evidence,
      model,
      exported: async (window) => {
        const pending = window.waitForEvent("download");
        await window
          .getByRole("button", { name: "Export HTML report" })
          .click();
        return readFile(await (await pending).path(), "utf8");
      },
    });
    await stopService();
    // Hold a spare loopback port without serving HTTP so the configured provider is offline.
    const offline = createServer((connection) => connection.destroy());
    offline.listen(0, "127.0.0.1");
    await once(offline, "listening");
    try {
      await startService(reviewKeys[1], String(offline.address().port));
      await page.goto(deepLink);
      await signIn(page, reviewKeys[1]);
      await openChatContext(page);
      await page.getByRole("button", { name: "Resume discussion" }).click();
      const question =
        "Which defensive validation record should be stored with this synthetic receipt?";
      const priorTurns = await discussionTurns.count();
      await page.getByTestId("chat-input").fill(question);
      await expect(
        page.getByText("No local AI model is ready.", { exact: false }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Ask ARGUS", exact: true }),
      ).toBeDisabled();
      await expect(discussionTurns).toHaveCount(priorTurns);

      // The server still records a failed turn if the provider disappears
      // after a client has checked readiness.
      const attempt = await fetch(
        `${base}/review-api/projects/${first}/sessions/${session}/discussion`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${reviewKeys[1]}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ run_id: linkedRun, question, sources: [] }),
        },
      );
      assert.equal(attempt.status, 200);
      assert.match(await attempt.text(), /provider_failed/);
      await page.goto(deepLink);
      await signIn(page, reviewKeys[1]);
      await expect(discussionTurns.last()).toContainText(
        "Your question was saved, but ARGUS couldn't finish answering.",
      );
      await expect(
        discussionTurns.last().getByTestId("agent-message"),
      ).toHaveCount(0);
      await expect(
        discussionTurns.first().getByTestId("agent-message"),
      ).toBeVisible();
      await verifyIntelligenceAfterRestart(page, {
        model,
        offline: true,
        archive: true,
        exported: async (window) => {
          const pending = window.waitForEvent("download");
          await window
            .getByRole("button", { name: "Export project history" })
            .click();
          return JSON.parse(
            await readFile(await (await pending).path(), "utf8"),
          );
        },
      });
      await page.goto(deepLink);
      await signIn(page, reviewKeys[1]);
    } finally {
      offline.close();
    }
    console.log(
      "Real Ollama discussion passed: streaming, usage, stop, restart, isolation, and provider failure.",
    );
  }

  await page.getByTestId("project-sidebar-name").first().click();
  await expect(knowledge.getByLabel("Project goal")).toHaveValue(objective);
  await expect(
    knowledge.getByRole("textbox", { name: "Report draft", exact: true }),
  ).toHaveValue(report);
  await expect(knowledge.getByText(remediation)).toBeVisible();
  await expect(
    references.getByRole("link", { name: "Evidence discussion" }),
  ).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await knowledge
    .getByRole("button", { name: "Export project history" })
    .click();
  const download = await downloadPromise;
  const exported = JSON.parse(await readFile(await download.path(), "utf8"));
  assert.equal(exported.version, 2);
  assert.equal(exported.project.id, first);
  assert.equal(exported.documents.objective.body, objective);
  assert.equal(exported.documents.report.body, report);
  assert.equal(exported.evidence_references[0].run_id, linkedRun);
  assert.match(
    exported.evidence_references[0].receipts[0].sha256,
    /^[a-f0-9]{64}$/,
  );
  assert.deepEqual(
    exported.sessions.map((item) => item.id),
    [session],
  );
  assert.equal(exported.sessions[0].messages[0].message, note);
  if (model)
    assert.ok(
      exported.sessions[0].messages.some(
        (item) =>
          item.kind === "turn" && item.status === "complete" && item.answer,
      ),
    );

  await page.getByTestId("review-settings-link").click();
  await expect(page.getByTestId("app-settings-screen")).toBeVisible();
  if (model) {
    await expect(page.getByLabel("AI model status")).toHaveValue(
      /AI model unavailable/,
    );
    await expect(page.getByRole("region", { name: "AI usage" })).toContainText(
      model,
    );
    await saveScreenshot(page, "project-model-usage");
  } else {
    await expect(page.getByLabel("AI model status")).toHaveValue("AI is off");
  }
  await saveScreenshot(page, "settings");
  await page.getByTestId("color-theme-input").click();
  await page.getByRole("option", { name: "ARGUS-Neutral" }).click();
  await expect(
    page.locator("[data-color-theme=openhands-neutral]"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear last selection" }).click();
  await expect(
    page.getByText("Saved project and conversation selection cleared."),
  ).toBeVisible();
  await page.goto(`${base}/settings/runtime`);
  await expect(
    page.locator("[data-color-theme=openhands-neutral]"),
  ).toBeVisible();
  await signIn(page, reviewKeys[1]);
  await expect(
    page.getByText("This page is unavailable in review mode."),
  ).toBeVisible();
  await checkOperatorHealth(page, {
    mode: "browser",
    ledger: true,
    ollama: model ? "unavailable" : "disabled",
    output: evidence,
  });
  await exerciseOperatorWorkspace(page, { mode: "browser", output: evidence });
  if (!model)
    await exerciseIntelligence(page, { mode: "browser", output: evidence });
  recoveredDirectory ??= await exerciseManagement(page, {
    operatorProjectId,
    mode: "browser",
    output: evidence,
  });
  await stopService();
  await startService(
    reviewKeys[1],
    undefined,
    resolve(state, recoveredDirectory, "argus.sqlite3"),
  );
  await page.goto(base);
  await signIn(page, reviewKeys[1]);
  await verifyManagementRecovery(page, { model });
  await exerciseConversationLifecycle(page);
  assert.deepEqual(unexpected, []);
  if (process.env.ARGUS_DISCUSSION_OUTCOMES_TEST === "1") {
    assert.ok(
      !model,
      "the deterministic discussion fixture starts with AI disabled",
    );
    await exerciseDiscussionOutcomes(page, {
      base,
      conversation: deepLink,
      project: first,
      session,
      key: reviewKeys[1],
      signIn,
      capture: saveScreenshot,
      restart: async (providerPort) => {
        await stopService();
        await startService(reviewKeys[1], providerPort);
      },
    });
  }
  console.log(
    "ARGUS browser smoke passed with Chromium, one SQLite owner, and separate review and Engine listeners.",
  );
} finally {
  await browser?.close();
  await stopService();
  await rm(state, { recursive: true, force: true });
}
