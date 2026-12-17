import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, it, expect, vi } from "vitest";
import { AssessmentReview } from "#/components/features/review/assessment-review";
import { reviewApi } from "#/api/review/review-api";

afterEach(() => {
  vi.restoreAllMocks();
});
function show(archived = false) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  });
  client.setQueryData(["argus-review", "assessments", "local"], {
    project: { archived_at: archived ? "2026-01-01" : null },
    imports: [
      {
        asset: { name: "Workshop" },
        tool: "Local report",
        revision: "test",
        claims: [
          {
            id: "sample",
            rule: "NOTICE",
            ordinal: 1,
            message: "<script>example</script>",
            confidence: "unknown",
            severity: "low",
            history: [],
          },
        ],
      },
    ],
  });
  render(
    <MemoryRouter initialEntries={["/?view=findings&claim=sample"]}>
      <QueryClientProvider client={client}>
        <AssessmentReview project="local" />
      </QueryClientProvider>
    </MemoryRouter>,
  );
}
it("renders untrusted messages as text and hides editing in archived workspaces", () => {
  show(true);
  expect(screen.getByText("<script>example</script>")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Record decision" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Import SARIF" })).toBeNull();
});
it("keeps the note when the decision conflicts", async () => {
  vi.spyOn(reviewApi, "decideClaim").mockRejectedValue(new Error("conflict"));
  show();
  const note = screen.getByLabelText("Rationale and next steps");
  fireEvent.change(note, { target: { value: "Check the revision" } });
  expect(
    screen.getByRole("button", { name: "Record decision" }),
  ).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Review decision"), {
    target: { value: "unsupported" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Record decision" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Decision not saved",
  );
  expect(note).toHaveValue("Check the revision");
  expect(reviewApi.decideClaim).toHaveBeenCalledWith("local", "sample", {
    revision: 0,
    disposition: "unsupported",
    note: "Check the revision",
  });
});
