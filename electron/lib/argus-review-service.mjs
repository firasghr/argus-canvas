import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { createInterface } from "node:readline";

function requirePrivate(stat) {
  if (stat.uid !== process.getuid() || stat.mode & 0o077) {
    throw new Error(
      "ARGUS data and configuration require current-user-only permissions.",
    );
  }
}

export function privateDataDirectory(path) {
  if (!isAbsolute(path))
    throw new Error("The ARGUS data directory must be an absolute path.");
  mkdirSync(path, { recursive: true, mode: 0o700 });
  const stat = lstatSync(path);
  if (!stat.isDirectory())
    throw new Error("ARGUS data must be stored in a real directory.");
  requirePrivate(stat);
  return realpathSync(path);
}

export function reviewConfiguration(path) {
  let file;
  try {
    file = lstatSync(path);
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
  requirePrivate(file);
  if (!file.isFile() || file.nlink !== 1 || file.size > 8192) {
    throw new Error("desktop.json must be a small private regular file.");
  }
  let config;
  try {
    config = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    throw new Error("Could not read a valid desktop.json configuration.");
  }
  if (
    !config ||
    typeof config !== "object" ||
    Array.isArray(config) ||
    Object.keys(config).some(
      (key) =>
        !["model", "ollamaPort", "cairnLedger", "cairnWorkspaceRoots"].includes(
          key,
        ),
    )
  ) {
    throw new Error("desktop.json contains an unsupported setting.");
  }
  const { model, ollamaPort, cairnLedger, cairnWorkspaceRoots } = config;
  if (
    model !== undefined &&
    (typeof model !== "string" ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,79}:[a-zA-Z0-9._-]{1,32}$/.test(model) ||
      /cloud/i.test(model))
  ) {
    throw new Error(
      "Set an installed local Ollama model with an explicit tag in desktop.json.",
    );
  }
  if (
    ollamaPort !== undefined &&
    (!Number.isInteger(ollamaPort) || ollamaPort < 1 || ollamaPort > 65535)
  ) {
    throw new Error("Set a valid Ollama loopback port in desktop.json.");
  }
  if (
    (cairnLedger !== undefined || cairnWorkspaceRoots !== undefined) &&
    (typeof cairnLedger !== "string" ||
      !isAbsolute(cairnLedger) ||
      !Array.isArray(cairnWorkspaceRoots) ||
      cairnWorkspaceRoots.length < 1 ||
      cairnWorkspaceRoots.length > 20 ||
      cairnWorkspaceRoots.some(
        (root) => typeof root !== "string" || !isAbsolute(root),
      ))
  )
    throw new Error(
      "Set the private Cairn ledger and approved absolute workspace roots together.",
    );
  return config;
}

const failures = new Map([
  [
    "database_in_use",
    "The review database is open in another ARGUS process. Close it and try again.",
  ],
  [
    "database_error",
    "Cannot open the review database. Check free space and restore a verified backup if damaged.",
  ],
  [
    "private_state",
    "Check that the database and sidecar files belong to you, are private and have no links.",
  ],
  [
    "invalid_ledger",
    "Cannot open the read-only Cairn ledger. Check its path, permissions and WAL format in desktop.json.",
  ],
  [
    "invalid_configuration",
    "Check the local model settings and Canvas build. Keep the database outside the build directory.",
  ],
]);

export function startReview({ python, site, canvas, data }) {
  const config = reviewConfiguration(join(data, "desktop.json"));
  const token = randomBytes(32).toString("hex");
  const args = [
    "-s",
    "-P", // Never import code from the private data directory.
    "-m",
    "argus.review_server",
    "--managed",
    "--database",
    join(data, "argus.sqlite3"),
    "--dist",
    canvas,
  ];
  if (config.cairnLedger) {
    args.push("--cairn-ledger", config.cairnLedger);
    for (const root of config.cairnWorkspaceRoots)
      args.push("--cairn-workspace-root", root);
  }
  const child = spawn(python, args, {
    cwd: data,
    env: {
      PATH: "/usr/bin:/bin",
      PYTHONPATH: site,
      PYTHONDONTWRITEBYTECODE: "1",
      ...(config.model && { ARGUS_REVIEW_OLLAMA_MODEL: config.model }),
      ...(config.ollamaPort && {
        ARGUS_REVIEW_OLLAMA_PORT: String(config.ollamaPort),
      }),
    },
    stdio: ["pipe", "pipe", "ignore"],
  });
  child.stdin.on("error", () => {});
  // The first pipe line is the credential. Keeping the write end open leases
  // service ownership to this process, and EOF asks Engine to drain.
  child.stdin.write(`${token}\n`);
  let active = true;
  let stopping;
  let reportedFailure;
  const finished = new Promise((resolve) => {
    const ended = () => {
      active = false;
      resolve();
    };
    child.once("exit", () => {
      active = false;
    });
    // Read the final startup diagnostic before rejecting readiness.
    child.once("close", ended);
    child.once("error", ended);
  });
  const ready = new Promise((resolve, reject) => {
    const pipe = createInterface({ input: child.stdout, crlfDelay: Infinity });
    const timeout = setTimeout(() => {
      reject(new Error("Local review did not become ready in time."));
    }, 15_000);
    function settle(error, origin) {
      clearTimeout(timeout);
      if (error) reject(error);
      else resolve(origin);
    }
    finished.then(() =>
      settle(
        new Error(
          reportedFailure ??
            "Local review could not start. Check Python dependencies and private data permissions, then retry.",
        ),
      ),
    );
    pipe.on("line", (line) => {
      try {
        const message = JSON.parse(line);
        if (message.event === "startup_failed") {
          reportedFailure = failures.get(message.code);
        }
        if (
          message.event === "ready" &&
          Number.isInteger(message.port) &&
          message.port > 0 &&
          message.port <= 65535
        ) {
          settle(undefined, `http://127.0.0.1:${message.port}`);
        }
      } catch {
        /* The supervisor protocol ignores non-JSON output. */
      }
    });
  });

  return {
    token,
    ready,
    finished,
    get active() {
      return active;
    },
    stop() {
      if (!stopping) {
        child.stdin.end();
        const terminate = setTimeout(() => {
          if (active) child.kill("SIGTERM");
        }, 7500);
        const kill = setTimeout(() => {
          if (active) child.kill("SIGKILL");
        }, 9500);
        stopping = finished.finally(() => {
          clearTimeout(terminate);
          clearTimeout(kill);
        });
      }
      return stopping;
    },
  };
}
