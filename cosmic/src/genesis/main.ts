import { examine } from "./specimen";
import { speciesName } from "./reborn";
import {
  records,
  setCourse,
  nextPages,
  badges,
  thresholds,
  weatherNames,
} from "./journal";
import { provinces } from "./continents";
import {
  orbitPlanet,
  known,
  signalsFor,
  investigate,
  interact,
  objective,
  rune,
} from "./wilds";
import { secrets } from "./reborn";
import {
  guide,
  trace,
  scan,
  upgradePip,
  sites as zones,
  items,
  values,
  grades,
} from "./expedition";
import { works, cost, benefits, construct, summit, center } from "./crown";
import { chart, market, initial, range } from "./atlas";
import { systems, eventStatus, deliver, upgrade, nearest } from "./galaxy";
import { prepareTerrain } from "./prepare";
import { regionAt } from "./regions";
import { Vector3 as V } from "three";
import { weather, valleyStart, valleyExit } from "./frontier";
import { enterScreen } from "../screen";
import { sound, score, hum, mix, levels } from "../audio";
import { Flight, idle, type Save } from "./sim";
import {
  signals,
  builds,
  colors,
  costs,
  dock,
  lengths,
  names,
  sites,
  total,
} from "./world";
import { createScene } from "./scene";
import { palette } from "../vox";
const $ = (id: string) => document.getElementById(id)!;
const panel = $("panel") as HTMLDialogElement,
  play = $("play") as HTMLButtonElement;
const query = new URLSearchParams(location.search);
const recentSlot = "wreckspace.universe.recentSlot";
let slot = query.get("slot");
if (slot === null && query.has("resume")) {
  try {
    slot =
      localStorage.getItem(recentSlot) ??
      (localStorage.getItem("wreckspace.universe.genesis.v1") ? null : "12");
  } catch {}
}
const alternate =
  slot === "2" ||
  slot === "3" ||
  slot === "4" ||
  slot === "5" ||
  slot === "6" ||
  slot === "7" ||
  slot === "8" ||
  slot === "9" ||
  slot === "10" ||
  slot === "11" ||
  slot === "12";
const saveKey =
  "wreckspace.universe.genesis.v1" + (alternate ? "." + slot : "");
let previous: Save | undefined,
  failed = false,
  conflict = false;
try {
  const raw = localStorage.getItem(saveKey);
  if (raw) previous = JSON.parse(raw);
} catch {
  failed = true;
}
await prepareTerrain();
const f = new Flight(previous),
  s = f.s;
const ex = s.expedition;
if ((slot === "9" || slot === "10" || slot === "11") && !previous) {
  ex.expanded = slot === "11";
  ex.enabled = ex.launch = true;
  ex.gate = 1;
  f.descend();
  s.auto = false;
  s.pitch = -0.31;
  f.orient();
  f.animate(0);
}
if (slot === "12" && !previous) {
  ex.reborn = ex.enabled = ex.expanded = true;
  f.descend();
  ex.target = 1;
  f.p.copy(zones[1].stop);
  f.p.y += 3;
  s.auto = false;
  s.yaw = 0.34;
  s.pitch = -Math.atan2(7, 58);
  f.orient();
  f.animate(0);
  f.navigate();
}
const mystery = signalsFor(f);
document.body.classList.toggle("reborn", ex.reborn);
if (slot === "8" && !previous) f.descend();
const { draw, view, canvas, profile, orbit, timeScale } = createScene(f);
const input = { ...idle },
  keys = new Set<string>();
let active = false,
  started = false,
  muted = false,
  lastSave = 0,
  msgUntil = 0,
  last = 0;
let freeLook = false;
let quality = matchMedia("(pointer:coarse)").matches ? 0 : 1;
const settingsKey = "wreckspace.flight.41";
try {
  const opts = JSON.parse(localStorage.getItem(settingsKey) || "{}");
  if ([0, 1, 2, 3, 4].includes(opts.quality)) quality = opts.quality;
  if ([0.65, 1, 1.35].includes(opts.sensitivity))
    f.sensitivity = opts.sensitivity;
  f.assist = opts.assist !== false;
  freeLook = opts.freeLook === true;
} catch {}
profile(quality);
levels.Music = 35;
levels.Engine = 50;
function save() {
  if (!started || conflict) return;
  try {
    localStorage.setItem(saveKey, JSON.stringify(f.save()));
    lastSave = s.clock;
    f.dirty = false;
    failed = false;
  } catch {
    failed = true;
    lastSave = s.clock;
    f.dirty = false;
  }
}
function notice(text: string) {
  $("toast").textContent = text;
  msgUntil = s.clock + 2.1;
}
f.notice = notice;
function reset() {
  keys.clear();
  orbit.held = false;
  Object.assign(input, idle);
  $("stick").firstElementChild!.setAttribute("style", "");
  document
    .querySelectorAll(".active")
    .forEach((e) => e.classList.remove("active"));
}
let disposeModel: (() => void) | undefined,
  specimen = 0;
function resume() {
  disposeModel?.();
  disposeModel = undefined;
  if (conflict) {
    location.reload();
    return;
  }
  if (f.wreck) {
    open("wreck");
    return;
  }
  panel.close();
  reset();
  active = true;
  last = performance.now();
  sound(!muted);
  $("flight").hidden = false;
}
play.onclick = () => {
  if (matchMedia("(pointer:coarse)").matches) void enterScreen();
  started = true;
  try {
    localStorage.setItem(recentSlot, alternate ? slot! : "default");
  } catch {}
  ex.launch = false;
  f.dirty = true;
  $("start").hidden = true;
  resume();
  if (!previous) msgUntil = s.crown.tour ? 12 : 3;
};
const button = (id: string, label: string, main = false, disabled = false) =>
  '<button data-act="' +
  id +
  '" ' +
  (main ? 'class="gold" ' : "") +
  (disabled ? "disabled" : "") +
  ">" +
  label +
  "</button>";
function amounts(bank: number[]) {
  return (
    '<div class="resources">' +
    bank
      .map(
        (v, i) =>
          '<span><b style="color:#' +
          palette[colors[i]].toString(16).padStart(6, "0") +
          '">' +
          v +
          "</b>" +
          names[i] +
          "</span>",
      )
      .join("") +
    "</div>"
  );
}
const describe = (a: number[]) =>
  a
    .map((c, i) => (c ? c + " " + names[i] : ""))
    .filter(Boolean)
    .join(" + ");
let selected = 0,
  angle = 0;
