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
  connectManagedReview,
  isReviewConnected,
  ReviewApiError,
  subscribeReviewConnection,
  type ReviewSelection,
} from "#/api/review/review-api";
import { projectPath } from "#/utils/project-paths";
import { reviewConversationPath } from "#/utils/review-paths";
import { isManagedDesktopReview } from "#/utils/desktop-shell";
import { ErrorAlert } from "#/components/shared/error-alert";
import { LoadingSpinner } from "#/components/shared/loading-spinner";
import { hydrateReviewSelection } from "./review-selection";
import { useReviewHistoryShortcuts } from "./review-history-navigation";

export function ReviewConnection() {
  useReviewHistoryShortcuts();
  const connected = React.useSyncExternalStore(
    subscribeReviewConnection,
    isReviewConnected,
    () => false,
  );
  const client = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const pending = React.useRef(false);
  const attempted = React.useRef(false);
  const managed = isManagedDesktopReview();
  const [isConnecting, setIsConnecting] = React.useState(false);
  const [error, setError] = React.useState<string>();

  React.useEffect(() => {
    if (!connected) client.clear();
  }, [client, connected]);

  const restore = React.useCallback(
    (selection: ReviewSelection) => {
      hydrateReviewSelection(selection);
      if (location.pathname === "/" && selection.project_id) {
        navigate(
          selection.session_id
            ? reviewConversationPath(selection.session_id)
            : projectPath(selection.project_id),
          { replace: true },
        );
      }
    },
    [location.pathname, navigate],
  );

  const retryManaged = React.useCallback(async () => {
    if (pending.current) return;
    pending.current = true;
    setIsConnecting(true);
    setError(undefined);
    try {
      restore(await connectManagedReview());
    } catch {
      setError(reviewCopy.desktopConnectionFailed);
    } finally {
      pending.current = false;
      setIsConnecting(false);
    }
  }, [restore]);

  React.useEffect(() => {
    if (managed && !attempted.current && !connected) {
      attempted.current = true;
      void retryManaged();
    }
  }, [managed, connected, retryManaged]);

  if (connected) return <Outlet />;

  return (
    <main
      data-testid="review-connection"
      className="flex min-h-screen items-center justify-center bg-canvas-base px-6"
    >
      <ModalBody className={cn(MODAL_MAX_WIDTH_VIEWPORT, "items-stretch")}>
        {managed ? (
          <div className="flex flex-col gap-4">
            <h1 className="text-lg font-medium">
              {reviewCopy.desktopConnection}
            </h1>
            {isConnecting && (
              <div
                role="status"
                className="flex items-center gap-2 text-sm text-muted"
              >
                <LoadingSpinner size="small" />
                {reviewCopy.desktopConnecting}
              </div>
            )}
            {error && <ErrorAlert>{error}</ErrorAlert>}
            <BrandButton
              type="button"
              variant="primary"
              isDisabled={isConnecting}
              onClick={() => void retryManaged()}
            >
              {reviewCopy.connect}
            </BrandButton>
          </div>
        ) : (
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
                restore(selection);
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
            {error ? <ErrorAlert>{error}</ErrorAlert> : null}
            <BrandButton
              type="submit"
              variant="primary"
              isDisabled={isConnecting}
              aria-busy={isConnecting}
            >
              {reviewCopy.connect}
            </BrandButton>
          </form>
        )}
      </ModalBody>
    </main>
  );
}
