// SPDX-License-Identifier: Apache-2.0
// Screen frame adapted from the viewer App.tsx at Strix
// 6b7ae2ebe4d47037a927aade23265ff4e4f27e84. ARGUS supplies the existing
// OpenHands sidebar and the project-scoped reading and navigation slots.
import type { ReactNode } from "react";

export function ReviewWorkspaceLayout({
  toolbar,
  navigation,
  children,
}: {
  toolbar: ReactNode;
  navigation?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-canvas-base">
      <header className="shrink-0 border-b border-border bg-canvas-base">
        <div className="mx-auto flex min-h-12 w-full max-w-352 items-center justify-between gap-3 px-4 sm:px-6">
          {toolbar}
        </div>
        {navigation}
      </header>
      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto custom-scrollbar-always">
        <div className="mx-auto flex w-full min-w-0 max-w-352 flex-col gap-6 px-4 pb-12 pt-5 sm:px-6 sm:pt-6">
          {children}
        </div>
      </div>
    </main>
  );
}
