import { centerOf, orbitRadius } from "./continents";
import { Vector3 as V } from "three";
import { Body, key, rng, tree, type M } from "../vox";
import type { Flight } from "./sim";
import type { View } from "../render";
import { entry, summit } from "./crown";
import { Crust } from "./horizon";

export const wilderness = () => ({
  expanded: false,
  reborn: false,
  orbiting: false,
  lastDiscovery: -1,
  signal: -1,
  log: 0,
  surveyed: 0,
  order: 0,
  rescue: 0,
  crossing: 0,
  bloom: 12,
  colonies: 1,
  grazers: 8,
  predators: 2,
  age: 0,
  impact: 0,
});
const names = [
  "Meteor crater",
  "Crystal Heart",
  "Lost Colony",
  "Ghost Ship",
  "Underground Ocean",
  "Queen’s Nest",
  "Gravity Rift",
  "Ancient Vault",
  "Living Mountain",
  "Ancient Portal",
];
const clues = [
  "A falling star",
  "A crystal pulse",
  "An SOS",
  "A silent vessel",
  "A buried tide",
  "A swarm",
  "A distorted signal",
  "A coded message",
  "A moving ridge",
  "A space fold",
];
const makeMysteries = (wide: boolean) =>
  names.map((name, i) => {
    const a = i * 2.4 + 0.66,
      r = 890 + i * 117;
    const p = summit
      .clone()
      .add(
        new V(
          Math.sin(a) * r,
          i === 4 ? -920 : 36 - (r * r) / (wide ? 32000 : 6900),
          Math.cos(a) * r,
        ),
      );
    const stop = p.clone().add(new V(0, 3, 67));
    return { name, clue: clues[i], p, stop };
  });
export const mystery = makeMysteries(false);
const outerSignals = makeMysteries(true);
export const signalsFor = (f: Flight) =>
  f.s.expedition.reborn ? outerSignals : mystery;
