import { arcadeKeys, assignKey, resolveKey } from "./keyboard";
import { input, el } from "./input";
import type { Game } from "./game";
import { guns } from "./combat";
import { types } from "./archipelago";
import { levels } from "./audio";
import "./console.css";

export const config = {
  mode: "Arcade",
  scale: 100,
  fov: 0,
  blur: true,
  hud: "Full",
  opacity: 100,
  size: 100,
  inset: 0,
  rise: 0,
  dodge: true,
  gyro: false,
  arcadeBindings: { ...arcadeKeys },
  bindings: {} as Record<string, string>,
};
const commands: Record<string, string> = {
  KeyW: "Thrust",
  KeyS: "Brake",
  KeyA: "Strafe left",
  KeyD: "Strafe right",
  KeyQ: "Roll left",
  KeyE: "Roll right",
  Space: "Climb",
  ControlLeft: "Descend",
  ShiftLeft: "Boost",
  KeyF: "Magnet",
  KeyR: "Scan",
  KeyV: "Next weapon",
  KeyT: "Hold / Cruise / Fast",
  KeyC: "Camera",
  Tab: "Inventory",
  KeyM: "Galaxy",
  KeyB: "Base",
  KeyH: "HUD",
  KeyP: "Photo",
};
function actionName(code: string) {
  if (config.mode === "Advanced") return commands[code];
  const legacy = config.mode === "Legacy";
  const steering: Record<string, string> = {
    KeyW: legacy ? "Pitch up" : "Hop / hold to pitch up",
    KeyS: "Pitch down",
    KeyA: "Turn left",
    KeyD: "Turn right",
    Space: "Fire",
    ControlLeft: "",
    KeyQ: "Evade left",
    KeyE: legacy ? "Magnet" : "Evade right",
    KeyF: legacy ? "" : "Magnet",
    KeyR: legacy ? "Evade right" : "Scan & face target",
  };
  return steering[code] ?? commands[code];
}

function activeBindings() {
  return config.mode === "Arcade" ? config.arcadeBindings : config.bindings;
}
export const keyName = (code: string) =>
  (activeBindings()[code] || code)
    .replace(/^Key|^(Shift|Control)Left$/g, "$1")
    .replace("Control", "Ctrl")
    .replace("ArrowUp", "↑")
    .replace("ArrowDown", "↓")
    .replace("ArrowLeft", "←")
    .replace("ArrowRight", "→");
let method = "",
  ps = false;
function use(next: string) {
  if (method !== next) {
    method = next;
    document.body.dataset.device = next;
    if (next !== "mouse" && document.pointerLockElement)
      document.exitPointerLock();
  }
}
export function wide() {
  return (
    (innerWidth >= 960 && matchMedia("(pointer:fine)").matches) ||
    Math.min(innerWidth, innerHeight) >= 600
  );
}
let gyroX = 0,
  gyroY = 0;
