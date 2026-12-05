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
    window.setContentSize(1500, 940);
    window.center();
  });
  await page.evaluate(() =>
    localStorage.setItem("openhands-color-theme", "light-plus"),
  );
  await page.reload();
  await expect(
    page.locator("[data-color-theme=light-plus]").first(),
  ).toBeVisible();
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
  const details = findings.getByRole("region", { name: "Finding details" });
  await expect(details).toContainText("unverified");
  const recordId = await details.locator("code").innerText();
  await capture("finding-details");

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
  await findings.getByRole("link", { name: "Open originating report" }).click();
  await expect(
    page.getByRole("region", { name: "Recorded review report" }),
  ).toBeVisible();

  keep = process.env.ARGUS_KEEP_SYNTHETIC_DESKTOP_STATE === "1";
  console.log("Workspace and Findings passed in the packaged ARGUS app.");
  if (keep) console.log(`Synthetic review data: ${workspace}`);
} finally {
  await app?.close().catch(() => {});
  if (!keep) await rm(workspace, { recursive: true, force: true });
}
