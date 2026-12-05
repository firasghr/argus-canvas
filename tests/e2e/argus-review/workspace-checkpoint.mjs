import { mkdir, mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { _electron, expect } from "@playwright/test";
import { seedManagement } from "./management.mjs";

const project = "Synthetic management review";
const workspace = await realpath(
  await mkdtemp(join(tmpdir(), "argus-screen-review-")),
);
const shots = resolve(
  process.env.ARGUS_SCREENSHOTS_DIR ?? "/tmp/argus-screen-checkpoint",
);
const bundle = resolve(
  process.env.ARGUS_DESKTOP_APP ?? "dist-argus-desktop/mac-arm64/ARGUS.app",
);
await mkdir(shots, { recursive: true });
let app;
let keep = false;

try {
  seedManagement(
    resolve(process.env.ARGUS_ENGINE_DIR ?? "../engine"),
    join(workspace, "argus.sqlite3"),
  );
  app = await _electron.launch({
    executablePath: join(bundle, "Contents/MacOS/ARGUS"),
    cwd: workspace,
    env: { ...process.env, ARGUS_DESKTOP_DATA_DIR: workspace },
  });

  const reviewWindow = () =>
    app
      .windows()
      .find((window) => window.url().startsWith("http://127.0.0.1:"));
  await expect
    .poll(() => Boolean(reviewWindow()), { timeout: 20_000 })
    .toBe(true);
  const page = reviewWindow();
  await expect(page.getByTestId("root-layout")).toBeVisible({
    timeout: 15_000,
  });
  await app.evaluate(({ BrowserWindow }) => {
    const window = BrowserWindow.getAllWindows().find((entry) =>
      entry.webContents.getURL().startsWith("http://127.0.0.1:"),
    );
    window.setContentSize(1600, 1000);
    window.center();
  });
  await page.setViewportSize({ width: 1600, height: 1000 });
  await expect
    .poll(() => page.evaluate(() => [innerWidth, innerHeight]))
    .toEqual([1600, 1000]);
  const theme = async (name) => {
    await page.evaluate(
      (key) => localStorage.setItem("openhands-color-theme", key),
      name,
    );
    await page.reload();
    await expect(
      page.locator(`[data-color-theme=${name}]`).first(),
    ).toBeVisible();
  };
  await theme("light-plus");
  const capture = (name) =>
    page.screenshot({
      path: join(shots, `${name}.png`),
      animations: "disabled",
    });

  await page.getByTestId("sidebar-projects-link").click();
  await page
    .getByTestId("projects-page")
    .getByRole("link", { name: project, exact: true })
    .click();
  const overview = page.getByRole("region", { name: "Overview", exact: true });
  await expect(overview).toContainText("Review case AM-330");
  await expect(overview).toContainText("Evidence coverage");
  await expect(
    overview.getByRole("region", { name: "System status" }),
  ).toContainText("Ollama");
  await expect(
    overview.getByRole("region", { name: "Recent activity" }),
  ).toBeVisible();
  const rail = page
    .getByTestId("project-sidebar")
    .getByRole("navigation", { name: "Project review views" });
  await expect(rail.getByRole("link", { name: "Overview" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await capture("workspace");

  await rail.getByRole("link", { name: "Findings", exact: true }).click();
  await expect(
    rail.getByRole("link", { name: "Findings", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  const findings = page.getByRole("region", { name: "Findings", exact: true });
  await expect(findings.getByRole("table")).toBeVisible();
  await expect(findings).toContainText("Synthetic evidence");
  await capture("findings");

  const details = findings.getByRole("region", { name: "Finding details" });
  const closeDetail = details.getByRole("button", {
    name: "Close finding details",
  });
  const record = findings.getByRole("button", {
    name: "access-review-sign-off",
  });
  await record.focus();
  await record.press("Enter");
  await expect(closeDetail).toBeFocused();
  await capture("finding-details");
  await closeDetail.press("Escape");
  await expect(details).toHaveCount(0);
  await expect(record).toBeFocused();

  await theme("openhands-neutral");
  await expect(findings.getByRole("table")).toBeVisible();
  await capture("findings-dark");
  await record.click();
  await expect(
    details.getByRole("heading", { name: "access-review-sign-off" }),
  ).toBeVisible();
  await capture("finding-details-dark");
  await closeDetail.click();
  await rail.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(
    overview.getByRole("region", { name: "System status" }),
  ).toContainText("Ollama");
  await capture("workspace-dark");
  await rail.getByRole("link", { name: "Findings", exact: true }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  await theme("light-plus");
  await expect(findings.getByRole("table")).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "Choose review project" }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  await capture("findings-responsive");
  await record.click();
  await expect(closeDetail).toBeVisible();
  await capture("finding-details-responsive");
  await closeDetail.click();
  const projectNav = page.getByRole("navigation", {
    name: "Project review views",
  });
  await projectNav.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(overview).toContainText("Evidence coverage");
  await capture("workspace-responsive");
  await projectNav.getByRole("link", { name: "Findings", exact: true }).click();
  await page.setViewportSize({ width: 1600, height: 1000 });

  await findings.getByRole("radio", { name: "Critical", exact: true }).click();
  await expect(findings).toContainText("No matching records.");
  await findings.getByRole("radio", { name: "All", exact: true }).click();
  const search = findings.getByRole("searchbox", { name: "Search findings" });
  await search.fill("synthetic-management-run");
  await search.press("Enter");
  await expect(findings.getByRole("row")).toHaveCount(2);
  const item = findings.getByRole("button", {
    name: "synthetic-management-run",
  });
  await item.focus();
  await item.press("Enter");
  await expect(item).toHaveAttribute("aria-expanded", "true");
  await expect(details).toContainText("Unverified");
  const recordId = await details.locator("code").innerText();

  const download = join(workspace, "findings.html");
  await app.evaluate(({ BrowserWindow }, target) => {
    const window = BrowserWindow.getAllWindows().find((entry) =>
      entry.webContents.getURL().startsWith("http://127.0.0.1:"),
    );
    window.webContents.session.once("will-download", (_event, item) =>
      item.setSavePath(target),
    );
  }, download);
  await findings.getByRole("button", { name: "Export page as HTML" }).click();
  await expect
    .poll(() => readFile(download, "utf8").catch(() => ""))
    .toContain(recordId);
  await details.getByRole("link", { name: "Open originating report" }).click();
  await expect(
    page.getByRole("region", { name: "Recorded review report" }),
  ).toBeVisible();

  const separate = "Separate synthetic workspace";
  await page.getByTestId("sidebar-projects-link").click();
  await page.getByTestId("new-project-button").click();
  await page.getByTestId("new-project-name").fill(separate);
  await page.getByTestId("new-project-create").click();
  await expect(page.getByTestId("project-name")).toHaveText(separate);
  const selector = page.getByRole("combobox", {
    name: "Choose review project",
  });
  await selector.selectOption({ label: project });
  await expect(overview).toContainText("Review case AM-330");
  await rail.getByRole("link", { name: "Findings", exact: true }).click();
  await expect(findings).toBeVisible();
  await selector.selectOption({ label: separate });
  await expect(findings).toContainText("No matching records.");
  await expect(page.getByTestId("project-name")).toHaveText(separate);

  keep = process.env.ARGUS_KEEP_SYNTHETIC_DESKTOP_STATE === "1";
  console.log("Workspace and Findings passed in the packaged ARGUS app.");
  if (keep) console.log(`Synthetic review data: ${workspace}`);
} finally {
  await app?.close().catch(() => {});
  if (!keep) await rm(workspace, { recursive: true, force: true });
}
