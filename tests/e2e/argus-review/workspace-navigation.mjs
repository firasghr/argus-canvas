import assert from "node:assert/strict";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout } from "node:timers/promises";
import { _electron, expect } from "@playwright/test";
import { seedIntelligence } from "./intelligence.mjs";
import { seedManagement } from "./management.mjs";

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
  "Operations",
  "Findings",
  "Assets",
  "Intelligence",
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
    name: "Project review views",
  });
  const frame = page.getByTestId("review-workspace");
  const toolbar = page.getByTestId("review-workspace-toolbar");
  const selectProject = sidebar.getByRole("combobox", {
    name: "Choose review project",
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
      } else if (section === "Intelligence") {
        await frame
          .getByRole("combobox", { name: "Choose a linked run" })
          .selectOption({ label: "synthetic-graph-history" });
        await expect(
          frame.getByRole("region", {
            name: "Interactive recorded Cairn graph",
          }),
        ).toBeVisible();
      } else if (
        ["Operations", "Findings", "Assets", "Evidence", "Reports"].includes(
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
        page.getByRole("navigation", { name: "Project review views" }),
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
  console.log(
    "All eight sections, native conversation, linked report and Settings verified in light and dark.",
  );
} finally {
  await app?.close().catch(() => {});
  await rm(data, { recursive: true, force: true });
}
