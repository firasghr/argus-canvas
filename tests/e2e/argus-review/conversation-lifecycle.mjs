import { chooseChatMode } from "./chat-controls.mjs";
import { expect } from "@playwright/test";

export async function exerciseConversationLifecycle(page) {
  const original = "Synthetic lifecycle conversation";
  const renamed = "Renamed synthetic conversation";
  const note = "Example note retained across archive and restore.";

  await page.getByTestId("sidebar-projects-link").click();
  await page.getByTestId("new-project-button").click();
  await page
    .getByTestId("new-project-name")
    .fill("Synthetic lifecycle project");
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("sidebar-new-chat").click();
  const create = page.getByRole("dialog", { name: "New chat" });
  await create.getByLabel("Conversation title").fill(original);
  await create.getByRole("button", { name: "New chat" }).click();
  await expect(page.getByTestId("review-chat-welcome")).toBeVisible();
  await chooseChatMode(page, "Add a note");
  const composer = page.getByTestId("chat-input");
  await composer.fill(note);
  await composer.press("Enter");
  await expect(page.getByTestId("user-message")).toHaveText(note);

  async function openAction(name) {
    await page.getByRole("button", { name: "Conversation actions" }).click();
    await page.getByRole("button", { name, exact: true }).click();
    return page.getByRole("dialog", { name, exact: true });
  }

  const rename = await openAction("Rename conversation");
  await rename.getByLabel("Conversation title").fill(renamed);
  await rename.getByRole("button", { name: "Save", exact: true }).click();
  await expect(rename).toBeHidden();
  const archive = await openAction("Archive conversation");
  await archive.getByRole("button", { name: "Archive conversation" }).click();
  await expect(composer).toHaveCount(0);
  await expect(page.getByTestId("user-message")).toHaveText(note);

  await page
    .getByRole("navigation", { name: "Project sections" })
    .getByRole("link", { name: "Chat", exact: true })
    .click();
  await page.getByText("Archived conversations", { exact: true }).click();
  await page.getByRole("link", { name: renamed, exact: true }).click();
  await expect(composer).toHaveCount(0);
  const restore = await openAction("Restore conversation");
  await restore.getByRole("button", { name: "Restore conversation" }).click();
  await expect(composer).toBeVisible();
  await expect(page.getByTestId("user-message")).toHaveText(note);
}
