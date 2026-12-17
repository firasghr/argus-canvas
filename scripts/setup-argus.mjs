import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { engineDirectory as engine } from "./check-argus.mjs";

function run(command, args, cwd = process.cwd()) {
  execFileSync(command, args, { cwd, stdio: "inherit" });
}
try {
  if (
    !existsSync(join(engine, "src/argus/review_server.py")) ||
    !existsSync(join(engine, "requirements.lock"))
  )
    throw new Error("Set ARGUS_ENGINE_DIR to a trusted ARGUS Engine checkout.");
  const python = join(engine, ".venv/bin/python");
  if (!existsSync(join(engine, ".venv"))) {
    run("uv", ["venv", "--python", "3.13"], engine);
    run("uv", ["pip", "sync", "--python", python, "requirements.lock"], engine);
  }
  run("uv", ["pip", "check", "--python", python], engine);
  if (!existsSync("node_modules"))
    run("npm", ["ci", "--ignore-scripts", "--no-audit", "--no-fund"]);
  else run("npm", ["ls", "--depth=0"]);
  run(process.execPath, ["node_modules/electron/install.js"]);
  run("npm", ["run", "check:argus"]);
  run("npm", ["run", "build:argus"]);
  console.log("Setup complete. Run npm run start:argus in this shell.");
} catch (error) {
  console.error(error.message);
  console.error(
    "Check Node 24, uv, network access and the checkout paths. Existing environments are reused. To repair stale installs, sync requirements.lock in Engine and run npm ci --ignore-scripts in Canvas.",
  );
  process.exitCode = 1;
}
