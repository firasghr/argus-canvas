import { useEffect, useRef, useState } from "react";
import { Ellipsis } from "lucide-react";
import { ContextMenu } from "#/ui/context-menu";
import { ContextMenuListItem } from "#/components/features/context-menu/context-menu-list-item";
import { useClickOutsideElement } from "#/hooks/use-click-outside-element";
import { useCloseOnEscape } from "#/hooks/use-close-on-escape";
import { BrandButton } from "#/components/features/settings/brand-button";

export function ReviewActionsMenu({
  label,
  actions,
}: {
  label: string;
  actions: { label: string; run: () => void; disabled?: boolean }[];
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useClickOutsideElement<HTMLUListElement>(
    () => setOpen(false),
    button,
  );
  useCloseOnEscape(open, () => setOpen(false), button);
  useEffect(() => {
    if (open)
      menu.current?.querySelector<HTMLButtonElement>("button:enabled")?.focus();
  }, [open, menu]);
  return (
    <div
      className="relative shrink-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <BrandButton
        ref={button}
        type="button"
        variant="secondary"
        className="h-8 min-h-8 px-2"
        ariaLabel={label}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Ellipsis aria-hidden className="size-4" />
      </BrandButton>
      {open && (
        <ContextMenu
          ref={menu}
          position="bottom"
          alignment="right"
          className="min-w-44"
          onKeyDown={(event) => {
            const buttons = Array.from(
              event.currentTarget.querySelectorAll<HTMLButtonElement>(
                "button:enabled",
              ),
            );
            const index = buttons.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            if (!buttons.length) return;
            const next =
              event.key === "ArrowDown"
                ? (index + 1) % buttons.length
                : event.key === "ArrowUp"
                  ? (index - 1 + buttons.length) % buttons.length
                  : event.key === "Home"
                    ? 0
                    : event.key === "End"
                      ? buttons.length - 1
                      : undefined;
            if (next === undefined) return;
            event.preventDefault();
            buttons[next].focus();
          }}
        >
          {actions.map((action) => (
            <li key={action.label}>
              <ContextMenuListItem
                isDisabled={action.disabled}
                onClick={() => {
                  setOpen(false);
                  button.current?.focus();
                  action.run();
                }}
              >
                {action.label}
              </ContextMenuListItem>
            </li>
          ))}
        </ContextMenu>
      )}
    </div>
  );
}