export function known(f: Flight, i: number) {
  const e = f.s.expedition;
  const count = mystery.filter((_, j) => e.log & (1 << j)).length;
  return (
    !!(e.surveyed & (1 << i)) ||
    i < count + 2 ||
    signalsFor(f)[i].p.distanceToSquared(f.p) < 430 ** 2
  );
}
export function investigate(f: Flight, index?: number) {
  const e = f.s.expedition;
  if (!e.expanded || f.s.fault || !f.s.crown.tour) return;
  let i = index ?? e.signal;
  if (i < 0 || e.log & (1 << i))
    i = mystery.findIndex((_, j) => !(e.log & (1 << j)));
  if (i < 0) {
    f.notice("All ten mysteries solved");
    return;
  }
  e.trackingPage = -1;
  e.orbiting = false;
  e.signal = i;
  e.lastDiscovery = -1;
  e.crossing = 0;
  e.scan = 7;
  e.tracking = false;
  e.task = -1;
  e.parked = false;
  e.path = [];
  const dest = signalsFor(f)[i].stop;
  if (f.p.distanceTo(dest) > 105) {
    if (f.p.y < -1100) returnArc(f);
    else if (f.p.distanceTo(entry) < 22)
      e.path.push(
        [entry.x, entry.y - 12, entry.z - 42],
        [entry.x, 440, entry.z - 42],
      );
    else if (f.p.y < 410) e.path.push([f.p.x, 440, f.p.z]);
    e.path.push([dest.x, 440, dest.z]);
  }
  f.s.auto = true;
  f.s.galaxy.cruise = false;
  f.speed = 0;
  f.blocked = false;
  f.navigate();
  f.notice("PIP-01  ·  " + mystery[i].clue);
  f.dirty = true;
}
export function mysteryAim(f: Flight) {
  const e = f.s.expedition,
    i = e.signal,
    m = signalsFor(f)[i];
  if (!m) return false;
  f.focus.copy(m.p);
  f.approach.copy(m.stop);
  if (i === 7) f.focus.x += [-9, 9, 0][e.order] ?? 0;
  if (i === 6 || i === 9 || i === 3) {
    const z = m.p.z - f.p.z;
    if (e.crossing && Math.abs(z) < 95) f.approach.z = m.p.z - 52;
  }
  if (e.path.length && f.routePoint.fromArray(e.path[0]).distanceTo(f.p) < 3)
    e.path.shift();
  if (e.path.length) f.routePoint.fromArray(e.path[0]);
  else f.routePoint.copy(f.approach);
  f.arrived = !e.path.length && f.approach.distanceToSquared(f.p) < 6.25;
  return true;
}
export function solve(f: Flight, i: number) {
  const e = f.s.expedition;
  if (e.log & (1 << i)) return;
  e.lastDiscovery = i;
  e.log |= 1 << i;
  e.surveyed |= 1 << i;
  if (e.signal === i) {
    e.signal = -1;
    e.crossing = 0;
    e.path = [];
    f.s.auto = false;
    f.speed = 0;
    f.glide.set(0, 0, 0);
  }
  const reward = [45, 70, 60, 65, 95, 80, 75, 90, 120, 200][i];
  f.s.galaxy.credits += reward;
  e.items[[2, 4, 1, 3, 5, 4, 3, 2, 5, 5][i]]++;
  f.s.boost = 100;
  f.pilot.celebrate = 1.05;
  f.dirty = true;
  f.ping(4);
  f.notice(mystery[i].name + "  ·  Relic +" + reward + " CR");
}
export function objective(f: Flight) {
  const e = f.s.expedition,
    i = e.signal;
  if (!f.s.auto) return "Fly to signal or tap Guide";
  if (!f.arrived)
    return e.crossing ? "Stay on course" : "Steer for free flight";
  return [
    "Hold fire to crack the meteor",
    "Hold fire to expose the heart",
    "Stay close while PIP restores power",
    "Cross the hull and find the recorder",
    "Hold fire on the submerged crystal",
    "Break the honey seal",
    "Ride the gravity stream",
    "Match the runes  ·  Left, right, center",
    "Break the glowing seal to wake it",
    "Cross to an unexplored star system",
  ][i];
}
export function interact(f: Flight) {
  const e = f.s.expedition,
    i = e.signal;
  if (i < 0) return;
  if (!f.s.auto) {
    investigate(f);
    return;
  }
  if ([3, 6, 9].includes(i) && f.arrived) {
    e.crossing = 1;
    f.navigate();
    f.dirty = true;
  }
}
export function rune(f: Flight, n: number) {
  const e = f.s.expedition;
  if (e.signal !== 7 || !f.arrived) return;
  e.order = n === [0, 2, 1][e.order] ? e.order + 1 : 0;
  if (e.order === 3) {
    solve(f, 7);
    e.order = 0;
  } else f.notice(e.order ? "Rune " + e.order + " of 3" : "Sequence reset");
  f.dirty = true;
}
function structure(i: number, p: V) {
  const b = new Body(p.clone(), 1.6);
  const rand = rng(193 + i);
  const ring = i === 6 || i === 9;
  if (ring || i === 3) {
    const length = i === 3 ? 24 : 2;
    for (let z = -length; z <= length; z++) {
      if (i === 3 && z % 5 !== 0) continue;
      for (let x = -15; x <= 15; x++)
        for (let y = -15; y <= 15; y++) {
          const r = Math.hypot(x, y);
          if (r > 14 || r < 10) continue;
          b.put(
            x,
            y,
            z,
            r < 11
              ? i === 6
                ? "pink"
                : "aqua"
              : i === 9
                ? "gold"
                : z % 2
                  ? "night"
                  : "slate",
          );
        }
    }
    if (i === 3)
      for (const x of [-12, 12]) b.box(x - 2, -5, -24, 5, 10, 49, "steel");
    return b;
  }
  for (let x = -23; x <= 23; x++)
    for (let z = -20; z <= 20; z++) {
      const d = Math.hypot(x, z) + rand() * 2;
      if (d > 22) continue;
      const h = Math.round(
        -8 +
          Math.sin(0.36 * x + z * 0.15) * 1.6 +
          (i === 0 && d > 11 ? Math.sin((d - 11) * 0.32) * 4 : 0),
      );
      const depth = Math.max(1, Math.round((24 - d) * 0.44));
      b.box(x, h - depth, z, 1, depth, 1, "deep");
      b.put(
        x,
        h,
        z,
        i === 4 ? "mint" : i === 0 ? "rock" : i === 8 ? "grass" : "slate",
      );
      if (Math.abs(x) > 12 && rand() < 0.022 && i === 8) tree(b, x, h, z, 6);
      if (i === 4 && Math.abs(x) > 10) {
        const roof = Math.round(
          18 - Math.abs(x) * 0.48 + Math.sin(z * 0.28) * 2,
        );
        b.box(x, roof, z, 1, 4, 1, "deep");
        if (rand() < 0.08) b.box(x, roof - 3, z, 1, 4, 1, "aqua");
      }
    }
  if (i === 7 || i === 2) {
    for (const x of [-9, 0, 9]) {
      b.box(x - 3, -11, -3, 7, 15, 6, i === 2 ? "white" : "rock");
      b.box(x - 4, 4, -4, 9, 2, 8, i === 2 ? "red" : "cream");
      b.box(x - 2, -2, 3, 5, 5, 2, x < 0 ? "amber" : x > 0 ? "pink" : "aqua");
    }
  } else {
    const skin: M =
      i === 1
        ? "aqua"
        : i === 4
          ? "ice"
          : i === 5
            ? "gold"
            : i === 8
              ? "rock"
              : "deep";
    for (let x = -13; x <= 13; x++)
      for (let y = -10; y <= 12; y++)
        for (let z = -8; z <= 6; z++) {
          const r = Math.hypot(x * 0.76, y * 0.94, z * 1.46);
          if (r > 9 + Math.sin(x * 0.58 + y * 0.31) + rand()) continue;
          b.put(
            x,
            y,
            z,
            r < 3
              ? "hot"
              : Math.abs(x - Math.sin(y) * 1.5) < 1.35
                ? "orange"
                : skin,
          );
        }
    if (i === 8)
      for (const d of [-1, 1]) b.box(d * 6 - 1, 3, 4, 3, 2, 2, "hot");
    b.put(0, 0, 0, "hot");
    b.cells.get(key(0, 0, 0))!.oreId = 740 + i;
  }
  return b;
}
// A 30 second food web step runs independently of the visible region.
export function succession(f: Flight) {
  const e = f.s.expedition,
    epoch = Math.floor(f.s.clock / 30);
  if (epoch <= e.age) return;
  const queen = f.bodies.get("crown/bee0");
  const alive = queen ? queen.cells.size > 0 : !f.changes.has("crown/bee0");
  for (let n = Math.max(e.age + 1, epoch - 120); n <= epoch; n++) {
    e.colonies = alive
      ? Math.min(5, e.colonies + Number(n % 3 === 0 && e.bloom > 5))
      : Math.max(0, e.colonies - 1);
    e.bloom = Math.max(
      0,
      Math.min(
        24,
        e.bloom + (alive ? e.colonies + 2 : -2) - Math.floor(e.grazers / 5),
      ),
    );
    e.grazers = Math.max(
      1,
      Math.min(18, e.grazers + Math.floor(e.bloom / 6) - e.predators),
    );
    e.predators = Math.max(
      1,
      Math.min(5, e.predators + (e.grazers > 11 ? 1 : e.grazers < 6 ? -1 : 0)),
    );
  }
  e.age = epoch;
  f.dirty = true;
}
export class Wilds {
  crust = new Crust();
  tick(f: Flight, dt: number) {
    const e = f.s.expedition;
    if (!e.expanded) return;
    succession(f);
    if (e.orbiting && (!f.s.auto || !e.path.length || !f.s.crown.tour))
      e.orbiting = false;
    if (!f.s.crown.tour) {
      if (this.crust.last) {
        for (const id of f.bodies.keys())
          if (
            (id.startsWith("land/") || id.startsWith("wild/")) &&
            !f.changes.has(id)
          )
            f.bodies.delete(id);
        this.crust = new Crust();
      }
      e.signal = -1;
      e.crossing = 0;
      return;
    }
    this.crust.tick(f);
    if (e.trackingPage >= 0) return;
    for (const [i, m] of signalsFor(f).entries()) {
      const d = m.p.distanceToSquared(f.p),
        id = "wild/" + i;
      if (d > 810 ** 2) {
        if (!f.changes.has(id)) f.bodies.delete(id);
        continue;
      }
      if (!f.bodies.has(id)) f.bodies.set(id, structure(i, m.p));
      if (d > 148 ** 2 || e.log & (1 << i)) continue;
      if (!(e.surveyed & (1 << i))) {
        e.surveyed |= 1 << i;
        f.notice("Discovered  ·  " + m.name);
        f.ping(3);
        f.dirty = true;
      }
      if (!f.s.auto && e.signal === -1) {
        e.signal = i;
        e.path = [];
        e.task = -1;
        e.tracking = false;
      }
      if (i === 6 && !f.s.auto && f.speed > 0)
        f.p.x += Math.sin(f.s.clock * 2) * dt * 3;
      if (i === 2 && d < 86 ** 2) {
        e.rescue += dt;
        if (e.rescue >= 5) solve(f, i);
      }
      if (
        [3, 6, 9].includes(i) &&
        Math.hypot(f.p.x - m.p.x, f.p.y - m.p.y) < 13 &&
        f.p.z <= m.p.z - (i === 3 ? 41 : 12) &&
        f.p.z > m.p.z - 65
      ) {
        solve(f, i);
        if (i === 9) {
          const destination =
            [8, 4, 7, 3, 2, 1, 5, 6].find(
              (n) => !(f.s.galaxy.visitedMask & (1 << n)),
            ) ?? 8;
          f.course(destination, true);
          return;
        }
      }
    }
    if (e.cleared && !e.impact) {
      e.impact = f.s.clock;
      f.dirty = true;
    }
    if (
      e.impact &&
      f.s.clock - e.impact >= 5 &&
      f.s.clock - e.impact - dt < 5 &&
      e.signal < 0 &&
      !e.tracking &&
      !e.log
    )
      f.notice("PIP-01  ·  Impact detected. Check Wild signals");
  }
  draw(f: Flight, v: View, t: number) {
    const e = f.s.expedition;
    if (!e.expanded || !f.s.crown.tour) return;
    // Flowers and secondary colonies draw their density from the saved food web.
    if (f.p.distanceToSquared(summit) < 185 ** 2) {
      for (let j = 0; j < e.bloom; j++) {
        const b = f.bodies.get("crown/mesa" + (j % 2));
        if (!b) continue;
        const x = Math.round(Math.sin(4 * j) * 9),
          z = Math.round(Math.cos(j) * 8);
        for (let y = 16; y > 0; y--)
          if (b.cells.has(key(x, y, z))) {
            const bud = b.world(new V(x, y + 1, z));
            v.cubes.addOne(bud, "leaf", 0.44, 0, 1, 1.5);
            v.cubes.addOne(
              bud.add(new V(0.12 * Math.sin(j + t), 1, 0)),
              j % 2 ? "pink" : "hot",
              0.81,
              j,
            );
            break;
          }
      }
      for (let j = 1; j < e.colonies; j++)
        for (let n = 0; n < 7; n++) {
          const a = t * 1.8 + n * 2.3 + j;
          const bud = summit
            .clone()
            .add(
              new V(
                (j % 2 ? 1 : -1) * (31 + 5 * Math.cos(a)),
                14 + Math.sin(a * 2) * 3,
                j * 4 + 5 * Math.sin(a),
              ),
            );
          v.cubes.addOne(bud, "amber", 0.42, a);
          v.cubes.addOne(bud.add(new V(0.22, 0.27, 0)), "jet", 0.23, a);
        }
    }
    const m = signalsFor(f)[e.signal];
    if (m && f.p.distanceToSquared(m.p) < 240 ** 2) {
      for (let n = 0; n < 48; n++) {
        const a = (n * Math.PI) / 24 + t;
        v.cubes.addOne(
          m.p.clone().add(new V(15 * Math.cos(a), 15 * Math.sin(a), 13)),
          e.signal === 6 ? "pink" : "hot",
          0.38,
          a,
        );
      }
      if (e.signal === 5)
        for (let j = 0; j < 42; j++) {
          const a = t * 1.4 + j * 2.4;
          v.cubes.addOne(
            m.p
              .clone()
              .add(
                new V(
                  17 * Math.sin(a),
                  12 * Math.cos(a * 2),
                  14 + 6 * Math.sin(a * 0.5),
                ),
              ),
            "gold",
            0.63,
            a,
          );
        }
      if (e.signal === 2)
        for (let n = 0; n < e.rescue * 5; n++)
          v.cubes.addOne(
            m.p.clone().add(new V(-11 + n, 13, 2)),
            "mint",
            0.73,
            t,
          );
    }
    const fall = f.s.clock - e.impact;
    if (e.impact && fall < 5 && fall >= 0) {
      const p = signalsFor(f)[0]
        .p.clone()
        .lerp(summit.clone().add(new V(-96, 49, -105)), 1 - fall / 5);
      for (let n = 0; n < 26; n++)
        v.cubes.addOne(
          p.clone().add(new V(-n * 1.5, n * 0.92, -n)),
          n < 5 ? "hot" : "orange",
          5 - n * 0.18,
          t,
        );
      v.lights.addOne(p, "orange", 24, 0, 1);
    }
  }
}

