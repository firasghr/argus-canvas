import { spawn } from "node:child_process";
import {
  accessSync,
  constants,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import electron from "electron";
import { stageShell } from "./stage-argus.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

export function developmentShell(engine) {
  const python = join(engine, ".venv/bin/python");
  const site = join(engine, "src");
  const canvas = join(root, "dist-argus");
  if (!["linux", "darwin"].includes(process.platform) || site.includes(":"))
    throw new Error("Use macOS or Linux and an Engine path without colons.");
  try {
    accessSync(python, constants.X_OK);
    accessSync(join(site, "argus/review_server.py"));
    accessSync(join(canvas, "index.html"));
  } catch {
    throw new Error(
      "Set ARGUS_ENGINE_DIR to the Engine checkout, sync its .venv from requirements.lock and run npm run build:argus.",
    );
  }
  const dir = mkdtempSync(join(tmpdir(), "argus-dev-"));
  const cleanup = () => rmSync(dir, { recursive: true, force: true });
  try {
    stageShell(dir);
    writeFileSync(
      join(dir, "development.json"),
      JSON.stringify({ python, site, canvas }),
    );
    return { executablePath: electron, args: [dir], cleanup };
  } catch (error) {
    cleanup();
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const shell = developmentShell(
    resolve(process.env.ARGUS_ENGINE_DIR ?? join(root, "../engine")),
  );
  process.once("exit", shell.cleanup);
  const child = spawn(shell.executablePath, shell.args, { stdio: "inherit" });
  for (const signal of ["SIGINT", "SIGTERM"])
    process.on(signal, () => child.kill(signal));
  child.once("exit", (code) => {
    process.exitCode = code ?? 1;
  });
}
