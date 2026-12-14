import { showKeys } from "./controls";
import {
  config,
  consoleSetup,
  wide,
  instruments,
  translate,
  poll,
} from "./controls";
import { levels, passBy } from "./audio";
import { chase } from "./render";
import { newLegacy } from "./legacy";
import { Universe } from "./universe";
import { colony, credit, materials, Colony } from "./colony";
import { bridge } from "./bridge";
import { record, traits } from "./expedition";
import { guns } from "./combat";
import { Story, selectChapter } from "./story";
import { freshStory, type StorySave } from "./chapters";
import { settle } from "./career";
import { helm, hudTools, exitTrial } from "./helm";
import { Atlas } from "./atlas";
import { newPilot, rank, jobs, systems } from "./voyage";
import { Prime, regions, ammo, glow } from "./prime";
import { realms, titles, drawTitans } from "./titans";
import { biome, ember } from "./render";
import { cards, type Power } from "./powers";
import { enterScreen } from "./screen";
import { modules, upgrade } from "./arcade";
import { effects } from "./effects";
import { decorate } from "./scenery";
import * as T from "three";
import { Vector3 as V } from "three";
import { Game, names, clamp } from "./game";
import { View, zone, time } from "./render";
import { Craft, chosen } from "./fleet";
import { Home } from "./home";
import { bind, el, clear, input } from "./input";
import { recoverAudio, mix, score, hum, sound, note } from "./audio";
import { ores, Ore } from "./economy";
import { centers } from "./world";
const lobby =
  ["/", "/index.html"].includes(location.pathname) && !location.search;
const primeMode = location.pathname === "/prime.html";
const raid = primeMode || location.pathname === "/titans.html";
const quick =
  raid ||
  location.pathname === "/honeycore.html" ||
  new URLSearchParams(location.search).get("start") === "honeycore";
function flight() {
  const g = new Game();
  if (primeMode) {
    g.titans = new Prime();
    g.titans.start(g);
    return g;
  }
  if (raid) return g.expedition();
  if (quick) {
    g.pos.z = g.prev.z = g.safe.z = -129;
    g.powers.next = 0;
    g.powers.tick(0, 0);
  }
  return g;
}
let game = flight(),
  started = false,
  paused = false,
  quality = 0;
const opts = {
  fps: 60,
  lefty: false,
  dynamic: true,
  cash: 1280,
  levels: [0, 0, 0],
  best: 0,
  sound: true,
  reduce: matchMedia("(prefers-reduced-motion:reduce)").matches,
  vibe: false,
  sense: 1,
  ...JSON.parse(localStorage.getItem("cosmic") || "{}"),
};
Object.assign(levels, opts.mix);
opts.mix = levels;
opts.music ??= opts.sound;
mix(opts.sound, opts.music);
function playAudio() {
  mix(opts.sound, opts.music);
  sound(opts.sound || opts.music);
}
document.body.classList.toggle("minimalMotion", opts.reduce);
opts.story ??= freshStory();
const log: StorySave = opts.story;
let story: Story | undefined;
opts.pilot = { ...newPilot(), ...opts.pilot };
const pilot = opts.pilot as ReturnType<typeof newPilot>;
const save = () => {
  if (game.space) game.space.c.cargo = game.hold.items.slice();
  localStorage.setItem("cosmic", JSON.stringify(opts));
};
window.addEventListener("pagehide", () => {
  if (game.space) save();
});
const settlement: Colony = (opts.colony = { ...colony(), ...opts.colony });
settlement.legacy = { ...newLegacy(), ...settlement.legacy };
function unload() {
  if (!game.space) return;
  const items = game.hold.items;
  if (items.length || game.arcade.bonus) {
    credit(settlement, materials(items, settlement.level));
    settlement.legacy.xp += Math.floor(items.length / 4);
    settlement.bank[0] +=
      (settlement.legacy.districts[1] + Number(settlement.legacy.rep[1] >= 5)) *
      Math.floor(items.length / 8);
    settle(pilot, items, game.broken);
    opts.cash += game.hold.sell() + game.arcade.bonus;
    game.arcade.bonus = 0;
    game.broken = 0;
    settlement.runs++;
    save();
  }
}
function travel(id: number, dock = false) {
  const old = game;
  game = new Game();
  equipShip(game);
  game.arcade.levels = opts.levels;
  game.gun = old.gun;
  game.hold = old.hold;
  game.arcade.bonus = old.arcade.bonus;
  game.broken = old.broken;
  new Universe(settlement, id, save).start(game, dock);
  if (!dock) game.load();
  clear();
  acc = 0;
  last = performance.now();
  el("active").replaceChildren();
  render(game, 1);
  hud(game);
}
function command(page = 0) {
  if (!game.space || paused || game.dock || dialogOpen()) return;
  save();
  clear();
  game.fireQueued = game.firing = false;
  sound(false);
  bridge(
    () => game,
    travel,
    unload,
    save,
    () => {
      if (innerWidth > innerHeight) playAudio();
      resize();
      last = performance.now();
    },
    () => openAtlas(1),
    page,
    ship,
    opts.reduce,
  );
}
const view = new View(),
  { renderer, camera, scene, cubes, lights } = view,
  canvas = renderer.domElement;
canvas.setAttribute("aria-label", "WreckSpace • 3D space flight");
document.body.prepend(canvas);
let ship = new Craft(chosen(), pilot);
function equipShip(g: Game) {
  g.model = ship.model;
  g.kit.levels = opts.hangar?.mods?.[ship.model] ?? [0, 0, 0, 0];
}
scene.add(ship);
el("toHome").onclick = () => {
  history.replaceState(null, "", "/");
  location.reload();
};
if (lobby) game.load();
const home = lobby
  ? new Home(view, ship, opts, game.bodies, pilot, updateAccount, (model) => {
      ship = model;
      equipShip(game);
      if (home?.trial) {
        game.voyage.jump(game, 1);
        game.voyage.trial = true;
        game.voyage.cruise = 0;
      }
      started = true;
      playAudio();
      route.hidden = el("primeRoute").hidden = el("expedition").hidden = true;
      last = performance.now();
    })
  : undefined;
