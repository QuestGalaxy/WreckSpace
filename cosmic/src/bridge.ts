import { deck } from "./deck";
import type { Group } from "three";
import { page35, act35 } from "./legacyUI";
import "./bridge.css";
import type { Game } from "./game";
import {
  barter,
  markets,
  worldName,
  minerals,
  plans,
  drones,
  craft,
  recipe,
  gear,
  galaxies,
  bosses,
  sectors,
  access,
  ranks,
  tier,
  credit,
} from "./colony";
import { types } from "./archipelago";
import { note } from "./audio";
const tabs = ["Base", "Galaxy", "Fleet", "Ship", "Journal"];
export function bridge(
  read: () => Game,
  travel: (id: number, dock?: boolean) => void,
  unload: () => void,
  save: () => void,
  resume: () => void,
  atlas: () => void,
  initial: number,
  ship: Group,
  reduce: boolean,
) {
  const panel = document.createElement("dialog");
  panel.id = "bridge";
  panel.setAttribute("aria-label", "Flight command");
  document.body.append(panel);
  const c = read().space!.c;
  const ui = deck(panel, read, ship, reduce, () => {
    save();
    draw();
  });
  let page = initial,
    a = read().space!.galaxy,
    receipt = "",
    closed = false;
  const exit = (missions = false) => {
    if (closed) return;
    closed = true;
    if (read().space!.docked) travel(0);
    document.body.classList.remove("inHaven");
    ui.close();
    panel.close();
    panel.remove();
    resume();
    if (missions) atlas();
  };
  panel.oncancel = (e) => {
    e.preventDefault();
    exit();
  };
  const button = (action: string, text: string, disabled = false, style = "") =>
    '<button class="' +
    style +
    '" data-act="' +
    action +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    text +
    "</button>";
  const costs = (cost: number[]) =>
    cost
      .map((n, i) =>
        n
          ? '<span class="' +
            (c.bank[i] < n ? "low" : "ok") +
            '">' +
            minerals[i] +
            " " +
            c.bank[i] +
            "/" +
            n +
            "</span>"
          : "",
      )
      .join("");
  const buy = (kind: string, i: number, title: string, desc: string) => {
    const cost = recipe(c, kind, i);
    return (
      "<article><b>" +
      title +
      "</b><p>" +
      desc +
      "</p>" +
      (cost
        ? "<div>" +
          costs(cost) +
          "</div>" +
          button(
            kind + "-" + i,
            kind === "build" ? "Construct" : "Craft",
            cost.some((x, j) => c.bank[j] < x),
            "go",
          )
        : "<strong>Complete</strong>") +
      "</article>"
    );
  };
  function draw() {
    const g = read(),
      u = g.space!,
      l = c.level;
    panel.classList.toggle("landed", u.docked && page === 0);
    document.body.classList.toggle("inHaven", u.docked && page === 0);
    let body = "";
    if (page === 0) {
      const plan = plans[l];
      body =
        '<div class="bay"><article><small>HAVEN  /  LV ' +
        l +
        "</small><h2>" +
        (u.docked
          ? "Welcome home"
          : g.hold.items.length +
            (g.hold.items.length === 1 ? " cube aboard" : " cubes aboard")) +
        "</h2><p>" +
        (receipt ||
          (u.docked
            ? "Cargo banked. Launch when ready."
            : "Every cube yields iron and credits at home.")) +
        "</p>" +
        (u.docked
          ? button("exit", "Launch ›", false, "go")
          : button("home", "Return & unload", false, "go")) +
        button("scan", l >= 3 ? "Radar · Track vein" : "Face nearest rock") +
        "</article>";
      body += plan
        ? buy("build", l, plan[0], plan[1])
        : "<article><b>Haven complete</b><p>" +
          (c.trophies.length === 5
            ? "Five guardians defeated · Explore the frontier"
            : c.legacy.ark === 5
              ? "Survey five Starfall systems to awaken the Astral Leviathan."
              : c.trophies.length === 4
                ? "Finish the Cosmic Ark to reach Starfall."
                : "Hunt the four guardians to restore the Cosmic Ark.") +
          "</p></article>";
      body +=
        '</div><p>Gold from amber · Crystal from caves · Amethyst from geodes · Magma from lava · Nova from cores · Quantum from vaults</p><div class="stock">' +
        c.bank
          .map((x, i) => "<span>" + minerals[i] + " <b>" + x + "</b></span>")
          .join("") +
        "</div>";
    }
    if (page === 0 && !u.docked) {
      const [from, price, to, n] = markets[u.galaxy];
      body +=
        "<article><b>Merchant · " +
        u.name +
        "</b><p>Exchange stored materials</p>" +
        button(
          "trade",
          price + " " + minerals[from] + " → " + n + " " + minerals[to],
          c.bank[from] < price,
        ) +
        "</article>";
    }
    if (page === 1) {
      body =
        '<div class="row">' +
        galaxies
          .map((n, i) => button("gal-" + i, n, false, a === i ? "sel" : ""))
          .join("") +
        "</div><p>Jump with cargo · Red sectors are dangerous · Survey " +
        c.surveyed.filter((x) => Math.floor(x / 9) === a && x % 9 !== 8)
          .length +
        '/5 · Break cores</p><div class="chart">';
      sectors.forEach((name, i) => {
        const id = a * 9 + i,
          lock = access(c, id);
        body += button(
          "jump-" + id,
          "<b>" +
            (c.surveyed.includes(id) ? "✓ " : "✦ ") +
            worldName(id) +
            "</b><em>" +
            (lock ||
              (u.id === id
                ? "Current system"
                : i === 8
                  ? "Guardian"
                  : types[[0, 0, 1, 2, 8, 5, 4, 7][i]])) +
            "</em>",
          !!lock,
          (a || [3, 5, 7, 8].includes(i) ? "danger " : "") +
            (u.id === id ? "sel" : ""),
        );
      });
      body += "</div>";
    }
    if (page === 2) {
      body =
        "<p>Escorts " +
        c.active.length +
        "/" +
        (1 + c.modules[7]) +
        " · " +
        (l < 4
          ? "Build the drone factory to unlock Pip."
          : "Equip helpers before launch or in flight.") +
        '</p><div class="bay">';
      const jobs = ["Ore tow", "Scout ruins", "Core haul"];
      if (l >= 9)
        body +=
          "<article><b>Freighter</b>" +
          (c.mission
            ? button(
                "claim",
                Date.now() < c.mission
                  ? "Check · " +
                      Math.ceil((c.mission - Date.now()) / 1000) +
                      "s"
                  : "Claim shipment",
              )
            : jobs
                .map((j, i) =>
                  button("send-" + i, j + " · " + (i + 1) * 2 + " min"),
                )
                .join("")) +
          "</article>";
      const roles = [
        "Collect out to 55 m",
        "Drill ahead every 1.6 s",
        "Reduce incoming damage",
        "Restore shield over time",
        "Extend pickup range",
        "Send 30 cubes home when full",
      ];
      drones.forEach(
        (d, i) =>
          (body += c.fleet.includes(i)
            ? "<article><b>" +
              d +
              "</b><p>" +
              roles[i] +
              "</p>" +
              button(
                "equip-" + i,
                c.active.includes(i) ? "Recall" : "Deploy",
                !c.active.includes(i) && c.active.length >= 1 + c.modules[7],
                c.active.includes(i) ? "sel" : "",
              ) +
              "</article>"
            : l < 4
              ? "<article>" + d + " · Locked</article>"
              : buy("drone", i, d, roles[i])),
      );
      body += "</div>";
    }
    if (page === 3) {
      body =
        "<h2>" +
        ranks[tier(c)] +
        " · " +
        c.modules.reduce((x, y) => x + y, 0) +
        "/32</h2><p>" +
        (l < 6
          ? "Build the research lab to craft parts."
          : "Every eight upgrades evolve your ship.") +
        "</p>";
      if (l >= 6)
        body +=
          '<p>Wing builder · Tap cells to mirror blocks on both wings</p><div class="tiles">' +
          Array.from({ length: 24 }, (_, i) =>
            button(
              "tile-" + i,
              c.wings.includes(i) ? "◆" : "+",
              false,
              c.wings.includes(i) ? "sel" : "",
            ),
          ).join("") +
          "</div>";
      body +=
        button(
          "paint",
          "Trim · " +
            ["Pearl", "Solar", "Rose", "Jade", "Ruby", "Sky"][c.paint],
        ) +
        button("trail", "Jet · " + ["Ion", "Pulse", "Solar"][c.trail]) +
        '<div class="bay">';
      gear.forEach(
        ([title, desc], i) =>
          (body +=
            l >= 6
              ? buy("gear", i, title + " · " + c.modules[i] + "/4", desc)
              : "<article>" + title + " · " + desc + "</article>"),
      );
      body += "</div>";
    }
    if (page === 4) {
      body =
        "<h2>" +
        c.visited.length +
        "/45 systems · " +
        c.rescues +
        " rescues</h2><p>" +
        c.runs +
        " deliveries · " +
        c.blueprint +
        " blueprints · " +
        c.finds.length +
        "/9 discoveries</p>";
      if (c.lost.length)
        body += button(
          "jump-" + c.lostAt,
          "Recover " + c.lost.length + " lost cubes · " + worldName(c.lostAt),
        );
      body +=
        '<div class="stock">' +
        types
          .map(
            (n, i) =>
              "<span>" + (c.finds.includes(i) ? "✓ " : "◇ ") + n + "</span>",
          )
          .join("") +
        "</div><p>" +
        bosses
          .map((n, i) => (c.trophies.includes(i) ? "★ " : "☆ ") + n)
          .join(" · ") +
        "</p>" +
        button("atlas", "Pilot missions ›");
    }
    if (page === 0) {
      if (c.legacy.ark === 5 && !u.docked)
        body += button(
          "transfer",
          "Beam cargo to Ark",
          !g.hold.items.length,
          "go",
        );
      body += button("page-8", "Alliances & events ›");
    }
    if (page === 3)
      body =
        '<div class="systems35">' +
        button("camera", c.legacy.cockpit ? "Cockpit" : "Chase camera") +
        button("assist", "Aim assist · " + (c.legacy.assist ? "On" : "Off")) +
        button(
          "profile",
          "Graphics · " +
            ["Auto", "Performance", "Balanced", "Ultra"][c.legacy.profile],
        ) +
        "</div>" +
        body;
    if (page === 4) body = button("page-8", "Alliances & events ›") + body;
    body = page35(c, page, button) + body;
    const scroll = panel.querySelector("section")?.scrollTop ?? 0;
    const focus = (document.activeElement as HTMLElement)?.dataset.act;
    panel.innerHTML =
      "<nav>" +
      tabs
        .map((x, i) => button("page-" + i, x, false, page === i ? "sel" : ""))
        .join("") +
      button("exit", u.docked ? "Launch" : "Fly ›", false, "go") +
      "</nav><section>" +
      body +
      "</section>";
    ui.draw(page, a);
    panel.querySelector("section")!.scrollTop = scroll;
    if (focus)
      panel
        .querySelector<HTMLButtonElement>('[data-act="' + focus + '"]')
        ?.focus({ preventScroll: true });
  }
  panel.onclick = (e) => {
    const btn = (e.target as Element).closest("button");
    if (!btn?.dataset.act || btn.disabled) return;
    const [kind, n] = btn.dataset.act!.split("-"),
      i = Number(n);
    const u = read().space!;
    if (kind === "exit" || kind === "atlas") {
      exit(kind === "atlas");
      return;
    }
    if (kind === "page") {
      page = i;
      panel.querySelector("section")!.scrollTop = 0;
    }
    if (kind === "transfer" && c.legacy.ark === 5) {
      unload();
      receipt = "Cargo stored aboard the Ark";
    }
    if (act35(c, kind, i)) {
      read().hold.limit = u.cargo;
      if (u.docked) travel(0, true);
      else if (kind === "assemble" && c.legacy.ark === 5) u.od.start(u, read());
    }
    if (kind === "gal") a = i;
    if (kind === "trade") barter(c, u.galaxy);
    if (kind === "home") {
      receipt =
        read().hold.items.length +
        " cubes · +" +
        (read().hold.value + read().arcade.bonus) +
        " credits";
      unload();
      travel(0, true);
    }
    if (kind === "route" && !access(c, i)) {
      if (u.id !== i || u.docked) travel(i);
      const g = read(),
        dest = g.space!;
      dest.scan(g);
      dest.approach = dest.target;
      dest.od.throttle = 1;
      exit();
      return;
    }
    if (kind === "jump" && !access(c, i)) {
      travel(i);
      exit();
      return;
    }
    if (kind === "scan") {
      if (u.docked) travel(0);
      read().space!.scan(read());
      exit();
      return;
    }
    if (craft(c, kind, i)) {
      note(490, 1570, 0.35);
      if (u.docked) travel(0, true);
      read().hold.limit = read().space!.cargo;
    }
    if (kind === "equip" && c.fleet.includes(i)) {
      if (c.active.includes(i)) c.active = c.active.filter((j) => j !== i);
      else if (c.active.length <= c.modules[7]) c.active.push(i);
    }
    if (kind === "tile" && c.level >= 6)
      c.wings = c.wings.includes(i)
        ? c.wings.filter((x) => x !== i)
        : [...c.wings, i];
    if (kind === "paint") c.paint = (c.paint + 1) % (c.blueprint ? 6 : 4);
    if (kind === "trail") c.trail = (c.trail + 1) % 3;
    if (kind === "send" && !c.mission && c.level >= 9) {
      c.job = i;
      c.mission = Date.now() + (i + 1) * 120000;
    }
    if (kind === "claim" && c.mission && Date.now() >= c.mission) {
      credit(
        c,
        [
          [45, 10],
          [10, 5, 12, 9],
          [25, 12, 6, 4, 2, 1],
        ][c.job],
      );
      c.mission = 0;
    }
    save();
    draw();
  };
  draw();
  panel.showModal();
}
