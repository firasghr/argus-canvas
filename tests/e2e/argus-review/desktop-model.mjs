// Explicit opt-in. Only synthetic text is submitted to an installed loopback model.
import { once } from "node:events";
import { createServer } from "node:net";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { _electron as electron, expect } from "@playwright/test";
import { developmentShell } from "../../../scripts/dev-argus.mjs";
import { openChatContext } from "./chat-controls.mjs";

const model = process.env.ARGUS_DESKTOP_LIVE_MODEL;
assert.ok(model, "Set ARGUS_DESKTOP_LIVE_MODEL to an installed local tag.");
const port = Number(process.env.ARGUS_OLLAMA_PORT ?? 11434);
const shots = process.env.ARGUS_SCREENSHOTS_DIR;
if (shots) await mkdir(shots, { recursive: true });
const shell = developmentShell(
  resolve(process.env.ARGUS_ENGINE_DIR ?? "../engine"),
);
const data = await mkdtemp(join(tmpdir(), "argus-local-model-"));
let app;
async function launch() {
  app = await electron.launch({
    executablePath: shell.executablePath,
    args: shell.args,
    chromiumSandbox: true,
    env: { ...process.env, ARGUS_DESKTOP_DATA_DIR: data },
  });
  await expect
    .poll(
      () => app.windows().some((w) => w.url().startsWith("http://127.0.0.1:")),
      { timeout: 20000 },
    )
    .toBe(true);
  const page = app
    .windows()
    .find((w) => w.url().startsWith("http://127.0.0.1:"));
  await expect(page.getByTestId("root-layout")).toBeVisible({ timeout: 15000 });
  return page;
}
async function capture(page, name) {
  if (shots)
    await page.screenshot({
      path: join(shots, name + ".png"),
      animations: "disabled",
    });
}
try {
  await writeFile(
    join(data, "desktop.json"),
    JSON.stringify({ ollamaPort: port }),
    { mode: 0o600 },
  );
  let page = await launch();
  await page.getByTestId("review-settings-link").click();
  await expect(
    page.getByText("127.0.0.1:" + port, { exact: true }),
  ).toBeVisible();
  await page.getByRole("combobox", { name: "Local AI model" }).click();
  await page.getByRole("option", { name: model, exact: true }).click();
  await page.getByRole("button", { name: "Save AI model" }).click();
  await expect(page.getByLabel("AI model status", { exact: true })).toHaveValue(
    model + " · Ready",
  );
  await capture(page, "local-model");
  await page.getByTestId("sidebar-projects-link").click();
  await page.getByTestId("new-project-button").click();
  await page.getByTestId("new-project-name").fill("Training records");
  await page.getByTestId("new-project-create").click();
  await page
    .getByRole("navigation", { name: "Project sections" })
    .getByRole("link", { name: "Chat", exact: true })
    .click();
  await page
    .getByTestId("review-chat-welcome")
    .getByRole("button", { name: "New chat" })
    .click();
  const modal = page.getByRole("dialog", { name: "New chat" });
  await modal
    .getByRole("textbox", { name: "Conversation title" })
    .fill("Document check");
  await modal.getByRole("button", { name: "New chat" }).click();
  await openChatContext(page);
  await page.getByLabel("Choose a local text file").setInputFiles({
    name: "handoff.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Synthetic training record. The handoff ticket is ALPHA-731. The reviewer is Mina.",
    ),
  });
  const editor = page.getByTestId("chat-input");
  const send = page.getByRole("button", { name: "Ask ARGUS", exact: true });
  const turns = page.getByTestId("review-discussion-turn");
  await editor.fill(
    "Read handoff.txt and extract the ticket ID. Reply with the ticket code only.",
  );
  await send.click();
  await expect(turns.first()).toHaveAttribute(
    "data-discussion-status",
    "complete",
    { timeout: 65000 },
  );
  await expect(turns.first().getByTestId("agent-message")).toContainText(
    "ALPHA-731",
  );
  const details = turns.first().getByTestId("review-response-details");
  await details.locator("summary").click();
  await expect(details).toContainText(/\d+ input tokens · \d+ output tokens/);
  console.log(await details.innerText());
  await capture(page, "local-answer");
  await editor.fill(
    "Write a long checklist for reviewing the formatting of this training document.",
  );
  await send.click();
  await expect(turns.last()).toHaveAttribute(
    "data-discussion-status",
    "pending",
  );
  await expect(turns.last().getByTestId("agent-message")).toBeVisible({
    timeout: 30000,
  });
  await page.getByTestId("stop-button").click();
  await expect(turns.last()).toHaveAttribute(
    "data-discussion-status",
    "cancelled",
  );
  await app.close();
  page = await launch();
  const restored = page.getByTestId("review-discussion-turn");
  await expect(restored).toHaveCount(2);
  await expect(restored.first()).toContainText("ALPHA-731");
  await expect(restored.last()).toHaveAttribute(
    "data-discussion-status",
    "cancelled",
  );
  await capture(page, "local-recovery");
  const status = await page.evaluate(async () =>
    (await fetch("/review-api/model")).json(),
  );
  assert.equal(status.model, model);
  assert.equal(status.usage[0].turns, 2);
  assert.equal(status.usage[0].incomplete_counts, 1);
  console.log("Recovered local model usage", status.usage);
  await app.close();
  // Keep the real model running. Simulate a lost endpoint on a private socket.
  const offline = createServer((socket) => socket.destroy());
  offline.listen(0, "127.0.0.1");
  await once(offline, "listening");
  try {
    await writeFile(
      join(data, "desktop.json"),
      JSON.stringify({ ollamaPort: offline.address().port }),
      { mode: 0o600 },
    );
    page = await launch();
    await expect(page.getByTestId("review-discussion-turn")).toHaveCount(2);
    await page.getByRole("button", { name: "Switch to notes" }).click();
    await page.getByTestId("chat-input").fill("Synthetic note while offline.");
    await page.getByTestId("chat-input").press("Enter");
    await expect(
      page.getByText("Synthetic note while offline.", { exact: true }),
    ).toBeVisible();
    await page.getByTestId("review-settings-link").click();
    await expect(
      page.getByText("Offline", { exact: true }).first(),
    ).toBeVisible();
    await expect(
      page.getByText(/Start Ollama on the configured port/),
    ).toBeVisible();
    await capture(page, "offline");
    console.log("Offline recovery and note passed.");
  } finally {
    offline.close();
  }
} finally {
  await app?.close().catch(() => {});
  shell.cleanup();
  await rm(data, { recursive: true, force: true });
}
