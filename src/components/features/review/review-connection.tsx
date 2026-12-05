import React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Outlet, useLocation, useNavigate } from "react-router";
import { BrandButton } from "#/components/features/settings/brand-button";
import {
  ModalBody,
  MODAL_MAX_WIDTH_VIEWPORT,
} from "#/components/shared/modals/modal-body";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { cn } from "#/utils/utils";
import { reviewCopy } from "#/api/review/review-copy";
import {
  connectReview,
  isReviewConnected,
  ReviewApiError,
  subscribeReviewConnection,
} from "#/api/review/review-api";
import { projectPath } from "#/utils/project-paths";
import { reviewConversationPath } from "#/utils/review-paths";

export function ReviewConnection() {
  const connected = React.useSyncExternalStore(
    subscribeReviewConnection,
    isReviewConnected,
    () => false,
  );
  const client = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const pending = React.useRef(false);
  const [isConnecting, setIsConnecting] = React.useState(false);
  const [error, setError] = React.useState<string>();

  React.useEffect(() => {
    if (!connected) client.clear();
  }, [client, connected]);

  if (connected) return <Outlet />;

  return (
    <main
      data-testid="review-connection"
      className="flex min-h-screen items-center justify-center bg-canvas-base px-6"
    >
      <ModalBody className={cn(MODAL_MAX_WIDTH_VIEWPORT, "items-stretch")}>
        <form
          className="flex flex-col gap-4"
          onSubmit={async (event) => {
            event.preventDefault();
            if (pending.current) return;
            const form = event.currentTarget;
            const input = new FormData(form).get("review-credential");
            if (typeof input !== "string") return;
            pending.current = true;
            setIsConnecting(true);
            setError(undefined);
            try {
              const selection = await connectReview(input.trim());
              form.reset();
              if (location.pathname === "/" && selection.project_id) {
                navigate(
                  selection.session_id
                    ? reviewConversationPath(selection.session_id)
                    : projectPath(selection.project_id),
                  { replace: true },
                );
              }
            } catch (failure) {
              setError(
                failure instanceof ReviewApiError && failure.status === 401
                  ? reviewCopy.invalidCredential
                  : reviewCopy.connectionFailed,
              );
            } finally {
              pending.current = false;
              setIsConnecting(false);
            }
          }}
        >
          <h1 className="text-lg font-medium">{reviewCopy.connect}</h1>
          <p className="text-sm text-muted">{reviewCopy.connectionHint}</p>
          <label className="flex flex-col gap-1.5 text-sm">
            {reviewCopy.credential}
            <input
              className={formControlFieldClassName}
              type="password"
              name="review-credential"
              autoComplete="off"
              required
              maxLength={64}
            />
          </label>
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
          <BrandButton
            type="submit"
            variant="primary"
            isDisabled={isConnecting}
            aria-busy={isConnecting}
          >
            {reviewCopy.connect}
          </BrandButton>
        </form>
      </ModalBody>
    </main>
  );
}
