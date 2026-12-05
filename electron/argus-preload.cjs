const { contextBridge, ipcRenderer } = require("electron");

let fullScreen = Boolean(ipcRenderer.sendSync("argus:full-screen"));
const listeners = new Set();
ipcRenderer.on("argus:full-screen-changed", (_event, value) => {
  fullScreen = Boolean(value);
  listeners.forEach((listener) => listener(fullScreen));
});

// Presentation state only. Secrets and service management stay in main.
contextBridge.exposeInMainWorld("desktopShell", {
  platform: process.platform,
  managedReview: true,
  isFullScreen: () => fullScreen,
  onFullScreenChange(callback) {
    listeners.add(callback);
    return () => listeners.delete(callback);
  },
});
