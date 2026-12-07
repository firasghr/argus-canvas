import type { ReactNode, FormEventHandler } from "react";
import { Search } from "lucide-react";
import { BrandButton } from "#/components/features/settings/brand-button";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { cn } from "#/utils/utils";
import { productCopy as copy } from "#/api/review/review-product-copy";
import styles from "./review-workspace.module.css";

export function ReviewWorkspaceHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-2 sm:flex-nowrap">
      <div>
        <h1 className="text-2xl font-semibold leading-8 tracking-tight text-contrast">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-prose text-sm text-muted">{description}</p>
        )}
      </div>
      {actions}
    </header>
  );
}

export const reviewCompactField = cn(
  formControlFieldClassName,
  styles["review-control"],
  "w-auto text-xs",
);

export function ReviewListToolbar({
  search,
  value,
  onChange,
  onSubmit,
  children,
}: {
  search: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  children?: ReactNode;
}) {
  return (
    <form
      className={`${styles["review-outline"]} flex flex-wrap items-center gap-2 p-3`}
      onSubmit={onSubmit}
    >
      <label className="relative min-w-36 flex-1 sm:max-w-60">
        <Search
          className="pointer-events-none absolute left-2.5 top-2 size-4 text-muted"
          aria-hidden
        />
        <input
          type="search"
          aria-label={search}
          placeholder={search}
          className={cn(reviewCompactField, "w-full pl-8")}
          value={value}
          maxLength={160}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      {children}
      <BrandButton
        type="submit"
        variant="secondary"
        className={styles["review-control"]}
      >
        {copy.apply}
      </BrandButton>
    </form>
  );
}
