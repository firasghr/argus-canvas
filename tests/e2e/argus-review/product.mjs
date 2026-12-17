import { join } from "node:path";
import { expect } from "@playwright/test";

const projectName = "Synthetic management review";
const profileName = "Controlled review profile";
const coverageName = "Evidence coverage";

async function openProject(page, name) {
  await page.getByTestId("sidebar-projects-link").click();
  await page
    .getByTestId("projects-page")
    .getByRole("link", { name, exact: true })
    .click();
  await expect(page.getByTestId("project-name")).toHaveText(name);
}

const viewSlugs = { Knowledge: "intelligence", Activity: "operations" };

async function view(page, name) {
  await page
    .getByRole("navigation", { name: "Project sections" })
    .getByRole("link", { name, exact: true })
    .click();
  await expect(page).toHaveURL(
    name === "Chat"
      ? /\/conversations\/[^/?#]+$/
      : new RegExp(
          `[?&]view=${viewSlugs[name] ?? name.toLowerCase()}(?:[&#]|$)`,
        ),
  );
}

async function capture(locator, output, mode, name) {
  if (output)
    await locator.screenshot({
      path: join(output, `${mode}-artex-${name}.png`),
      animations: "disabled",
    });
}

async function captureSection(page, section, output, mode, name) {
  if (!output) return;
  await section.evaluate((element) =>
    element.scrollIntoView({ block: "start" }),
  );
  await capture(page, output, mode, name);
}

async function applyDesktopTheme(page, key) {
  // Reopen with the persisted Canvas preference after the preceding model
  // mutations settle. Managed review restores authentication after reload.
  await page.evaluate(
    (theme) => localStorage.setItem("openhands-color-theme", theme),
    key,
  );
  await page.reload();
  await expect(page.locator(`[data-color-theme=${key}]`).first()).toBeVisible();
}

async function addLocalText(page, filename) {
  const section = page.getByRole("region", { name: "Local text attachments" });
  await section.getByLabel("Choose a local text file").setInputFiles({
    name: filename,
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Synthetic defensive evidence for the controlled comparison.",
    ),
  });
  await section.getByRole("button", { name: "Attach text file" }).click();
  await expect(
    section.locator("summary").filter({ hasText: filename }),
  ).toBeVisible();
}

async function observe(page, state, filename, annotation, age) {
  const coverage = page.getByRole("region", { name: coverageName });
  await coverage
    .getByLabel("Control", { exact: true })
    .selectOption("remediation_check");
  await coverage.getByLabel("Evidence assessment").selectOption(state);
  await coverage.getByRole("searchbox").fill(filename);
  await coverage.getByRole("button", { name: "Apply filters" }).click();
  const source = coverage.getByLabel("Evidence source", { exact: true });
  const expected = source.locator("option").filter({ hasText: filename });
  await expect(expected).toHaveCount(1);
  await source.selectOption({ label: await expected.innerText() });
  const date = new Date(Date.now() - age * 86400000).toISOString().slice(0, 10);
  await coverage
    .getByLabel("Observation date (UTC)", { exact: true })
    .fill(date);
  await coverage.getByLabel("Your explanation").fill(annotation);
  await coverage.getByRole("button", { name: "Save", exact: true }).click();
  await expect(coverage.getByLabel("Your explanation")).toHaveValue("");
}

