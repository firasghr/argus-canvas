/** Native OpenHands Canvas window geometry, also used by ARGUS review. */
export function canvasWindowOptions(icon, webPreferences) {
  return {
    width: 1440,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    show: false,
    backgroundColor: "#0b0e14",
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    icon,
    webPreferences: {
      ...webPreferences,
      nodeIntegration: false,
      contextIsolation: true,
    },
  };
}
