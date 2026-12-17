import { createServer as createProvider } from "node:http";
import { openChatContext } from "./chat-controls.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout } from "node:timers/promises";
import { _electron as electron, expect } from "@playwright/test";
import { exerciseConversationLifecycle } from "./conversation-lifecycle.mjs";
import { fileURLToPath } from "node:url";
import {
  checkOperatorHealth,
  exerciseOperatorWorkspace,
  openArchivedFixture,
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

let dev;
const bundle = resolve(
  process.env.ARGUS_DESKTOP_APP ?? "dist-argus-desktop/mac-arm64/ARGUS.app",
);
const state = await realpath(
  await mkdtemp(join(tmpdir(), "argus-desktop-smoke-")),
);
const shots = process.env.ARGUS_SCREENSHOTS_DIR;
if (shots) await mkdir(shots, { recursive: true });
const project = "Desktop synthetic review";
const note = "Operator confirmed the synthetic desktop persistence check.";
const objective = "Record the outcome of the local fixture review.";
let app;
let keepFixture = false;

async function findWindow(predicate) {
  for (let index = 0; index < 140; index += 1) {
    const window = app
      .windows()
      .find((page) => !page.isClosed() && predicate(page.url()));
    if (window) return window;
    await setTimeout(100);
  }
  throw new Error(
    `Expected window did not open (${app
      .windows()
      .map((window) => window.url())
      .join(", ")})`,
  );
}

async function canvasWindow() {
  const window = await findWindow((url) => url.startsWith("http://127.0.0.1:"));
  await expect(window.getByTestId("root-layout")).toBeVisible({
    timeout: 15_000,
  });
  return window;
}

async function start(data = state) {
  app = await electron.launch({
    executablePath: dev?.executablePath ?? join(bundle, "Contents/MacOS/ARGUS"),
    args: dev?.args ?? [],
    chromiumSandbox: true,
    cwd: data,
    env: { ...process.env, ARGUS_DESKTOP_DATA_DIR: data },
  });
  assert.equal(await app.evaluate(({ app: running }) => running.name), "ARGUS");
}

async function launch(data = state) {
  await start(data);
  return canvasWindow();
}

function reviewPid() {
  const parent = app.process().pid;
  const matches = execFileSync("/bin/ps", ["-axo", "pid=,ppid=,command="], {
    encoding: "utf8",
  })
    .split("\n")
    .map((line) => line.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/))
    .filter(
      (line) =>
        line &&
        Number(line[2]) === parent &&
        line[3].includes("-m argus.review_server --managed"),
    );
  assert.equal(matches.length, 1);
  return Number(matches[0][1]);
}

async function processGone(pid) {
  for (let index = 0; index < 100; index += 1) {
    try {
      process.kill(pid, 0);
    } catch (error) {
      if (error.code === "ESRCH") return;
      throw error;
    }
    await setTimeout(100);
  }
  throw new Error(`Owned review child ${pid} remained running`);
}

async function verifyPrivateConnection(page) {
  assert.equal(
    await app.evaluate(
      ({ Menu }) =>
        Menu.getApplicationMenu().getMenuItemById("review-status").label,
    ),
    "Local Engine connected · Review only",
  );
  const origin = new URL(page.url()).origin;
  const plain = await fetch(`${origin}/review-api/projects`);
  assert.equal(plain.status, 401);
  assert.equal((await fetch(`${origin}/jobs`)).status, 404);
  const renderer = await page.evaluate(async () => ({
    mode: window.desktopShell.managedReview,
    node: typeof window.require,
    process: typeof window.process,
    inherited: [typeof window.marsBridge, typeof window.desktopBoot],
    stores: [
      JSON.stringify(localStorage),
      JSON.stringify(sessionStorage),
      document.cookie,
    ],
    read: (await fetch("/review-api/projects", { credentials: "omit" })).status,
    popupDenied: window.open("http://127.0.0.1:1/") === null,
  }));
  assert.deepEqual(renderer, {
    mode: true,
    node: "undefined",
    process: "undefined",
    inherited: ["undefined", "undefined"],
    stores: renderer.stores,
    read: 200,
    popupDenied: true,
  });
  assert.doesNotMatch(renderer.stores.join(" "), /[a-f0-9]{64}/i);
  await expect(page.getByLabel("Review credential")).toHaveCount(0);
  await expect(page.getByTestId("titlebar-drag-region")).toHaveCount(
    process.platform === "darwin" ? 1 : 0,
  );
  assert.equal((await stat(state)).mode & 0o777, 0o700);
  assert.equal((await stat(join(state, "argus.sqlite3"))).mode & 0o777, 0o600);
}

