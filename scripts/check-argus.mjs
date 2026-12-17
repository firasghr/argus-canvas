import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
export const engineDirectory = resolve(
  process.env.ARGUS_ENGINE_DIR ?? join(root, "../engine"),
);

export function checkDesktop(engine) {
  if (!["linux", "darwin"].includes(process.platform) || engine.includes(":"))
    throw new Error("Use macOS or Linux and an Engine path without colons.");
  if (Number(process.versions.node.split(".")[0]) < 24)
    throw new Error("Install Node 24 or newer.");
  if (!existsSync(join(engine, "src/argus/review_server.py")))
    throw new Error(
      "Set ARGUS_ENGINE_DIR to the Engine checkout containing src/argus/review_server.py.",
    );
  const python = join(engine, ".venv/bin/python");
  const probe = spawnSync(
    python,
    [
      "-I",
      "-B",
      "-c",
      "import sys; assert (3,12)<=sys.version_info[:2]<(3,15); sys.path.insert(0,sys.argv[1]); import argus.review_server",
      join(engine, "src"),
    ],
    { timeout: 10000 },
  );
  if (probe.status !== 0)
    throw new Error(
      "Engine import failed. In Engine use Python 3.12–3.14 and run uv pip sync requirements.lock inside its .venv.",
    );
  if (!existsSync(join(root, "node_modules/electron/package.json")))
    throw new Error(
      "In Canvas run npm ci --ignore-scripts --no-audit --no-fund.",
    );
  const dist = join(root, "node_modules/electron");
  const marker = join(dist, "path.txt");
  if (
    !existsSync(marker) ||
    !existsSync(join(dist, "dist", readFileSync(marker, "utf8").trim()))
  )
    throw new Error(
      "Install the pinned Electron binary with node node_modules/electron/install.js.",
    );
  if (
    process.platform === "linux" &&
    !process.env.DISPLAY &&
    !process.env.WAYLAND_DISPLAY
  )
    throw new Error(
      "Launch from a graphical session with DISPLAY or WAYLAND_DISPLAY.",
    );
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    checkDesktop(engineDirectory);
    console.log("ARGUS desktop prerequisites found.");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
