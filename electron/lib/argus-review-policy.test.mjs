import assert from "node:assert/strict";
import { test } from "node:test";
import {
  authorizesReviewRequest,
  matchesReviewOrigin,
} from "./argus-review-policy.mjs";

const origin = "http://127.0.0.1:14267";
const trusted = {
  webContentsId: 10,
  resourceType: "xhr",
  method: "POST",
  frame: { url: `${origin}/projects` },
  url: `${origin}/review-api/projects`,
};

test("review authentication is scoped to the Canvas window and review API", () => {
  assert.equal(authorizesReviewRequest(trusted, origin, 10), true);
  for (const modification of [
    { webContentsId: 11 },
    { resourceType: "mainFrame" },
    { method: "OPTIONS" },
    { frame: undefined },
    { frame: { url: "http://127.0.0.1:8000" } },
    { url: `${origin}/jobs` },
    { url: `${origin}/review-api.evil/projects` },
    { url: "http://127.0.0.1:8000/review-api/projects" },
    { url: "http://127.0.0.1@other.invalid:14267/review-api/projects" },
  ])
    assert.equal(
      authorizesReviewRequest({ ...trusted, ...modification }, origin, 10),
      false,
    );
});

test("same-origin navigation rejects credential-bearing and blob documents", () => {
  assert.equal(matchesReviewOrigin(`${origin}/conversations`, origin), true);
  assert.equal(matchesReviewOrigin(`blob:${origin}/unsafe`, origin), false);
  assert.equal(
    matchesReviewOrigin("http://user@127.0.0.1:14267/", origin),
    false,
  );
});
