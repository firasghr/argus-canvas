import { app, BrowserWindow, dialog, ipcMain, Menu, session } from "electron";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { canvasWindowOptions } from "./lib/canvas-window.mjs";
import {
  authorizesReviewRequest,
  matchesReviewOrigin,
} from "./lib/argus-review-policy.mjs";
import {
  privateDataDirectory,
  startReview,
} from "./lib/argus-review-service.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const icon = app.isPackaged
  ? join(here, "build-resources", "icon.png")
  : undefined;
const retryUrl = pathToFileURL(join(here, "retry-local-review")).href;
const quitUrl = pathToFileURL(join(here, "quit-local-review")).href;
let view;
let splash;
let review;
let draining;
let restarting = false;
let quitting = false;

function connectionStatus(label) {
  const item = Menu.getApplicationMenu()?.getMenuItemById("review-status");
  if (item) item.label = label;
}

function splashStatus(message, failed = false) {
  return splash?.webContents
    .executeJavaScript(
      `
    window.__setLoadingStatus(${JSON.stringify(message)});
    document.body.classList.toggle("argus-failed", ${failed});
  `,
    )
    .catch(() => undefined);
}

async function showSplash() {
  if (splash && !splash.isDestroyed()) return;
  splash = new BrowserWindow({
    width: 520,
    height: 360,
    center: true,
    resizable: false,
    frame: false,
    backgroundColor: "#0b0e14",
    show: false,
    icon,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      devTools: false,
    },
  });
  splash.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  splash.webContents.on("will-navigate", (event, url) => {
    event.preventDefault();
    if (url === quitUrl) app.quit();
    if (url === retryUrl) void restartReview();
  });
  const current = splash;
  current.on("closed", () => {
    if (current === splash) {
      splash = undefined;
      app.quit();
    }
  });
  await current.loadFile(join(here, "loading.html"));
  if (current === splash) current.show();
}

function closeSplash() {
  const old = splash;
  splash = undefined;
  old?.destroy();
}

function closeView() {
  const old = view;
  view = undefined;
  old?.destroy();
}

ipcMain.on("argus:full-screen", (event) => {
  event.returnValue = event.sender === view?.webContents && view.isFullScreen();
});

async function openCanvas(origin, owner) {
  const isolated = session.fromPartition(`argus-review-${randomUUID()}`);
  await isolated.setProxy({ mode: "direct" });
  isolated.setPermissionRequestHandler((_contents, _permission, callback) =>
    callback(false),
  );
  isolated.setPermissionCheckHandler(() => false);
  const window = new BrowserWindow(
    canvasWindowOptions(icon, {
      session: isolated,
      preload: join(here, "argus-preload.cjs"),
      sandbox: true,
      devTools: false,
    }),
  );
  const contents = window.webContents;
  view = window;
  const targetFilter = { urls: ["<all_urls>"] };
  isolated.webRequest.onBeforeRequest(targetFilter, ({ url }, done) => {
    const localExport = url.startsWith(`blob:${origin}/`);
    done({ cancel: !localExport && !matchesReviewOrigin(url, origin) });
  });
  isolated.webRequest.onBeforeSendHeaders(targetFilter, (details, done) => {
    const headers = details.requestHeaders;
    if (owner.active && authorizesReviewRequest(details, origin, contents.id)) {
      for (const key of Object.keys(headers)) {
        if (key.toLowerCase() === "authorization") delete headers[key];
      }
      headers.Authorization = `Bearer ${owner.token}`;
    }
    done({ requestHeaders: headers });
  });
  contents.setWindowOpenHandler(() => ({ action: "deny" }));
  contents.on("will-attach-webview", (event) => event.preventDefault());
  contents.on("will-frame-navigate", (event) => {
    if (!event.isMainFrame || !matchesReviewOrigin(event.url, origin))
      event.preventDefault();
  });
  contents.on("will-redirect", (event, url) => {
    if (!matchesReviewOrigin(url, origin)) event.preventDefault();
  });
  for (const event of ["enter-full-screen", "leave-full-screen"]) {
    window.on(event, () =>
      contents.send("argus:full-screen-changed", window.isFullScreen()),
    );
  }
  window.on("closed", () => {
    isolated.webRequest.onBeforeRequest(null);
    isolated.webRequest.onBeforeSendHeaders(null);
    if (view === window) {
      view = undefined;
      app.quit();
    }
  });
  await window.loadURL(origin);
  if (quitting || !owner.active || view !== window)
    throw new Error("Local review stopped while Canvas was loading.");
  closeSplash();
  window.show();
  window.maximize();
}