async function exerciseDesktopTasks(config) {
  let requests = 0;
  const model = "acceptance-fixture:local";
  const provider = createProvider((request, response) => {
    if (request.url === "/api/tags") {
      response.setHeader("Content-Type", "application/json");
      response.end(
        JSON.stringify({ models: [{ name: model, size: 1000000 }] }),
      );
      return;
    }
    assert.equal(request.url, "/api/chat");
    request.resume();
    request.once("end", () => {
      requests++;
      response.writeHead(200, { "Content-Type": "application/x-ndjson" });
      response.write(
        JSON.stringify({
          done: false,
          message: { content: "Synthetic answer." },
        }) + "\n",
      );
      // Leave the second request streaming until the operator stops it.
      if (requests === 1)
        response.end(
          JSON.stringify({ done: true, prompt_eval_count: 4, eval_count: 2 }) +
            "\n",
        );
    });
  });
  provider.listen(0, "127.0.0.1");
  await once(provider, "listening");
  try {
    await writeFile(
      config,
      JSON.stringify({ model, ollamaPort: provider.address().port }),
      { mode: 0o600 },
    );
    const restart = async () => {
      const previous = reviewPid();
      await app.evaluate(({ Menu }) =>
        Menu.getApplicationMenu().getMenuItemById("restart-review").click(),
      );
      await processGone(previous);
      return canvasWindow();
    };
    let page = await restart();
    await expect(page.getByTestId("user-message")).toHaveText(note);
    await openChatContext(page);
    await page.getByLabel("Choose a local text file").setInputFiles({
      name: "synthetic.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Synthetic local fixture."),
    });
    const editor = page.getByTestId("chat-input");
    const send = page.getByRole("button", { name: "Ask ARGUS", exact: true });
    const turns = page.getByTestId("review-discussion-turn");
    await editor.fill("Summarize the synthetic local fixture.");
    await send.click();
    await expect(turns.first()).toHaveAttribute(
      "data-discussion-status",
      "complete",
    );
    await expect(turns.first()).toContainText("Synthetic answer.");
    await editor.fill("Repeat the summary for a stop check.");
    await send.click();
    await expect(turns.last()).toHaveAttribute(
      "data-discussion-status",
      "pending",
    );
    await expect.poll(() => requests).toBe(2);
    await page.getByTestId("stop-button").click();
    await expect(turns.last()).toHaveAttribute(
      "data-discussion-status",
      "cancelled",
    );
    await rm(config);
    page = await restart();
    const history = page.getByTestId("review-discussion-turn");
    await expect(history.first()).toHaveAttribute(
      "data-discussion-status",
      "complete",
    );
    await expect(history.last()).toHaveAttribute(
      "data-discussion-status",
      "cancelled",
    );
    assert.equal(requests, 2);
    await capture(page, "tasks");
  } finally {
    provider.close();
    provider.closeAllConnections();
  }
}

async function capture(page, name) {
  if (shots)
    await page.screenshot({
      path: join(shots, `desktop-${name}.png`),
      animations: "disabled",
    });
}

