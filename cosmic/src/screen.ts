const full = document.getElementById("full") as HTMLButtonElement;
const install = document.getElementById("install") as HTMLButtonElement;
const help = document.getElementById("installHelp")!;
const ios =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = () =>
  matchMedia("(display-mode: standalone), (display-mode: fullscreen)")
    .matches || (navigator as Navigator & { standalone?: boolean }).standalone;
type InstallEvent = Event & { prompt: () => Promise<unknown> };
let deferred: InstallEvent | undefined,
  installed = false;
function refresh() {
  full.hidden =
    !document.fullscreenEnabled ||
    (!!standalone() && !document.fullscreenElement);
  full.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen";
  install.hidden = installed || (!!standalone() && !document.fullscreenElement);
  if (install.hidden) help.hidden = true;
}
function hint() {
  help.hidden = false;
  help.textContent = ios
    ? "In Safari, tap Share → Add to Home Screen → Open as Web App. Launch from the icon."
    : "Select Install App or Add to Home Screen in your browser menu. Launch from the icon.";
}
export async function enterScreen() {
  if (!document.fullscreenEnabled || document.fullscreenElement || standalone())
    return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: "hide" });
  } catch {
    if (full.closest("dialog")?.open) hint();
    return;
  }
  try {
    await (
      screen.orientation as ScreenOrientation & {
        lock?: (v: string) => Promise<void>;
      }
    )?.lock?.("landscape");
  } catch {}
}
full.onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : enterScreen();
document.addEventListener("fullscreenchange", refresh);
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferred = e as InstallEvent;
  refresh();
});
window.addEventListener("appinstalled", () => {
  installed = true;
  refresh();
});
install.onclick = async () => {
  if (!deferred) {
    hint();
    return;
  }
  const offer = deferred;
  deferred = undefined;
  try {
    await offer.prompt();
  } catch {
    hint();
  }
};
refresh();
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js", { updateViaCache: "none" })
    .catch(() => {});
