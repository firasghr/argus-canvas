// SPDX-License-Identifier: Apache-2.0
// Screen frame adapted from the viewer App.tsx at Strix
// 6b7ae2ebe4d47037a927aade23265ff4e4f27e84. ARGUS supplies the existing
// OpenHands sidebar and the project-scoped reading and navigation slots.
import type { ReactNode } from "react";
import styles from "../review-workspace.module.css";
import {
  ReviewHistoryButtons,
  useReviewScroll,
} from "../review-history-navigation";

export function ReviewWorkspaceLayout({
  toolbar,
  navigation,
  children,
  contentKey,
  contained = false,
}: {
  toolbar: ReactNode;
  navigation?: ReactNode;
  children: ReactNode;
  contentKey?: string;
  contained?: boolean;
}) {
  const scroll = useReviewScroll();
  return (
    <main
      data-testid="review-workspace"
      className={`${styles["review-workspace"]} flex min-h-0 min-w-0 flex-1 flex-col`}
    >
      <header
        data-testid="review-workspace-toolbar"
        className={`${styles["review-workspace-header"]} shrink-0`}
      >
        <div className="mx-auto flex h-13 w-full max-w-352 items-center justify-between gap-3 px-4 sm:px-8">
          <ReviewHistoryButtons />
          {toolbar}
        </div>
        {navigation}
      </header>
      {contained ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {children}
        </div>
      ) : (
        <div
          key={contentKey}
          ref={scroll}
          className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto custom-scrollbar-always"
        >
          <div className="mx-auto flex w-full min-w-0 max-w-352 flex-col gap-5 px-4 pb-10 pt-5 sm:px-8 sm:pt-6">
            {children}
          </div>
        </div>
      )}
    </main>
  );
}
