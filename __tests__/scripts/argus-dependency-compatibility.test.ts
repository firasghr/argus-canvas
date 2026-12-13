import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const manifest = JSON.parse(readFileSync("package.json", "utf8"));
const lock: Record<string, { version: string; integrity?: string }> =
  JSON.parse(readFileSync("package-lock.json", "utf8")).packages;

describe("ARGUS dependency overrides", () => {
  it.each([
    ["dompurify", manifest.overrides.dompurify, "3.4.18"],
    ["qs", manifest.overrides["typed-rest-client"].qs, "6.16.0"],
  ])(
    "keeps all %s copies above the reviewed advisory range",
    (name, pin, lastAffected) => {
      const copies = Object.entries(lock).filter(([path]) =>
        path.endsWith(`node_modules/${name}`),
      );
      expect(copies.length).toBeGreaterThan(0);
      for (const [, entry] of copies) {
        expect(entry.version).toBe(pin);
        expect(entry.integrity).toMatch(/^sha512-/);
        expect(entry.version).toMatch(/^\d+\.\d+\.\d+$/);
        expect(
          entry.version.localeCompare(lastAffected, "en", { numeric: true }),
        ).toBeGreaterThan(0);
      }
    },
  );
});