function atlas() {
  selected = initial(f);
  open("atlas");
}
function cruise() {
  s.auto = false;
  s.galaxy.cruise = !s.galaxy.cruise;
  notice(s.galaxy.cruise ? "Cruise on  ·  Steer freely" : "Cruise off");
  f.dirty = true;
}
function follow() {
  if (s.crown.tour) {
    if (ex.enabled) {
      if (ex.trackingPage >= 0) {
        setCourse(f, ex.trackingPage);
        return;
      }
      if (ex.signal >= 0) {
        investigate(f);
        return;
      }
      guide(f, ex.target);
      return;
    }
    f.descend(false);
    return;
  }
  if (s.galaxy.dest >= 0) f.course(s.galaxy.dest);
  else f.track(s.target);
}
function open(kind: string) {
  disposeModel?.();
  disposeModel = undefined;
  reset();
  save();
  active = false;
  sound(false);
  $("flight").hidden = true;
  panel.dataset.kind = kind;
  $("screenOptions").hidden = kind !== "pause";
  let title = "",
    sub = "Aurora  /  Cloudfall",
    body = "",
    actions = "";
  const back = button("back", "Resume flight");
  if (conflict) {
    title = "Flight open in another tab";
    body = "<p>Reload the latest save before continuing here.</p>";
    actions = button("back", "Reload", true);
  } else if (kind === "pause") {
    title = "Flight paused";
    sub = failed ? "Storage unavailable" : "Saved on this device";
    body =
      "<p>Genesis &nbsp; · &nbsp; " +
      s.stored +
      " cubes delivered &nbsp; · &nbsp; " +
      s.stars +
      "/16 flux</p>";
    actions =
      button("back", "Resume flight", true) +
      '<div class="split">' +
      (ex.reborn ? button("photo", "Photo mode") : "") +
      button("map", "Navigation") +
      button("guide", "Controls") +
      button("sound", muted ? "Sound off" : "Sound on") +
      button("recover", "Rescue") +
      button(
        "quality",
        "Graphics · " +
          ["Auto", "High", "Ultra", "Mobile", "Desktop Ultra"][quality],
      ) +
      button(
        "sensitivity",
        "Steer · " +
          (f.sensitivity === 1
            ? "Normal"
            : f.sensitivity < 1
              ? "Soft"
              : "Fast"),
      ) +
      button("assist", "Pilot assist · " + (f.assist ? "On" : "Off")) +
      button("camera", freeLook ? "Drag · Look" : "Drag · Aim") +
      "</div>";
  } else if (kind === "guide") {
    title = "Flight controls";
    body =
      "<p>Arrows or left stick turn the ship. Hold the double arrow or E to fly, S to reverse and W to boost. Choose Drag · Look in Pause to look around without steering. In Aim, drag the sky to steer or tap a rock to fire. Space or the crosshair fires cubes.</p><p>P opens PIP-01 and surface routes. In Photo mode tap anywhere or press Esc to exit. R parks the ship. Q toggles autopilot. A opens the galaxy chart. C toggles free cruise. Brake to stop cruise. Hold boost in deep space to charge warp. Choose Honeycore and Descend to reach Crown Valley. Jump to a system or fly there. Enter the glowing ring for credits and trade near the port. D uses the lower action. Esc pauses. Steering cancels autopilot. Double-tap left or right on the stick or arrows to dodge for 15 boost. Pilot assist slows before obstacles and helps aim at seams.</p><p>Break glowing seams. Nearby loot flies into your hold. Fire through the gold targets inside rings for overdrive. Collect 8 flux to unlock pink trails.</p>";
    actions = back;
  } else if (kind === "specimen") {
    title = speciesName(specimen);
    sub =
      zones[Math.floor(specimen / 6)].name +
      " · " +
      ex.species.length +
      " / 60";
    body =
      '<canvas id="model" aria-label="Rotate specimen with drag or arrow keys" tabindex="0"></canvas><p>Drag or use arrow keys to rotate</p>';
    actions = button("journal", "Back to journal", true) + back;
  } else if (kind === "journal") {
    title = "Explorer’s journal";
    sub =
      "Honeycore  /  Rank " +
      (1 + ex.perks) +
      "  ·  " +
      ex.pages.length +
      " of 100";
    const perk = badges[ex.perks];
    body =
      '<div class="book"><div class="meter"><i style="width:' +
      ex.pages.length +
      '%"></i></div><p>' +
      (perk
        ? "Next · " +
          perk +
          " at " +
          thresholds[ex.perks] +
          (ex.perks ? " discoveries" : " discovery")
        : "Research complete") +
      " · " +
      ex.species.length +
      " / 60 variants · " +
      ex.weatherCount +
      " encounters</p>" +
      "<p>Follow a signal or fly there yourself. Stay within 79 m below 12 m/s for two seconds to record it.</p>" +
      '<div class="zonegrid">' +
      nextPages(f)
        .map((r) =>
          button(
            "page" + r.id,
            provinces[r.zone] + " · " + range(r.p.distanceTo(f.p)),
            r.id === ex.trackingPage,
          ),
        )
        .join("") +
      "</div>" +
      (ex.perks
        ? "<p>Equipped · " + badges.slice(0, ex.perks).join(" · ") + "</p>"
        : "") +
      (ex.storm >= 0
        ? "<p>Nearby · " +
          weatherNames[ex.storm] +
          " · Approach the center for boost and 18 CR</p>"
        : "") +
      (ex.species.length
        ? '<details><summary>Wildlife · Inspect models</summary><div class="zonegrid">' +
          ex.species
            .map((id) =>
              button(
                "model" + id,
                speciesName(id) + " · " + zones[Math.floor(id / 6)].name,
              ),
            )
            .join("") +
          "</div></details>"
        : "") +
      (ex.pages.length
        ? "<details><summary>Discovered landmarks</summary>" +
          ex.pages
            .slice()
            .reverse()
            .map(
              (i) =>
                "<p>" +
                records[i].name +
                " · " +
                provinces[records[i].zone] +
                "</p>",
            )
            .join("") +
          "</details>"
        : "") +
      "</div>";
    actions =
      (ex.trackingPage >= 0 ? button("clearPage", "Clear signal") : "") +
      button("pip", "PIP-01") +
      back;
  } else if (kind === "wild") {
    title = "Wild signals";
    sub =
      "Honeycore  /  " +
      mystery.filter((_, i) => ex.log & (1 << i)).length +
      " of 10 solved · " +
      ex.colonies +
      (ex.colonies === 1 ? " colony · " : " colonies · ") +
      ex.bloom +
      " blooms";
    body =
      '<div class="zonegrid">' +
      mystery
        .map((m, i) =>
          !known(f, i)
            ? ""
            : button(
                "find" + i,
                '<i style="--tone:#ffe773"></i><span>' +
                  (ex.surveyed & (1 << i) ? m.name : m.clue) +
                  "<small>" +
                  (ex.log & (1 << i)
                    ? "Recovered"
                    : i === 0
                      ? "PIP · Impact site"
                      : "Unidentified") +
                  "</small></span><em>" +
                  range(f.p.distanceTo(m.p)) +
                  "</em>",
                false,
                !!(ex.log & (1 << i)) || f.inbound,
              ),
        )
        .join("") +
      "</div>";
    actions =
      button("survey", "Surface routes") +
      button("scan", "Scan nearby") +
      button("orbitPlanet", "Orbit planet", false, f.inbound) +
      back;
  } else if (kind === "runes") {
    title = "Ancient Vault";
    sub = "Synchronize · " + ex.order + " of 3";
    body = "<p>The glyphs glow in sequence. Amber, then pink, then aqua.</p>";
    actions =
      button("rune0", "Amber") +
      button("rune1", "Aqua") +
      button("rune2", "Pink") +
      back;
  } else if (kind === "survey" || kind === "pip") {
    const count = zones.filter((_, i) => ex.cleared & (1 << i)).length;
    sub =
      "Honeycore  /  " +
      count +
      " of 10 recovered  ·  " +
      s.galaxy.credits +
      " CR";
    if (kind === "survey") {
      title = "Surface routes";
      body =
        '<div class="zonegrid">' +
        zones
          .map((z, i) =>
            button(
              "zone" + i,
              '<i style="--tone:' +
                z.color +
                '"></i><span>' +
                z.name +
                "<small>" +
                (ex.cleared & (1 << i)
                  ? ex.echoes & (1 << i)
                    ? secrets[i]
                    : "Echo available"
                  : ex.seen & (1 << i)
                    ? items[z.tier]
                    : i === 0
                      ? "Gold vein"
                      : "Unknown signal") +
                "</small></span><em>" +
                (ex.cleared & (1 << i) ? "✓" : range(f.p.distanceTo(z.stop))) +
                "</em>",
              false,
              !!s.fault,
            ),
          )
          .join("") +
        "</div>";
      actions =
        (s.crown.tour &&
        ex.cleared & (1 << ex.target) &&
        !(ex.echoes & (1 << ex.target))
          ? button("trace", "Trace echo", true, f.inbound)
          : button("pip", "PIP-01 · Lv " + ex.rank)) +
        button("base", "Return to Haven", false, !!s.fault || f.inbound) +
        back;
    } else {
      title = "PIP-01  ·  Level " + ex.rank;
      body =
        "<p>Echoes " +
        zones.filter((_, i) => ex.echoes & (1 << i)).length +
        '/10 · Trace buried loot in Surface routes after recovery. Relic bonuses stack.</p><div class="relics">' +
        items
          .map(
            (name, i) =>
              "<div><small>" +
              grades[i] +
              " · " +
              values[i] +
              " CR</small>" +
              name +
              " × " +
              ex.items[i] +
              "<small>" +
              [
                "+5 cargo",
                "Boost regen",
                "Faster fire",
                "+10 m reach",
                "Shield regen",
                "Faster warp",
              ][i] +
              "</small></div>",
          )
          .join("") +
        "</div><p>Recovery radius " +
        (103 + (ex.perks ? 25 : 0) + ex.rank * 12 + ex.items[3] * 10) +
        " m · Repair " +
        (0.45 + ex.rank * 0.45 + ex.items[4] * 0.25).toFixed(1) +
        "/s</p>";
      actions =
        (ex.reborn && s.crown.tour
          ? button("journal", "Explorer’s journal", true)
          : "") +
        (ex.expanded && s.crown.tour
          ? button("wild", "Wild signals", true)
          : button("scan", "Scan", true)) +
        button(
          "upgradePip",
          ex.rank === 5 ? "Max level" : "Upgrade · " + ex.rank * 12 + " CR",
          false,
          ex.rank === 5 || s.galaxy.credits < ex.rank * 12,
        ) +
        button("assistPip", ex.assist ? "Assist · On" : "Assist · Off") +
        button("survey", "Surface routes") +
        button("park", ex.parked ? "Unpark" : "Park here") +
        back;
    }
  } else if (kind === "atlas") {
    title = "Galaxy chart";
    sub =
      "Aurora  /  " +
      systems.filter((_, i) => s.galaxy.visitedMask & (1 << i)).length +
      " of 10 surveyed   ·   " +
      s.galaxy.credits +
      " CR";
    body = chart(f, selected, angle, button);
    actions =
      button("map", "Missions") +
      button("cruise", s.galaxy.cruise ? "Stop cruise" : "Free cruise") +
      back;
  } else if (kind === "market") {
    title = systems[f.localPort].name;
    sub = "Exchange";
    body = market(f, button);
    actions = button("atlas", "Galaxy chart") + back;
  } else if (kind === "map") {
    title = "Navigation";
    body =
      amounts(s.cargo) +
      "<p>Hold " +
      total(s.cargo) +
      " / " +
      f.capacity +
      " &nbsp; · &nbsp; Flux " +
      s.stars +
      "/16</p>";
    const belt = f.next(0),
      honey = f.next(2);
    actions =
      button("atlas", "Galaxy chart  ·  10 systems", true) +
      button(
        "deploy",
        "Place beacon  ·  4 CR",
        false,
        s.galaxy.credits < 4 || s.galaxy.beacons.length >= 20,
      ) +
      button(
        "home",
        "Haven  ·  " + Math.round(f.p.distanceTo(dock)) + " m",
        !!total(s.cargo),
      );
    if (belt !== -1)
      actions += button(
        "belt",
        sites[belt] + "  ·  " + (28 - s.done[0] - s.done[1]) + " remaining",
        s.level < 3,
      );
    actions += button(
      "honey",
      s.level < 3
        ? "Honeycore  ·  Build Radar"
        : "Honeycore  ·  " + (honey === -1 ? "Explore" : sites[honey]),
      s.level >= 3 && honey !== -1,
      s.level < 3,
    );
    actions +=
      button(
        "signals",
        "Lost signals  ·  " +
          signals.filter((_, i) => f.found(i) === 3).length +
          "/6",
      ) +
      button("free", "Free flight") +
      back;
  } else if (kind === "signals") {
    title = "Lost signals";
    body =
      "<p>Optional detours. Open three glowing locks per site for salvage and a flight log. Tap a lock to fire.</p>";
    actions =
      signals
        .map((a, i) => button("site" + i, a.name + " · " + f.found(i) + "/3"))
        .join("") +
      button("map", "Navigation") +
      back;
  } else if (kind === "refit") {
    title = "Ship modules";
    body =
      amounts(s.bank) +
      "<p>Scanner marks buried cargo. Magnet extends collection range. Cargo adds 10 slots.</p>";
    actions =
      (["scanner", "magnet", "cargoLevel"] as const)
        .map((k) => {
          const cost = f.price(k);
          return button(
            k,
            (k === "cargoLevel"
              ? "Cargo"
              : k === "scanner"
                ? "Scanner"
                : "Magnet") +
              " " +
              (s[k] + (k === "cargoLevel" ? 2 : 1)) +
              " · " +
              describe(cost),
            false,
            cost.some((v, i) => v > s.bank[i]),
          );
        })
        .join("") + button("dock", "Back to Haven");
  } else if (kind === "works") {
    title = "Build at Haven";
    sub = "Station  /  " + s.bank[1] + " gold in storage";
    body =
      '<div class="district">' +
      works
        .map((name, i) =>
          button(
            "unit" + i,
            "<b>" +
              name +
              " · " +
              s.crown.modules[i] +
              "</b><small>" +
              benefits[i] +
              "</small><span>" +
              cost(f, i) +
              " gold</span>",
            false,
            cost(f, i) > s.bank[1],
          ),
        )
        .join("") +
      "</div>";
    actions =
      button("dock", "Station") + button("crown", "Honeycore", true) + back;
  } else if (kind === "dock") {
    sub = "Haven  /  Station 01";
    const qty = total(s.cargo);
    title = qty
      ? "Unload cargo"
      : s.level === 5
        ? "Cargo I online"
        : "Station stores";
    body = amounts(qty ? s.cargo : s.bank);
    if (qty) actions = button("unload", "Unload " + qty + " cubes", true);
    else if (s.level < 5) {
      body +=
        "<p>" +
        builds[s.level] +
        " needs " +
        describe(costs[s.level]) +
        ".</p>";
      actions = button("build", "Build " + builds[s.level], true, !f.ready);
    } else
      body +=
        "<p>First voyage complete. Twin cargo pods installed. Capacity 80 → 90. Return to explore your tunnels.</p>";
    const n = f.next();
    actions += button(
      "leave",
      n === -1
        ? "Explore Honeycore"
        : "Launch  ·  " + (n < 2 ? sites[n] : "Honeycore"),
      !qty && !f.ready,
    );
    if (s.level >= 5)
      actions +=
        button("refit", "Ship modules") + button("signals", "Lost signals");
    if (f.changes.has("Haven") || s.shield < 100)
      actions += button("repair", "Repair station & hull");
    actions +=
      button(
        "works",
        "Build districts  ·  " + s.bank[1] + " gold",
        !qty && s.bank[1] >= 4,
      ) + button("crown", "Honeycore surface");
    actions += button("back", "Close");
  } else {
    title = kind === "wreck" ? "Hull disabled" : "Rescue beacon";
    body =
      "<p>Return to Haven with your current cargo. Your ship will be repaired. Excavation and discoveries are preserved.</p>";
    actions = button("tow", "Return to Haven", true) + (f.wreck ? "" : back);
  }
  $("sheet").innerHTML =
    "<small>" +
    sub +
    "</small><h2>" +
    title +
    "</h2>" +
    body +
    '<div class="rows">' +
    actions +
    "</div>";
  if (kind === "specimen")
    disposeModel = examine(
      $("model") as HTMLCanvasElement,
      view.renderer,
      specimen,
    );
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  panel
    .querySelector<HTMLButtonElement>("button:not(:disabled)")
    ?.focus({ preventScroll: true });
}
panel.oncancel = (e) => {
  e.preventDefault();
  if (!f.wreck) resume();
};
panel.onclick = (e) => {
  const id = (e.target as Element)
    .closest("[data-act]")
    ?.getAttribute("data-act");
  if (!id) return;
  if (id.startsWith("model")) {
    specimen = Number(id.slice(5));
    open("specimen");
    return;
  }
  if (id === "journal") {
    open("journal");
    return;
  }
  if (id === "photo") {
    panel.close();
    draw(0);
    $("exitPhoto").hidden = false;
    $("exitPhoto").focus();
    return;
  }
  if (id === "clearPage") {
    ex.trackingPage = -1;
    ex.path = [];
    brakeNow();
    resume();
    return;
  }
  if (id.startsWith("page")) {
    setCourse(f, Number(id.slice(4)));
    resume();
    return;
  }
  if (id === "orbitPlanet") {
    orbitPlanet(f);
    resume();
    return;
  }
  if (id === "wild") {
    open("wild");
    return;
  }
  if (id.startsWith("find")) {
    investigate(f, Number(id.slice(4)));
    resume();
    return;
  }
  if (id.startsWith("rune")) {
    rune(f, Number(id.slice(4)));
    if (ex.signal === 7) open("runes");
    else resume();
    return;
  }
  if (id === "survey" || id === "pip") {
    open(id);
    return;
  }
  if (id === "base") {
    if (f.course(0, true)) {
      f.unload();
      draw(0);
      open("works");
    }
    return;
  }
  if (id.startsWith("zone")) {
    guide(f, Number(id.slice(4)));
    resume();
    draw(0);
    hud();
    return;
  }
  if (id === "upgradePip" || id === "assistPip") {
    ex.enabled = true;
    if (id === "upgradePip") upgradePip(f);
    else ex.assist = !ex.assist;
    open("pip");
    return;
  }
  if (id === "trace") {
    trace(f);
    resume();
    return;
  }
  if (id === "scan") {
    ex.enabled = true;
    scan(f);
    resume();
    return;
  }
  if (id === "park") {
    park();
    resume();
    return;
  }
  if (id === "crown") {
    if (f.descend()) {
      save();
      resume();
      draw(0);
      hud();
    }
    return;
  }
  if (id === "works" || id.startsWith("unit")) {
    if (id !== "works" && construct(f, Number(id.slice(4)))) {
      f.animate(0);
      draw(0);
    }
    open("works");
    return;
  }
  if (id === "atlas") {
    atlas();
    return;
  }
  if (id.startsWith("pick") || ["east", "west", "next", "prev"].includes(id)) {
    if (id.startsWith("pick")) selected = Number(id.slice(4));
    if (id === "next" || id === "prev")
      selected = (selected + (id === "next" ? 1 : 9)) % 10;
    if (id === "east" || id === "west")
      angle += ((id === "east" ? 1 : -1) * Math.PI) / 6;
    open("atlas");
    return;
  }
  if (
    id === "deliver" ||
    id === "market" ||
    id === "sell" ||
    id === "buy" ||
    id === "expand"
  ) {
    if (f.localPort < 0) return;
    if (id === "deliver") deliver(f);
    if (id === "expand") upgrade(f, f.localPort);
    if (id === "buy" || id === "sell") f.trade(f.localPort, id === "buy");
    open("market");
    return;
  }
  if (id === "deploy") {
    if (f.deploy()) notice("Beacon placed");
    resume();
    return;
  }
  if (id === "cruise") {
    cruise();
    resume();
    return;
  }
  if (id === "jump" || id === "course") {
    if (f.course(selected, id === "jump")) {
      save();
      resume();
      draw(0);
      hud();
    }
    return;
  }
  if (id === "unload") {
    f.unload();
    open("dock");
  } else if (id === "build") {
    if (f.build()) {
      f.animate(0);
      draw(0);
      open("dock");
    }
  } else if (["quality", "sensitivity", "assist", "camera"].includes(id)) {
    if (id === "quality") {
      quality = [1, 2, 4, 0, 3][quality];
      profile(quality);
    }
    if (id === "sensitivity")
      f.sensitivity = f.sensitivity === 1 ? 1.35 : f.sensitivity > 1 ? 0.65 : 1;
    if (id === "camera") freeLook = !freeLook;
    if (id === "assist") f.assist = !f.assist;
    try {
      localStorage.setItem(
        settingsKey,
        JSON.stringify({
          quality,
          sensitivity: f.sensitivity,
          assist: f.assist,
          freeLook,
        }),
      );
    } catch {}
    open("pause");
  } else if (id === "sound") {
    muted = !muted;
    mix(!muted, !muted);
    open("pause");
  } else if (id === "tow" || id === "repair") {
    f.recover();
    if (id === "repair") f.rebuild();
    f.s.target = -1;
    f.navigate();
    f.animate(0);
    draw(0);
    open("dock");
  } else if (id === "scanner" || id === "magnet" || id === "cargoLevel") {
    f.refit(id);
    open("refit");
  } else if (
    ["signals", "refit", "dock", "recover", "guide", "map"].includes(id)
  )
    open(id);
  else {
    if (id === "free") {
      s.auto = false;
      s.galaxy.cruise = false;
    }
    if (id.startsWith("site")) f.track(6 + Number(id.slice(4)));
    if (id === "home") {
      if (s.galaxy.dest >= 0 || Math.hypot(f.p.x, f.p.y) > 250) f.course(0);
      else f.track(-1);
    }
    if (id === "honey" || id === "belt" || id === "leave") {
      const n = f.next(id === "belt" ? 0 : id === "honey" ? 2 : undefined);
      f.track(n < 0 ? 5 : n);
    }
    resume();
  }
};
function park() {
  brakeNow();
  f.speed = 0;
  f.glide.set(0, 0, 0);
  ex.parked = !ex.parked;
  notice(ex.parked ? "Parked  ·  Steer to launch" : "Free flight");
}
function action() {
  if (
    ex.trackingPage < 0 &&
    ex.lastPage >= 0 &&
    s.crown.tour &&
    !s.auto &&
    ex.signal < 0 &&
    f.p.distanceToSquared(records[ex.lastPage].p) < 160 ** 2
  ) {
    open("journal");
    return;
  }
  if (ex.trackingPage >= 0) {
    if (s.auto) open("journal");
    else setCourse(f, ex.trackingPage);
    return;
  }
  if (s.crown.tour && ex.orbiting) {
    open("wild");
    return;
  }
  if (s.crown.tour && ex.signal < 0 && ex.lastDiscovery >= 0) {
    open("wild");
    return;
  }
  if (s.crown.tour && ex.signal >= 0) {
    if (ex.signal === 7 && f.arrived && s.auto) open("runes");
    else if (!s.auto || (f.arrived && [3, 6, 9].includes(ex.signal)))
      interact(f);
    else open("wild");
    return;
  }
  if (ex.enabled && s.crown.tour) {
    if (ex.cleared & (1 << ex.target)) {
      open("survey");
      return;
    }
    if (
      f.p.distanceTo(zones[ex.target].p) < 85 &&
      ex.target > 0 &&
      ex.assist &&
      !f.inbound &&
      (!s.auto || f.arrived)
    ) {
      ex.task = ex.target;
      notice("PIP-01  ·  Extracting");
      return;
    }
    if (!s.auto) {
      follow();
      return;
    }
    s.auto = false;
    return;
  }
  if (s.crown.tour) {
    if (f.canReturn) {
      if (f.course(0, true)) {
        f.unload();
        save();
        draw(0);
        open("works");
      }
    } else if (!s.auto) follow();
    else if (f.arrived) {
      s.auto = false;
      notice("Free flight  ·  Steer to explore");
    } else s.auto = false;
    return;
  }
  if (f.home && (s.target === -1 || !s.auto || total(s.cargo) > 0))
    open("dock");
  else if (s.target >= 6 && f.arrived && f.found(s.target - 6) === 3)
    open("map");
  else if (s.galaxy.dest === 9 && f.arrived && f.next(2) >= 0)
    f.track(f.next(2));
  else if (
    s.galaxy.dest >= 0 &&
    (!s.auto || f.arrived) &&
    f.localPort === s.galaxy.dest
  )
    open("market");
  else if (s.galaxy.cruise) cruise();
  else if (!s.auto) follow();
  else if (s.target === 5 && f.arrived) open("map");
  else {
    s.auto = false;
    notice("Manual flight");
  }
}
$("action").onclick = action;
$("pause").onclick = () => open("pause");
$("pip").onclick = () => open("pip");
$("map").onclick = atlas;
$("aim").onclick = () => open("map");
panel.addEventListener("keydown", (e) => {
  if (
    (e.key === "Enter" || e.key === " ") &&
    (e.target as Element).matches("g[data-act]")
  ) {
    e.preventDefault();
    (e.target as Element).dispatchEvent(
      new MouseEvent("click", { bubbles: true }),
    );
  }
});
// A short touch may begin and end between two fixed simulation steps.
function brakeNow() {
  s.auto = false;
  s.galaxy.cruise = false;
  f.charge = 0;
  f.speed = Math.min(0, f.speed);
  f.dirty = true;
}
$("exitPhoto").onclick = () => {
  $("exitPhoto").hidden = true;
  open("pause");
};
addEventListener("keydown", (e) => {
  if (!$("exitPhoto").hidden && e.code === "Escape") {
    $("exitPhoto").click();
    return;
  }
  if (!active || e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === "KeyS") brakeNow();
  if (e.code === "ArrowLeft" || e.code === "ArrowRight")
    tapSide(e.code === "ArrowLeft" ? -1 : 1);
  if (e.code === "Escape") open("pause");
  if (e.code === "F1") open("guide");
  if (e.code === "KeyP") open("pip");
  if (e.code === "KeyR") park();
  if (e.code === "KeyA") atlas();
  if (e.code === "KeyC") cruise();
  if (e.code === "KeyQ") {
    if (s.auto) s.auto = false;
    else follow();
  }
  if (e.code === "KeyD" || e.code === "Enter") action();
});
addEventListener("keyup", (e) => keys.delete(e.code));
for (const id of ["thrust", "boost", "brake", "fire"] as const) {
  const e = $(id);
  e.onpointerdown = (ev) => {
    ev.preventDefault();
    e.setPointerCapture(ev.pointerId);
    if (id === "brake") brakeNow();
    input[id] = true;
    e.classList.add("active");
  };
  e.onlostpointercapture =
    e.onpointercancel =
    e.onpointerup =
      () => {
        input[id] = false;
        e.classList.remove("active");
      };
}
let lastTap = -1000,
  lastSide = 0;