async function reportFailure(message) {
  if (quitting) return;
  connectionStatus("Local Engine disconnected");
  await showSplash();
  await splashStatus(message, true);
}

async function restartReview() {
  if (restarting || quitting) return;
  restarting = true;
  connectionStatus("Connecting to local Engine…");
  const previous = review;
  review = undefined;
  closeView();
  draining = previous?.stop();
  try {
    await showSplash();
    await splashStatus("Opening the private review database…");
    await draining;
    if (quitting) return;
    const root = process.resourcesPath;
    const child = startReview({
      data: app.getPath("userData"),
      ...(app.isPackaged
        ? {
            python: join(root, "python", "bin", "python3.13"),
            site: join(root, "engine-site"),
            canvas: join(root, "canvas-review"),
          }
        : JSON.parse(readFileSync(join(here, "development.json"), "utf8"))),
    });
    review = child;
    child.finished.then(() => {
      if (review !== child || quitting || restarting) return;
      review = undefined;
      closeView();
      void reportFailure("Local review disconnected. Try starting it again.");
    });
    const origin = await child.ready;
    const probe = await fetch(`${origin}/review-api/selection`, {
      headers: { Authorization: `Bearer ${child.token}` },
      redirect: "error",
      signal: AbortSignal.timeout(3000),
    });
    if (!probe.ok) throw new Error("Local review could not authenticate.");
    await probe.body?.cancel();
    await splashStatus("Opening Canvas…");
    if (!quitting) {
      await openCanvas(origin, child);
      connectionStatus("Local Engine connected · Review only");
    }
  } catch (error) {
    const child = review;
    review = undefined;
    closeView();
    draining = child?.stop();
    await draining;
    await reportFailure(
      error.message === "fetch failed" || error.name === "TimeoutError"
        ? "The local Engine did not respond. Retry local review or quit and check the Engine installation."
        : error.message,
    );
  } finally {
    draining = undefined;
    restarting = false;
  }
}

try {
  app.setPath(
    "userData",
    privateDataDirectory(
      process.env.ARGUS_DESKTOP_DATA_DIR ??
        join(
          app.getPath("appData"),
          app.isPackaged ? "ARGUS" : "ARGUS Development",
        ),
    ),
  );
} catch {
  dialog.showErrorBox(
    "ARGUS could not start",
    "ARGUS requires a private, current-user-only application data directory.",
  );
  app.exit(1);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => (view ?? splash)?.focus());
  // Recovery replaces the last window. A user closing the Canvas window is
  // handled by its own `closed` listener and still shuts down the service.
  app.on("window-all-closed", () => {});
  app.on("before-quit", (event) => {
    if (quitting) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    quitting = true;
    closeView();
    closeSplash();
    Promise.all([draining, review?.stop()]).finally(() => app.exit(0));
  });
  for (const signal of ["SIGTERM", "SIGINT"])
    process.on(signal, () => app.quit());
  app.whenReady().then(() => {
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([
        {
          label: "ARGUS",
          submenu: [
            {
              id: "review-status",
              enabled: false,
              label: "Connecting to local Engine…",
            },
            { role: "about" },
            { type: "separator" },
            {
              id: "restart-review",
              label: "Restart Local Review",
              click: () => void restartReview(),
            },
            { type: "separator" },
            { role: "quit" },
          ],
        },
        { role: "editMenu" },
        { role: "windowMenu" },
      ]),
    );
    return restartReview();
  });
}
