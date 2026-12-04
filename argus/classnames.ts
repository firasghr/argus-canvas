// Adapted from src/utils/utils.ts (OpenHands MIT). Only the presentation utility is retained here.
import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const mergeTailwindClasses = extendTailwindMerge({
  extend: {
    theme: {
      spacing: ["code-inline-x", "code-inline-y", "code-block"],
      radius: ["pill", "composer", "file-action", "facet-control"],
      text: ["4xs", "xs-plus", "sm-plus", "title"],
      tracking: [
        "metadata",
        "label",
        "title",
        "heading",
        "auth-code",
        "device-code",
      ],
    },
    classGroups: {
      transition: [
        "transition-control-shell",
        "transition-control-transform",
        "transition-context-ring",
        "transition-panel-width",
        "transition-sidebar-width",
      ],
      animate: ["animate-chat-status-pulse"],
      shadow: [
        "shadow-badge-inset",
        "shadow-reorder-before",
        "shadow-reorder-after",
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return mergeTailwindClasses(clsx(inputs));
}