function tapSide(side: number) {
  const now = performance.now();
  if (side === lastSide && now - lastTap < 285) {
    f.evade(side);
    lastTap = -1000;
  } else lastTap = now;
  lastSide = side;
}
let stick = -1;
const pad = $("stick");
function move(ev: PointerEvent) {
  if (stick !== ev.pointerId) return;
  const r = pad.getBoundingClientRect(),
    x = ev.clientX - r.x - r.width / 2,
    y = ev.clientY - r.y - r.height / 2,
    k = Math.max(r.width * 0.32, Math.hypot(x, y));
  const magnitude = Math.hypot(x, y) / k;
  const gain =
    magnitude < 0.13
      ? 0
      : Math.pow((magnitude - 0.13) / 0.87, 1.45) / magnitude;
  input.x = (x / k) * gain;
  input.y = (y / k) * gain;
  (pad.firstElementChild as HTMLElement).style.transform =
    "translate(" +
    input.x * r.width * 0.31 +
    "px," +
    input.y * r.height * 0.31 +
    "px)";
}
pad.onpointerdown = (e) => {
  e.preventDefault();
  if (stick !== -1) return;
  stick = e.pointerId;
  pad.setPointerCapture(stick);
  move(e);
  if (Math.abs(input.x) > 0.45) tapSide(Math.sign(input.x));
};
pad.onpointermove = move;
pad.onlostpointercapture = () => {
  stick = -1;
  input.x = input.y = 0;
  pad.firstElementChild!.setAttribute("style", "");
};
let drag = -1,
  x = 0,
  y = 0,
  dragged = false;
