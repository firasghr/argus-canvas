import { execFileSync } from "node:child_process";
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

describe("ARGUS build dependencies", () => {
  it("keeps the stable CLI separate from the optional ESLint native peer", () => {
    const cli = lock["node_modules/typescript-compiler"];
    expect(manifest.devDependencies["typescript-compiler"]).toBe(
      `npm:typescript@${cli.version}`,
    );
    expect(cli.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(lock["node_modules/@typescript/native"]).toBeUndefined();
    // The TypeScript 6 API wrapper also installs a tsc binary.
    const binary = "node_modules/typescript-compiler/bin/tsc";
    for (const script of ["typecheck", "typecheck:staged", "build:lib"]) {
      expect(manifest.scripts[script]).toContain(`node ${binary}`);
    }
    const version = execFileSync(process.execPath, [binary, "--version"], {
      encoding: "utf8",
    });
    expect(version.trim()).toBe(`Version ${cli.version}`);
  });

  it("shares one Lightning CSS version with its Linux native bindings", () => {
    const versions = Object.entries(lock)
      .filter(([path]) => path.endsWith("node_modules/lightningcss"))
      .map(([, entry]) => entry.version);
    expect(versions).toHaveLength(1);
    for (const libc of ["gnu", "musl"]) {
      expect(lock[`node_modules/lightningcss-linux-x64-${libc}`].version).toBe(
        versions[0],
      );
    }
  });

  it("keeps tar above the GHSA-ph3c-p786-j4rp affected releases", () => {
    const copies = Object.entries(lock).filter(([path]) =>
      path.endsWith("node_modules/tar"),
    );
    expect(copies.length).toBeGreaterThan(0);
    for (const [, entry] of copies) {
      expect(entry.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(
        entry.version.localeCompare("7.5.24", "en", { numeric: true }),
      ).toBeGreaterThanOrEqual(0);
    }
  });
});