try {
  const engine = resolve(
    process.env.ARGUS_ENGINE_DIR ??
      fileURLToPath(new URL("../../../../engine/", import.meta.url)),
  );
  if (process.env.ARGUS_DESKTOP_DEV === "1") {
    const { developmentShell } = await import("../../../scripts/dev-argus.mjs");
    dev = developmentShell(engine);
  }
  const operatorProjectId = seedOperatorWorkspace(
    engine,
    join(state, "argus.sqlite3"),
  );
  seedIntelligence(engine, join(state, "argus.sqlite3"));
  seedManagement(engine, join(state, "argus.sqlite3"));
  const configFile = join(state, "desktop.json");
  if (dev) {
    await writeFile(
      configFile,
      JSON.stringify({
        cairnLedger: join(state, "missing.sqlite3"),
        cairnWorkspaceRoots: [state],
      }),
      { mode: 0o600 },
    );
    await start();
    const failure = await findWindow((url) => url.endsWith("/loading.html"));
    await expect(
      failure.getByText(/Cannot open the read-only Cairn ledger/),
    ).toBeVisible();
    await capture(failure, "startup-error");
    const exited = once(app.process(), "exit");
    await failure.getByRole("link", { name: "Quit", exact: true }).click();
    assert.equal((await exited)[0], 0);
    app = undefined;
    await rm(configFile);
  }
  let page = await launch();
  await verifyPrivateConnection(page);
  await page.getByTestId("sidebar-projects-link").click();
  const filter = page.getByRole("searchbox", { name: "Filter projects" });
  await filter.fill("no matching synthetic data");
  await expect(page.getByText(/No matching projects/)).toBeVisible();
  await filter.fill("operator fixture");
  await expect(page.getByTestId("project-row")).toHaveCount(1);
  await capture(page, "project-filter");
  await page.getByRole("button", { name: "Clear filter" }).click();
  await page.getByTestId("new-project-button").click();
  await page.getByTestId("new-project-name").fill(project);
  await page.getByTestId("new-project-create").click();
  await expect(page.getByTestId("project-name")).toHaveText(project);
  await page.getByLabel("Project goal").fill(objective);
  await page.getByRole("button", { name: "Save project goal" }).click();
  await expect(page.getByText("Saved to project knowledge.")).toBeVisible();
  await page
    .getByRole("navigation", { name: "Project sections" })
    .getByRole("link", { name: "Chat", exact: true })
    .click();
  const projectWelcome = page.getByTestId("review-chat-welcome");
  await expect(projectWelcome).toContainText(project);
  await projectWelcome.getByRole("button", { name: "New chat" }).click();
  const modal = page.getByRole("dialog", { name: "New chat" });
  await modal
    .getByRole("textbox", { name: "Conversation title" })
    .fill("Desktop persistence");
  await modal.getByRole("button", { name: "New chat" }).click();
  await expect(projectWelcome).toBeVisible();
  if (shots) {
    await expect(
      page.getByText("Project created.", { exact: true }),
    ).toBeHidden({
      timeout: 10_000,
    });
    await capture(page, "chat-welcome");
  }
  await projectWelcome.getByRole("button", { name: "Verify a fix" }).click();
  await expect(page.getByTestId("chat-input")).toContainText(
    "What records should I collect",
  );
  await expect(
    page.getByRole("button", { name: "Ask ARGUS", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("link", { name: "Open AI model settings" }),
  ).toBeVisible();
  await openChatContext(page);
  await page.getByLabel("Choose a local text file").setInputFiles({
    name: "review-handoff.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Synthetic review handoff. Confirm when the change was checked.",
    ),
  });
  await expect(
    page.getByRole("list", { name: "Selected context" }),
  ).toContainText("review-handoff.txt");
  await page.getByRole("button", { name: "Remove review-handoff.txt" }).click();
  await expect(
    page.getByRole("list", { name: "Selected context" }),
  ).toHaveCount(0);
  const draftBox = page.getByTestId("chat-input");
  await draftBox.fill(note);
  await page.getByRole("button", { name: "Switch to notes" }).click();
  await expect(draftBox).toHaveText(note);
  const invalidNote = "n".repeat(8001);
  await draftBox.fill(invalidNote);
  await draftBox.press("Enter");
  await expect(
    page.getByText("Use up to 8,000 characters and 16,000 bytes per note."),
  ).toBeVisible();
  await expect(draftBox).toHaveText(invalidNote);
  await draftBox.fill(note);
  await page.getByTestId("chat-input").press("Enter");
  await expect(page.getByTestId("user-message")).toHaveText(note);
  await expect(draftBox).toHaveText("");
  const conversation = new URL(page.url()).pathname;
  await capture(page, "review");

  let owned = reviewPid();
  await app.close();
  await processGone(owned);
  page = await launch();
  await expect(page).toHaveURL(new RegExp(`${conversation}$`));
  await expect(page.getByTestId("user-message")).toHaveText(note);
  owned = reviewPid();
  process.kill(owned, "SIGTERM");
  const splash = await findWindow((url) => url.endsWith("/loading.html"));
  await expect(
    splash.getByText("Local review disconnected. Try starting it again."),
  ).toBeVisible();
  await capture(splash, "recovery");
  await splash.getByRole("link", { name: "Retry local review" }).click();
  await processGone(owned);
  page = await canvasWindow();
  await expect(page.getByTestId("user-message")).toHaveText(note);
  await page.getByTestId("project-sidebar-name").click();
  await expect(page.getByRole("textbox", { name: "Project goal" })).toHaveValue(
    objective,
  );
  const exportFile = join(state, "synthetic-export.json");
  await app.evaluate(({ BrowserWindow }, target) => {
    const window = BrowserWindow.getAllWindows().find((item) =>
      item.webContents.getURL().startsWith("http://"),
    );
    window.webContents.session.once("will-download", (_event, item) =>
      item.setSavePath(target),
    );
  }, exportFile);
  await page.getByRole("button", { name: "Export project history" }).click();
  await expect
    .poll(async () => readFile(exportFile, "utf8").catch(() => ""))
    .toContain(note);
  assert.equal(
    JSON.parse(await readFile(exportFile, "utf8")).documents.objective.body,
    objective,
  );
  await page.getByTestId("review-settings-link").click();
  await expect(page.getByLabel("AI model status")).toHaveValue("AI is off");
  await capture(page, "model-disabled");
  if (dev) {
    await exerciseDesktopTasks(configFile);
  }
  owned = reviewPid();
  app.process().kill("SIGKILL");
  await processGone(owned);
  app = undefined;
  const modelPort = Number(process.env.ARGUS_DESKTOP_TEST_MODEL_PORT);
  const configuration = {
    cairnLedger: join(state, "ledger/graph.sqlite3"),
    cairnWorkspaceRoots: [join(state, "fixture")],
    ...(modelPort ? { model: "gemma3:1b", ollamaPort: modelPort } : {}),
  };

  await writeFile(configFile, JSON.stringify(configuration), { mode: 0o600 });
  page = await launch();
  await expect(page.getByTestId("user-message").first()).toHaveText(note);
  await page.getByTestId("project-sidebar-name").click();
  await expect(page.getByRole("textbox", { name: "Project goal" })).toHaveValue(
    objective,
  );
  if (modelPort) {
    await page.getByTestId("review-settings-link").click();
    await expect(page.getByLabel("AI model status")).toHaveValue(
      "gemma3:1b · Ready",
    );
    await capture(page, "model-available");
  }
  await checkOperatorHealth(page, {
    mode: "desktop",
    ledger: true,
    ollama: modelPort ? "available" : "disabled",
    output: shots,
  });
  await exerciseIntelligence(page, {
    mode: "desktop",
    output: shots,
    model: modelPort,
  });
  const recoveredDirectory = await exerciseManagement(page, {
    operatorProjectId,
    mode: "desktop",
    output: shots,
    model: modelPort ? "gemma3:1b" : undefined,
    exported: async (window) => {
      const target = join(state, "controlled-report.html");
      await app.evaluate(({ BrowserWindow }, file) => {
        const review = BrowserWindow.getAllWindows().find((item) =>
          item.webContents.getURL().startsWith("http://"),
        );
        review.webContents.session.once("will-download", (_event, item) =>
          item.setSavePath(file),
        );
      }, target);
      await window.getByRole("button", { name: "Export HTML report" }).click();
      await expect
        .poll(() => readFile(target, "utf8").catch(() => ""))
        .toContain("Recorded integrity: checked");
      return readFile(target, "utf8");
    },
  });
  await exerciseOperatorWorkspace(page, { mode: "desktop", output: shots });
  if (shots) {
    const emulatedViewport = page.viewportSize();
    const original = await app.evaluate(({ BrowserWindow }) => {
      const window =
        BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0];
      return window.getSize();
    });
    const size = await app.evaluate(({ BrowserWindow }) => {
      const window =
        BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0];
      window.setSize(850, 730);
      return window.getContentSize();
    });
    assert.ok(size[0] < 900, "the native window should resize below 900px");
    // A screenshot run can use CDP viewport emulation for the phone layout.
    // Match that override to the real window size before inspecting its layout.
    if (emulatedViewport) {
      await page.setViewportSize({ width: size[0], height: size[1] });
    }
    await expect
      .poll(() => page.evaluate(() => window.innerWidth))
      .toBeLessThan(900);
    await expect(page.getByTestId("root-layout")).toBeVisible();
    await capture(page, "ui-resized");
    await app.evaluate(({ BrowserWindow }, [width, height]) => {
      const window =
        BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0];
      window.setSize(width, height);
    }, original);
    if (emulatedViewport) await page.setViewportSize(emulatedViewport);
  }
  owned = reviewPid();
  await app.close();
  await processGone(owned);
  const offline = createServer((connection) => connection.destroy());
  offline.listen(0, "127.0.0.1");
  await once(offline, "listening");
  try {
    if (modelPort) {
      await writeFile(
        configFile,
        JSON.stringify({
          ...configuration,
          ollamaPort: offline.address().port,
        }),
      );
    }
    page = await launch();
    await verifyIntelligenceAfterRestart(page, {
      model: modelPort,
      offline: true,
      archive: true,
    });
  } finally {
    offline.close();
  }
  await openArchivedFixture(page);
  await page
    .locator("summary")
    .filter({ hasText: /^Operator workspace$/ })
    .click();
  await expect(page.getByRole("region", { name: "Assets" })).toContainText(
    "Synthetic change ticket 03",
  );
  await page.getByTestId("project-edit").click();
  await page.getByRole("button", { name: "Restore project" }).click();
  await page.getByRole("button", { name: "Restore project" }).click();
  await page.getByTestId("sidebar-projects-link").click();
  await page.getByRole("link", { name: "Synthetic workspace archive" }).click();
  await page
    .getByTestId("project-page")
    .getByRole("link", { name: "Recorded operator note", exact: true })
    .click();
  await expect(page.getByTestId("chat-input")).toBeVisible();
  owned = reviewPid();
  await app.close();
  await processGone(owned);
  app = undefined;
  const recovered = join(state, recoveredDirectory);
  await writeFile(
    join(recovered, "desktop.json"),
    JSON.stringify(configuration),
    { mode: 0o600 },
  );
  page = await launch(recovered);
  await verifyManagementRecovery(page, { model: modelPort });
  await exerciseConversationLifecycle(page);
  owned = reviewPid();
  await app.close();
  await processGone(owned);
  app = undefined;
  console.log(
    "ARGUS desktop passed review auth, budgets, reports, private recovery, model-disabled operation, retry, and process cleanup.",
  );
  if (process.env.ARGUS_KEEP_SYNTHETIC_DESKTOP_STATE === "1") {
    await writeFile(configFile, JSON.stringify(configuration), { mode: 0o600 });
    keepFixture = true;
    console.log(`Synthetic desktop review data: ${state}`);
  }
} finally {
  await app?.close().catch(() => {});
  dev?.cleanup();
  if (!keepFixture) await rm(state, { recursive: true, force: true });
}
