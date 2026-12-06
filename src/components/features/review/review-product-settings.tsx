import React from "react";
import { Link, useLocation } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { reviewApi } from "#/api/review/review-api";
import { productCopy as copy } from "#/api/review/review-product-copy";
import type { ProfileInput } from "#/api/review/review-product-types";
import { BrandButton } from "#/components/features/settings/brand-button";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import {
  settingsListContainerClassName,
  settingsListDividerClassName,
  settingsListRowClassName,
} from "#/utils/settings-list-classes";
import { cn } from "#/utils/utils";
import { BrandBadge } from "#/components/shared/badge";
import {
  ReviewAudit,
  ProductFeedback,
  reviewProductQuery,
} from "./review-product-workspace";

export function ReviewSettingsNavigation() {
  const { hash, state } = useLocation();
  const sections = [
    "general",
    "appearance",
    "models",
    "usage",
    "components",
    "capabilities",
    "approvalAudit",
    "diagnostics",
    "storage",
  ] as const;
  return (
    <nav
      className="flex w-fit max-w-full flex-wrap items-center gap-0.5 rounded-md bg-surface-raised p-0.5 text-sm"
      aria-label={copy.settingsSections}
    >
      {sections.map((section) => (
        <Link
          key={section}
          className="rounded px-3 py-1.5 text-muted transition-colors hover:bg-interactive-hover-low hover:text-contrast focus-visible:outline-2 focus-visible:outline-accent"
          to={`#review-${section}`}
          replace
          state={state}
          aria-current={hash === `#review-${section}` ? "location" : undefined}
        >
          {copy[section]}
        </Link>
      ))}
    </nav>
  );
}

export function ReviewSettingsAudit() {
  const [project, setProject] = React.useState("");
  const projects = useQuery({
    ...reviewProductQuery,
    queryKey: ["argus-review", "audit-projects"],
    queryFn: async ({ signal }) =>
      (
        await Promise.all([
          reviewApi.projects(false, signal),
          reviewApi.projects(true, signal),
        ])
      ).flat(),
  });
  return (
    <div className="flex flex-col gap-3" id="review-approvalAudit">
      <h2 className="text-base font-medium">{copy.approvalAudit}</h2>
      <label className="flex flex-col gap-1 text-sm">
        {copy.reviewProject}
        <select
          aria-label={copy.reviewProject}
          className={formControlFieldClassName}
          value={project}
          onChange={(event) => setProject(event.target.value)}
        >
          <option value="">{copy.choose}</option>
          {projects.data?.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <ProductFeedback error={projects.isError} loading={projects.isPending} />
      {project && (
        <ReviewAudit key={project} project={project} category="approvals" />
      )}
      <div id="review-diagnostics">
        {project ? (
          <ReviewAudit key={project} project={project} category="diagnostics" />
        ) : (
          <h2 className="text-base font-medium">{copy.diagnostics}</h2>
        )}
      </div>
    </div>
  );
}

export function ReviewNamedProfiles() {
  const [opened, setOpened] = React.useState(false);
  const [editing, setEditing] = React.useState<string>();
  const [draft, setDraft] = React.useState<ProfileInput>({
    name: "",
    model: "",
    revision: 0,
  });
  const client = useQueryClient();
  const profiles = useQuery({
    ...reviewProductQuery,
    queryKey: ["argus-review", "model-profiles"],
    queryFn: ({ signal }) => reviewApi.modelProfiles(signal),
    enabled: opened,
  });
  const models = useQuery({
    ...reviewProductQuery,
    queryKey: ["argus-review", "local-models"],
    queryFn: ({ signal }) => reviewApi.localModels(signal),
    enabled: opened,
  });
  const refresh = () =>
    client.invalidateQueries({ queryKey: ["argus-review"] });
  const save = useMutation({
    meta: reviewProductQuery.meta,
    mutationFn: () => reviewApi.saveProfile(editing, draft),
    onSuccess: async () => {
      setEditing(undefined);
      setDraft({ name: "", model: "", revision: 0 });
      await refresh();
    },
  });
  const activate = useMutation({
    meta: reviewProductQuery.meta,
    mutationFn: (id: string) =>
      reviewApi.activateProfile(id, profiles.data?.selection_revision ?? 0),
    onSuccess: refresh,
  });
  const modelNames = Array.from(
    new Set([
      ...(models.data?.inventory ?? []),
      ...(draft.model ? [draft.model] : []),
    ]),
  );
  return (
    <details
      className="rounded-lg border border-control p-3"
      onToggle={(event) => setOpened(event.currentTarget.open)}
    >
      <summary className="cursor-pointer font-medium">{copy.profiles}</summary>
      {opened && (
        <div className="mt-3 flex flex-col gap-2 text-sm">
          <ProductFeedback
            loading={profiles.isPending}
            error={
              profiles.isError ||
              models.isError ||
              save.isError ||
              activate.isError
            }
          />
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (draft.name.trim() && draft.model) save.mutate();
            }}
          >
            <label className="flex flex-col gap-1">
              {copy.profile}
              <input
                className={formControlFieldClassName}
                maxLength={80}
                required
                value={draft.name}
                onChange={(event) =>
                  setDraft({ ...draft, name: event.target.value })
                }
              />
            </label>
            <label className="flex flex-col gap-1">
              {copy.model}
              <select
                aria-label={copy.model}
                className={formControlFieldClassName}
                required
                value={draft.model}
                onChange={(event) =>
                  setDraft({ ...draft, model: event.target.value })
                }
              >
                <option value="">{copy.choose}</option>
                {modelNames.map((model) => (
                  <option key={model}>{model}</option>
                ))}
              </select>
            </label>
            <BrandButton
              type="submit"
              variant="secondary"
              isDisabled={save.isPending || !draft.name.trim() || !draft.model}
            >
              {copy.createProfile}
            </BrandButton>
          </form>
          <ul
            className={cn(
              settingsListContainerClassName,
              settingsListDividerClassName,
            )}
          >
            {profiles.data?.profiles.map((profile) => (
              <li
                key={profile.id}
                className={cn(
                  settingsListRowClassName,
                  "h-auto flex-wrap justify-between gap-2 py-2",
                )}
              >
                <span className="min-w-0 flex-1 break-words font-medium text-contrast">{`${profile.name} · ${profile.model} · ${profile.available ? copy.available : profile.available === false ? copy.unavailable : copy.unknown}`}</span>
                <div className="flex flex-wrap gap-2">
                  <BrandButton
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setEditing(profile.id);
                      setDraft({
                        name: profile.name,
                        model: profile.model,
                        revision: profile.revision,
                      });
                      save.reset();
                    }}
                  >
                    {copy.edit}
                  </BrandButton>
                  {profile.id === profiles.data?.active_profile_id ? (
                    <BrandBadge className="self-center px-2.5 py-1 text-xs">
                      {copy.active}
                    </BrandBadge>
                  ) : (
                    <BrandButton
                      type="button"
                      variant="secondary"
                      isDisabled={!profile.available || activate.isPending}
                      onClick={() => activate.mutate(profile.id)}
                    >
                      {copy.activate}
                    </BrandButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </details>
  );
}
