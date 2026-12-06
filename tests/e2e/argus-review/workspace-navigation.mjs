import assert from "node:assert/strict";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout } from "node:timers/promises";
import { _electron, expect } from "@playwright/test";
import { seedIntelligence } from "./intelligence.mjs";
import { seedManagement } from "./management.mjs";

process.env.ARGUS_RICH_VISUAL_FIXTURE ??= "1";
const name = "Synthetic management review";
const note =
  "Synthetic review note. Retain the dated access review receipt and verify that the follow-up is documented.";
const width = 1600;
const height = 1000;
const output = resolve(
  process.env.ARGUS_SCREENSHOTS_DIR ?? "/tmp/argus-workspace-navigation",
);
const engine = resolve(process.env.ARGUS_ENGINE_DIR ?? "../engine");
const appPath = resolve(
  process.env.ARGUS_DESKTOP_APP ?? "dist-argus-desktop/mac-arm64/ARGUS.app",
);
const data = await realpath(
  await mkdtemp(join(tmpdir(), "argus-unified-workspace-")),
);
const database = join(data, "argus.sqlite3");
const sections = [
  "Overview",
  "Chat",
  "Activity",
  "Findings",
  "Assets",
  "Knowledge",
  "Evidence",
  "Reports",
];
let app;
try {
  await mkdir(output, { recursive: true });
  seedManagement(engine, database);
  seedIntelligence(engine, database, name);
  await writeFile(
    join(data, "desktop.json"),
    JSON.stringify({
      cairnLedger: join(data, "ledger", "graph.sqlite3"),
      cairnWorkspaceRoots: [join(data, "fixture")],
    }),
    { mode: 0o600 },
  );
  app = await _electron.launch({
    executablePath: join(appPath, "Contents", "MacOS", "ARGUS"),
    cwd: data,
    env: { ...process.env, ARGUS_DESKTOP_DATA_DIR: data },
  });
  const appPage = () =>
    app
      .windows()
      .find((candidate) => candidate.url().startsWith("http://127.0.0.1:"));
  await expect.poll(() => Boolean(appPage()), { timeout: 20_000 }).toBe(true);
  const page = appPage();
  await page.setViewportSize({ width, height });
  await expect
    .poll(() => page.evaluate(() => [innerWidth, innerHeight]))
    .toEqual([width, height]);
  const sidebar = page.getByRole("complementary", {
    name: "Sidebar navigation",
  });
  const rail = sidebar.getByRole("navigation", {
    name: "Project sections",
  });
  const frame = page.getByTestId("review-workspace");
  const toolbar = page.getByTestId("review-workspace-toolbar");
  const selectProject = sidebar.getByRole("combobox", {
    name: "Choose a project",
  });
  const capture = (file) =>
    page.screenshot({
      path: join(output, `${file}.png`),
      animations: "disabled",
    });
  const sweep = async (appearance, suffix, recording = false) => {
    await page.evaluate(
      (theme) => localStorage.setItem("openhands-color-theme", theme),
      appearance,
    );
    await page.reload();
    await expect(
      page.locator(`[data-color-theme=${appearance}]`).first(),
    ).toBeVisible();
    await page.getByTestId("sidebar-projects-link").click();
    await page
      .getByTestId("projects-page")
      .getByRole("link", { name, exact: true })
      .click();
    await expect(rail.getByRole("link")).toHaveCount(8);
    await expect(selectProject).toBeVisible();
    const railBox = await sidebar.boundingBox();
    const toolbarBox = await toolbar.boundingBox();
    assert.ok(railBox.width >= 232 && railBox.width <= 248);
    assert.equal(toolbarBox.height, 53);
    if (recording)
      await page.screencast.start({
        path: join(output, "navigation.webm"),
        size: { width: 1280, height: 800 },
      });
    for (const section of sections) {
      const nav = rail.getByRole("link", { name: section, exact: true });
      if (section !== "Overview") await nav.click();
      await expect(nav).toHaveAttribute("aria-current", "page");
      if (section !== "Overview")
        await expect(
          frame.getByRole("heading", { name: section, exact: true }).first(),
        ).toBeVisible();
      if (section === "Chat") {
        await capture(`${suffix}-session-list`);
        await frame
          .getByRole("link", {
            name: "Budgeted review discussion",
            exact: true,
          })
          .click();
        await expect(page.getByTestId("chat-input")).toBeVisible();
        if (recording) {
          await page.getByTestId("chat-input").fill(note);
          await page.getByTestId("chat-input").press("Enter");
        }
        await expect(page.getByTestId("user-message")).toHaveText(note);
      } else if (section === "Knowledge") {
        await frame
          .getByRole("combobox", { name: "Choose a linked run" })
          .selectOption({ label: "synthetic-graph-history" });
        await expect(
          frame.getByRole("region", {
            name: "Recorded knowledge graph",
          }),
        ).toBeVisible();
      } else if (
        ["Activity", "Findings", "Assets", "Evidence", "Reports"].includes(
          section,
        )
      ) {
        await expect(frame.getByRole("table").first()).toBeVisible();
      } else {
        await expect(
          frame.getByRole("region", { name: "Overview", exact: true }),
        ).toContainText("Evidence coverage");
      }
      await expect(nav).toHaveAttribute("aria-current", "page");
      await expect(selectProject).toBeVisible();
      await expect(
        sidebar.getByRole("link", { name: "ARGUS", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("navigation", { name: "Project sections" }),
      ).toHaveCount(1);
      assert.deepEqual(await sidebar.boundingBox(), railBox, section);
      assert.deepEqual(await toolbar.boundingBox(), toolbarBox, section);
      await capture(`${suffix}-${section.toLowerCase()}`);
      if (recording) await setTimeout(950);
    }
    await frame
      .getByRole("link", { name: "synthetic-management-run", exact: true })
      .click();
    await expect(
      frame.getByRole("region", { name: "Recorded review report" }),
    ).toContainText("Recorded integrity checks passed");
    assert.deepEqual(await sidebar.boundingBox(), railBox);
    assert.deepEqual(await toolbar.boundingBox(), toolbarBox);
    await capture(`${suffix}-report-detail`);
    if (recording) {
      await setTimeout(1100);
      await page.screencast.stop();
    }
    await sidebar.getByRole("link", { name: "Settings", exact: true }).click();
    await expect(
      page.getByRole("navigation", { name: "Review settings sections" }),
    ).toBeVisible();
    assert.deepEqual(await sidebar.boundingBox(), railBox);
    await capture(`${suffix}-settings`);
  };
  await sweep("light-plus", "light", true);
  await sweep("openhands-neutral", "dark");
  await page.screencast.start({
    path: join(output, "usability.webm"),
    size: { width: 1280, height: 800 },
  });
  const activeProject = () =>
    sidebar.getByRole("combobox", { name: "Choose a project" });
  const openSection = (section) =>
    rail.getByRole("link", { name: section, exact: true }).click();
  await page.getByRole("button", { name: "Go back", exact: true }).click();
  await openSection("Findings");
  const search = page.getByRole("searchbox", { name: "Search findings" });
  await search.fill("Access");
  await search.press("Enter");
  await expect(page).toHaveURL(/search=Access/);
  const finding = frame
    .getByRole("table")
    .getByRole("button", { name: /Access/i })
    .first();
  await finding.click();
  const details = frame.getByRole("region", { name: "Finding details" });
  await expect(details).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(details).toHaveCount(0);
  await expect(finding).toBeFocused();
  await finding.click();
  await details
    .getByRole("link", { name: /associated evidence/i })
    .first()
    .click();
  await expect(
    frame.getByRole("heading", { name: "Evidence", exact: true }),
  ).toBeVisible();
  await frame
    .getByRole("button", { name: "Back to previous page", exact: true })
    .click();
  await expect(search).toHaveValue("Access");
  await expect(details).toBeVisible();
  await details
    .getByRole("link", { name: /report/i })
    .first()
    .click();
  await expect(
    frame.getByRole("region", { name: "Recorded review report" }),
  ).toBeVisible();
  await page.keyboard.press("Meta+[");
  await expect(search).toHaveValue("Access");
  await expect(details).toBeVisible();
  await page.keyboard.press("Meta+]");
  await expect(
    frame.getByRole("region", { name: "Recorded review report" }),
  ).toBeVisible();
  await openSection("Assets");
  const seeded = frame.getByRole("button", {
    name: "Access review sign-off",
    exact: true,
  });
  await seeded.click();
  let modal = page.getByRole("dialog", { name: "Edit asset" });
  await modal
    .getByRole("textbox", { name: "Asset name" })
    .fill("Temporary name");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("dialog", { name: "Discard your unsaved changes?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(modal.getByRole("textbox", { name: "Asset name" })).toHaveValue(
    "Temporary name",
  );
  await modal
    .getByRole("textbox", { name: "Asset name" })
    .fill("Synthetic access sign-off");
  await modal.getByRole("button", { name: "Save asset" }).click();
  await expect(
    frame.getByRole("button", { name: "Synthetic access sign-off" }),
  ).toBeVisible();
  await frame
    .getByRole("button", { name: "Synthetic access sign-off" })
    .click();
  await modal.getByRole("checkbox", { name: "Retire from active use" }).check();
  await modal.getByRole("button", { name: "Save asset" }).click();
  await page
    .getByRole("dialog", { name: "Retire asset?" })
    .getByRole("button", { name: "Retire asset", exact: true })
    .click();
  await expect(
    frame.getByRole("row").filter({ hasText: "Synthetic access sign-off" }),
  ).toContainText("Retired");

  await sidebar.getByTestId("sidebar-projects-link").click();
  await page.getByTestId("new-project-button").click();
  await page.getByTestId("new-project-name").fill("Synthetic UX walkthrough");
  await page.getByTestId("new-project-create").click();
  await expect(frame.getByTestId("project-name")).toHaveText(
    "Synthetic UX walkthrough",
  );
  await activeProject().selectOption({ label: name });
  await expect(frame.getByTestId("project-name")).toHaveText(name);
  await activeProject().selectOption({ label: "Synthetic UX walkthrough" });
  await sidebar.getByTestId("sidebar-new-chat").click();
  modal = page.getByRole("dialog", { name: "New chat" });
  await modal
    .getByRole("textbox", { name: "Conversation title" })
    .fill("Synthetic usability conversation");
  await modal.getByRole("button", { name: "New chat" }).click();
  const composer = page.getByTestId("chat-input");
  await composer.fill("Synthetic UX history note.");
  await composer.press("Enter");
  await expect(page.getByText("Note saved.", { exact: true })).toBeVisible();
  await frame
    .getByRole("button", { name: "Conversation actions", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Find in conversation", exact: true })
    .click();
  await frame
    .getByRole("searchbox", { name: "Find in conversation" })
    .fill("history");
  await expect(frame.getByText("1 match", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    frame.getByRole("button", { name: "Conversation actions", exact: true }),
  ).toBeFocused();
  await frame.getByRole("radio", { name: "Ask ARGUS", exact: true }).click();
  await expect(
    frame.getByText("No local AI model is ready.", { exact: false }),
  ).toBeVisible();
  await frame
    .getByRole("link", { name: "Open AI model settings", exact: true })
    .click();
  await expect(page).toHaveURL(/settings#review-models/);
  await page.getByRole("button", { name: "Go back", exact: true }).click();
  await expect(composer).toBeVisible();
  await sidebar.getByTestId("sidebar-projects-link").click();
  const projectMenu = page.getByRole("button", {
    name: "Actions for Synthetic UX walkthrough",
    exact: true,
  });
  await projectMenu.click();
  await page
    .getByRole("button", { name: "Archive project", exact: true })
    .click();
  await page.getByTestId("confirm-button").click();
  await page
    .getByRole("button", { name: "Archived projects", exact: true })
    .click();
  await projectMenu.click();
  await page
    .getByRole("button", { name: "Restore project", exact: true })
    .click();
  await page.getByTestId("confirm-button").click();
  await page
    .getByRole("button", { name: "Active projects", exact: true })
    .click();
  await page
    .getByRole("link", { name: "Synthetic UX walkthrough", exact: true })
    .click();
  await openSection("Chat");
  await frame
    .getByRole("link", {
      name: "Synthetic usability conversation",
      exact: true,
    })
    .click();
  await expect(page.getByTestId("user-message")).toHaveText(
    "Synthetic UX history note.",
  );
  await capture("usability-reopened-chat");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    frame.getByRole("navigation", { name: "Project sections" }),
  ).toBeVisible();
  await expect(composer).toBeVisible();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await capture("usability-mobile-chat");
  await page.setViewportSize({ width, height });
  await page.screencast.stop();
  console.log(
    "Verified findings return, keyboard history, asset edit and retirement, project switching, chat history, unavailable AI guidance, archive and restore, and narrow chat layout.",
  );
  console.log(
    "All eight sections, native conversation, linked report and Settings verified in light and dark.",
  );
} finally {
  await app?.close().catch(() => {});
  await rm(data, { recursive: true, force: true });
}
