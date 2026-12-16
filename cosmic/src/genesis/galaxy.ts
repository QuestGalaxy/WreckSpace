import { Vector3 as V, Quaternion } from "three";
import { Body, key, rng, tree, type M } from "../vox";
import { house, crystal, island } from "../world";
import { regions } from "./regions";
import type { Flight } from "./sim";

export const factions = [
  "Aurora Federation",
  "Honey Guild",
  "Prism Collective",
  "Void Corsairs",
  "Ancient Architects",
];
export const species = [
  "Solar Bird",
  "Space Manta",
  "Rock Turtle",
  "Star Jelly",
  "Crystal Ray",
  "Miner Crab",
  "Aurora Whale",
  "Void Serpent",
  "Ancient Titan",
  "Honey Bee",
];
export const coordinates = [
  [0, 0, -80],
  [5700, 810, -3550],
  [-6100, 740, -1080],
  [400, 3470, -8200],
  [-4350, -850, -5550],
  [-3220, -1420, 4340],
  [5400, 2450, 2740],
  [1200, -2400, 6710],
  [7480, -1850, 130],
  [0, 0, -2862],
];
export const systems = regions.map((r, i) => ({
  ...r,
  p: new V(...coordinates[i]),
  color: [
    "#ffb177",
    "#ffd54a",
    "#9ae65a",
    "#bbdfff",
    "#2aefdf",
    "#ff7753",
    "#ff80dd",
    "#988bff",
    "#ffde8b",
    "#ffb433",
  ][i],
  faction: [0, 1, 0, 2, 2, 1, 3, 3, 4, 1][i],
  ore: [0, 1, 0, 2, 2, 1, 3, 3, 0, 1][i],
}));
export const events = [
  "Meteor shower",
  "Solar flare",
  "Cargo wreck",
  "Corsair raid",
  "Crystal storm",
  "Great migration",
  "Gravity well",
  "Crust fracture",
  "Ancient signal",
  "Asteroid collision",
  "Port expansion",
  "Eclipse",
];
export const systemState = () => ({
  dest: -1,
  via: [] as number[][],
  visitedMask: 1,
  credits: 0,
  reputation: [0, 0, 0, 0, 0],
  rank: Array(10).fill(0) as number[],
  beacons: [] as number[][],
  rewards: {} as Record<string, number>,
  harvest: {} as Record<string, number>,
  trades: 0,
  cruise: false,
});
export function nearest(p: V) {
  let best = 0;
  for (let i = 1; i < systems.length; i++)
    if (
      p.distanceToSquared(systems[i].p) < p.distanceToSquared(systems[best].p)
    )
      best = i;
  return best;
}
export function occurrence(t: number, i: number) {
  return Math.floor(t / 105) + i * 7;
}
export function price(f: Flight, i: number) {
  const g = f.s.galaxy;
  return (
    3 +
    Math.min(3, f.s.crown.modules[4]) +
    Math.min(2, Math.floor(f.s.galaxy.reputation[systems[i].faction] / 5)) +
    ((occurrence(f.s.clock, i) * 17 + g.trades * 3) % 7) +
    g.rank[i]
  );
}
// Each faction places an order for something the local mine cannot supply.
export function order(f: Flight, i: number) {
  const cycle = occurrence(f.s.clock, i);
  return {
    ore: (systems[i].ore + 1 + (cycle % 3)) % 4,
    reward: 26 + 2 * f.s.galaxy.rank[i],
  };
}
export function deliver(f: Flight) {
  const i = f.localPort;
  if (i < 0) return false;
  const g = f.s.galaxy,
    { ore, reward } = order(f, i);
  if (f.s.cargo[ore] < 3) return false;
  f.s.cargo[ore] -= 3;
  g.credits += reward;
  g.reputation[systems[i].faction] += 2;
  g.trades++;
  f.dirty = true;
  return true;
}
function station(i: number, rank: number) {
  const s = systems[i],
    b = island(s.p.clone().add(new V(31, -3, -67)), 0.68, 16, i === 4);
  b.box(-10, 1, -5, 20, 1, 15, "steel");
  for (const sign of [-1, 1]) {
    b.box(9 * sign, 2, -5, 1, 1, 15, s.gem);
    b.box(9 * sign, 2, -6, 1, 10, 1, "white");
    b.put(9 * sign, 12, -6, "hot");
  }
  house(b, 0, 2, -5);
  for (let n = 0; n < rank; n++) {
    const x = (n - 1) * 6;
    b.box(x - 2, 2, 2, 5, 6 + n * 4, 5, "white");
    for (let k = 4; k <= 7 + n * 4; k += 3) b.box(x - 2, k, 2, 5, 1, 5, s.gem);
    b.put(x, 8 + n * 4, 4, "hot");
  }
  return b;
}
export function beacon(point: number[]) {
  const b = new Body(new V().fromArray(point), 0.31);
  b.box(-2, -1, -2, 5, 2, 5, "steel");
  b.box(0, 1, 0, 1, 8, 1, "white");
  for (let j = -3; j <= 3; j++) b.put(j, 10 + Math.abs(j), 0, "aqua");
  b.box(-1, 7, -1, 3, 3, 3, "hot");
  return b;
}
export function deposit(i: number) {
  const s = systems[i],
    b = new Body(s.p.clone().add(new V(0, 0, -48)), 0.68);
  const rand = rng(767 + i);
  for (let x = -9; x <= 9; x++)
    for (let y = -7; y <= 7; y++)
      for (let z = -7; z <= 7; z++) {
        const d = Math.hypot(x * 0.76, y, z);
        if (d < 5.8 + rand() * 1.4)
          b.put(
            x,
            y,
            z,
            y > 4 ? s.top : d < 4 ? "deep" : rand() < 0.36 ? "light" : s.stone,
          );
      }
  for (let x = -2; x <= 2; x++)
    for (let y = -1; y <= 1; y++) {
      const z = 7 - Math.floor(Math.abs(x) * 0.5);
      b.put(x, y, z, (["ice", "amber", "aqua", "pink"] as M[])[s.ore]);
      b.cells.get(key(x, y, z))!.oreId = 600 + s.ore;
    }
  return b;
}
function garden(i: number, j: number) {
  const s = systems[i],
    rand = rng(i * 571 + j + 19),
    angle = 2.399963 * j;
  const r = 9 + (j % 6),
    side = j % 2 ? 1 : -1;
  const b = island(
    s.p
      .clone()
      .add(
        new V(
          side * (22 + rand() * 78),
          Math.sin(angle) * 26 - 4,
          -24 - j * 14,
        ),
      ),
    0.54 + rand() * 0.57,
    r,
    i === 4,
  );
  for (const c of b.cells.values()) {
    if (c.m === "lime" || c.m === "grass") c.m = s.top;
    if (c.m === "rock") c.m = s.stone;
  }
  for (let k = 0; k < 5; k++) {
    const x = Math.round(Math.sin(angle + k * 2.4) * r * 0.62),
      z = Math.round(Math.cos(angle + k * 2.4) * r * 0.62);
    const h = 3 + Math.floor(rand() * 7);
    if (i === 2 || i === 9) tree(b, x, 0, z, h, k % 2 === 0);
    else if (i === 4 || i === 7) {
      b.box(x, 0, z, 1, h, 1, "wood");
      for (let a = -3; a <= 3; a++)
        for (let u = -3; u <= 3; u++) {
          const radius = Math.hypot(a, u);
          if (radius < 3.4)
            b.box(
              x + a,
              h,
              z + u,
              1,
              Math.ceil(3.5 - radius),
              1,
              radius > 2 ? s.gem : s.top,
            );
        }
    } else if (i === 6 || i === 8) {
      b.box(x - 1, 1, z - 1, 3, h * 2, 3, s.stone);
      for (let n = 3; n < h * 2; n += 3) b.box(x - 1, n, z - 1, 3, 1, 3, s.gem);
    } else crystal(b, x, 0, z, h, s.gem);
  }
  if (j % 3 === 0) b.box(0, -24, 5, 2, 25, 1, i === 5 ? "orange" : "aqua");
  return b;
}
function creature(i: number, j: number) {
  const s = systems[i],
    b = new Body(
      new V(),
      [0.13, 0.21, 0.36, 0.18, 0.17, 0.18, 0.55, 0.28, 1.05, 0.12][i],
    );
  if (j % 2 === 0 && (i === 2 || i === 3 || i === 5 || i === 4)) {
    if (i === 4) {
      for (let x = -4; x <= 4; x++)
        for (let z = -4; z <= 4; z++)
          if (x * x + z * z <= 16)
            b.box(
              x,
              0,
              z,
              1,
              1 + Math.round((16 - x * x - z * z) * 0.16),
              1,
              "pink",
            );
      for (let n = -3; n <= 3; n += 2) b.box(n, -7, 0, 1, 8, 1, "jet");
    } else if (i === 2) {
      tree(b, 0, 0, 0, 9, true);
      for (const side of [-1, 1]) {
        b.box(2 * side, -4, 0, 2, 6, 2, "wood");
        b.box(side * 3, 1, 0, 1, 4, 1, "leaf");
        b.put(side, 4, -2, "amber");
      }
    } else {
      const coat = i === 3 ? "ice" : "slate",
        eyes = i === 3 ? "blue" : "orange";
      b.box(-2, 0, -5, 5, 4, 11, coat);
      b.box(-2, 2, -7, 5, 4, 4, coat);
      b.box(-1, 2, -9, 3, 2, 3, "night");
      b.box(0, 3, 6, 1, 3, 4, eyes);
      for (const side of [-1, 1]) {
        b.box(side * 2, 6, -5, 1, 3, 1, coat);
        b.put(side, 4, -8, eyes);
        for (const z of [-4, 3]) b.box(side * 2, -3, z, 1, 4, 2, eyes);
      }
    }
    return b;
  }
  const shell = i === 2 || i === 8,
    length = i === 7 ? 21 : i === 6 ? 15 : shell ? 9 : 4;
  for (let z = -length; z <= length; z++) {
    const w = Math.max(
      1,
      Math.ceil(
        Math.sqrt(1 - (z / length) ** 2) * (shell ? 8 : i === 6 ? 5 : 2),
      ),
    );
    const bend = i === 7 ? Math.round(3 * Math.sin(z * 0.29)) : 0;
    for (let x = -w; x <= w; x++)
      for (let y = -Math.ceil(w * 0.44); y <= Math.ceil(w * 0.59); y++) {
        if (Math.hypot(x, y * 1.35) > w + 0.2) continue;
        b.put(
          x + bend,
          y,
          z,
          i === 9
            ? z % 3
              ? "gold"
              : "night"
            : shell
              ? y >= 3
                ? s.top
                : "rock"
              : y < 0
                ? "cream"
                : z % 5 === 0
                  ? s.gem
                  : s.stone,
        );
      }
  }
  for (const side of [-1, 1]) {
    b.put(side, 0, -length, "jet");
    if (i === 3)
      for (let n = 0; n < 4; n++)
        b.box(
          side * 2,
          -7 - (n % 3),
          n - 2,
          1,
          7 + (n % 3),
          1,
          n % 2 ? "aqua" : "pink",
        );
    else if (i === 5 || shell)
      for (const z of [-3, 0, 3])
        b.box(side * (shell ? 8 : 3), -3, z, 2, 4, 1, s.gem);
    else
      for (let k = 1; k <= (i === 6 ? 11 : 6); k++)
        b.box(
          side * (k + 1),
          Math.round(k * 0.37),
          Math.floor(k * 0.6) - 2,
          1,
          1,
          Math.max(1, 6 - k),
          i === 9 ? "ice" : j % 2 ? "mint" : s.gem,
        );
  }
  if (shell) {
    tree(b, 1, 4, 1, 4, true);
    crystal(b, -3, 4, 0, 5, "aqua");
    b.put(0, 6, 5, "amber");
    b.cells.get(key(0, 6, 5))!.oreId = 601;
  }
  return b;
}
function vessel(i: number, j: number) {
  const b = new Body(new V(), 0.23),
    color = systems[i].gem;
  b.box(-2, 0, -6, 5, 3, 13, "white");
  b.box(-1, 3, -5, 3, 2, 5, "blue");
  for (const side of [-1, 1]) {
    b.box(side * 5, 0, -1, 2, 2, 8, "steel");
    b.box(side < 0 ? -5 : 2, 1, 1, 4, 1, 4, color);
    b.box(side * 5, 0, 7, 2, 2, 1, "jet");
  }
  if (j % 2 === 0) b.box(-2, 3, 1, 5, 3, 5, "wood");
  return b;
}
function continent(i: number, j: number) {
  const s = systems[i],
    rand = rng(456 + i * 31 + j);
  const b = new Body(
    s.p
      .clone()
      .add(
        new V(
          (j % 2 ? 1 : -1) * (580 + j * 560),
          -155 + j * 44,
          -910 - j * 420,
        ),
      ),
    [22, 43, 68, 118][j],
  );
  for (let x = -17; x <= 17; x++)
    for (let z = -15; z <= 15; z++) {
      const d =
        Math.hypot(x, z * 1.2) + Math.sin(z * 0.64) * 2 + Math.cos(x * 0.53);
      if (d > 15 + rand() * 2) continue;
      const top = Math.round(
        Math.sin(x * 0.49 + z * 0.32) * 2 + Math.cos(z * 0.36),
      );
      for (let y = -Math.floor((18 - d) * 0.64 + rand() * 3); y <= top; y++) {
        if (Math.hypot(y + 5, x - 3 * Math.sin(z * 0.4)) < 2.75) continue;
        b.put(x, y, z, y === top ? s.top : rand() < 0.14 ? "deep" : s.stone);
      }
      if (rand() < 0.09)
        b.box(x, top + 1, z, 1, Math.ceil(rand() * 4), 1, s.gem);
    }
  return b;
}
// Large bodies are carved on a sparse shell. Local terrain is loaded around ports.
function globe(i: number) {
  const s = systems[i],
    r = [0, 5000, 9000, 12500, 6300, 7600, 11000, 75000, 25000, 0][i];
  const direction = s.p.clone().normalize();
  const b = new Body(s.p.clone().addScaledVector(direction, r + 4400), r / 19);
  for (let x = -19; x <= 19; x++)
    for (let y = -19; y <= 19; y++)
      for (let z = -19; z <= 19; z++) {
        const d = Math.hypot(x, y, z);
        if (d < 16.8 || d > 19.3) continue;
        const n =
          Math.sin(0.47 * x + 0.37 * y) +
          Math.cos(0.28 * z + 0.56 * y) +
          Math.sin(0.66 * z + 0.23 * x);
        b.put(
          x,
          y,
          z,
          d < 18 ? s.stone : n > 0.86 ? s.gem : n > -0.32 ? s.top : s.stone,
        );
      }
  return b;
}
export function populateGalaxy(f: Flight) {
  for (let i = 1; i <= 8; i++) f.bodies.set("globe" + i, globe(i));
}
const localPrefix = (i: number) => "sys" + i + "/";
export class Ecology {
  reached = false;
  phase = -1;
  active = -1;
  movers = new Map<string, { b: Body; j: number; ship: boolean }>();
  tick(f: Flight) {
    const g = f.s.galaxy,
      t = f.s.clock,
      p = f.p;
    const k = nearest(p),
      dist = systems[k].p.distanceToSquared(p);
    const i = dist < 3500 ** 2 ? k : -1;
    if (i !== this.active) {
      const old = localPrefix(this.active);
      for (const id of f.bodies.keys())
        if (id.startsWith(old) && !f.changes.has(id)) f.bodies.delete(id);
      this.active = i;
      this.movers.clear();
      if (i >= 0) {
        const add = (name: string, make: () => Body) => {
          const id = localPrefix(i) + name;
          if (!f.bodies.has(id)) f.bodies.set(id, make());
          return id;
        };
        if (i > 0 && i < 9) {
          add("port", () => station(i, g.rank[i]));
          add("ore", () => deposit(i));
          for (let j = 0; j < 11; j++) add("garden" + j, () => garden(i, j));
          for (let j = 0; j < 4; j++)
            add("continent" + j, () => continent(i, j));
        }
        for (let j = 0; j < (i === 8 ? 2 : 10); j++) {
          const ship = j >= 6;
          const id = add("actor" + j, () =>
            ship ? vessel(i, j) : creature(i, j),
          );
          this.movers.set(id, { b: f.bodies.get(id)!, j, ship });
        }
      }
    }
    if (i < 0) return;
    const origin = systems[i].p;
    if (dist < 105 ** 2 && !(g.visitedMask & (1 << i))) {
      g.visitedMask |= 1 << i;
      g.credits += 12;
      f.notice(systems[i].name + " surveyed  ·  +12 credits");
      f.dirty = true;
    }
    const phase = occurrence(t, i),
      event = phase % 12;
    if (phase !== this.phase) {
      this.reached = false;
      this.phase = phase;
    }
    if (
      dist < 110 ** 2 &&
      !this.reached &&
      g.rewards[i] !== phase &&
      p.distanceToSquared(phenomenon(i, t)) < 10 ** 2
    ) {
      this.reached = true;
      f.claim(i);
      f.notice(events[event] + "  ·  +8 credits");
      if (event === 1 || event === 6) f.s.boost = 100;
      if (event === 10 || event === 8) f.s.shield = 100;
      if (
        [0, 2, 4, 7, 9].includes(event) &&
        f.s.cargo.reduce((a, b) => a + b, 0) < f.capacity
      )
        f.s.cargo[systems[i].ore]++;
    }

    for (const [id, { b, j, ship }] of this.movers) {
      if (f.changes.has(id)) continue;
      const a = t * (ship ? 0.098 : i === 8 ? 0.034 : 0.23) + j * 0.76;
      if (ship) {
        const u = 0.5 - 0.5 * Math.cos(a);
        b.p.set(
          31 - 66 * u,
          3 + 6 * Math.sin(a) + j - 6,
          -67 + u * (47 + g.rank[i] * 7) + j * 1.2,
        );
        b.q.setFromAxisAngle(new V(0, 1, 0), Math.sin(a) > 0 ? 2.2 : -0.94);
      } else {
        const angle = a + (event === 5 ? j * 0.23 : 0);
        b.p.set(
          (i === 8 ? 104 : 26) * Math.sin(angle),
          10 + j * 1.6 + Math.cos(a * 2) * 3,
          -38 + Math.cos(angle) * 17 - j * 4,
        );
        if (i === 5 || i === 2) b.p.y -= 17;
        if (i === 9) b.p.y += 9;
        b.q.setFromAxisAngle(new V(0, 1, 0), angle - Math.PI / 2);
      }
      b.p.add(origin);
      // Foragers visit neighbouring gardens. The larger hunters follow a shoal.
      if (!ship && i > 0 && i < 9) {
        const food = f.bodies.get(localPrefix(i) + "garden" + j);
        const prey = this.movers.get(localPrefix(i) + "actor1")?.b;
        const hunt = j === 0 && (i === 3 || i === 5 || i === 7);
        const goal = hunt ? prey : food;
        if (goal?.cells.size) {
          const feed = 0.5 - 0.5 * Math.cos(t * 0.24 + j * 1.7);
          const target = goal.p.clone();
          target.y += hunt ? 4 : 8;
          b.p.lerp(target, feed * (hunt ? 0.83 : 0.89));
        }
      }
      if (!ship && i !== 8) {
        b.q.multiply(
          new Quaternion().setFromAxisAngle(
            new V(0, 0, 1),
            Math.sin(a * 3) * 0.24,
          ),
        );
        if (event === 5) b.p.x += Math.sin(t * 0.12) * 33;
      }
      if (ship && event === 3 && g.rewards[i] !== phase) {
        b.p.lerp(
          phenomenon(i, t).add(
            new V(Math.cos(a * 4) * 14, Math.sin(a * 4) * 7, -8),
          ),
          0.76,
        );
      }
      // Yield before entering the pilot's path, including during a migration.
      const clearance = f.boostOn ? 32 : 21;
      const d = b.p.distanceTo(p);
      if (d < clearance) {
        const avoid = b.p.clone().sub(p);
        if (d < 0.01) avoid.set(0, 1, 0);
        b.p.addScaledVector(
          avoid.normalize(),
          (1 - d / clearance) ** 2 * (ship ? 7 : Math.max(9, b.s * 30)),
        );
      }
    }
    const id = localPrefix(i) + "ore";
    if (g.harvest[id] !== undefined && t - g.harvest[id] >= 600) {
      f.changes.delete(id);
      f.bodies.set(id, deposit(i));
      delete g.harvest[id];
      f.dirty = true;
    }
  }
}
export function upgrade(f: Flight, i: number) {
  const g = f.s.galaxy,
    cost = 12 * (g.rank[i] + 1);
  if (
    i < 1 ||
    i >= 9 ||
    f.p.distanceTo(systems[i].p) > 105 ||
    g.credits < cost ||
    g.rank[i] >= 3
  )
    return false;
  const id = localPrefix(i) + "port";
  g.credits -= cost;
  g.rank[i]++;
  f.bodies.set(id, station(i, g.rank[i]));
  f.changes.delete(id);
  f.dirty = true;
  return true;
}

export const eventTints: M[] = [
  "orange",
  "hot",
  "amber",
  "ruby",
  "pink",
  "mint",
  "nova",
  "orange",
  "ice",
  "gold",
  "aqua",
  "blue",
];
export function phenomenon(i: number, t: number) {
  const phase = occurrence(t, i),
    side = phase % 2 ? -1 : 1;
  return systems[i].p.clone().add(new V(side * 14, 5, -27));
}
export function eventStatus(f: Flight, i: number) {
  const cycle = occurrence(f.s.clock, i);
  return {
    name: events[cycle % 12],
    paid: f.s.galaxy.rewards[i] === cycle,
    left: 105 - Math.floor(f.s.clock % 105),
    point: phenomenon(i, f.s.clock),
  };
}
