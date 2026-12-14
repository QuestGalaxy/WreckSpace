export const el = (id: string) => document.getElementById(id)!;
export const keys = new Set<string>();
export const input = {
  aim: false,
  padX: 0,
  padY: 0,
  padFire: 0,
  padAim: 0,
  lookX: 0,
  lookY: 0,
  advanced: false,
  x: 0,
  y: 0,
  dx: 0,
  dy: 0,
  fire: false,
  ax: 0,
  ay: 0,
  cancelled: false,
};
const fingers = new Map<number, { id: string; x: number; y: number }>();
export function clear() {
  if (document.pointerLockElement) document.exitPointerLock();
  fingers.clear();
  keys.clear();
  Object.assign(input, {
    aim: false,
    padX: 0,
    padY: 0,
    padFire: 0,
    padAim: 0,
    lookX: 0,
    lookY: 0,
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    fire: false,
    ax: 0,
    ay: 0,
    cancelled: false,
  });
  el("stick").style.translate = "";
  el("knob").style.transform = "";
}
export function bind(
  action: (id: string) => void,
  enabled: () => boolean,
  remap: (code: string) => string,
  dodge: () => boolean,
) {
  const surface = document.querySelector("canvas")!;
  surface.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener(
    "wheel",
    (e) => {
      if (enabled() && e.deltaY && !e.ctrlKey) {
        e.preventDefault();
        action(e.deltaY > 0 ? "KeyV" : "prev");
      }
    },
    { passive: false },
  );
  document.addEventListener("mousemove", (e) => {
    if (document.pointerLockElement === surface && enabled()) {
      input.dx += e.movementX / innerHeight;
      input.dy += e.movementY / innerHeight;
    }
  });
  window.addEventListener("mousedown", (e) => {
    if (!enabled() || !document.pointerLockElement) return;
    if (e.button === 2) input.aim = true;
    if (e.button === 0) {
      action("mouse");
      input.fire = true;
    }
  });
  window.addEventListener("mouseup", (e) => {
    if (e.button === 2) input.aim = false;
    if (e.button === 0 && document.pointerLockElement) input.fire = false;
  });
  document.addEventListener("pointerlockchange", () => {
    if (!document.pointerLockElement) {
      input.aim = input.fire = false;
      fingers.clear();
    }
  });

  function move(e: PointerEvent) {
    if (document.pointerLockElement) return;
    const f = fingers.get(e.pointerId);
    if (!f) return;
    if (f.id === "fire" && document.body.classList.contains("prime")) {
      input.ax = Math.min(
        1,
        Math.max(-1, (e.clientX - f.x) / (innerHeight * 0.14)),
      );
      input.ay = Math.min(
        1,
        Math.max(-1, (f.y - e.clientY) / (innerHeight * 0.14)),
      );
    } else if (f.id === "stick") {
      const r = el("stick").getBoundingClientRect(),
        x = e.clientX - r.left - r.width / 2,
        y = e.clientY - r.top - r.height / 2,
        t = Math.max(r.width * 0.33, Math.hypot(x, y));
      input.x = x / t;
      input.y = y / t;
      el("knob").style.transform =
        "translate(" + (x / t) * 85 + "%," + (y / t) * 85 + "%)";
    } else if (f.id === "look" || f.id === "mouse") {
      input.dx += (e.clientX - f.x) / innerHeight;
      input.dy += (e.clientY - f.y) / innerHeight;
      f.x = e.clientX;
      f.y = e.clientY;
    }
  }
  let lastTap = 0,
    side = 0;
  window.onpointerdown = (e) => {
    if (
      enabled() &&
      e.button === 2 &&
      e.pointerType === "mouse" &&
      !(e.target as Element).closest("button")
    ) {
      input.aim = true;
      return;
    }
    if (!enabled() || e.button !== 0 || (e.target as HTMLElement).closest("a"))
      return;
    if (
      (e.target as Element).closest(
        "#pilotControls,#classicWeapon,#flightTools,#endTrial,#fiction,#novel",
      )
    )
      return;
    const left = document.body.classList.contains("lefty");
    const dynamic =
      document.body.classList.contains("dynamic") &&
      e.pointerType === "touch" &&
      e.clientY > innerHeight * 0.52 &&
      (left ? innerWidth - e.clientX : e.clientX) < innerWidth * 0.31;
    const target =
      (e.target as HTMLElement).closest("button") ||
      (dynamic ? el("stick") : document.querySelector("canvas")!);
    const id = target.id || (e.pointerType === "mouse" ? "mouse" : "look");
    if (id === "navMap" || id === "cruise") return;
    if (id === "round" || id === "pause" || id === "mods") return;
    if (id === "stick") {
      if (
        dynamic &&
        e.target !== target &&
        !target.contains(e.target as Node)
      ) {
        const r = target.getBoundingClientRect();
        target.style.translate =
          Math.max(r.width / 2, Math.min(innerWidth - r.width / 2, e.clientX)) -
          r.left -
          r.width / 2 +
          "px " +
          (Math.min(innerHeight - r.height / 2, e.clientY) -
            r.top -
            r.height / 2) +
          "px";
      }
      const box = target.getBoundingClientRect(),
        next = Math.sign(e.clientX - box.left - box.width / 2);
      if (
        dodge() &&
        next === side &&
        performance.now() - lastTap < 315 &&
        Math.abs(e.clientX - box.left - box.width / 2) > box.width * 0.18
      )
        action(next < 0 ? "left" : "right");
      lastTap = performance.now();
      side = next;
    }
    action(id);
    if (id === "mouse" && surface.requestPointerLock) {
      try {
        surface.requestPointerLock()?.catch(() => {});
      } catch {}
    }
    if (id !== "mouse") target.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { id, x: e.clientX, y: e.clientY });
    if (id === "fire" || id === "mouse") input.fire = true;
    move(e);
  };
  window.onpointermove = move;
  function release(e: PointerEvent) {
    if (document.pointerLockElement) return;
    if (e.button === 2) input.aim = false;
    if (fingers.get(e.pointerId)?.id === "stick") {
      input.x = input.y = 0;
      el("stick").style.translate = "";
      el("knob").style.transform = "";
    }
    if (fingers.get(e.pointerId)?.id === "fire") {
      input.ax = input.ay = 0;
      input.cancelled = e.type !== "pointerup";
    }
    fingers.delete(e.pointerId);
    input.fire = [...fingers.values()].some((f) =>
      ["fire", "mouse"].includes(f.id),
    );
  }
  window.onpointerup = window.onpointercancel = release;
  document.addEventListener("lostpointercapture", release);
  window.onkeydown = (e) => {
    if (
      e.code === "Space" &&
      enabled() &&
      !document.querySelector("dialog[open]")
    )
      e.preventDefault();
    if (
      document.querySelector("dialog[open]:not(#menu)") ||
      e.repeat ||
      document.getElementById("draft")?.hasAttribute("open")
    )
      return;
    if (e.code === "Escape") {
      e.preventDefault();
      action("pause");
      return;
    }
    if (!enabled()) return;
    if (
      e.altKey ||
      (e.ctrlKey && e.code !== "ControlLeft" && !keys.has("ControlLeft")) ||
      e.metaKey
    )
      return;
    const code = remap(e.code);
    if (
      e.code.startsWith("Arrow") ||
      e.code === "Tab" ||
      code === "Space" ||
      code === "Tab"
    )
      e.preventDefault();
    if (!code) return;
    keys.add(code);
    action(code === "ShiftLeft" || code === "ShiftRight" ? "boost" : code);
  };
  window.onkeyup = (e) => keys.delete(remap(e.code));
  return action;
}
