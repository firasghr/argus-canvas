// Minimal presentation-only replacement for the broader upstream utility module.
// Upstream components remain unchanged and keep their original MIT license.
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const merge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["title"],
      tracking: ["heading"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs));
}
