import test from "node:test";
import assert from "node:assert/strict";
import { reviewClient } from "./review-client.ts";

const project = "11111111-1111-4111-8111-111111111111";
const session = "22222222-2222-4222-8222-222222222222";
const token = "a".repeat(64);

function mock(t, payload, hostname = "127.0.0.1") {
  const calls = [];
  const oldWindow = globalThis.window;
  const oldFetch = globalThis.fetch;
  globalThis.window = { location: { protocol: "http:", hostname } };
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return new Response(JSON.stringify(payload), {
      headers: { "Content-Type": "application/json" },
    });
  };
  t.after(() => {
    globalThis.window = oldWindow;
    globalThis.fetch = oldFetch;
  });
  return calls;
}

test("reads selection using only the local review route and memory credential", async t => {
  const saved = { project_id: project, session_id: session };
  const calls = mock(t, saved);
  assert.deepEqual(await reviewClient(token).selection(), saved);
  assert.equal(calls[0].url, "/review-api/selection");
  assert.equal(calls[0].options.headers.Authorization, "Bearer " + token);
  assert.equal(calls[0].options.credentials, "omit");
  assert.equal(calls[0].options.redirect, "error");
  assert.equal(calls[0].options.cache, "no-store");
});

test("rejects a saved session without a project", async t => {
  mock(t, { project_id: null, session_id: session });
  await assert.rejects(reviewClient(token).selection(), /Invalid review selection/);
});

test("saves and clears scoped selection without retries", async t => {
  const calls = mock(t, { saved: true });
  const client = reviewClient(token);
  await client.saveSelection(project, session);
  await client.saveSelection(project, null);
  await client.saveSelection(null, null);
  await assert.rejects(client.saveSelection(null, session), /Invalid review selection/);
  assert.deepEqual(calls.map(call => JSON.parse(call.options.body)), [
    { project_id: project, session_id: session },
    { project_id: project, session_id: null },
    { project_id: null, session_id: null },
  ]);
  assert.ok(calls.every(call => call.url === "/review-api/selection" && call.options.method === "POST"));
});

test("refuses non-loopback origins before any request", t => {
  const calls = mock(t, {}, "example.com");
  assert.throws(() => reviewClient(token), /Local review connection required/);
  assert.equal(calls.length, 0);
});