helm(() => game);
if (sessionStorage.getItem("trialReturn")) {
  sessionStorage.removeItem("trialReturn");
  home?.mode(true);
}
equipShip(game);
const scenery = raid ? undefined : decorate(view);
game.arcade.levels = opts.levels;
function playChapter(n: number) {
  if (n < 0 || n > log.cleared || n >= 10) return;
  if (home?.active) el("fly").click();
  game = new Game();
  equipShip(game);
  game.arcade.levels = opts.levels;
  story = new Story(
    n,
    log,
    (cash, xp) => {
      opts.cash += cash;
      pilot.xp += xp;
      save();
    },
    playChapter,
  );
  el("rescue").textContent = "Return home";
  el("reset").textContent = "Return to checkpoint";
  story.logRun = (points) =>
    record((opts.hangar ??= {}), n, game.model, points);
  story.start(game);
  last = performance.now();
  acc = 0;
}
el("story").onclick = () => selectChapter(log, playChapter);
el("classicWeapon").onclick = () => {
  game.gun = (game.gun + 1) % guns.length;
  game.arcade.notify(guns[game.gun].hint, 1.4);
  el("classicWeapon").textContent = guns[game.gun].name + " ⇄";
  note(290, 740, 0.14);
};
function practiceTitan() {
  (el("routeMenu") as HTMLDialogElement).close();
  if (location.hash) history.replaceState(null, "", "/");

  el("fly").click();
  game = new Game();
  equipShip(game);
  game.arcade.levels = opts.levels;
  const practice = freshStory();
  practice.cleared = 1;
  practice.pair = [0, 1];
  practice.steps[1] = 3;
  story = new Story(
    1,
    practice,
    () => {},
    () => {},
  );
  story.demo = true;
  story.start(game);
  last = performance.now();
  acc = 0;
  el("reset").textContent = "Restart battle";
  el("rescue").textContent = "Home";
}
el("titanRoute").onclick = (e) => {
  e.preventDefault();
  practiceTitan();
};
function practiceRoute() {
  (el("routeMenu") as HTMLDialogElement).close();
  history.replaceState(null, "", "/#adventure");
  el("reset").textContent = "Restart adventure";
  el("rescue").textContent = "Home";
  el("fly").click();
  game = new Game();
  equipShip(game);
  const s = freshStory();
  s.cleared = 1;
  s.long = 2;
  s.pair = [0, 1];
  story = new Story(
    1,
    s,
    () => {},
    () => {},
  );
  story.demo = true;
  story.start(game);
  last = performance.now();
  acc = 0;
}
el("adventureRoute").onclick = practiceRoute;
if (home && location.hash === "#adventure") {
  const b = el("story");
  b.textContent = "◆ Honeycore";
  b.onclick = practiceRoute;
} else if (home && location.hash === "#titan") {
  const btn = el("story");
  btn.textContent = "◆ Honey Titan";
  btn.onclick = practiceTitan;
} else if (
  log.cleared > 0 ||
  log.steps[0] ||
  log.nodes?.[0] ||
  log.patrolCounts?.[0]
)
  el("story").textContent =
    "✦ Story " + String(log.selected + 1).padStart(2, "0");
if (home && sessionStorage.getItem("book")) {
  sessionStorage.removeItem("book");
  el("story").click();
}
let sold = false;
let atlasPaused = false;
function updateAccount() {
  save();
  el("homeCash").textContent = opts.cash.toLocaleString("en-US");
  el("logbook").textContent = "✦ Galaxy · Lv. " + rank(pilot);
  if (home?.selecting) home.change(home.selection);
}
const atlas = new Atlas(
  opts,
  updateAccount,
  () => game,
  (i) => {
    if (home?.active) el("fly").click();
    if (game.space) {
      unload();
      game = new Game();
      equipShip(game);
      game.arcade.levels = opts.levels;
    }
    game.voyage.jump(game, i);
    started = true;
    route.hidden = el("primeRoute").hidden = el("expedition").hidden = true;
  },
  () => {
    if (atlasPaused) {
      paused = false;
      atlasPaused = false;
      last = performance.now();
      if (started) playAudio();
    }
    if (document.hidden || innerWidth < innerHeight) pause();
  },
);
function openAtlas(page: number) {
  if (game.dock || paused || game.titans || game.voyage.trial) return;
  clear();
  game.fireQueued = game.firing = false;
  if (!home?.active) {
    atlasPaused = paused = true;
    sound(false);
  }
  atlas.show(page);
}
el("workshop").onclick = () => openAtlas(3);
el("logbook").onclick = () => openAtlas(0);
el("navMap").onclick = () => openAtlas(0);
el("explore").onclick = () => {
  (el("routeMenu") as HTMLDialogElement).close();
  openAtlas(0);
};
el("cruise").onclick = () => {
  game.voyage.auto = false;
  game.voyage.cruise = [3, 2, 0, 1][game.voyage.cruise];
};
el("logbook").textContent = "✦ Galaxy · Lv. " + rank(pilot);

function shop() {
  el("funds").textContent = "⬡ " + opts.cash.toLocaleString("en-US");
  const buttons = modules.map((part, index) => {
    const level = opts.levels[index],
      cost = part.cost * (level + 1);
    const b = document.createElement("button");
    b.textContent =
      part.name +
      "  " +
      level +
      "/3  ·  " +
      (level >= 3 ? "Done" : "⬡ " + cost);
    b.append(document.createElement("br"), part.description);
    b.title = part.description;
    b.disabled = level >= 3 || cost > opts.cash;
    b.onclick = () => {
      playAudio();
      setTimeout(() => {
        if (game.dock) sound(false);
      }, 500);
      opts.cash = upgrade(opts.levels, opts.cash, index);
      save();
      note(440, 1120, 0.43);
      shop();
    };
    return b;
  });
  el("parts").replaceChildren(...buttons);
}
const menu = el("menu") as HTMLDialogElement,
  sale = el("sale") as HTMLDialogElement;
const route = el("switchRoute") as HTMLAnchorElement;
route.href = quick ? "/flight.html" : "/honeycore.html";
route.textContent = quick ? "Full run" : "Honeycore";
el("expedition").hidden = quick;
document.body.classList.toggle("raid", raid);
if (raid) {
  el("rescue").textContent = "Recenter";
  el("reset").textContent = "Restart Titans";
  el("fire").setAttribute("aria-label", "Shoot the glowing target");
  document.querySelector("#sale small")!.textContent = "TITANS";
  document.querySelector("#receipt h2")!.textContent =
    "All three Titans destroyed";
}
el("primeRoute").hidden = quick;
document.body.classList.toggle("prime", primeMode);
if (primeMode) {
  el("reset").textContent = "Restart Prime";
  document.querySelector("#sale small")!.textContent = "SUNSET PORT";
  document.querySelector("#receipt h2")!.textContent = "Landed";
  el("fire").setAttribute("aria-label", "Fire • Drag to aim");
  el("round").onclick = () => {
    const r = game.titans as Prime;
    r.ammo = (r.ammo + 1) % 5;
    r.power = 0;
    game.arcade.notify(
      [
        "Frost • Weaken rock",
        "Magma • Pierce armor",
        "Gravity • Gather debris",
        "Gold • Find rare ore",
        "Titan • Hold and release",
      ][r.ammo],
    );
    note(480, 700 + 100 * r.ammo, 0.18);
  };
}
const draft = el("draft") as HTMLDialogElement;
function icon(k: Power) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.style.color = cards[k][2];
  svg.setAttribute("aria-label", cards[k][0]);
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", cards[k][3]);
  svg.append(path);
  return svg;
}
el("mods").onclick = () => {
  if (paused || game.dock || !game.powers.offer.length) return;
  paused = true;
  clear();
  game.fireQueued = false;
  if (game.titans instanceof Prime) game.titans.power = 0;
  game.firing = false;
  sound(false);
  el("cards").replaceChildren(
    ...game.powers.offer.map((k, i) => {
      const b = document.createElement("button"),
        title = document.createElement("strong"),
        desc = document.createElement("span");
      b.autofocus = i === 0;
      b.dataset.power = k;
      b.style.setProperty("--accent", cards[k][2]);
      title.textContent = cards[k][0];
      desc.textContent = cards[k][1];
      b.append(icon(k), title, desc);
      b.onclick = () => {
        if (!draft.open || !game.powers.take(k, game.elapsed)) return;
        el("active").append(icon(k));
        el("mods").hidden = true;
        game.arcade.notify(cards[k][0] + " active");
        draft.close();
        if (opts.sound && started) {
          sound(true);
          note(440, 1320, 0.35);
        }
      };
      return b;
    }),
  );
  draft.showModal();
};
draft.onclose = () => {
  paused = false;
  last = performance.now();
  if (document.hidden || innerWidth < innerHeight) pause();
  else if (started) playAudio();
};
const dialogOpen = () =>
  !!document.querySelector("#bridge[open]") ||
  (!!story && (el("novel") as HTMLDialogElement).open);