export function consoleSetup(
  settings: Partial<typeof config>,
  save: () => void,
  resize: () => void,
  profile: { profile: number },
  photo: () => void,
) {
  Object.assign(config, settings);
  // Import explicit pre-arrow remaps once without assigning two actions to one key.
  if (!settings.arcadeBindings)
    for (const [action, key] of Object.entries(config.bindings))
      assignKey(config.arcadeBindings, Object.keys(commands), action, key);
  use(matchMedia("(pointer:fine)").matches ? "mouse" : "touch");
  window.addEventListener(
    "pointerdown",
    (e) => use(e.pointerType === "mouse" ? "mouse" : "touch"),
    true,
  );
  window.addEventListener(
    "keydown",
    () => {
      if (wide() || !navigator.maxTouchPoints) use("mouse");
    },
    true,
  );
  const hud = document.createElement("div");
  hud.id = "instruments";
  hud.innerHTML =
    '<div id="scope"><div></div></div><div id="telemetry"></div><div id="bindings"></div>';
  document.querySelector("main")!.append(hud);
  const box = document.createElement("dialog");
  box.id = "tuning";
  box.innerHTML =
    '<header>FLIGHT DECK <button id="done">Done</button></header><section></section>';
  document.body.append(box);
  const section = box.querySelector("section")!;
  function add(title: string, field: HTMLElement) {
    const label = document.createElement("label");
    label.append(title, field);
    section.append(label);
  }
  function group(name: string) {
    const h = document.createElement("h3");
    h.textContent = name;
    section.append(h);
  }
  function apply() {
    Object.assign(settings, config);
    document.body.dataset.hud = config.hud;
    for (const [key, value] of Object.entries({
      fade: config.opacity / 100,
      padScale: config.size / 100,
      inset: config.inset + "px",
      rise: config.rise + "px",
    }))
      document.body.style.setProperty("--" + key, String(value));
  }
  function choice(
    name: string,
    options: string[],
    value: string,
    update: (value: string) => void,
  ) {
    const s = document.createElement("select");
    options.forEach((v) => s.add(new Option(v, v)));
    s.value = value;
    s.onchange = () => {
      update(s.value);
      apply();
      save();
      resize();
    };
    add(name, s);
  }
  function range(
    name: string,
    min: number,
    max: number,
    value: number,
    set: (v: number) => void,
  ) {
    const r = document.createElement("input");
    r.type = "range";
    r.min = String(min);
    r.max = String(max);
    r.value = String(value);
    const out = document.createElement("output");
    out.textContent = String(value);
    r.oninput = () => {
      set(+r.value);
      out.textContent = r.value;
      apply();
    };
    r.onchange = () => {
      save();
      resize();
    };
    add(name, r);
    r.after(out);
  }
  group("Flight & display");
  choice(
    "Classic controls",
    ["Arcade", "Advanced", "Legacy"],
    config.mode,
    (v) => {
      config.mode = v;
      refresh();
    },
  );
  choice("HUD", ["Full", "Minimal"], config.hud, (v) => (config.hud = v));
  const hudChoice = section.lastElementChild!.querySelector("select")!;
  const profiles = ["Auto", "Performance", "Balanced", "Ultra"];
  choice(
    "Graphics",
    profiles,
    profiles[profile.profile],
    (v) => (profile.profile = profiles.indexOf(v)),
  );
  const qualitySelector = section.lastElementChild!.querySelector("select")!;
  choice(
    "Speed blur",
    ["Off", "On"],
    config.blur ? "On" : "Off",
    (v) => (config.blur = v === "On"),
  );
  range("Resolution %", 60, 100, config.scale, (v) => (config.scale = v));
  range("FOV offset", -6, 22, config.fov, (v) => (config.fov = v));
  group("Touch layout");
  range("Opacity", 25, 100, config.opacity, (v) => (config.opacity = v));
  range("Size %", 80, 120, config.size, (v) => (config.size = v));
  range("Stick inset", 0, 96, config.inset, (v) => (config.inset = v));
  range("Stick lift", 0, 96, config.rise, (v) => (config.rise = v));
  choice(
    "Double tap evade",
    ["Off", "On"],
    config.dodge ? "On" : "Off",
    (v) => (config.dodge = v === "On"),
  );
  const gyro = document.createElement("button");
  gyro.textContent = "Enable tilt";
  config.gyro = false;
  gyro.onclick = async () => {
    try {
      if (config.gyro) {
        config.gyro = false;
        gyro.textContent = "Enable tilt";
        return;
      }
      const api = DeviceMotionEvent as typeof DeviceMotionEvent & {
        requestPermission?: () => Promise<string>;
      };
      if (
        api.requestPermission &&
        (await api.requestPermission()) !== "granted"
      )
        throw Error();
      config.gyro = true;
      gyro.textContent = "Disable tilt";
    } catch {
      gyro.textContent = "Unavailable";
    }
  };
  add("Gyroscope", gyro);
  window.addEventListener("devicemotion", (e) => {
    const rate = e.rotationRate;
    if (!config.gyro || method !== "touch" || !rate || !e.interval) return;
    const s =
      (screen.orientation?.angle ?? window.orientation) === -90 ||
      screen.orientation?.angle === 270
        ? -1
        : 1;
    gyroX += (rate.beta || 0) * s * Math.min(50, e.interval) * 0.000012;
    gyroY += (rate.gamma || 0) * s * Math.min(50, e.interval) * 0.000012;
  });
  group("Audio mix");
  for (const id of Object.keys(levels) as (keyof typeof levels)[])
    range(id, 0, 100, levels[id], (v) => (levels[id] = v));
  group("Classic key bindings");
  section.insertAdjacentHTML(
    "beforeend",
    "<p>Click to capture the mouse. Esc releases. Right click for precision, wheel or 1–7 to change weapon. Advanced adds strafe, roll and vertical thrust. Legacy keeps E magnet and Q/R evade.</p>",
  );
  const entries = new Map<string, HTMLButtonElement>();
  const refresh = () =>
    entries.forEach((b, k) => {
      b.textContent = keyName(k);
      const label = b.parentElement!;
      const name = actionName(k);
      label.firstChild!.textContent = name;
      label.hidden = !name;
    });
  for (const [code, name] of Object.entries(commands)) {
    const b = document.createElement("button");
    entries.set(code, b);
    b.onclick = () => (b.textContent = "Press key");
    b.onblur = refresh;
    b.onkeydown = (e) => {
      if (b.textContent !== "Press key" || e.code === "Escape") return;
      e.stopPropagation();
      e.preventDefault();
      if (!/^(Key[A-Z]|Space|ShiftLeft|ControlLeft|Tab|Arrow\w+)$/.test(e.code))
        return;
      assignKey(activeBindings(), Object.keys(commands), code, e.code);
      refresh();
      apply();
      save();
    };
    add(name, b);
  }
  refresh();
  const reset = document.createElement("button");
  reset.textContent = "Reset keys";
  reset.onclick = () => {
    if (config.mode === "Arcade") config.arcadeBindings = { ...arcadeKeys };
    else config.bindings = {};
    refresh();
    apply();
    save();
  };
  section.append(reset);
  el("done").onclick = () => box.close();
  el("customize").onclick = () => {
    hudChoice.value = config.hud;
    qualitySelector.value = profiles[profile.profile];
    box.showModal();
  };
  el("photo").onclick = photo;
  apply();
}
export function translate(code: string) {
  return resolveKey(activeBindings(), code);
}
let previous: boolean[] = [],
  lastPulse = 0;
