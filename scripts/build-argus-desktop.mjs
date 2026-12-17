import { stageShell } from "./stage-argus.mjs";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Arch, build, Platform } from "electron-builder";
import openHandsBuilder from "../electron-builder.config.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const engine = resolve(process.env.ARGUS_ENGINE_DIR ?? join(root, "../engine"));
const dist = join(root, "dist-argus");
const output = join(root, "dist-argus-desktop");
const pythonVersion = "3.13.12";
const uv = process.env.ARGUS_DESKTOP_UV ?? "uv";
const run = (file, args) =>
  execFileSync(file, args, { cwd: root, stdio: "inherit" });

if (process.platform !== "darwin" || process.arch !== "arm64") {
  throw new Error(
    "The local ARGUS package requires Apple Silicon macOS and ARM64 Node.",
  );
}
if (
  !existsSync(join(dist, "index.html")) ||
  !existsSync(join(engine, "requirements.lock"))
) {
  throw new Error(
    "Build the ARGUS Canvas and provide the sibling Engine checkout.",
  );
}
const electronDist = join(root, "node_modules/electron/dist");
if (!existsSync(join(electronDist, "Electron.app"))) {
  run(process.execPath, [join(root, "node_modules/electron/install.js")]);
}

function stageIcon(stage, appDir) {
  const original = readFileSync(join(root, "public/argus.svg"), "utf8");
  const mark = original.slice(
    original.indexOf(">") + 1,
    original.lastIndexOf("</svg>"),
  );
  const svg = join(stage, "argus.svg");
  writeFileSync(
    svg,
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <rect x="80" y="80" width="864" height="864" rx="186" fill="#111827" />
    <g transform="translate(188 296) scale(13.5)">${mark}</g>
  </svg>`,
  );
  const png = join(appDir, "build-resources/icon.png");
  run("/usr/bin/sips", ["-s", "format", "png", svg, "--out", png]);
  const iconset = join(stage, "ARGUS.iconset");
  mkdirSync(iconset);
  for (const size of [16, 32, 128, 256, 512]) {
    for (const scale of [1, 2]) {
      const file = `icon_${size}x${size}${scale === 2 ? "@2x" : ""}.png`;
      run("/usr/bin/sips", [
        "-z",
        String(size * scale),
        String(size * scale),
        png,
        "--out",
        join(iconset, file),
      ]);
    }
  }
  const icns = join(stage, "icon.icns");
  run("/usr/bin/iconutil", ["-c", "icns", iconset, "-o", icns]);
  return icns;
}

const stage = mkdtempSync(join(tmpdir(), "argus-desktop-build-"));
mkdirSync(output, { recursive: true });
const packageStage = mkdtempSync(join(output, ".package-"));
const previous = join(packageStage, "previous.app");
try {
  const appDir = join(stage, "app");
  stageShell(appDir);
  const icon = stageIcon(stage, appDir);

  const runtimes = join(stage, "runtimes");
  run(uv, [
    "python",
    "install",
    "--no-bin",
    "--install-dir",
    runtimes,
    pythonVersion,
  ]);
  const python = join(runtimes, `cpython-${pythonVersion}-macos-aarch64-none`);
  const interpreter = join(python, "bin/python3.13");
  const site = join(stage, "engine-site");
  run(uv, [
    "pip",
    "install",
    "--no-build",
    "--python",
    interpreter,
    "--target",
    site,
    "--constraints",
    join(engine, "requirements.lock"),
    "--requirements",
    join(engine, "pyproject.toml"),
  ]);
  cpSync(join(engine, "src/argus"), join(site, "argus"), {
    recursive: true,
    filter: (file) => !/\/(?:__pycache__|\.DS_Store)$/.test(file),
  });

  await build({
    projectDir: appDir,
    targets: Platform.MAC.createTarget(["dir"], Arch.arm64),
    publish: "never",
    config: {
      appId: "dev.argus.review",
      productName: "ARGUS",
      copyright: openHandsBuilder.copyright,
      electronVersion: readFileSync(
        join(electronDist, "version"),
        "utf8",
      ).trim(),
      electronDist,
      directories: { output: packageStage },
      npmRebuild: openHandsBuilder.npmRebuild,
      asar: true,
      electronFuses: {
        runAsNode: false,
        enableNodeOptionsEnvironmentVariable: false,
        onlyLoadAppFromAsar: true,
      },
      files: ["**/*"],
      extraResources: [
        { from: python, to: "python" },
        { from: site, to: "engine-site" },
        { from: dist, to: "canvas-review" },
        {
          from: join(electronDist, "LICENSE"),
          to: "licenses/Electron-LICENSE",
        },
        {
          from: join(electronDist, "LICENSES.chromium.html"),
          to: "licenses/Chromium-LICENSES.html",
        },
      ],
      mac: {
        category: openHandsBuilder.mac.category,
        icon,
        identity: null,
        notarize: false,
      },
    },
  });
  const packaged = join(packageStage, "mac-arm64", "ARGUS.app");
  run("/usr/bin/codesign", ["--force", "--deep", "--sign", "-", packaged]);
  run("/usr/bin/codesign", ["--verify", "--deep", "--strict", packaged]);
  const bundle = join(output, "mac-arm64", "ARGUS.app");
  mkdirSync(join(output, "mac-arm64"), { recursive: true });
  if (existsSync(bundle)) renameSync(bundle, previous);
  try {
    renameSync(packaged, bundle);
  } catch (error) {
    if (existsSync(previous) && !existsSync(bundle)) {
      renameSync(previous, bundle);
    }
    throw error;
  }
  rmSync(previous, { recursive: true, force: true });
  console.log(`Local Apple Silicon app: ${bundle}`);
} finally {
  rmSync(stage, { recursive: true, force: true });
  // If restoration failed, retain the previous app for recovery.
  if (!existsSync(previous)) {
    rmSync(packageStage, { recursive: true, force: true });
  }
}