function pause() {
  if (game.dock || home?.active || paused || dialogOpen()) return;
  paused = true;
  clear();
  game.fireQueued = false;
  if (game.titans instanceof Prime) game.titans.power = 0;
  game.firing = false;
  sound(false);
  const selector = el("armament") as HTMLSelectElement;
  selector.parentElement!.hidden =
    !!game.titans ||
    (story?.patrol !== undefined && story.stage !== 1) ||
    (game.voyage.free && !story);
  selector.value = String(game.gun);
  const mods = el("buildInfo");
  mods.hidden = !game.kit.picks.length;
  menu.classList.toggle("withMods", !mods.hidden);
  mods.textContent =
    "Run · " + game.kit.picks.map((i) => traits[i][0]).join(" + ");
  el("pauseKeys").hidden = !game.space;
  menu.showModal();
}
function resume() {
  menu.close();
  paused = false;
  playAudio();
  last = performance.now();
}
function restart() {
  if (story) {
    resume();
    if (story.demo && story.s.long) {
      location.reload();
      return;
    }
    if (story.demo) {
      story.arena(game, true);
      return;
    }
    playChapter(story.i);
    return;
  }
  if (game.voyage.trial) {
    exitTrial();
    return;
  }
  if (game.space) save();
  game = flight();
  equipShip(game);
  el("active").replaceChildren();
  game.arcade.levels = opts.levels;
  sold = false;
  clear();
  sale.close();
  resume();
}
const arsenal = el("armament") as HTMLSelectElement;
guns.forEach((spec, i) =>
  arsenal.add(new Option(spec.name + " · " + spec.hint, String(i))),
);
arsenal.onchange = () => {
  game.gun = arsenal.selectedIndex;
  if (story) {
    story.s.gun = game.gun;
    story.s.heavy = game.heavy;
    save();
  }
};
el("resume").onclick = resume;
menu.oncancel = (e) => {
  e.preventDefault();
  resume();
};
sale.oncancel = (e) => e.preventDefault();
el("reset").onclick = restart;
el("rescue").onclick = () => {
  if (story) {
    if (story.demo) {
      location.assign("/");
      return;
    }
    location.reload();
    return;
  }
  game.rescue();
  resume();
};
el("sell").onclick = () => {
  if (!game.dock) return;
  if (sold) return;
  sold = true;
  if (game.space)
    credit(settlement, materials(game.hold.items, settlement.level));
  settle(pilot, game.hold.items, game.broken);
  opts.cash += game.hold.sell() + game.arcade.bonus;
  if (!quick && !game.voyage.free)
    opts.best = opts.best ? Math.min(game.elapsed, opts.best) : game.elapsed;
  save();
  if (el("hangar").dataset.open === "yes") {
    shop();
    el("receipt").hidden = true;
    el("store").hidden = false;
  } else restart();
};
el("hangar").onclick = () => {
  el("hangar").dataset.open = "yes";
  el("sell").click();
};
el("launch").onclick = restart;
el("pause").onclick = pause;
for (const id of ["boost", "mag", "fire"])
  el(id).onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (id === "mag" || id === "boost")
        el(id).dispatchEvent(
          new KeyboardEvent("keydown", {
            key: id === "boost" ? "Shift" : "e",
            code: id === "boost" ? "ShiftLeft" : "KeyE",
            bubbles: true,
          }),
        );
    }
  };
const fps = el("fps") as HTMLSelectElement;
fps.value = String(opts.fps);
fps.onchange = () => {
  opts.fps = +fps.value;
  save();
};
for (const k of ["lefty", "dynamic", "largePads"]) {
  const b = el(k) as HTMLInputElement;
  b.checked = opts[k];
  document.body.classList.toggle(k, b.checked);
  b.onchange = () => {
    opts[k] = b.checked;
    document.body.classList.toggle(k, b.checked);
    save();
  };
}
for (const id of ["sense", "vibe", "reduce", "sound", "music"]) {
  const a = el(id) as HTMLInputElement;
  if (id === "sense") a.value = opts[id];
  else a.checked = opts[id];
  a.oninput = () => {
    opts[id] = id === "sense" ? +a.value : a.checked;
    if (id === "reduce")
      document.body.classList.toggle("minimalMotion", opts.reduce);
    save();
  };
}
let drawingWidth = 0,
  drawingHeight = 0,
  drawingRatio = 0;
function resize() {
  if (settlement.legacy.profile)
    quality = [0, 2, 1, 0][settlement.legacy.profile];
  const w = innerWidth,
    h = innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const limit = wide() ? [3840, 2880, 2048, 1600][quality] : 1800;
  const ratio =
    ((Math.min(devicePixelRatio, limit / w, Math.sqrt(8294400 / (w * h)), 2) *
      config.scale) /
      100) *
    (wide() ? 1 : [1, 0.91, 0.75, 0.6][quality]);
  if (w !== drawingWidth || h !== drawingHeight || ratio !== drawingRatio) {
    renderer.setDrawingBufferSize(w, h, ratio);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    drawingWidth = w;
    drawingHeight = h;
    drawingRatio = ratio;
  }
  if (w < h && started) {
    if (!wide() || story || !game.space) pause();
    else {
      clear();
      sound(false);
    }
  } else if (
    w >= h &&
    started &&
    !paused &&
    document.body.classList.contains("portraitDeck") &&
    !dialogOpen()
  )
    playAudio();
  document.body.classList.toggle(
    "portraitDeck",
    w < h &&
      wide() &&
      lobby &&
      !story &&
      (!!home?.active || !!game.space) &&
      !game.dock,
  );
}
let photoActive = false;
function photo() {
  if (!paused) pause();
  if (!menu.open) return;
  menu.close();
  photoActive = true;
  document.body.classList.add("photoMode");
  render(game, 1);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "WreckSpace.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  });
}
function leavePhoto() {
  if (!photoActive) return;
  photoActive = false;
  document.body.classList.remove("photoMode");
  menu.showModal();
}
window.addEventListener(
  "keydown",
  (e) => {
    if (photoActive) {
      e.stopImmediatePropagation();
      e.preventDefault();
      leavePhoto();
    }
  },
  true,
);
window.addEventListener(
  "pointerdown",
  (e) => {
    if (photoActive) {
      e.stopImmediatePropagation();
      leavePhoto();
    }
  },
  true,
);
consoleSetup((opts.deck ??= {}), save, resize, settlement.legacy, photo);
function openKeys() {
  if (home?.active || menu.open) {
    showKeys();
    return;
  }
  if (!game.space || paused || dialogOpen() || game.dock) return;
  pause();
  if (menu.open) showKeys(resume);
}
for (const id of ["homeKeys", "pauseKeys", "flightKeys"])
  el(id).onclick = openKeys;
