import { seasons, seasonState, weatherFx } from "./seasons";
import { aimPage, journalTick, trail, journalState } from "./journal";
import { centerOf } from "./continents";
import { grove, cascade } from "./grove";
import { returnArc, wilderness, Wilds, mysteryAim } from "./wilds";
import { vista, spray } from "./horizon";
import { Wildlife, vault, secrets, atmosphere } from "./reborn";
import { Vector3 as V, Quaternion } from "three";
import { Body, key, rng, tree, type M } from "../vox";
import { crystal, house } from "../world";
import { entry, landing, summit, center } from "./crown";
import type { Flight } from "./sim";
import type { View } from "../render";

export const expedition = () => ({
  ...wilderness(),
  ...journalState(),
  ...seasonState(),
  groveScars: [] as number[],
  echoes: 0,
  tracking: false,
  enabled: false,
  task: -1,
  launch: false,
  gate: 0,
  target: 0,
  path: [] as number[][],
  seen: 0,
  cleared: 0,
  items: [0, 0, 0, 0, 0, 0],
  earned: 0,
  rank: 1,
  scan: 0,
  assist: true,
  parked: false,
  heat: 0,
  cycles: 0,
});
export const grades = [
  "Common",
  "Uncommon",
  "Rare",
  "Epic",
  "Legendary",
  "Mythic",
];
export const items = [
  "Stardust",
  "Nectar",
  "Plasma crystal",
  "Alien relay",
  "Queen’s heart",
  "Ancient core",
];
export const tints: M[] = ["white", "lime", "aqua", "pink", "amber", "nova"];
export const values = [2, 5, 12, 24, 48, 100];
const axis = new V(0, 1, 0);
const biomes = [
  "Crown Valley",
  "Golden Forest",
  "Crystal Caverns",
  "Amber Ocean",
  "Hive Kingdom",
  "Broken Peaks",
  "Ancient Ruins",
  "Sky Islands",
  "Molten Core",
  "Dark Side",
];
export const sites = biomes.map((name, i) => {
  const angle = ((i - 1) * Math.PI) / 4 + 0.34 + (i === 9 ? 0.393 : 0);
  const r = i === 8 ? 205 : i === 7 ? 465 : 395;
  const p =
    i === 0
      ? summit
      : summit
          .clone()
          .add(
            new V(
              r * Math.sin(angle),
              i === 7 ? 102 : i === 8 ? -418 : i === 9 ? -193 : -146,
              r * Math.cos(angle),
            ),
          );
  const q = new Quaternion().setFromAxisAngle(axis, i ? angle : 0);
  const stop = i ? p.clone().add(new V(0, 4, 58).applyQuaternion(q)) : landing;
  return {
    name,
    p,
    q,
    stop,
    tier: [1, 1, 2, 0, 4, 2, 3, 3, 5, 4][i],
    color: [
      "#ffcf3b",
      "#b4ff72",
      "#62f9ff",
      "#ffae3a",
      "#fff290",
      "#b19dff",
      "#ff9eec",
      "#77ffd6",
      "#ff6745",
      "#cbaaff",
    ][i],
  };
});
export function guide(f: Flight, i: number) {
  if (!sites[i] || f.s.fault) return;
  const e = f.s.expedition;
  if (!f.s.crown.tour) f.descend();
  e.trackingPage = -1;
  e.orbiting = false;
  e.lastDiscovery = -1;
  e.signal = -1;
  e.crossing = 0;
  e.enabled = true;
  e.task = -1;
  e.launch = false;
  e.tracking = false;
  e.target = i;
  e.parked = false;
  const p = sites[i].stop;
  e.path = [];
  if (f.p.distanceTo(p) > 110) {
    if (i && f.p.distanceTo(entry) < 22)
      e.path.push([entry.x, entry.y - 12, entry.z - 42]);
    if (e.expanded && f.p.y < -1100) returnArc(f);
    else if (f.p.y < 190) e.path.push([f.p.x, 225, f.p.z]);
    if (i === 0) {
      if (f.p.distanceTo(entry) > 45) e.path.push([entry.x, entry.y, entry.z]);
    } else e.path.push([p.x, 225, p.z]);
  }
  f.s.auto = true;
  f.s.galaxy.cruise = false;
  f.speed = 0;
  f.blocked = false;
  f.navigate();
  f.dirty = true;
}
export function autopilot(f: Flight) {
  if (aimPage(f) || mysteryAim(f)) return;
  const e = f.s.expedition,
    site = sites[e.target];
  const echo = f.bodies.get("exp/vault" + e.target);
  f.focus.copy(e.tracking && echo ? echo.p : site.p);
  f.approach.copy(site.stop);
  if (
    e.path.length &&
    f.routePoint.fromArray(e.path[0]).distanceTo(f.p) <
      (e.orbiting && e.path.length <= 41 ? 48 : 3)
  )
    e.path.shift();
  if (e.path.length) f.routePoint.fromArray(e.path[0]);
  else f.routePoint.copy(site.stop);
  f.arrived = !e.path.length && site.stop.distanceToSquared(f.p) < 6.25;
}
export function trace(f: Flight) {
  const e = f.s.expedition,
    i = e.target;
  if (
    !(e.cleared & (1 << i)) ||
    e.echoes & (1 << i) ||
    !f.s.crown.tour ||
    f.inbound
  )
    return;
  guide(f, i);
  e.tracking = true;
  e.scan = 7;
  f.navigate();
  f.notice("PIP-01  ·  " + secrets[i] + " detected");
}
export function scan(f: Flight) {
  const e = f.s.expedition;
  e.trackingPage = -1;
  e.orbiting = false;
  e.signal = -1;
  e.crossing = 0;
  e.scan = 7;
  const next = sites
    .map((s, i) => ({ i, d: s.p.distanceToSquared(f.p) }))
    .filter(({ i }) => !(e.cleared & (1 << i)))
    .sort((a, b) => a.d - b.d)[0];
  if (next && (!f.s.auto || e.cleared & (1 << e.target)) && f.s.crown.tour) {
    e.tracking = false;
    f.s.auto = false;
    e.task = -1;
    e.target = next.i;
    e.path = [];
    f.navigate();
  }
  f.notice(
    next
      ? "PIP-01  ·  " +
          sites[next.i].name +
          "  ·  " +
          Math.round(Math.sqrt(next.d)) +
          " m"
      : "Honeycore fully charted",
  );
  f.dirty = true;
}
export function upgradePip(f: Flight) {
  const e = f.s.expedition,
    cost = e.rank * 12;
  if (e.rank >= 5 || f.s.galaxy.credits < cost) return;
  f.s.galaxy.credits -= cost;
  e.rank++;
  f.dirty = true;
}
export function award(f: Flight, site: number, grade: number) {
  const e = f.s.expedition;
  if (e.cleared & (1 << site)) return;
  if (site >= 0) {
    e.cleared |= 1 << site;
    e.task = -1;
  }
  f.pilot.celebrate = 1.05;
  e.items[grade]++;
  e.earned += values[grade];
  f.s.galaxy.credits += values[grade];
  f.notice(
    items[grade] + "  ·  " + grades[grade] + "  +" + values[grade] + " CR",
  );
  f.ping(grade % 4);
  f.dirty = true;
  if (e.cleared === 1023 && !e.cycles) {
    e.cycles++;
    f.s.galaxy.credits += 150;
    f.notice("All 10 sites recovered  ·  +150 CR");
  }
}
function cache(i: number, natural = false, reborn = false) {
  const s = sites[i],
    b = new Body(s.p.clone(), 0.82);
  b.q.copy(s.q);
  const tint = tints[s.tier];
  for (let x = -6; x <= 6; x++)
    for (let y = -6; y <= 6; y++)
      for (let z = -5; z <= 5; z++) {
        const r =
          i === 2 || i === 9
            ? 0.85 * (Math.abs(x) + Math.abs(y) * 0.7 + Math.abs(z) * 0.8)
            : i === 6 || i === 3
              ? Math.max(Math.abs(x) * 1.3, Math.abs(y) * 1.45, Math.abs(z))
              : Math.hypot(
                  x * (1 + 0.15 * Math.sin(i)),
                  y * (1 + 0.15 * Math.cos(i)),
                  z,
                ) +
                0.45 * Math.sin(x + y * i);
        if (r > 5.7) continue;
        b.put(
          x,
          y,
          z,
          r < 3 || z >= 4
            ? tint
            : Math.abs(x) + Math.abs(y) < 4
              ? "hot"
              : (x + y + z) % 5
                ? "deep"
                : "gold",
        );
      }
  if (natural && (i === 1 || i === 2)) {
    for (const c of b.cells.values()) {
      const d = Math.abs(c.x) + Math.abs(c.y) * 0.56;
      c.m =
        d < 2
          ? "hot"
          : i === 1
            ? d < 4
              ? "amber"
              : "wood"
            : c.x > 1
              ? "pink"
              : "aqua";
    }
    for (let j = -4; j <= 4; j++) {
      const h =
        (reborn && i === 1 ? 2 : 6) + Math.round(2 * Math.sin(j * 1.28));
      b.box(
        j,
        reborn && i === 1 ? -19 : -9,
        -1,
        1,
        reborn && i === 1 ? 18 : 8,
        3,
        i === 1 ? "wood" : "blue",
      );
      b.box(j, 2, -1, 1, h, 2, i === 1 ? "leaf" : j < 0 ? "ice" : "pink");
      b.put(j, 2 + h, -1, i === 1 ? "lime" : "jet");
    }
  }
  if (reborn && i === 1) {
    for (let n = 0; n < 19; n++) {
      const r = 1 + Math.floor(n * 0.19);
      for (let x = -r; x <= r; x++) b.box(x, -n, 2, 1, 1, 2, "wood");
    }
  }
  b.cells.get(key(0, 0, 5))!.oreId = 700 + i;
  return b;
}
function region(i: number) {
  const s = sites[i],
    rand = rng(i * 571 + 403),
    b = new Body(s.p.clone(), 2);
  b.q.copy(s.q);
  for (let x = -26; x <= 26; x++)
    for (let z = -22; z <= 35; z++) {
      const side = Math.abs(x),
        w = side + Math.sin(z * 0.4) * 2;
      const d = Math.hypot(x, z * 0.87);
      if (d > 29 + rand() * 2) continue;
      const shelf = Math.max(0, w - 8);
      const peak =
        Math.sin(x * 0.56 + z * 0.13 + i) * 2.3 +
        Math.cos(z * 0.28 - i * 0.8) * 2 +
        Math.sin(z * 0.35 + x * 0.25) * Math.min(4, shelf * 0.7);
      let h = Math.floor(-10 + peak + shelf * (i === 5 ? 1.28 : 0.63));
      if (i === 7 && d > 10 && w < 15) continue;
      if (i === 3 && side < 15) h = -8;
      const water = (i === 3 || i === 8) && side < 14;
      const top: M = water
        ? i === 8
          ? "orange"
          : "gold"
        : i === 1
          ? "lime"
          : i === 9
            ? "blue"
            : i === 5
              ? "ice"
              : i === 7
                ? "mint"
                : i === 4
                  ? "amber"
                  : i === 2
                    ? "dusk"
                    : "rock";
      for (let y = h - 4; y <= h; y++)
        b.put(
          x,
          y,
          z,
          y === h
            ? top
            : y === h - 1 && water
              ? "hot"
              : y % 3
                ? "deep"
                : "rock",
        );
      if (w < 10) continue;
      if (side > 12 && rand() < 0.12 && i !== 8) {
        b.box(x, h + 1, z, 1, 2, 1, "leaf");
        b.put(x, h + 3, z, rand() < 0.5 ? "pink" : "hot");
      }
      if (i === 2 || i === 5 || i === 8 || i === 9) {
        const lip = Math.floor(
          15 + Math.sin(z * 0.31 + i) * 3 + Math.sin(z * 0.18) * 2,
        );
        if (side === lip)
          for (let a = 0; a < 6; a++) {
            const height = Math.round(
              3 + Math.sin(z * 0.37 + i) * 3 - a * 0.41,
            );
            b.box(
              x - Math.sign(x) * a,
              height - 2,
              z,
              1,
              3,
              1,
              a === 5 ? "dusk" : "deep",
            );
            if (a === 0)
              b.box(
                x,
                Math.min(h, height),
                z,
                1,
                Math.abs(h - height) + 1,
                1,
                "rock",
              );
          }
      }

      if (i === 1 && rand() < 0.031)
        tree(b, x, h, z, 5 + Math.floor(rand() * 8), true);
      if (i === 7 && rand() < 0.02) tree(b, x, h, z, 5, false);
      if ((i === 2 || i === 5 || i === 9) && rand() < 0.042)
        crystal(
          b,
          x,
          h,
          z,
          3 + Math.floor(rand() * 10),
          i === 9 ? "pink" : i === 5 ? "ice" : "aqua",
        );
      if (i === 8 && rand() < 0.048)
        b.box(x, h, z, 2, Math.floor(rand() * 10) + 2, 1, "orange");
      if (i === 4 && x % 6 === 0 && z % 7 === 0) {
        b.box(x - 2, h, z - 2, 5, 7, 5, "amber");
        house(b, x, h + 7, z);
      }
      if (i === 6 && side === 13 && z % 7 === 0) {
        b.box(x - 1, h, z - 1, 3, 19, 3, "slate");
        b.box(x - 2, h + 18, z - 2, 5, 2, 5, "cream");
        b.box(x, h + 2, z + 2, 1, 14, 1, "jet");
      }
    }
  if (i === 2 || i === 6 || i === 8) {
    for (let z = -12; z < 23; z += 13)
      for (let x = -16; x <= 16; x++) {
        const y = Math.round(
          14 - x * x * 0.045 + (i === 6 ? 0 : Math.sin(x * 0.45 + z) * 2),
        );
        b.box(x, y, z, 1, 3, 3, i === 6 ? "cream" : "deep");
        if (x % 3 === 0 && i !== 6)
          b.box(x, y - 2, z, 1, 3, 1, i === 8 ? "orange" : "aqua");
      }
  }
  for (const sign of [-1, 1]) {
    if (sign !== (i % 2 ? 1 : -1) && i !== 8) continue;
    b.box(sign === 1 ? 10 : -15, -12, -2, 6, 16, 5, "deep");
    b.box(
      sign === 1 ? 10 : -15,
      4,
      -1,
      6,
      1,
      3,
      i === 8 || i === 3 ? "orange" : i === 9 ? "pink" : "aqua",
    );
  }
  // Each landmark has a different silhouette, with a clear firing lane.
  for (let x = -6; x <= 6; x++)
    for (let z = -6; z <= 5; z++) {
      const d = Math.hypot(x, z) + Math.sin(x * 0.6 + z * 0.85 + i);
      if (d > 5) continue;
      const h = Math.round(-4 - d * 0.73);
      b.box(x, -14, z, 1, h + 14, 1, i === 1 ? "wood" : "deep");
      b.put(x, h, z, d > 3 ? "slate" : tints[s.tier]);
    }
  if (i === 4 || i === 1)
    for (let k = -7; k <= 7; k++) {
      const y = 6 + Math.floor(Math.sin(k * 0.72) * 2);
      b.box(k, y, -8, 1, 2, 2, i === 4 ? "amber" : "wood");
      if (k % 3 === 0) b.box(k, y - 4, -8, 1, 4, 1, i === 4 ? "hot" : "leaf");
    }
  return b;
}
function hangar() {
  const b = new Body(entry.clone(), 0.55);
  b.q.setFromAxisAngle(new V(1, 0, 0), -0.31);
  for (let z = -35; z <= 20; z++) {
    b.box(-18, -10, z, 37, 2, 1, "night");
    b.box(-12, -8, z, 25, 1, 1, "steel");
    for (const a of [-1, 1]) {
      b.put(a * 10, -8, z, z % 4 ? "aqua" : "white");
      b.box(a * 16, -8, z, 1, 24, 1, z % 8 ? "night" : "steel");
      if (z % 8 === 0) {
        b.box(a * 14, -8, z, 2, 22, 2, "steel");
        b.box(a * 13, -6, z, 1, 16, 1, "aqua");
        b.box(-16, 14, z, 33, 2, 2, "night");
        b.box(-9, 13, z, 19, 1, 1, "jet");
      }
      if (z % 10 === 0)
        for (let x = 0; x < 5; x++) b.put(x * a, -8, z + x, "jet");
    }
  }
  return b;
}
function bot(rank: number) {
  const b = new Body(new V(), 0.096);
  b.box(-3, -2, -2, 7, 5, 5, "white");
  b.box(-3, -1, 3, 7, 3, 1, "night");
  for (const d of [-1, 1]) {
    b.box(d * 2, -1, 4, 1, 2, 1, "jet");
    b.box(d * 4, -1, -1, 1, 3, 3, rank >= 3 ? "pink" : "gold");
    b.box(d * 4, -2, 0, 1, 1, 1, "aqua");
    if (rank > 1)
      b.box(
        d < 0 && rank >= 4 ? -7 : d * 5,
        0,
        0,
        rank >= 4 ? 3 : 1,
        1,
        2,
        "ice",
      );
  }
  b.box(0, 3, 0, 1, 2, 1, "steel");
  b.put(0, 5, 0, rank === 5 ? "nova" : "hot");
  return b;
}
export class Pilot {
  reduced = false;
  wild = new Wildlife();
  frontier = new Wilds();
  celebrate = 0;
  blink = false;
  repairing = false;
  get alarm() {
    return this.wild.alarm;
  }
  drone = bot(1);
  level = 1;
  loaded = false;
  cooldown = 0;
  danger = false;
  recall = 0;
  tick(f: Flight, dt: number) {
    const e = f.s.expedition,
      t = f.s.clock;
    if (!e.enabled) return;
    if (e.rank !== this.level) {
      this.level = e.rank;
      this.drone = bot(e.rank);
    }
    const active = f.habitat.active;
    seasons(f);
    journalTick(f, dt);
    this.frontier.tick(f, dt);
    this.celebrate = Math.max(0, this.celebrate - dt);
    const i = active ? localSite(f.p) : -1;
    this.wild.tick(f, i, sites[i], dt);
    if (
      i >= 0 &&
      (!f.inbound || i !== 0) &&
      e.cleared & (1 << i) &&
      !(e.echoes & (1 << i)) &&
      !f.bodies.has("exp/vault" + i)
    ) {
      f.bodies.set("exp/vault" + i, vault(sites[i], i));
    }
    const blink = t % 4.3 < 0.16 || this.celebrate > 0.69;
    if (blink !== this.blink) {
      this.blink = blink;
      for (const d of [-1, 1])
        this.drone.put(2 * d, 0, 4, blink ? "night" : "jet");
    }
    if (active !== this.loaded) {
      this.loaded = active;
      if (!active) {
        for (const id of f.bodies.keys())
          if (id.startsWith("exp/") && !f.changes.has(id)) f.bodies.delete(id);
      } else {
        for (let i = 1; i < sites.length; i++) {
          if (!f.bodies.has("exp/site" + i))
            f.bodies.set(
              "exp/site" + i,
              e.reborn && i === 1
                ? grove(sites[i], e.groveScars)
                : e.expanded && i < 3
                  ? vista(sites[i], i, e.reborn)
                  : region(i),
            );
          if (!f.bodies.has("exp/cache" + i) && !(e.cleared & (1 << i)))
            f.bodies.set("exp/cache" + i, cache(i, e.expanded, e.reborn));
        }
      }
    }
    if (!f.s.crown.tour) {
      e.launch = false;
      e.parked = false;
      e.tracking = false;
      e.task = -1;
    }
    if (f.s.auto) e.parked = false;
    if (e.launch || e.gate > 0) {
      if (!f.bodies.has("exp/bay") && !f.changes.has("exp/bay"))
        f.bodies.set("exp/bay", hangar());
      if (!e.launch) e.gate = Math.max(0, e.gate - dt * 0.86);
      for (const d of [-1, 1]) {
        const id = "exp/door" + d;
        if (!e.gate) {
          if (!f.changes.has(id)) f.bodies.delete(id);
          continue;
        }
        let b = f.bodies.get(id);
        if (!b) {
          b = new Body(entry.clone(), 0.55);
          b.box(-8, -12, 0, 17, 28, 1, "night");
          b.box(-7, -10, 1, 15, 24, 1, "steel");
          b.box(-8 * d, -8, 2, 1, 22, 1, "jet");
          for (let y = -7; y <= 12; y += 5) b.box(-7, y, 2, 15, 1, 1, "white");
          f.bodies.set(id, b);
        }
        b.q.setFromAxisAngle(new V(1, 0, 0), -0.31);
        b.p
          .copy(entry)
          .add(
            new V(d * (4.68 + 11 * (1 - e.gate)), 0, -16).applyQuaternion(b.q),
          );
      }
    }
    if (
      !e.launch &&
      f.p.distanceToSquared(entry) > 100 ** 2 &&
      !f.changes.has("exp/bay")
    )
      f.bodies.delete("exp/bay");
    e.scan = Math.max(0, e.scan - dt);
    this.cooldown -= dt;
    const ship = f.p;
    const home = new V(3.85, 1.05 + 0.22 * Math.sin(t * 3), -0.35)
      .applyQuaternion(f.q)
      .add(ship);
    if (active) {
      const gravityCenter = e.expanded ? centerOf(e.reborn) : center;
      const radius =
        ship.distanceTo(gravityCenter) -
        (e.expanded ? (e.reborn ? 15630 : 2830) : 0);
      const air = Math.min(1, Math.max(0, (690 - radius) / 190));
      e.heat = Math.max(
        0,
        Math.min(
          1,
          e.heat +
            dt *
              (air *
                Math.max(0, f.speed - 55) *
                (e.perks >= 3 ? 0.009 : 0.015) -
                0.3),
        ),
      );
      if (
        !f.s.auto &&
        !e.parked &&
        radius > 450 &&
        radius < 670 &&
        f.speed > 1
      ) {
        const g = ship
          .clone()
          .sub(gravityCenter)
          .normalize()
          .multiplyScalar(-dt * 1.25 * air);
        if (!f.ray(ship, g.clone().normalize(), 2.5)) ship.add(g);
      }
      if (
        e.trackingPage < 0 &&
        e.signal < 0 &&
        !f.s.auto &&
        f.s.crown.tour &&
        !f.inbound
      ) {
        const nearby = localSite(ship);
        if (
          nearby >= 0 &&
          nearby !== e.target &&
          !(e.cleared & (1 << nearby)) &&
          ship.distanceToSquared(sites[nearby].p) < 85 ** 2
        ) {
          e.task = -1;
          e.tracking = false;
          e.target = nearby;
          e.path = [];
          f.navigate();
        }
      }
      for (const [i, s] of sites.entries()) {
        if (ship.distanceToSquared(s.p) < 105 ** 2 && !(e.seen & (1 << i))) {
          e.seen |= 1 << i;
          f.s.galaxy.credits += 4;
          f.notice(s.name + " mapped  ·  +4 CR");
          f.dirty = true;
        }
      }
      if (f.s.crown.spent.length === 11 && !(e.cleared & 1)) award(f, 0, 1);
    } else e.heat = 0;
    const cargo = f.loot.find(
      (l) =>
        l.p.distanceToSquared(ship) <
          (103 + (e.perks ? 25 : 0) + e.rank * 12 + e.items[3] * 10) ** 2 &&
        l.age > 0.34,
    );
    if (cargo && e.assist) {
      home.lerp(cargo.p, 0.55);
      cargo.p.lerp(ship, 1 - Math.exp(-dt * (1 + e.rank * 0.45)));
    }
    if (!cargo && e.assist && active && f.s.crown.tour && e.task === e.target) {
      const target = f.bodies.get("exp/cache" + e.target);
      if (
        target?.cells.get(key(0, 0, 5)) &&
        ship.distanceToSquared(target.p) < 85 ** 2
      ) {
        home.lerp(target.p, 0.59);
        if (this.cooldown <= 0 && this.drone.p.distanceTo(target.p) < 37) {
          const cell = target.cells.get(key(0, 0, 5))!;
          const hit = f.ray(
            this.drone.p,
            target.p.clone().sub(this.drone.p).normalize(),
            40,
          );
          if (hit?.body !== target) {
            e.task = -1;
            f.notice("PIP-01  ·  Path blocked. Clear the way");
          } else {
            f.mine(target, cell, target.world(cell));
            this.cooldown = 1;
            e.task = -1;
          }
        }
      }
    }
    this.repairing =
      !cargo &&
      e.task < 0 &&
      !e.tracking &&
      e.assist &&
      f.s.shield > 0 &&
      f.s.shield < 100 &&
      !f.bump;
    if (this.repairing) {
      home.lerp(ship, 0.42);
      f.s.shield = Math.min(
        100,
        f.s.shield + dt * (0.45 + e.rank * 0.45 + e.items[4] * 0.25),
      );
    }
    if (
      e.trackingPage >= 0 &&
      e.assist &&
      f.p.distanceToSquared(f.focus) < 140 ** 2 &&
      !cargo
    )
      home.lerp(f.focus, 0.37);
    else if (this.danger && e.assist && f.speed > 5)
      home.copy(new V(2.65, 0.4, 1.5).applyQuaternion(f.q).add(ship));
    else if (e.tracking && !cargo && f.arrived && e.assist)
      home.lerp(f.focus, 0.33);
    if (home.distanceToSquared(this.drone.p) > 140 ** 2)
      this.drone.p.copy(home);
    else this.drone.p.lerp(home, 1 - Math.exp(-dt * 9));
    this.drone.q.copy(f.q);
    if (this.celebrate > 0 && !this.reduced)
      this.drone.q.multiply(
        new Quaternion().setFromAxisAngle(
          new V(0, 0, 1),
          (2 * Math.PI * this.celebrate) / 1.05,
        ),
      );
    if (this.cooldown < 0 && e.assist && f.speed > 5 && !f.s.auto) {
      this.danger = !!f.ray(
        ship,
        new V(0, 0, -1).applyQuaternion(f.q),
        Math.max(17, f.speed * 0.75),
      );
      if (this.danger) f.notice("PIP-01  ·  Terrain ahead");
      this.cooldown = this.danger ? 1.3 : 0.25;
    }
  }
  draw(f: Flight, view: View, t: number, list: Body[]) {
    const e = f.s.expedition;
    if (!e.enabled) return;
    list.push(this.drone);
    atmosphere(f, view, t);
    if (!this.reduced) weatherFx(f, view, t);
    trail(f, view, t);
    this.frontier.draw(f, view, t);
    for (const [id, b] of f.bodies) {
      if (
        !id.startsWith("exp/wild/") ||
        !b.cells.size ||
        b.p.distanceToSquared(f.p) > 130 ** 2
      )
        continue;
      if (id.includes("worm")) view.lights.addOne(b.p, "aqua", 4, 0, 0.66);
      if (id.includes("guard") && this.alarm > 0)
        view.lights.addOne(b.p, "orange", 5, 0, 0.93);
    }
    if (this.repairing)
      for (let j = 0; j < 6; j++)
        view.cubes.addOne(
          this.drone.p.clone().lerp(f.p, (t * 1.6 + j / 6) % 1),
          "mint",
          0.12,
          t,
        );
    if (e.tracking && f.arrived)
      for (let j = 0; j < 14; j++) {
        const a = (j * Math.PI) / 7 + t;
        view.cubes.addOne(
          new V(8 * Math.cos(a), 8 * Math.sin(a), 0)
            .applyQuaternion(sites[e.target].q)
            .add(f.focus),
          "pink",
          0.34,
          t,
        );
      }
    for (const x of f.s.crown.chain) {
      const body = f.bodies.get("crown/vein");
      if (body)
        for (let n = -3; n <= 3; n++) {
          const point = body.world(new V(x + Math.sin(n) * 0.7, n, 4));
          view.cubes.addOne(point, "hot", 0.68, t, 1.6);
          if (n === 0) view.lights.addOne(point, "orange", 12, 0, 1.2);
        }
    }
    const p = this.drone.p;
    view.lights.addOne(
      this.drone.world(new V(0, -3, 0)),
      "aqua",
      0.88,
      0,
      0.68,
    );
    if (e.scan > 0)
      for (let j = 0; j < 64; j++) {
        const a = j * 0.09817,
          r = 1 + (((7 - e.scan) * 24) % 42);
        view.cubes.addOne(
          p.clone().add(new V(r * Math.cos(a), 0, r * Math.sin(a))),
          "aqua",
          0.12,
          t,
        );
      }
    if (f.habitat.active) {
      const biome = localSite(f.p);
      if (biome >= 0) {
        const s = sites[biome];
        if (e.reborn && biome === 1) cascade(view, s, t);
        else if (e.expanded && (biome === 1 || biome === 2))
          spray(view, s, biome, t);
        for (let j = 0; j < 100; j++) {
          const a = j * 2.399 + t * 0.085,
            k = (t * 0.11 + j * 0.618) % 1;
          const x = Math.cos(a) * 38,
            z = 32 + Math.sin(a) * 50;
          const w = new V(x, biome === 8 ? -17 + k * 45 : 29 - k * 45, z)
            .applyQuaternion(s.q)
            .add(s.p);
          view.cubes.addOne(
            w,
            biome === 8
              ? "hot"
              : biome === 5
                ? "white"
                : biome === 1
                  ? "gold"
                  : tints[s.tier],
            0.08 + 0.14 * Math.sin(k * 3),
            a,
          );
        }
        for (const sign of [-1, 1]) {
          if (
            !f.bodies.get("exp/site" + biome)?.cells.has(key(sign * 10, 4, 0))
          )
            continue;
          for (let j = 0; j < 90; j++) {
            const v = (j * 0.377 + t * 0.71) % 1;
            const w = new V(
              sign * (19 - v * 4),
              8 - 29 * v * v,
              -1 + (j % 5) * 0.41,
            )
              .applyQuaternion(s.q)
              .add(s.p);
            const hue =
              biome === 8 || biome === 3 || biome === 1 || biome === 4
                ? "orange"
                : biome === 9
                  ? "pink"
                  : "aqua";
            view.cubes.addOne(w, hue, 0.85 + (j % 4) * 0.15, v * 0.3);
            if (j % 9 === 0) view.lights.addOne(w, hue, 3, 0, 0.27);
          }
        }
      }
      for (let i = 1; i < sites.length; i++) {
        const b = f.bodies.get("exp/cache" + i);
        if (!b?.cells.get(key(0, 0, 5))) continue;
        const tint = tints[sites[i].tier];
        view.lights.addOne(b.p, tint, 16, 0, 0.75);
        if (b.p.distanceToSquared(f.p) < 180 ** 2)
          for (let j = 0; j < 30; j++) {
            const a = j * 0.21 + t;
            view.cubes.addOne(
              b.world(new V(10 * Math.sin(a), 10 * Math.cos(a), 1)),
              tint,
              0.37,
              a,
            );
          }
      }
    }
  }
}

export function localSite(p: V) {
  let nearest = -1,
    d = 155 ** 2;
  for (let i = 0; i < sites.length; i++) {
    const n = sites[i].p.distanceToSquared(p);
    if (n < d) {
      nearest = i;
      d = n;
    }
  }
  return nearest;
}