// Approach the north cap along the sphere, avoiding a chord through the planet.
export function returnArc(f: Flight) {
  const e = f.s.expedition;
  if (!e.expanded || f.p.y > -1100) return;
  const radial = f.p.clone().sub(centerOf(e.reborn)).normalize();
  const a = Math.acos(Math.min(1, Math.max(-1, radial.y)));
  const side = new V(radial.x, 0, radial.z);
  if (side.lengthSq() < 0.00001) side.set(1, 0, 0);
  side.normalize();
  for (let n = 0; n <= 10; n++) {
    const phase = a * (1 - n / 10);
    e.path.push(
      centerOf(e.reborn)
        .clone()
        .addScaledVector(side, orbitRadius(e.reborn) * Math.sin(phase))
        .add(new V(0, orbitRadius(e.reborn) * Math.cos(phase), 0))
        .toArray(),
    );
  }
}
export function orbitPlanet(f: Flight) {
  const e = f.s.expedition;
  if (!e.expanded || !f.s.crown.tour || f.s.fault) return;
  e.signal = -1;
  e.lastDiscovery = -1;
  e.crossing = 0;
  e.tracking = false;
  e.task = -1;
  e.parked = false;
  e.trackingPage = -1;
  e.target = 0;
  e.path = [];
  if (f.p.distanceTo(entry) < 22)
    e.path.push(
      [entry.x, entry.y - 12, entry.z - 42],
      [entry.x, 720, entry.z - 42],
    );
  else if (f.p.y < -1100) returnArc(f);
  else e.path.push([f.p.x, 720, f.p.z]);
  for (let n = 0; n <= 40; n++) {
    const a = (n * Math.PI) / 20;
    e.path.push([
      centerOf(e.reborn).x + orbitRadius(e.reborn) * Math.sin(a),
      centerOf(e.reborn).y + orbitRadius(e.reborn) * Math.cos(a),
      centerOf(e.reborn).z,
    ]);
  }
  e.path.push(entry.toArray());
  e.orbiting = true;
  f.s.auto = true;
  f.s.galaxy.cruise = false;
  f.speed = 0;
  f.blocked = false;
  f.dirty = true;
  f.navigate();
}
