import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { expect } from "@playwright/test";
import { openChatContext } from "./chat-controls.mjs";

export async function exerciseDiscussionOutcomes(
  page,
  { base, conversation, project, session, key, restart, signIn, capture },
) {
  const fixtureTag = "acceptance-fixture:local";
  let attempts = 0;
  const provider = createServer((request, response) => {
    if (request.url === "/api/tags") {
      response.setHeader("Content-Type", "application/json");
      response.end(
        JSON.stringify({ models: [{ name: fixtureTag, size: 1_000_000 }] }),
      );
      return;
    }
    assert.equal(request.url, "/api/chat");
    request.resume();
    request.once("end", () => {
      attempts += 1;
      if (attempts === 1) {
        response.writeHead(503).end();
        return;
      }
      response.writeHead(200, { "Content-Type": "application/x-ndjson" });
      response.write(
        JSON.stringify({
          done: false,
          message: { content: "Synthetic answer." },
        }) + "\n",
      );
      if (attempts === 2)
        response.end(
          JSON.stringify({ done: true, prompt_eval_count: 4, eval_count: 2 }) +
            "\n",
        );
      // Hold the third response open until the operator presses Stop.
    });
  });
  provider.listen(0, "127.0.0.1");
  await once(provider, "listening");
  try {
    await restart(String(provider.address().port));
    const configuration = `${base}/review-api/model/configuration`;
    const headers = { Authorization: `Bearer ${key}` };
    const current = await fetch(configuration, { headers });
    assert.equal(current.status, 200);
    const { revision } = await current.json();
    const selected = await fetch(configuration, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ model: fixtureTag, revision }),
    });
    assert.equal(selected.status, 200);

    await page.goto(conversation);
    await signIn(page, key);
    await openChatContext(page);
    await page
      .getByRole("button", { name: "Choose evidence", exact: true })
      .click();
    const picker = page.getByRole("combobox", {
      name: "Choose an evidence record",
    });
    const option = picker.getByRole("option", {
      name: /synthetic-fixture-run/,
    });
    await expect(option).toHaveCount(1);
    await picker.selectOption(await option.getAttribute("value"));

    const editor = page.getByTestId("chat-input");
    const send = page.getByRole("button", { name: "Ask ARGUS", exact: true });
    const turns = page.getByTestId("review-discussion-turn");
    const path = `${base}/review-api/projects/${project}/sessions/${session}`;
    const endpoint = `${path}/discussion`;
    const question = "What should be recorded for this synthetic evidence?";
    await editor.fill(question);
    await page.route(endpoint, (route) => route.fulfill({ status: 409 }), {
      times: 1,
    });
    await send.click();
    await expect(page.getByRole("alert")).toHaveText(
      "Your message wasn't sent. Please try again.",
    );
    await expect(editor).toHaveText(question);
    await expect(turns).toHaveCount(0);

    await page.route(endpoint, (route) => route.abort("failed"), { times: 1 });
    await send.click();
    await expect(page.getByRole("alert")).toContainText(
      "Check the conversation history before retrying.",
    );
    await expect(editor).toHaveText(question);
    await expect(turns).toHaveCount(0);

    const watcher = await page.evaluateHandle(() => {
      const result = { contradictory: false };
      const observer = new MutationObserver(() => {
        const text = document.body.innerText;
        if (
          /could not start|wasn't sent/i.test(text) &&
          /question was saved/i.test(text)
        )
          result.contradictory = true;
      });
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
      });
      return result;
    });
    await send.click();
    await expect(turns.last()).toHaveAttribute(
      "data-discussion-status",
      "failed",
    );
    await expect(page.getByText(/could not start|wasn't sent/i)).toHaveCount(0);
    await expect(turns.last()).toContainText(
      "Your question was saved, but ARGUS couldn't finish answering.",
    );
    await expect(editor).toHaveText("");
    await expect(send).toBeDisabled();
    await editor.press("Enter");
    assert.equal(attempts, 1);
    const history = await fetch(`${path}?timeline=true`, { headers });
    assert.equal(history.status, 200);
    const saved = (await history.json()).messages.filter(
      (entry) => entry.kind === "turn" && entry.message === question,
    );
    assert.equal(saved.length, 1);
    assert.equal(saved[0].status, "failed");
    await capture(page, "provider-failure-after-acceptance");
    assert.equal((await watcher.jsonValue()).contradictory, false);
    await watcher.dispose();

    await editor.fill("How should the synthetic record be summarized?");
    await send.click();
    await expect(turns.last()).toHaveAttribute(
      "data-discussion-status",
      "complete",
    );
    await expect(turns.last()).toContainText("Synthetic answer.");
    await expect(editor).toHaveText("");

    await editor.fill("What reflects the synthetic evidence limitations?");
    await send.click();
    await expect(turns.last()).toHaveAttribute(
      "data-discussion-status",
      "pending",
    );
    await page.getByTestId("stop-button").click();
    await expect(turns.last()).toContainText(
      "Response stopped. Your question was saved.",
    );
    await expect(editor).toHaveText("");
    // A restart must preserve all three outcomes without repeating a provider call.
    await restart(String(provider.address().port));
    await page.goto(conversation);
    await signIn(page, key);
    const outcomes = ["failed", "complete", "cancelled"];
    await expect(turns).toHaveCount(outcomes.length);
    for (const [index, status] of outcomes.entries()) {
      await expect(turns.nth(index)).toHaveAttribute(
        "data-discussion-status",
        status,
      );
    }
    await expect(turns.nth(1)).toContainText("Synthetic answer.");
    assert.equal(attempts, 3);
    console.log(
      "Discussion outcomes passed: restart without replay, rejection, unknown delivery, accepted provider failure, successful response and Stop.",
    );
  } finally {
    provider.closeAllConnections();
    await new Promise((resolve) => provider.close(resolve));
  }
}