window.addEventListener(
  "keydown",
  (e) => {
    if (e.key !== "F1" || e.altKey || e.metaKey || e.ctrlKey) return;
    const guide = el("keyGuide") as HTMLDialogElement;
    if (
      document.querySelector("dialog[open]:not(#menu):not(#keyGuide)") ||
      (!guide.open && !home?.active && !game.space)
    )
      return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) {
      if (guide.open) guide.close();
      else openKeys();
    }
  },
  true,
);
const manage = document.createElement("button");
manage.id = "manage";
manage.textContent = "Open command deck";
document.querySelector("aside")!.append(manage);
manage.onclick = () => {
  if (home?.active) el("fly").click();
  if (!game.space) {
    game.hold.items = settlement.cargo.slice();
    new Universe(settlement, 0, save).start(game);
  }
  if (paused) resume();
  command(1);
};
window.onresize = resize;
visualViewport?.addEventListener("resize", resize);
resize();
window.onblur = pause;
document.onvisibilitychange = () => {
  if (document.hidden && started) {
    if (game.space) save();
    pause();
  }
};
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  pause();
  el("resume").innerText = "Restart graphics";
  el("resume").onclick = () => location.reload();
});
const act = bind(
  (id) => {
    if (home?.active || atlas.box.open || dialogOpen()) return;
    if (game.space && !paused) {
      const legacy = config.mode === "Legacy";
      if (config.mode === "Arcade") {
        if (id === "KeyW") game.hop();
        if (id === "KeyE") id = "right";
      }
      if (id === "KeyT") return el("pace").click();
      if (id === "KeyM" || id === "map") return command(1);
      if (id === "KeyB") return command();
      if (id === "Tab" || id === "loot") return command(5);
      if (id === "KeyC" || id === "camera") {
        settlement.legacy.cockpit = !settlement.legacy.cockpit;
        save();
        return;
      }
      if (id === "KeyP") return photo();
      if (id === "KeyH") {
        config.hud = config.hud === "Full" ? "Minimal" : "Full";
        document.body.dataset.hud = config.hud;
        opts.deck.hud = config.hud;
        save();
        return;
      }
      if ((id === "KeyR" && !legacy) || id === "scan") {
        game.space.scan(game);
        return;
      }
      if (id === "KeyF" && !legacy) id = "mag";
      if (config.mode === "Advanced" && ["KeyQ", "KeyE", "Space"].includes(id))
        return;
    }
    if (id === "KeyE") id = "mag";
    if (id === "prev" && !game.titans)
      id = "Digit" + (((game.gun + guns.length - 1) % guns.length) + 1);
    if (/^Digit[1-7]$/.test(id) && !game.titans && !paused) {
      game.gun = Number(id.slice(-1)) - 1;
      if (story) {
        story.s.gun = game.gun;
        story.s.heavy = game.heavy;
        save();
      }
    }
    if (id === "KeyV") el(story ? "weapon" : "classicWeapon").click();
    if (story && id === "KeyF") story.special = true;
    if (story && id === "KeyC") story.slot = 1 - story.slot;
    if (story && id === "KeyR") {
      story.align(game);
      return;
    }
    if (id === "pause") {
      if (paused) resume();
      else pause();
      return;
    }
    if (!started) {
      route.hidden = true;
      el("primeRoute").hidden = true;
      el("expedition").hidden = true;
      started = true;
      if (
        !document.fullscreenElement &&
        matchMedia("(pointer: coarse)").matches
      )
        window.addEventListener("pointerup", () => void enterScreen(), {
          once: true,
        });
      el("tip").hidden = true;
      playAudio();
    }
    if (id === "fire" || id === "mouse" || id === "Space")
      game.fireQueued = true;
    if (id === "left" || id === "KeyQ") game.evade(-1);
    if (id === "right" || id === "KeyR") game.evade(1);
    if (id === "arrow") {
      if (game.space?.od.event === 4) {
        const d = game.space.od.whale.clone().sub(game.pos);
        game.yaw = Math.atan2(-d.x, -d.z);
        game.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
        return;
      }
      if (game.space?.target) {
        game.space.focus(game);
        return;
      }
      const dir = new V(
        -game.pos.x,
        -game.pos.y,
        centers[game.zone] - game.pos.z,
      );
      if (dir.z >= 0 && game.zone < 3)
        dir.z = centers[game.zone + 1] - game.pos.z;
      game.yaw = Math.atan2(-dir.x, -dir.z);
      game.pitch = Math.atan2(dir.y, Math.hypot(dir.z, dir.x));
      game.arcade.notify("Course corrected · Flight resumed", 1.5);
    }
    if (id === "boost" && !game.boost) {
      game.impactFX.startDash(game.elapsed);
      game.kit.boost(game, input.x || -game.bank);
      game.dash =
        (game.model === 1 ? 2 : 1.6) *
        (game.space && settlement.level >= 2 ? 1.25 : 1);
      game.boost =
        (6 - opts.levels[0] * 0.75 - Number(game.model === 3)) /
        game.kit.thrust;
      note(98, 850, 0.6);
    }
    if (id === "mag" && !game.mag) {
      game.activateMagnet();
    }
    if (id === "Backquote") el("debug").hidden = !el("debug").hidden;
  },
  () =>
    !home?.active &&
    !dialogOpen() &&
    !paused &&
    !game.dock &&
    innerWidth > innerHeight,
  (code) => (game.space ? translate(code) : code),
  () => config.dodge,
);
function humDock() {
  if (opts.sound) note(690, 1380, 0.8);
  setTimeout(() => {
    if (game.dock) sound(false);
  }, 900);
}
function hud(g: Game) {
  instruments(g);
  if (!g.titans && !story) {
    const v = g.voyage;
    const ready = jobs.findIndex(
      (j, i) => pilot.progress[i] >= j[2] && !(pilot.claimed & (1 << i)),
    );
    const i = ready >= 0 ? ready : pilot.tracked;
    hudTools(g);
    el("navMap").hidden = !started || v.trial;
    el("navMap").classList.toggle("ready", ready >= 0);
    el("navMap").textContent =
      "✦ " +
      (ready >= 0
        ? "Claim"
        : jobs[i]
          ? jobs[i][0] + " " + pilot.progress[i] + "/" + jobs[i][2]
          : "Galaxy");
    if (!g.space) el("navMap").setAttribute("aria-label", "Galaxy map");
    el("navMap").onclick = () => openAtlas(ready >= 0 ? 1 : 0);
    document.body.classList.toggle("exploring", v.free && !v.trial);
    el("cruise").hidden = !v.free || v.trial;
    el("cruise").textContent = ["Ⅱ Hold", "› Cruise", "» Fast", "‹ Back"][
      v.cruise
    ];
  }

  el("mods").hidden = !g.powers.offer.length || g.dock;
  el("aim").classList.toggle("impact", g.contact > 0);
  const label = g.impactFX.label(g.elapsed);
  if (el("aim").dataset.hit !== label) el("aim").dataset.hit = label;
  if (!started && quick) el("tip").textContent = "Hold fire to break rock";
  el("combo").textContent =
    g.arcade.comboLeft > 0 && g.arcade.chain > 1
      ? "×" + g.arcade.chain + "  COMBO"
      : g.arcade.rapid > 0
        ? "RAPID  " + Math.ceil(g.arcade.rapid)
        : "";
  const reminder =
    g.voyage.free && g.voyage.sectorTime < 6 && !g.arcade.timer
      ? systems[g.voyage.sector][3]
      : g.arcade.timer > 0
        ? g.arcade.message
        : g.elapsed > 1 && g.elapsed < 5 && !g.firing && !g.broken
          ? "Hold the fire button"
          : g.elapsed > 6 && g.elapsed < 9
            ? "Steer with the left stick"
            : g.elapsed > 11 && g.elapsed < 14
              ? "Break 3 Nova cores • +300"
              : g.elapsed > 22 && g.elapsed < 26
                ? "Double tap the stick to dodge"
                : g.pos.z < -385 && g.pos.z > -394
                  ? "Align with the runway"
                  : g.zone === 1 &&
                      g.pos.z < -116 &&
                      g.pos.z > -124 &&
                      !g.broken
                    ? "Hold fire to mine"
                    : g.zone === 2 && g.pos.z < -250 && g.pos.z > -258 && !g.mag
                      ? "Tap the bolt to pull crystals"
                      : "";
  if (started) {
    el("tip").hidden = !reminder;
    if (reminder) el("tip").innerText = reminder;
  }
  el("region").textContent =
    g.titans instanceof Prime
      ? regions[g.titans.stage]
      : g.titans
        ? realms[g.titans.stage]
        : names[g.zone];
  if (
    g.voyage.free &&
    g.voyage.sector >= 4 &&
    (g.voyage.outer || Math.abs(g.pos.z - systems[g.voyage.sector][6]) < 40)
  )
    el("region").textContent = systems[g.voyage.sector][0].toUpperCase();
  if (g.titans) {
    const run = g.titans;
    el("boss").hidden = false;
    if (!(run instanceof Prime))
      el("tName").textContent = run.stage + 1 + " / 3   " + titles[run.stage];
    (el("health") as HTMLProgressElement).value = run.remaining;
    if (!(run instanceof Prime))
      el("health").style.setProperty(
        "--fill",
        ["#ffb128", "#39ffec", "#ff579e"][run.stage],
      );
    el("tip").hidden = false;
    el("tip").textContent =
      run.warning > 0 || run.transition
        ? run.hint
        : g.arcade.timer > 0
          ? g.arcade.message
          : run.hint;
    el("tip").classList.toggle("danger", run.warning > 0);
    el("aim").hidden = !!run.transition;
  }
  if (g.titans instanceof Prime) {
    const r = g.titans;

    el("tName").textContent =
      r.stage +
      1 +
      " / 5   " +
      (r.stage === 4 ? "Landing" : r.split ? "Core" : "Vein");
    el("round").hidden = r.stage === 4;
    el("fire").hidden = el("mag").hidden = r.stage === 4;
    el("mods").hidden = r.stage === 4 || !g.powers.offer.length;
    el("round").setAttribute("aria-label", ammo[r.ammo] + " • Switch ammo");
    el("health").style.setProperty(
      "--fill",
      ["#ffb923", "#22fdda", "#ff5324", "#74d6ff", "#ffe481"][r.stage],
    );
    el("round").textContent =
      "◆  " +
      ammo[r.ammo] +
      (r.ammo === 4 ? " " + Math.round(r.power * 100) + "%" : "  ›");
    el("round").style.color = [
      "#88faff",
      "#ffa365",
      "#fda8ff",
      "#ffe26b",
      "#ff9b9b",
    ][r.ammo];
    el("aim").hidden = !!r.transition || r.stage === 4;
  }
  el("load").innerText = g.hold.items.length + "/" + g.hold.limit;
  el("hp").innerText = String(Math.round(g.hp));
  el("shield").style.width = g.hp + "%";
  el("bar").style.width = (g.hold.items.length * 100) / g.hold.limit + "%";
  el("cash").innerText = opts.cash.toLocaleString("en-US");
  el("compass").style.backgroundPositionX = g.yaw * 100 + "px";
  el("mag").style.setProperty(
    "--cd",
    g.mag ? (1 - g.mag / 9) * 100 + "%" : "0%",
  );
  el("boost").style.setProperty(
    "--cd",
    g.boost
      ? (1 - g.boost / (6 - opts.levels[0] * 0.75 - Number(g.model === 3))) *
          100 +
          "%"
      : "0%",
  );
  el("fire").classList.toggle("active", g.firing);
  el("mag").classList.toggle("active", !!g.pull);
  el("top").style.boxShadow = g.hurt > 1 ? "inset 0 12px 25px #ff385888" : "";
  const target = new V(0, 0, centers[g.zone]);
  if (g.zone < 3 && target.z > g.pos.z - 1) target.z = centers[g.zone + 1];
  if (g.space?.target) target.copy(g.space.target.p);
  if (g.space?.od.event === 4) target.copy(g.space.od.whale);
  target.sub(g.pos).applyQuaternion(g.rot.invert());
  const a = el("arrow"),
    angle = Math.atan2(
      -target.y,
      target.z > 0 ? (target.x < 0 ? -10 : 10) : target.x,
    );
  a.hidden =
    g.voyage.outer ||
    raid ||
    (target.z < 0 &&
      Math.hypot(target.x, target.y) < Math.max(4, -target.z * 0.25));
  a.style.left = 50 + 38 * Math.cos(angle) + "%";
  a.style.top = 48 + 24 * Math.sin(angle) + "%";
  a.style.transform = "translate(-50%, -50%) rotate(" + angle + "rad)";
  const classic = started && !story && !g.titans && !g.voyage.free && !g.dock;
  el("journey").hidden = el("classicWeapon").hidden = !classic;
  el("reward35").hidden = true;
  const controls = el("pilotControls");
  controls.hidden = !(classic && g.space);
  document.body.classList.toggle(
    "cockpit",
    !!(classic && g.space && settlement.legacy.cockpit),
  );
  if (classic && g.space) {
    const u = g.space,
      [label, n, total] = u.objective(g);
    el("region").textContent = u.name.toUpperCase();
    el("pace").textContent = u.approach
      ? "◎ Approach"
      : ["Ⅱ Hold", "› Cruise", "» Fast"][u.od.throttle];
    el("pace").onclick = () => {
      u.approach = undefined;
      u.od.throttle = (u.od.throttle + 1) % 3;
      el("pace").textContent = ["Ⅱ Hold", "› Cruise", "» Fast"][u.od.throttle];
    };
    el("reward35").textContent =
      g.elapsed < u.od.until ? u.od.toast : u.od.caption(g);
    el("reward35").hidden = !el("reward35").textContent;

    el("journey").querySelector("span")!.textContent = label;
    const progress = el("journey").querySelector("progress")!;
    progress.max = total;
    progress.value = n;
    progress.setAttribute("aria-label", label);
    el("classicWeapon").textContent = guns[g.gun].name + " ⇄";
    el("navMap").textContent =
      n === total && !u.enemy && settlement.level < 10 ? "◆ Build" : "✦ Base";
    el("navMap").classList.toggle(
      "ready",
      n === total && !u.enemy && settlement.level < 10,
    );
    el("navMap").setAttribute("aria-label", "Base, galaxy and fleet");
    el("navMap").onclick = () => command();
    if (!u.target && u.od.event !== 4) a.hidden = true;
    el("tip").hidden = false;
    el("tip").textContent = g.arcade.timer
      ? g.arcade.message
      : u.event || u.rift || u.od.event >= 0
        ? u.hint
        : n === total && !u.enemy && settlement.level < 10
          ? "Tap Build · Return & unload"
          : !a.hidden
            ? "Tap arrow · " + u.hint
            : u.hint;
  } else if (classic) {
    const dist = clamp(Math.floor(425 + g.pos.z), 0, 425);
    el("journey").querySelector("span")!.textContent =
      "Sunset Port · " + dist + " m   |   Cargo " + g.hold.value + " credits";
    el("journey").querySelector("progress")!.value = 425 - dist;
    el("classicWeapon").textContent = guns[g.gun].name + " ⇄";
    el("tip").hidden = false;
    el("tip").textContent =
      g.arcade.timer > 0
        ? g.arcade.message
        : !a.hidden
          ? "Tap the arrow to face the port"
          : dist < 40
            ? "Line up to sell your cargo"
            : g.hold.items.length >= 80
              ? "Cargo full · Boost to port"
              : g.elapsed < 6
                ? "Break rocks · Sell cubes at port"
                : g.firing
                  ? "Auto pickup · Tap bolt for distant cubes"
                  : "Hold fire · Double arrow to boost";
  }
  if (story) {
    story.ui(g);
    return;
  }
  if (g.dock && !sale.open) {
    if (g.voyage.trial) {
      exitTrial();
      return;
    }
    humDock();
    clear();
    el("hangar").dataset.open = "no";
    el("receipt").hidden = false;
    el("store").hidden = true;
    sale.showModal();
    el("summary").innerText =
      (Object.keys(ores) as Ore[])
        .filter((m) => g.hold.items.includes(m))
        .map(
          (m) =>
            ores[m][1] + " × " + g.hold.items.filter((v) => v === m).length,
        )
        .join("  ·  ") +
      (g.arcade.cores ? "\nNova cores × " + g.arcade.cores : "") +
      (g.arcade.bonus ? "\nFlight bonus ⬡ " + g.arcade.bonus : "") +
      "\nShield " +
      Math.round(g.hp) +
      " · Breaks " +
      g.broken +
      " · " +
      (g.hold.items.length + Math.min(30, g.broken * 10)) +
      " XP" +
      "\n\n⬡ +" +
      (g.hold.value + g.arcade.bonus) +
      "   •   " +
      Math.round(g.elapsed) +
      "s" +
      (!quick && !g.voyage.free && opts.best
        ? "   • Best " + Math.round(opts.best) + "s"
        : "");
  }
}