export function poll(
  enabled: boolean,
  action: (code: string) => void,
  g: Game,
  vibe: boolean,
) {
  input.padX = input.padY = input.padFire = input.padAim = 0;
  if (enabled && config.gyro) {
    input.dx += gyroX;
    input.dy += gyroY;
  }
  gyroX = gyroY = 0;
  let pad: Gamepad | null | undefined;
  try {
    pad = navigator.getGamepads?.().find((p) => p?.mapping === "standard");
  } catch {
    return;
  }
  if (!pad) {
    if (method === "pad")
      use(matchMedia("(pointer:fine)").matches ? "mouse" : "touch");
    previous = [];
    return;
  }
  const down = pad.buttons.map((b) => b.pressed),
    tap = (i: number) => down[i] && !previous[i];
  const axis = (i: number) =>
    Math.sign(pad.axes[i]) * Math.max(0, (Math.abs(pad.axes[i]) - 0.16) / 0.84);
  if (down.some(Boolean) || [0, 1, 2, 3].some((i) => axis(i))) use("pad");
  if (document.body.classList.contains("photoMode")) {
    if (tap(1) || tap(9))
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape" }));
    previous = down;
    return;
  }
  ps = /playstation|dualsense|dualshock|054c|wireless controller/i.test(pad.id);
  const panel =
    document.querySelector("#tuning[open]") ||
    Array.from(document.querySelectorAll("dialog[open]")).pop() ||
    (!el("home").hidden ? el("home") : null);
  if (panel) {
    const items = Array.from(
      panel.querySelectorAll<HTMLElement>("button:enabled,select,input"),
    ).filter((b) => b.offsetWidth);
    const current = document.activeElement as HTMLElement,
      index = items.indexOf(current);
    const dir = tap(13) || tap(15) ? 1 : tap(12) || tap(14) ? -1 : 0;
    if (
      dir &&
      (tap(14) || tap(15)) &&
      (current instanceof HTMLSelectElement ||
        (current instanceof HTMLInputElement && current.type === "range"))
    ) {
      if (current instanceof HTMLSelectElement)
        current.selectedIndex = Math.max(
          0,
          Math.min(current.length - 1, current.selectedIndex + dir),
        );
      else current.stepUp(dir);
      current.dispatchEvent(new Event("input"));
      current.dispatchEvent(new Event("change"));
    } else if (dir && items.length)
      items[(index + dir + items.length) % items.length].focus();
    if (tap(0)) (items[index] || items[0])?.click();
    if (tap(1) || tap(9)) {
      if (panel.id === "menu") el("resume").click();
      else if (panel === el("tuning")) (panel as HTMLDialogElement).close();
      else if (
        panel instanceof HTMLDialogElement &&
        panel.dispatchEvent(new Event("cancel", { cancelable: true }))
      )
        panel.close();
    }
  } else if (enabled && method === "pad") {
    input.padX = axis(0);
    input.padY = axis(1);
    input.padFire = +down[7];
    input.padAim = +down[6];
    input.lookX = axis(2);
    input.lookY = axis(3);
    for (const [i, id] of [
      [9, "pause"],
      [0, "boost"],
      [2, "mag"],
      [1, "KeyT"],
      [4, "prev"],
      [5, "KeyV"],
      [3, "scan"],
      [8, "map"],
      [14, "left"],
      [15, "right"],
      [12, "camera"],
      [13, "loot"],
    ] as const)
      if (tap(i)) action(id);
    if (vibe && g.rumble > 0.05 && performance.now() - lastPulse > 200) {
      lastPulse = performance.now();
      pad.vibrationActuator
        ?.playEffect?.("dual-rumble", {
          duration: 120,
          weakMagnitude: 0.35,
          strongMagnitude: 0.5,
        })
        .catch(() => {});
    }
  }
  previous = down;
}
export function instruments(g: Game) {
  const u = g.space,
    h = el("instruments");
  h.hidden = method === "touch" || !u;
  if (h.hidden || !u || config.hud === "Minimal") return;
  const scope = el("scope").firstElementChild!,
    inv = g.rot.clone().invert();
  let dots = "";
  function plot(p: typeof g.pos, color: string) {
    const d = p.clone().sub(g.pos).applyQuaternion(inv),
      r = Math.max(70, Math.hypot(d.x, d.z));
    dots +=
      '<i style="left:' +
      (50 + (44 * d.x) / r) +
      "%;top:" +
      (50 + (44 * d.z) / r) +
      "%;color:" +
      color +
      '"></i>';
  }
  for (const [b, s] of u.sites)
    if (!s.done && b.cells.size) plot(b.p, "#ffd369");
  if (u.target) plot(u.target.p, "#86ffff");
  if (u.enemy) plot(u.enemy.p, "#ff456d");
  scope.innerHTML = dots;
  const target = u.target,
    site = target && u.sites.get(target);
  el("telemetry").textContent =
    g.speed.toFixed(1) +
    " m/s   •   " +
    (target
      ? (target === u.enemy ? "Hostile" : site ? types[site.kind] : "Signal") +
        "   " +
        Math.round(target.p.distanceTo(g.pos)) +
        " m"
      : "Scanning");
  const pad = method === "pad",
    legacy = config.mode === "Legacy";
  const labels = pad
    ? ps
      ? ["R2", "L2", "✕", "□", "△", "L1/R1", "Share"]
      : ["RT", "LT", "A", "X", "Y", "LB/RB", "View"]
    : [
        config.mode === "Arcade" ? keyName("Space") : "LMB",
        "RMB",
        keyName("ShiftLeft"),
        keyName(legacy ? "KeyE" : "KeyF"),
        keyName("KeyR"),
        config.mode === "Arcade" ? keyName("KeyV") : "1–7",
        keyName("KeyM"),
      ];
  const id = [
    guns[g.gun].name,
    "Precision",
    g.boost ? g.boost.toFixed(1) + "s" : "Boost",
    g.mag ? g.mag.toFixed(1) + "s" : "Magnet",
    legacy && !pad ? "Evade" : "Scan",
    "Weapons",
    "Galaxy",
  ];
  const line = id
    .map((v, i) => "<span><b>" + labels[i] + "</b> " + v + "</span>")
    .join("");
  const bar = el("bindings");
  if (bar.innerHTML !== line) bar.innerHTML = line;
}