export async function exerciseProduct(
  page,
  { output, mode, model, operatorProjectId },
) {
  await openProject(page, projectName);
  await expect(page.getByRole("region", { name: "Overview" })).toContainText(
    "Evidence coverage",
  );
  await capture(page, output, mode, "overview-full");
  await view(page, "Assets");
  const assets = page.getByRole("region", { name: "Assets" });
  await assets.getByRole("button", { name: "Add asset" }).click();
  const editor = page.getByRole("dialog", { name: "Add asset" });
  await editor.getByLabel("Asset name").fill("Synthetic service owner record");
  await editor
    .getByLabel("Asset identifier")
    .fill("fixture:controlled-service");
  await editor
    .getByLabel("Permission reference")
    .fill("Synthetic review scope");
  await editor.getByLabel("Asset category").selectOption("service");
  await editor.getByLabel("Asset owner").fill("Defensive review team");
  const run = editor.getByLabel("Associated recorded run");
  const choice = run.getByRole("option", { name: /synthetic-management-run/ });
  await expect(choice).toHaveCount(1);
  await run.selectOption({ label: await choice.innerText() });
  await capture(page, output, mode, "asset-editor");
  await editor.getByRole("button", { name: "Save asset" }).click();
  await expect(assets).toContainText("Defensive review team");
  await capture(page, output, mode, "assets-full");

  await view(page, "Findings");
  const findings = page.getByRole("region", { name: "Findings", exact: true });
  await expect(findings).toContainText("Synthetic evidence");
  await capture(page, output, mode, "workspace");
  await findings.getByRole("radio", { name: "Critical", exact: true }).click();
  await expect(findings).toContainText("No matching records.");
  await findings.getByRole("radio", { name: "Info", exact: true }).click();
  await expect(
    findings.getByRole("link", { name: "Synthetic service owner record" }),
  ).toBeVisible();
  await expect(findings).toContainText("Synthetic evidence");
  await capture(findings, output, mode, "findings");
  await findings
    .getByRole("link", { name: /Open associated evidence/ })
    .click();
  const evidence = page.getByRole("region", { name: "Evidence", exact: true });
  await expect(
    evidence.getByRole("link", { name: /Open linked finding/ }),
  ).toBeVisible();
  const details = evidence
    .locator("details")
    .filter({ hasText: "Compare SHA-256 locally" })
    .first();
  await details.locator("summary").click();
  const digest = await details.locator("code").last().innerText();
  const compareDigest = details.getByLabel("Compare SHA-256 locally");
  await compareDigest.fill("invalid");
  await expect(details).toContainText("Enter 64 hexadecimal characters.");
  await compareDigest.fill("0".repeat(64));
  await expect(details).toContainText("Digests differ.");
  await compareDigest.fill(digest.toUpperCase());
  await expect(details).toContainText("Digests match.");
  await capture(page, output, mode, "evidence-full");
  await evidence.getByRole("link", { name: "Open originating report" }).click();
  await expect(
    page.getByRole("region", { name: "Recorded review report" }),
  ).toContainText("Recorded integrity checks passed");
  await capture(page, output, mode, "report-full");

  await openProject(page, projectName);
  await view(page, "Knowledge");
  await expect(page.getByRole("region", { name: coverageName })).toBeVisible();
  await page
    .getByText("Project knowledge and editing", { exact: true })
    .click();
  await addLocalText(page, "controlled-before.txt");
  await addLocalText(page, "controlled-after.txt");
  await page
    .getByText("Record control observation", { exact: true })
    .first()
    .click();
  await observe(
    page,
    "contradicts",
    "controlled-before.txt",
    "Earlier synthetic coverage gap",
    3,
  );
  await observe(
    page,
    "supports",
    "controlled-after.txt",
    "Later synthetic supporting receipt",
    1,
  );
  const coverage = page.getByRole("region", { name: coverageName });
  await expect(coverage).toContainText("Contradicted");
  const compare = coverage.getByRole("region", {
    name: "Before and after",
    exact: true,
  });
  const earlier = compare.getByLabel("Before observation");
  await compare
    .getByText("Add a before-and-after comparison", { exact: true })
    .click();
  const later = compare.getByLabel("After observation");
  await earlier.selectOption({
    label: await earlier
      .getByRole("option", { name: /Earlier synthetic/ })
      .innerText(),
  });
  await later.selectOption({
    label: await later
      .getByRole("option", { name: /Later synthetic/ })
      .innerText(),
  });
  await compare
    .getByLabel("Recommended remediation")
    .fill("Retain a dated confirmation receipt.");
  await compare
    .getByLabel("Operator-reported change")
    .fill("Review operator added controlled confirmation.");
  await compare
    .getByRole("button", { name: "Save before-and-after comparison" })
    .click();
  await expect(compare).toContainText("Evidence-supported outcome");
  await capture(compare, output, mode, "coverage");
  await capture(page, output, mode, "comparison-full");

  await view(page, "Activity");
  const ops = page.getByRole("region", { name: "Activity", exact: true });
  await ops.getByLabel("State", { exact: true }).selectOption("completed");
  await ops.getByRole("button", { name: "synthetic-management-run" }).click();
  await expect(ops).toContainText("Recorded tasks");
  await capture(page, output, mode, "operations-full");
  await view(page, "Chat");
  await page.getByTestId("right-panel-toggle").click();
  await page
    .locator("summary")
    .filter({ hasText: /^Conversations$/ })
    .click();
  const inspector = page.getByRole("region", { name: "Conversation details" });
  await inspector
    .locator("summary")
    .filter({ hasText: "Budgeted review discussion" })
    .click();
  await expect(inspector).toContainText("Turns with source attribution");
  await capture(page, output, mode, "sessions-full");

  await openProject(page, "Persistent intelligence fixture");
  await page.getByRole("link", { name: /synthetic-graph-history/ }).click();
  const cairn = page.getByRole("region", { name: "Knowledge graph sources" });
  await cairn
    .locator("summary")
    .filter({ hasText: "Recorded knowledge graph" })
    .click();
  const graph = cairn.getByRole("region", {
    name: "Recorded knowledge graph",
  });
  await graph.getByLabel("Inspect graph node").selectOption("origin");
  await expect(graph).toContainText("Changed digest");
  await graph.getByRole("button", { name: "Go to i001" }).click();
  await expect(graph.getByLabel("Inspect graph node")).toHaveValue("i001");
  await graph.getByRole("button", { name: "Go to origin" }).click();
  const marker = await graph.locator("svg marker").getAttribute("id");
  await expect(graph.locator("line[marker-end]").first()).toHaveAttribute(
    "marker-end",
    `url(#${marker})`,
  );
  await expect(graph).toContainText("Superseded observation");
  await graph.getByRole("button", { name: "Zoom in", exact: true }).click();
  await graph.getByRole("button", { name: "Pan left", exact: true }).click();
  await graph.getByRole("button", { name: "Fit graph", exact: true }).click();
  await capture(graph, output, mode, "graph");
  await capture(page, output, mode, "graph-full");
  await graph.getByLabel("Inspect graph node").focus();
  await expect(graph.getByLabel("Inspect graph node")).toBeFocused();
  if (mode === "browser") {
    const viewport = page.viewportSize();
    await page.setViewportSize({ width: 390, height: 820 });
    await expect(graph.getByLabel("Inspect graph node")).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await page.setViewportSize(viewport);
  }

  await page.getByTestId("review-settings-link").click();
  const settings = page.getByTestId("app-settings-screen");
  await expect(settings).toBeVisible();
  const audited = settings.getByLabel("Choose a project");
  await audited.selectOption(operatorProjectId);
  const approvals = page.getByRole("region", {
    name: "Approval history",
    exact: true,
  });
  await expect(approvals).toContainText("approval requested");
  const diagnostics = page.getByRole("region", {
    name: "Troubleshooting",
    exact: true,
  });
  await diagnostics
    .getByLabel("Component", { exact: true })
    .selectOption("strix");
  await expect(diagnostics).toContainText("strix recovery");
  await capture(approvals, output, mode, "audit");
  await captureSection(page, approvals, output, mode, "audit-full");
  await captureSection(page, diagnostics, output, mode, "diagnostics-full");
  if (model) {
    await page
      .locator("summary")
      .filter({ hasText: "Saved AI models" })
      .click();
    await page.getByLabel("Profile name").fill(profileName);
    await page
      .getByLabel("Installed model", { exact: true })
      .selectOption({ label: model });
    await page.getByRole("button", { name: "Save model profile" }).click();
    await page.getByRole("button", { name: "Set active profile" }).click();
    const selected = page.getByText(new RegExp(profileName));
    await expect(selected).toBeVisible();
    await expect(
      selected.locator("..").getByText("Active", { exact: true }),
    ).toBeVisible();
    await captureSection(
      page,
      page.locator("#review-models"),
      output,
      mode,
      "models-full",
    );
  }
  if (output) {
    if (mode === "desktop") await applyDesktopTheme(page, "light-plus");
    await openProject(page, projectName);
    await view(page, "Findings");
    await expect(
      page.getByRole("region", { name: "Findings", exact: true }),
    ).toContainText("Synthetic evidence");
    const active = page
      .getByRole("navigation", { name: "Project sections" })
      .locator("a[aria-current=page]");
    await expect(active).toHaveText("Findings");
    await active.focus();
    await expect(active).toBeFocused();
    if (mode === "desktop") await capture(page, output, mode, "findings-light");
    if (mode === "browser") {
      const viewport = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 820 });
      await expect(active).toBeVisible();
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        )
        .toBe(true);
      await capture(page, output, mode, "findings-mobile");
      await page.setViewportSize(viewport);
    }
    await page.getByTestId("review-settings-link").click();
    await expect(page.getByTestId("app-settings-screen")).toBeVisible();
    if (mode === "desktop") await applyDesktopTheme(page, "openhands-neutral");
    await expect(page.getByTestId("app-settings-screen")).toBeVisible();
    await captureSection(
      page,
      page.locator("#review-components"),
      output,
      mode,
      "status-full",
    );
    await captureSection(
      page,
      page.locator("#review-capabilities"),
      output,
      mode,
      "components-full",
    );
  }
}

export async function verifyProductRecovery(page, model) {
  await openProject(page, projectName);
  await view(page, "Knowledge");
  await expect(
    page.getByRole("region", { name: "Before and after", exact: true }),
  ).toContainText("Evidence-supported outcome");
  if (model) {
    await page.getByTestId("review-settings-link").click();
    await page
      .locator("summary")
      .filter({ hasText: "Saved AI models" })
      .click();
    const retained = page.getByText(new RegExp(profileName));
    await expect(
      retained.locator("..").getByText("Active", { exact: true }),
    ).toBeVisible();
  }
}