const dolly = new V();
function render(g: Game, alpha: number) {
  view.ultra = quality === 0 && wide();
  const p = g.prev.clone().lerp(g.pos, alpha),
    q = g.rot,
    t = time.value;
  biome.value = g.titans ? g.titans.stage + 1 : 0;
  if (g.titans) {
    const a = g.titans.mark;
    ember.value.set(
      a.x,
      a.y,
      a.z,
      g.titans.transition ? 0 : g.titans.open ? 1 : 0.25,
    );
  }
  zone.value = g.titans
    ? Math.min(2, 1 + g.titans.stage)
    : clamp((-p.z - 55) / 60, 0, 1) +
      clamp((-p.z - 178) / 74, 0, 1) +
      clamp((-p.z - 308) / 76, 0, 1);
  if (g.titans instanceof Prime) {
    biome.value = [1, 2, 4, 5, 0][g.titans.stage];
    zone.value = [1, 2, 1, 2, 3][g.titans.stage];
  }
  if (g.voyage.outer) {
    zone.value = [1, 2, 0, 1, 3, 2, 3][g.voyage.sector - 6];
    biome.value = [4, 5, 2, 3, 1, 3, 0][g.voyage.sector - 6];
  }
  if (g.space?.id) {
    zone.value = [0, 1, 2, 1, 2, 0, 3, 3, 1][g.space.sector];
    biome.value = 1 + ((g.space.galaxy * 2 + g.space.sector) % 5);
  }
  ship.flex(opts.reduce ? 0 : g.bank, g.dash && !opts.reduce ? 1 : 0);
  ship.position.copy(p);
  ship.quaternion.copy(q);
  ship.rotateZ(g.bank);
  if (!opts.reduce && g.kit.roll > 0) {
    const f = 1 - g.kit.roll / 0.64;
    ship.rotateZ(-g.kit.direction * Math.PI * 2 * f * f * (3 - 2 * f));
    ship.position.y += Math.sin(f * Math.PI) * 0.6;
  }
  ship.rotateX(0.215 - g.tilt * 0.14 + (opts.reduce ? 0 : g.kick * 0.035));
  if (!opts.reduce) {
    ship.rotateY(-g.turn * 0.16);
    ship.position.add(
      new V(
        g.turn * 0.32,
        Math.sin(t * 2.7) * 0.044,
        g.kick * 0.17,
      ).applyQuaternion(q),
    );
  }
  const follow =
    Math.max(0.85, g.follow) +
    (opts.reduce
      ? 0
      : Math.min(0.13, Math.max(0, g.speed - 5) * 0.006) +
        Math.min(1, g.dash * 3) * 0.07);

  camera.position.copy(p).addScaledVector(g.offset, follow);
  camera.quaternion.copy(q);
  if (!opts.reduce && !g.firing) {
    camera.rotateY(g.cameraX * 0.064);
    camera.rotateX(g.cameraY * 0.048);
  }
  if (!opts.reduce && !g.titans) {
    const departure = Math.max(0, 1 - g.elapsed / 1.45);
    const approach = story ? 0 : clamp((-p.z - 398) / 25, 0, 1);
    camera.position.addScaledVector(
      dolly.set(0, 1.65, 3.6).applyQuaternion(q),
      departure * departure,
    );
    ship.position.y -= approach * 0.48;
    ship.rotateX(-0.18 * approach);
  }
  camera.fov =
    (raid ? 50 : 46) +
    Math.max(0, 2.03 - camera.aspect) * 16 +
    (opts.reduce
      ? 0
      : Math.max(0, g.speed - 4) * (story?.flying ? 0.15 : 1.1) +
        g.voyage.warp * 13 -
        g.focus * 1.45 +
        3.6 * Math.exp(-5 * (1.85 - g.fractureTime)));
  if (!opts.reduce) {
    const hitAge = g.elapsed - g.impactFX.last;
    const impulse =
      Math.sin(Math.min(1, hitAge / 0.17) * Math.PI) * Math.exp(-hitAge * 11);
    camera.fov += impulse * (g.impactFX.heavy ? 1.35 : 0.34);
    camera.fov += Math.min(1, g.dash * 3) * 2;
  }
  camera.fov += config.fov - (input.aim || input.padAim ? 9 : 0);
  camera.updateProjectionMatrix();
  camera.rotateX(-Math.atan(0.1 * Math.tan((camera.fov * Math.PI) / 360)));
  if (!opts.reduce)
    camera.rotateZ(g.rumble * Math.sin(t * 108) * 0.045 + g.bank * 0.035);
  const cockpit = !!g.space && settlement.legacy.cockpit && !g.space.docked;
  ship.visible = !cockpit;
  chase.value.set(
    p.x,
    p.y,
    p.z,
    !cockpit && !g.space?.docked && !g.titans ? 1 : 0,
  );
  if (cockpit) {
    camera.position.copy(p);
    camera.quaternion.copy(q);
  }
  if (g.space?.docked) {
    ship.visible = false;
    const a = opts.reduce ? 0 : Math.sin(t * 0.24) * 0.31;
    const distance =
      29 +
      settlement.level * 1.4 +
      (settlement.legacy.districts.some(Boolean) ? 10 : 0);
    camera.position.set(
      18 * Math.sin(a),
      11 + settlement.level * 0.5,
      30 - distance * Math.cos(a),
    );
    camera.lookAt(0, -1, 30);
    camera.rotateY(
      -Math.atan(0.51 * camera.aspect * Math.tan((camera.fov * Math.PI) / 360)),
    );
  }
  if (story?.flying) {
    const field = story.flying.bodies;
    view.sync(story.route || story.help ? [...field, story.survivor] : field);
  } else if (story?.patrol) view.sync(story.patrol.bodies);
  else if (story?.boss) view.sync(g.bodies);
  else if (g.titans) {
    const run = g.titans;
    const warp =
      run.transition > 0 && (primeMode || run.stage !== 2)
        ? clamp(1 - run.transition / 0.56, 0, 1)
        : run.stage > 0
          ? clamp(1 - run.clock / 0.5, 0, 1)
          : 0;
    canvas.style.opacity = String(1 - warp);
    camera.position.x *= 0.63;
    camera.position.y = 2.45 + p.y * 0.78;
    if (!opts.reduce) {
      const lift = clamp((run.mark.y - camera.position.y - 5) / 6, 0, 1);
      camera.rotateX(lift * 0.074);
    }
    camera.updateMatrixWorld();
    const screen = g.titans.mark.clone().project(camera);
    el("aim").style.left = 50 + 50 * screen.x + "%";
    el("aim").style.top = 50 - 50 * screen.y + "%";
    view.sync([...g.titans.terrain, ...g.bodies, ...g.titans.warm]);
  } else {
    const visible =
      g.space?.docked && g.space.base
        ? g.bodies
        : g.bodies.filter((b) =>
            g.space
              ? b.p.distanceToSquared(p) < (view.ultra ? 155 : 112) ** 2
              : Math.abs(b.p.z - p.z) < 107,
          );
    if (story?.mode === "mission" && (story.route || story.help))
      visible.push(story.survivor);
    view.sync(visible);
  }
  if (ship.visible)
    for (const s of [-1, 1]) {
      const point = (x: number, y: number, z: number) =>
        new V(x * s, y, z).applyQuaternion(ship.quaternion).add(ship.position);
      for (let i = 0; i < 7; i++) {
        const k = i + ((t * (6 + g.speed * 0.55)) % 1);
        const a = point(0.77, -0.14, 2.08 + k * (0.56 + g.speed * 0.025));
        cubes.addOne(a, ship.jet, 0.164 - k * 0.018, 0, 1.18 - k * 0.07);
        lights.addOne(a, ship.jet, 0.98 - k * 0.08, 0, 0.65);
      }
      if (g.side === s && g.kick > 0.2)
        lights.addOne(point(1.34, 0.27, -0.25), "ice", 2.7, 0, g.kick * 1.5);
      lights.addOne(point(0.77, -0.14, 1.71), ship.jet, 1.75, 0, 1.4);
      lights.addOne(point(1.48, 0.04, 1.04), "orange", 1.1, 0, 1.5);
      if (g.pull) lights.addOne(g.wing(s), "hot", 1.55);
      const [thrust, magnet, cannon] = opts.levels;
      for (let j = 0; j < thrust; j++) {
        const engine = point(0.98 + 0.15 * j, -0.1, 1.55);
        view.stones.addOne(engine, "steel", 0.28, 0);
        cubes.addOne(point(1 + 0.15 * j, -0.1, 1.75), ship.jet, 0.17, 0);
      }
      for (let j = 0; j < cannon; j++) {
        const wing = point(1.95 + j * 0.21, 0.06, 0.78 - j * 0.14);
        view.stones.addOne(wing, "ruby", 0.34, 0);
        cubes.addOne(
          point(1.95 + j * 0.21, 0.09, 0.97 - j * 0.14),
          "gold",
          0.14,
        );
      }
      if (magnet || story?.shield) {
        const u = opts.reduce ? 0 : t * 2;
        if (magnet) {
          const drone = point(
            2.8 + 0.22 * Math.cos(u),
            0.5 + 0.42 * Math.sin(u),
            0.15,
          );
          view.stones.addOne(drone, "steel", 0.43, u);
          cubes.addOne(drone.add(new V(0, 0, 0.24)), ship.jet, 0.18, u);
          lights.addOne(drone, "aqua", 1.3);
        }
        if (g.pull || (story?.shield && g.hurt))
          for (let j = 0; j < 22; j++) {
            const a = (j - 11) * 0.13;
            const spark = point(
              2.86 * Math.cos(a),
              1.25 * Math.sin(a),
              Math.sin(a * 3 + u),
            );
            cubes.addOne(spark, "ice", 0.089, a);
            lights.addOne(spark, "aqua", 0.52);
          }
      }
    }
  if (!opts.reduce && quality < 2) {
    const speck = new V();
    for (let i = 0; i < 84; i++) {
      const a = i * 2.4;
      speck
        .set(
          Math.sin(a) * (4 + (i % 19)),
          Math.cos(a) * (3 + (i % 11)),
          -((i * 19.51 + p.z + 600) % 42),
        )
        .add(p);
      cubes.addOne(
        speck,
        i % 3 ? "ice" : "hot",
        0.013 + 0.014 * (i % 3),
        a,
        0.84,
      );
    }
  }
  if (g.space) {
    g.space.od.hull.copy(ship.position);
    g.space.od.rotation.copy(ship.quaternion);
    g.space.draw(g, view, opts.reduce ? 0 : t);
  }
  g.kit.draw(g, view, opts.reduce ? 0 : t);
  if (!cockpit && g.kit.cloak)
    for (let j = 0; j < 18; j++) {
      const a = (j * Math.PI) / 9;
      cubes.addOne(
        g.kit.temp
          .set(Math.sin(a) * 1.9, Math.cos(a) * 0.45, 0.2)
          .applyQuaternion(q)
          .add(p),
        "aqua",
        0.12,
        a,
      );
    }
  effects(g, view, t, alpha, opts.reduce);
  for (const b of g.bodies) {
    if (b.p.distanceToSquared(p) > 65 ** 2) continue;
    if (b.zone === 1 && b.spin && b.cells.size > 500) {
      if (g.fractureTime > 0 && !opts.reduce) {
        const age = 1.85 - g.fractureTime;
        const c = b.pivot.clone().applyQuaternion(b.q).add(b.p);
        const side = Math.sign(c.x);
        const source = c
          .clone()
          .add(new V(-side * 5.25, -0.8, 1.75).applyQuaternion(b.q));
        lights.addOne(source, "orange", 13, 0, 1.09 * g.fractureTime);
        for (let i = 0; i < (quality > 1 ? 22 : 58); i++) {
          const s = (age + i * 0.483) % 1,
            a = 2.4 * i;
          const o = source
            .clone()
            .add(
              new V(
                -side * (1 + s * (2 + Math.sin(a) * 2)),
                Math.cos(a) * (1.3 + s * 4) - s * s,
                Math.sin(5 * i) * 2 + 3.6 * s,
              ),
            );
          lights.addOne(o, "amber", 0.87, 0, (1 - s) * g.fractureTime);
          cubes.addOne(
            o,
            i % 3 ? "orange" : "hot",
            0.115 * (1 - s),
            a + age * 4,
          );
        }
      }
      const center = b.p.clone().add(b.pivot.clone().applyQuaternion(b.q));
      const side = Math.sign(center.x);
      lights.addOne(
        center.add(new V(-side * 5, 0, 2.5)),
        "orange",
        12,
        0,
        1.15,
      );
    }
    if (b.zone === 2 && b.p.x !== 0)
      lights.addOne(b.p.clone().add(new V(0, 2.5, 3)), "pink", 10, 0, 0.72);
  }
  // Draw a continuous filament only for the pickups already in flight.
  const arcs = new Set<number>();
  for (const a of g.drops) {
    if (a.p.distanceToSquared(p) > 95 ** 2) continue;
    if (a.start && !g.powers.vortex) {
      if (g.zone === 2 && !arcs.has(a.side) && arcs.size < 2) {
        arcs.add(a.side);
        const end = g.wing(a.side);
        for (let j = 0; j < 96; j++) {
          const u = j / 96,
            spot = a.start.clone().lerp(end, u * u);
          spot.y += Math.sin(Math.PI * u) * 2.6;
          lights.addOne(spot, "hot", 0.86, 0, 0.33);
        }
      }
      for (let j = 1; j < 9; j++) {
        const u = Math.max(0, a.progress - j * 0.009),
          point = a.start.clone().lerp(g.wing(a.side), u * u);
        point.y += Math.sin(Math.PI * u) * 2.6;
        lights.addOne(point, a.ore, 0.6, 0, 0.32 - j * 0.028);
      }
    }
    cubes.addOne(
      a.p,
      a.ore,
      (g.fractureTime > 0 ? 0.29 : 0.38) + 0.18 * Math.sin(a.p.z) ** 2,
      t * 1.7 + a.p.x,
    );
    lights.addOne(a.p, a.ore, 2.17, 0, g.fractureTime > 0 ? 0.17 : 0.36);
  }
  const maxDust = Math.min(
    g.dust.length,
    opts.reduce ? 48 : quality > 1 ? 150 : 390,
  );
  for (let j = 0; j < maxDust; j++) {
    const a = g.dust[j];
    const stone = ["deep", "rock", "light", "slate"].includes(a.m);
    const size = a.size * Math.min(1, a.life * 2);
    const angle = a.life * (3 + a.size * 3) + a.p.y;
    (stone ? view.stones : cubes).addOne(
      a.p,
      a.m,
      size,
      angle,
      1,
      size * (stone ? 1.34 : 1),
    );
    if (stone && size > 0.43) {
      const q = view.stones.obj.quaternion;
      view.stones.addOne(
        a.p.clone().add(new V(0.74 * size, 0.19 * size, 0).applyQuaternion(q)),
        "deep",
        size * 0.64,
        angle,
      );
    }
    if (!stone && a.life > 1.35 && !quality && !opts.reduce) {
      for (let k = 1; k <= 3; k++)
        lights.addOne(
          a.p.clone().addScaledVector(a.v, -k * 0.024),
          "orange",
          size * (4 - k * 0.6),
          0,
          0.53 - k * 0.11,
        );
    }
    if (a.m === "amber" && !quality)
      lights.addOne(a.p, "orange", a.size * 6, 0, 0.48);
  }
  if (g.titans instanceof Prime) glow(g.titans, view, opts.reduce ? 0 : t);
  else if (g.titans) drawTitans(g, view, t, opts.reduce);
  else {
    if (!g.space?.id && !g.space?.docked)
      scenery?.(
        g,
        t,
        quality,
        !!story?.boss || !!story?.patrol || !!story?.flying,
      );
    if (
      !g.space?.id &&
      !g.space?.docked &&
      !story?.boss &&
      !story?.patrol &&
      !story?.flying
    )
      g.voyage.draw(g, view, opts.reduce);
    story?.draw(g, view, opts.reduce);
  }
  const sparks = view.sparks;
  const age = g.elapsed - g.impactFX.last;
  sparks.visible = !opts.reduce && age >= 0 && age < 0.96 && !g.titans;
  if (sparks.visible) {
    sparks.geometry.setDrawRange(
      0,
      quality >= 2 ? 54 : g.fractureTime > 0 ? 288 : 100,
    );
    const u = sparks.material.uniforms;
    u.origin.value.copy(g.impactFX.center);
    u.age.value = age;
    u.power.value = g.fractureTime > 0 ? 1.32 : g.impactFX.heavy ? 0.77 : 0.46;
  }
  view.quality = quality;

  sparks.geometry.setDrawRange(0, view.ultra ? 576 : 288);
  view.lens.material.uniforms.velocity.value =
    opts.reduce || !config.blur ? 0 : clamp((g.speed - 4) / 7, 0, 1);
  view.lens.material.uniforms.hit.value = clamp((g.hurt - 1) * 3, 0, 1);
  view.draw();
}
let stable = 0;
let last = performance.now(),
  acc = 0,
  frames: number[] = [],
  counter = 0;
