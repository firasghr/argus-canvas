import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

function stageSplash(appDir) {
  const upstream = readFileSync(join(root, "electron/loading.html"), "utf8");
  const actions = upstream.indexOf('<div class="actions">');
  if (actions < 0)
    throw new Error("The OpenHands loading template has changed.");
  const splash = upstream
    .slice(0, actions)
    .replace("build-resources/icon.png", "build-resources/argus.svg")
    .replaceAll("OpenHands Agent Canvas", "ARGUS")
    .replace("AI coding agent interface", "Local evidence review")
    .replace(
      /<p class="hint">[\s\S]*?<\/p>/,
      '<p class="hint">Preparing the private review workspace.</p>',
    );
  writeFileSync(
    join(appDir, "loading.html"),
    `${splash}
    <a class="ghost-button argus-quit" href="./quit-local-review">Quit</a>
    <a class="ghost-button argus-retry" href="./retry-local-review">Retry local review</a>
  </div>
  <style>
    .argus-quit { -webkit-app-region: no-drag; margin-top: 14px; }
    .argus-failed .hint { display: none; }
    .argus-failed .status { white-space: normal; color: var(--oh-color-danger); }
    .argus-retry { display: none; -webkit-app-region: no-drag; }
    .argus-failed .argus-retry { display: inline-block; margin-top: 14px; }
    .argus-failed .spinner { visibility: hidden; }
    .status { text-align: center; max-width: 420px; padding: 0 12px; }
  </style>
  <script>window.__setLoadingStatus = (message) => {
    document.getElementById("status").textContent = message;
  };</script>
</body></html>`,
  );
}

export function stageShell(appDir) {
  mkdirSync(join(appDir, "lib"), { recursive: true });
  mkdirSync(join(appDir, "build-resources"));
  for (const file of [
    "argus-main.mjs",
    "argus-preload.cjs",
    "lib/canvas-window.mjs",
    "lib/argus-review-service.mjs",
    "lib/argus-review-policy.mjs",
  ]) {
    cpSync(join(root, "electron", file), join(appDir, file));
  }
  cpSync(join(root, "LICENSE"), join(appDir, "LICENSE"));
  writeFileSync(
    join(appDir, "package.json"),
    JSON.stringify({
      name: "argus-review",
      productName: "ARGUS",
      version: "0.1.0",
      main: "argus-main.mjs",
      private: true,
      description: "ARGUS local evidence review",
      author: "ARGUS and OpenHands contributors",
    }),
  );
  cpSync(
    join(root, "public/argus.svg"),
    join(appDir, "build-resources/argus.svg"),
  );
  stageSplash(appDir);
}
