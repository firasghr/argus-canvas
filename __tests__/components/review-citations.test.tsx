import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { it, expect } from "vitest";
import { ReviewDiscussionSources } from "#/components/features/review/review-knowledge-search";

function show(answer: string, complete = true, truncated = false) {
  render(
    <MemoryRouter>
      <ReviewDiscussionSources
        project="local"
        complete={complete}
        answer={answer}
        sources={[
          {
            kind: "attachment",
            number: 1,
            id: "sample",
            excerpt_sha256: "0".repeat(64),
            excerpt_bytes: 3,
            excerpt: "abc",
            truncated,
          },
        ]}
      />
    </MemoryRouter>,
  );
}
it("flags partial context and ignores code and unknown numbers in the collapsed summary", () => {
  show("Example `[1]` and [3]", true, true);
  expect(screen.getByText("Partial source text")).toBeVisible();
  expect(screen.getByText("No matching bracketed citations")).toBeVisible();
});
it("keeps the excerpt notice for a matching reference", () => {
  show("See [1]", true, true);
  expect(screen.queryByText("No matching bracketed citations")).toBeNull();
  expect(screen.getByText("Partial source text")).toBeVisible();
});
it("does not evaluate citation completeness while the turn is pending", () => {
  show("Still writing", false);
  expect(screen.queryByText("No matching bracketed citations")).toBeNull();
});