let due = 0;
function loop(now: number) {
  requestAnimationFrame(loop);
  const ms = now - last;
  const period = opts.fps ? 1000 / opts.fps : 0;
  if (now + 0.75 < due) return;
  due = period && due > now - period ? due + period : now + period;
  input.advanced = config.mode === "Advanced";
  input.lookX = input.lookY = 0;
  poll(
    !paused &&
      !dialogOpen() &&
      !game.dock &&
      !home?.active &&
      innerWidth > innerHeight,
    act,
    game,
    opts.vibe,
  );
  if (
    document.pointerLockElement &&
    (paused || document.querySelector("dialog[open]"))
  )
    clear();

  last = now;
  if (paused || game.dock || innerWidth < innerHeight || document.hidden)
    return;
  const dt = clamp(ms / 1000, 0, 0.1);
  if (started || !opts.reduce) time.value += dt;
  if (home?.active) {
    home.draw(opts.reduce);
    return;
  }
  if (dialogOpen()) {
    if (game.space?.docked) render(game, 1);
    return;
  }
  if (started && story) {
    score(
      story.i,
      story.mode === "fight" ||
        story.patrol?.stage === 1 ||
        story.flying?.objective.kind === "pirate",
      story.phase,
      !!story.wing.target,
    );
    if (!story.boss) hum(game.speed);
  }
  acc += dt;
  if (!story?.boss && !story?.flying && !story?.patrol) game.load();
  while (acc >= 1 / 60) {
    if (started && !game.dock) {
      game.kit.sensitivity = opts.sense;
      game.kit.tick(game, 1 / 60);
      if (story) story.step(game, 1 / 60, opts.sense, opts.vibe);
      else {
        if (
          !game.space &&
          !game.voyage.free &&
          !game.titans &&
          !quick &&
          lobby
        ) {
          game.hold.items = settlement.cargo.slice();
          new Universe(settlement, 0, save).start(game);
        }
        game.step(1 / 60, opts.sense, opts.vibe);
        if (game.space) {
          game.space.tick(game, 1 / 60);
          if (game.space.docked) {
            unload();
            travel(0, true);
            command();
            acc = 0;
            return;
          }
        }
      }
      if (!story && !game.titans) {
        game.voyage.tick(game, 1 / 60);
        if (!game.voyage.trial && game.voyage.track(game, pilot)) save();
      }
    }
    acc -= 1 / 60;
  }
  if (game.space && counter % 4 === 0) {
    const od = game.space.od,
      d = od.convoy.clone().sub(game.pos).applyQuaternion(game.rot.invert());
    passBy(d.x, game.elapsed >= od.escape ? d.length() : 100);
  }
  render(game, acc * 60);
  if (counter++ % 3 === 0 || game.dock) hud(game);
  frames.push(ms);
  if (frames.length >= 180) {
    frames.sort((a, b) => a - b);
    const r = renderer.info.render;
    el("debug").innerText =
      frames[90].toFixed(1) +
      " ms • p95 " +
      frames[171].toFixed(1) +
      " ms • " +
      r.calls +
      " calls • " +
      r.triangles +
      " △ • " +
      game.bodies.length +
      " fragments • " +
      game.loaded.size +
      " sectors • Q" +
      quality;
    if (settlement.legacy.profile) {
      frames = [];
      return;
    }
    if (
      (frames[90] > (opts.fps === 30 ? 39 : 21) ||
        frames[171] > (opts.fps === 30 ? 52 : 30)) &&
      quality < 3
    ) {
      stable = 0;
      quality++;
      resize();
    } else if (quality > 0 && frames[171] < (opts.fps === 30 ? 35 : 18)) {
      if (++stable >= 5) {
        quality--;
        stable = 0;
        resize();
      }
    } else stable = 0;
    frames = [];
  }
}
if (import.meta.env.DEV)
  Object.assign(window, {
    startAt: (z: number) => {
      game = new Game();
      game.arcade.levels = opts.levels;
      sold = false;
      game.pos.z = game.prev.z = z;
    },
    read: () => game,
  });
// Keep the simulation stopped until the initial terrain is complete.
function prime(now: number) {
  const run = game.titans;
  if (run && !home?.active) {
    const bodies = [...game.bodies, ...run.terrain];
    if (
      !view.sync(bodies, performance.now() + 7) ||
      bodies.some((b) => b.dirty.size)
    ) {
      requestAnimationFrame(prime);
      return;
    }
  }
  last = now;
  requestAnimationFrame(loop);
}
window.addEventListener("pointerup", recoverAudio, true);
window.addEventListener("touchend", recoverAudio, true);
window.addEventListener("pageshow", recoverAudio);
if (raid) requestAnimationFrame(() => requestAnimationFrame(prime));
else requestAnimationFrame(loop);