$("flight").onpointerdown = (e) => {
  if (drag !== -1 || (e.target as HTMLElement).closest("button") || !active)
    return;
  dragged = false;
  drag = e.pointerId;
  $("flight").setPointerCapture(drag);
  x = e.clientX;
  y = e.clientY;
};
$("flight").onpointermove = (e) => {
  if (drag !== e.pointerId || !active) return;
  if (!dragged && Math.hypot(e.clientX - x, e.clientY - y) < 6) return;
  dragged = true;
  if (freeLook) {
    orbit.held = true;
    orbit.yaw -= ((e.clientX - x) * 4) / innerWidth;
    orbit.pitch = Math.max(
      -1.1,
      Math.min(1.1, orbit.pitch - ((e.clientY - y) * 2) / innerHeight),
    );
    x = e.clientX;
    y = e.clientY;
    return;
  }
  s.auto = false;
  s.yaw -= ((e.clientX - x) * f.sensitivity * 1.52) / innerWidth;
  const pitch =
    s.pitch - ((e.clientY - y) * f.sensitivity * 0.89) / innerHeight;
  s.pitch = Math.atan2(Math.sin(pitch), Math.cos(pitch));
  x = e.clientX;
  y = e.clientY;
};
$("flight").onpointerup = (e) => {
  if (e.pointerId !== drag || dragged || !active) return;
  const dir = new V(
    (e.clientX / innerWidth) * 2 - 1,
    1 - (e.clientY / innerHeight) * 2,
    0.5,
  )
    .unproject(view.camera)
    .sub(view.camera.position)
    .normalize();
  const origin = view.camera.position
    .clone()
    .addScaledVector(
      dir,
      Math.max(0, view.camera.position.distanceTo(f.p) - 1),
    );
  const hit = f.ray(origin, dir, 80);
  f.shoot(hit?.point ?? origin.addScaledVector(dir, 70));
};
$("flight").onlostpointercapture = (e) => {
  if (e.pointerId === drag) {
    drag = -1;
    orbit.held = false;
  }
};
addEventListener("pointerdown", (e) => {
  if (e.pointerType === "touch") document.body.classList.add("touch");
});
function suspend() {
  if (active) open("pause");
}
addEventListener("blur", suspend);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) suspend();
});
addEventListener("pagehide", save);
addEventListener("storage", (e) => {
  if (e.key === saveKey) {
    conflict = true;
    open("pause");
  }
});
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  suspend();
});
canvas.addEventListener("webglcontextrestored", () => location.reload());
function set(id: string, text: string) {
  if ($(id).textContent !== text) $(id).textContent = text;
}
function hud() {
  const n = s.target,
    qty = total(s.cargo),
    home = f.home && (n === -1 || !s.auto || qty > 0);
  const dist = Math.round(f.p.distanceTo(f.approach)),
    eta = Math.ceil(dist / 10);
  const mining = n >= 0 && n < 5 && f.arrived;
  const gate =
    n >= 2 && n < 6 && f.p.z < -410 && f.p.z > -2750 && s.clock % 12 < 5;
  set(
    "place",
    home ? "HAVEN" : n < 0 ? "HOMEBOUND" : n < 2 ? "SALVAGE BELT" : "HONEYCORE",
  );
  set(
    "goal",
    home
      ? "Dock at Haven"
      : f.blocked
        ? "Fire to clear the path"
        : mining
          ? "Hold fire  ·  " + f.label
          : n < 0
            ? "Deliver " + qty + " cubes"
            : n < 2
              ? "Restore power  ·  " +
                Math.min(8, s.cargo[0] + s.bank[0]) +
                "/8 Iron"
              : n === 5
                ? "Free exploration"
                : f.label + "  ·  " + (n - 1) + "/3",
  );
  set(
    "info",
    home
      ? qty + " cubes in hold"
      : mining
        ? s.done[n] + " / " + lengths[n] + " collected"
        : gate
          ? "Shoot gold for boost  ·  " + s.stars + "/16 flux"
          : f.label +
            "  ·  " +
            dist +
            " m  ·  " +
            Math.floor(eta / 60) +
            ":" +
            String(eta % 60).padStart(2, "0"),
  );
  if (n >= 6 && !home) {
    const found = f.found(n - 6);
    set("place", "LOST SIGNAL  /  0" + (n - 5));
    set("goal", f.label + "  ·  " + found + "/3");
    set(
      "info",
      found === 3
        ? signals[n - 6].log
        : dist < 60
          ? "Tap gold locks  ·  " + signals[n - 6].hint
          : "Find 3 flight logs  ·  " + dist + " m",
    );
  }
  if (s.target === 4 && f.arrived) set("goal", "Hold fire  ·  Split Honeycore");
  if (n === 1 && !mining)
    set("goal", "Repair Radar  ·  " + s.cargo[1] + "/4 Gold");
  if (n < 0 && qty === 0 && !home) set("goal", "Return to Haven");
  if (f.departure > 0 && n === -1) set("goal", "Cargo secured");
  if (s.fault) {
    set("goal", "Honeycore  ·  Fault spreading");
    set(
      "info",
      "Core breach  ·  " + Math.min(4, Math.ceil(s.fault / 15)) + "/4",
    );
  }
  if (!s.auto && !home) set("place", "FREE FLIGHT");
  if (n >= 2 && n <= 5 && f.p.z < -380 && f.p.z > -2780)
    set("place", regionAt(f.p.z).name.toUpperCase());
  if (f.p.z > -85 && s.auto && n === 0) set("place", "HAVEN  /  DEPARTURE");
  if (f.p.z < valleyStart && f.p.z > valleyExit) set("place", "HONEYFALL PASS");
  if (weather(f.p.z) > 0.2) set("place", "ION STORM  /  BOOST RECHARGE");
  for (const [id, b] of f.bodies)
    if (
      id.startsWith("ruin") &&
      f.p.distanceToSquared(b.p) < 46 ** 2 &&
      !f.changes.has(id)
    ) {
      set("place", "WRECK  /  SHOOT GOLD CACHE");
      break;
    }
  const raid = f.raid();
  if (raid?.attackers.length && !mining) {
    set("place", "DISTRESS SIGNAL");
    set("info", "Tap pink raiders  ·  " + raid.attackers.length + " left");
  }
  set("hp", String(s.shield));
  set("hold", qty + "/" + f.capacity);
  $("shield").style.width = s.shield + "%";
  $("load").style.width = (100 * qty) / f.capacity + "%";
  set(
    "speed",
    (f.charge > 0 && s.galaxy.cruise
      ? "WARP " + Math.round(100 * f.charge) + "% · "
      : "") +
      Math.round(Math.abs(f.speed)) +
      " M/S   ·   BOOST " +
      Math.ceil(s.boost) +
      "%",
  );
  set(
    "action",
    home
      ? "Dock  ›"
      : n >= 6 && f.arrived && f.found(n - 6) === 3
        ? "Navigation"
        : !s.auto
          ? "Resume course"
          : n === 5 && f.arrived
            ? "Navigation"
            : s.auto
              ? "Autopilot  ✓"
              : "Set course",
  );
  $("action").classList.toggle("gold", home);
  if (s.clock > msgUntil)
    set(
      "toast",
      failed
        ? "Storage unavailable · Progress will not save"
        : !s.auto && n < 5 && !home
          ? ""
          : s.clock < 6
            ? "Find Iron to power Haven"
            : s.clock < 10
              ? "Hold the crosshair or Space to mine"
              : "",
    );
  const destination = s.galaxy.dest,
    local = f.localPort;
  const compass = $("compass");
  compass.hidden = true;
  if ((destination >= 0 || !s.auto) && !home && !s.fault) {
    const idx = local >= 0 ? local : nearest(f.p);
    const ev = eventStatus(f, idx);
    const port =
      destination >= 0 && local === destination && (!s.auto || f.arrived);
    const honey = port && f.arrived && destination === 9 && f.next(2) >= 0;
    const inRange = local >= 0 && !ev.paid && (!s.auto || port);
    set(
      "place",
      s.galaxy.cruise ? "FREE CRUISE" : s.auto ? "AUTOPILOT" : "FREE FLIGHT",
    );
    set(
      "goal",
      port
        ? systems[idx].name
        : destination >= 0
          ? systems[destination].name +
            " · " +
            range(f.p.distanceTo(f.approach))
          : systems[idx].name + " sector",
    );
    set(
      "info",
      honey
        ? "Choose Mine to target the next seam"
        : inRange
          ? ev.name + " · Fly through ring"
          : port && idx > 0 && idx < 9
            ? "Fire at the glowing ore · Sell nearby"
            : s.galaxy.credits + " CR  ·  Open chart to explore",
    );
    if (honey) set("action", "Mine Honeycore");
    else if (port) set("action", "Local exchange");
    else if (s.galaxy.cruise) set("action", "Stop cruise");
    if (inRange || (destination >= 0 && !port)) {
      const pt = inRange ? ev.point : f.approach;
      const delta = pt
        .clone()
        .sub(view.camera.position)
        .applyQuaternion(view.camera.quaternion.clone().invert());
      const projected = pt.clone().project(view.camera);
      const xx = delta.z >= 0 ? (delta.x >= 0 ? 1 : -1) : projected.x,
        yy = delta.z >= 0 ? 0 : projected.y;
      compass.hidden = false;
      compass.style.left = Math.min(84, Math.max(16, 50 + xx * 50)) + "%";
      compass.style.top = Math.min(65, Math.max(27, 50 - yy * 50)) + "%";
      set(
        "compass",
        (xx < -0.71 ? "‹ " : "") +
          (inRange ? "◇ " : "") +
          range(pt.distanceTo(f.p)) +
          (xx > 0.71 ? " ›" : ""),
      );
    }
  }
  if (s.crown.tour) {
    compass.hidden = true;
    const height = Math.max(0, f.p.distanceTo(center) - 444),
      c = s.crown;
    const gathering = f.inbound;
    const ready = f.canReturn;
    const drained = c.spent.length === 11 && !gathering;
    set(
      "place",
      "HONEYCORE  /  " +
        (height > 340 ? "ORBIT" : height > 105 ? "DESCENT" : "CROWN VALLEY"),
    );
    set(
      "goal",
      ready
        ? total(s.cargo) >= f.capacity
          ? "Cargo hold full"
          : "Gold secured  ·  " + s.cargo[1]
        : !s.auto
          ? "Free flight  ·  " + range(f.p.distanceTo(summit))
          : drained
            ? "Hive regrowth  ·  " + c.nectar + "/12"
            : c.spent.length
              ? "Gold inbound  ·  " + s.cargo[1]
              : f.arrived
                ? "Hold fire on the gold seam"
                : s.auto
                  ? "Approach the hive  ·  " + range(f.p.distanceTo(summit))
                  : "Free flight  ·  " + range(f.p.distanceTo(summit)),
    );
    set(
      "info",
      ready
        ? "Return to expand your station"
        : gathering
          ? "Drawing gold into your hold"
          : drained
            ? c.nectar >= 12
              ? "Leave the valley to renew the seam"
              : "Bees are rebuilding the seam"
            : f.arrived
              ? "Break the vein to build at Haven"
              : s.auto
                ? "Steer to take control"
                : "Boost to scatter the swarm",
    );
    set(
      "action",
      ready
        ? "Return & build"
        : !s.auto
          ? "Resume course"
          : f.arrived
            ? "Free flight"
            : "Autopilot ✓",
    );
    $("action").classList.toggle("gold", ready);
    if (!failed && s.clock > msgUntil) set("toast", "");
  }
  if (ex.enabled && s.crown.tour) {
    const i = ex.target,
      z = zones[i],
      done = !!(ex.cleared & (1 << i)),
      d = f.p.distanceTo(z.p);
    const arrived = s.auto ? f.arrived : d < 85;
    const ready = done && !f.inbound;
    set(
      "place",
      "HONEYCORE  /  " + (ex.parked ? "PARKED" : z.name.toUpperCase()),
    );
    set(
      "goal",
      ready
        ? z.name + " recovered"
        : f.inbound
          ? "Collecting loot"
          : arrived
            ? i === 0
              ? "Hold fire on the gold seam"
              : ex.task === i
                ? "PIP is mining"
                : "Fire at the bright core"
            : z.name + " · " + range(d),
    );
    set(
      "info",
      ex.heat > 0.6
        ? "Atmospheric heat · Slow down"
        : f.blocked
          ? "Path blocked · Steer clear"
          : ready
            ? ex.echoes & (1 << i)
              ? "Choose another route or return home"
              : "PIP found a signal · Surface routes → Trace echo"
            : ex.parked
              ? "Steer to launch"
              : f.inbound
                ? "PIP-01  ·  " + s.cargo[1] + " gold"
                : arrived
                  ? i && ex.assist
                    ? "Or send PIP to extract it"
                    : "Recover the signal"
                  : s.auto
                    ? "Steer for free flight"
                    : "Steer freely or use Guide",
    );
    set(
      "action",
      ready
        ? "Surface routes"
        : i > 0 && d < 85 && ex.assist && !f.inbound && (!s.auto || f.arrived)
          ? ex.task === i
            ? "Mining…"
            : "Send PIP"
          : !s.auto
            ? "Guide to " + (i === 0 ? "hive" : "signal")
            : arrived
              ? "Free flight"
              : "Autopilot ✓",
    );
    if (ex.tracking && !s.auto && !f.inbound)
      set("info", "Steer freely or select Trace echo to resume");
    if (ex.tracking && !f.inbound && s.auto) {
      set(
        "goal",
        secrets[i] + " · " + (f.arrived ? "Hold fire to excavate" : range(d)),
      );
      set(
        "info",
        f.arrived
          ? "Break the pink seam · Recover the hidden core"
          : "PIP-01  ·  Following the echo",
      );
    }
    $("action").classList.toggle("gold", ready || !s.auto);
    const m = mystery[ex.signal];
    if (ex.orbiting) {
      set("place", "HONEYCORE / ORBIT");
      set(
        "goal",
        "Polar orbit · " +
          Math.round(100 * Math.max(0, 1 - (ex.path.length - 1) / 41)) +
          "%",
      );
      set("info", "Steer to break away · Returns to Crown Valley");
      set("action", "Wild signals");
    }
    if (!m && ex.lastDiscovery >= 0) {
      set("goal", mystery[ex.lastDiscovery].name + " explored");
      set("info", "Relic secured · PIP has new coordinates");
      set("action", "Wild signals");
    }
    if (m) {
      set("place", "HONEYCORE / WILDS");
      set(
        "goal",
        (ex.surveyed & (1 << ex.signal) ? m.name : m.clue) +
          " · " +
          (ex.signal === 2 && f.arrived
            ? Math.floor(ex.rescue * 20) + "%"
            : range(f.p.distanceTo(m.p))),
      );
      set("info", f.blocked ? "Path blocked · Steer clear" : objective(f));
      set(
        "action",
        !s.auto
          ? "Guide"
          : f.arrived && ex.signal === 7
            ? "Runes"
            : f.arrived && [3, 6, 9].includes(ex.signal)
              ? "Cross"
              : "Wild signals",
      );
    }
    if (
      !s.auto &&
      (m || (ex.lastDiscovery < 0 && !ready && d > (ex.reborn ? 82 : 55)))
    ) {
      const delta = (m?.p ?? z.p)
        .clone()
        .sub(view.camera.position)
        .applyQuaternion(view.camera.quaternion.clone().invert());
      const point = (m?.p ?? z.p).clone().project(view.camera);
      const xx = delta.z > 0 ? Math.sign(delta.x || 1) : point.x;
      compass.hidden = false;
      compass.style.left = Math.min(81, Math.max(19, 50 + xx * 50)) + "%";
      compass.style.top = Math.min(59, Math.max(26, 50 - 50 * point.y)) + "%";
      set(
        "compass",
        (xx < -0.7 ? "‹ " : "") +
          "◇ " +
          range(m ? f.p.distanceTo(m.p) : d) +
          (xx > 0.7 ? " ›" : ""),
      );
    }
  }
  const lastPage = records[ex.lastPage];
  if (
    lastPage &&
    s.crown.tour &&
    !s.auto &&
    ex.signal < 0 &&
    f.p.distanceToSquared(lastPage.p) < 160 ** 2
  ) {
    compass.hidden = true;
    set("place", provinces[lastPage.zone].toUpperCase() + " / SURVEY COMPLETE");
    set("goal", lastPage.name + " mapped");
    set(
      "info",
      ex.pages.length + " / 100 · Find the next signal in your journal",
    );
    set("action", "Journal");
  }
  const page = records[ex.trackingPage];
  if (page && s.crown.tour) {
    compass.hidden = true;
    const d = page.p.distanceTo(f.p);
    if (!s.auto && d > 95) {
      const delta = page.p
        .clone()
        .sub(view.camera.position)
        .applyQuaternion(view.camera.quaternion.clone().invert());
      const projected = page.p.clone().project(view.camera);
      const x = delta.z >= 0 ? Math.sign(delta.x || 1) : projected.x;
      compass.hidden = false;
      compass.style.left = Math.min(81, Math.max(19, 50 + x * 50)) + "%";
      compass.style.top =
        delta.z >= 0
          ? "45%"
          : Math.min(59, Math.max(26, 50 - 50 * projected.y)) + "%";
      set(
        "compass",
        (x < -0.7 ? "‹ " : "") + "◇ " + range(d) + (x > 0.7 ? " ›" : ""),
      );
    }
    set("place", provinces[page.zone].toUpperCase() + "  /  FIELD SURVEY");
    set("goal", d < 120 ? page.name : "Uncharted signal · " + range(d));
    set(
      "info",
      ex.reading
        ? "Scanning · " + Math.floor(50 * ex.reading) + "%"
        : d < 79
          ? "Slow to 12 m/s to scan"
          : s.auto
            ? "Steer to take control"
            : "Approach within 79 m",
    );
    set("action", s.auto ? "Journal" : "Follow signal");
  }
  const aim = new V();
  if (
    (mining || (s.crown.tour && f.arrived)) &&
    s.auto &&
    f.focus
      .clone()
      .sub(f.p)
      .normalize()
      .dot(new V(0, 0, -1).applyQuaternion(f.q)) > 0.95
  )
    aim.copy(f.focus);
  else aim.set(0, 0, -36).applyQuaternion(f.q).add(f.p);
  aim.project(view.camera);
  $("reticle").hidden =
    orbit.held || Math.abs(orbit.yaw) > 0.33 || Math.abs(orbit.pitch) > 0.33;
  $("reticle").style.top = 50 - aim.y * 50 + "%";
  $("reticle").style.left = 50 + aim.x * 50 + "%";
  $("reticle").style.color = mining ? "#fff79a" : "white";
}
let elapsed = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  if (document.hidden) {
    last = now;
    return;
  }
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!started) {
    draw(dt, true);
    return;
  }
  if (!active) return;
  const controls = {
    x: input.x + Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft")),
    y: input.y + Number(keys.has("ArrowDown")) - Number(keys.has("ArrowUp")),
    fire: input.fire || keys.has("Space"),
    boost: input.boost || keys.has("KeyW"),
    thrust:
      input.thrust ||
      keys.has("KeyE") ||
      Math.hypot(input.x, input.y) > 0.25 ||
      [...keys].some((k) => k.startsWith("Arrow")),
    brake: input.brake || keys.has("KeyS"),
  };
  const simulationDelta = dt * timeScale(dt);
  elapsed += simulationDelta;
  while (elapsed >= 1 / 60) {
    f.step(1 / 60, controls);
    elapsed -= 1 / 60;
  }
  if (f.wreck) {
    open("wreck");
    return;
  }
  if (s.clock - lastSave >= 5 || (!failed && f.dirty && !s.crown.chain.length))
    save();
  hum(f.speed);
  if (ex.reborn && s.crown.tour) {
    const district = records[ex.trackingPage] ?? records[ex.lastPage];
    score(
      district && f.p.distanceToSquared(district.p) < 700 ** 2
        ? district.zone + 10
        : ex.target,
      ex.storm === 3 || ex.storm === 8,
    );
  } else score(s.visited ? 1 : 3);
  draw(simulationDelta, false, dt);
  hud();
}
draw(0, true);
// Include the normally hidden debris pass in shader warmup before the first hit.
view.renderer.compile(view.scene, view.camera);
play.disabled = false;
play.textContent = previous
  ? "Continue"
  : ex.reborn
    ? "Explore Golden Forest"
    : ex.launch
      ? "Open hangar"
      : s.crown.tour
        ? "Descend to Honeycore"
        : "Start in Aurora";
if (alternate) set("edition", "GENESIS  /  V85 ALPHA  ·  SAVE " + slot);
if (failed) set("edition", "Storage unavailable · Playing without saves");
if (import.meta.env.DEV) Object.assign(window, { flight: f, view });
requestAnimationFrame(frame);
