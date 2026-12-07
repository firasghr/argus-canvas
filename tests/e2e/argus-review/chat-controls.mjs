export async function openChatContext(page) {
  if (!(await page.getByTestId("review-context-menu").isVisible())) {
    await page
      .getByRole("button", { name: "Add context", exact: true })
      .click();
  }
}

export async function chooseChatMode(page, name) {
  await page.getByRole("button", { name: "Model and notes" }).click();
  await page
    .getByTestId("review-model-menu")
    .getByRole("button", { name, exact: true })
    .click();
}