export function showKeys(back?: () => void) {
  const guide = el("keyGuide") as HTMLDialogElement;
  el("keyMode").textContent = "CLASSIC  /  " + config.mode.toUpperCase();
  el("keyTip").textContent =
    config.mode === "Advanced"
      ? "Use the mouse to steer. Space climbs. Hold left click to fire."
      : "Your ship cruises automatically. Steer with " +
        ["KeyA", "KeyW", "KeyS", "KeyD"].map(keyName).join(" ") +
        " or the mouse. Hold " +
        keyName("Space") +
        " to drill.";
  const list = el("keyGroups");
  list.replaceChildren();
  function group(name: string, codes: string[], extra: string[][] = []) {
    const section = document.createElement("section");
    const title = document.createElement("h3");
    title.textContent = name;
    section.append(title);
    for (const [key, action] of [
      ...codes.map((code) => [keyName(code), actionName(code)]),
      ...extra,
    ]) {
      if (!action) continue;
      const row = document.createElement("div"),
        cap = document.createElement("kbd");
      cap.textContent = key;
      row.append(cap, action);
      section.append(row);
    }
    list.append(section);
  }
  if (config.mode === "Arcade") {
    group(
      "Movement",
      ["KeyA", "KeyD", "KeyW", "KeyS", "Space", "KeyT"],
      [
        ["Left click", "Fire & capture mouse"],
        ["Right click", "Precision aim"],
      ],
    );
    group(
      "Actions",
      ["KeyQ", "ShiftLeft", "KeyE", "KeyF", "KeyR", "KeyV"],
      [
        ["1–7", "Select weapon"],
        ["Wheel", "Cycle weapons"],
      ],
    );
  } else {
    group("Flight", [
      "KeyW",
      "KeyS",
      "KeyA",
      "KeyD",
      "KeyQ",
      "Space",
      "ControlLeft",
      "ShiftLeft",
      "KeyT",
      ...(config.mode === "Advanced" ? ["KeyE"] : []),
    ]);
    group(
      "Tools & weapons",
      ["KeyF", "KeyR", "KeyV", ...(config.mode === "Advanced" ? [] : ["KeyE"])],
      [
        ["1–7", "Select weapon"],
        ["Wheel", "Cycle weapons"],
        ["Left click", "Fire & capture mouse"],
        ["Right click", "Precision aim"],
      ],
    );
  }
  group(
    "Navigation",
    ["KeyM", "KeyB", "Tab", "KeyC", "KeyH", "KeyP"],
    [
      ["Esc", "Release mouse / pause"],
      ["F1", "Keyboard guide"],
    ],
  );
  guide.onclose = () => {
    if (!document.hidden && innerWidth > innerHeight) back?.();
  };
  guide.showModal();
  guide.scrollTop = 0;
}
