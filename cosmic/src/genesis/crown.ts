import { globe, isle, summit } from "./horizon";
import { Vector3 as V, Quaternion } from "three";
import { Body, key, rng, tree, type M } from "../vox";
import { crystal, house } from "../world";
import type { Flight } from "./sim";
import type { View } from "../render";

export { summit };
export const center = summit.clone().add(new V(0, -468, 0)),
  entry = summit.clone().add(new V(0, 360, 1240)),
  landing = summit.clone().add(new V(0, 6, 82));
const at = (x: number, y: number, z: number) =>
  summit.clone().add(new V(x, y, z));
export const season = () => ({
  tour: false,
  modules: Array(8).fill(0) as number[],
  nectar: 0,
  cycles: 0,
  hive: 0,
  renewAt: 0,
  spent: [] as number[],
  chain: [] as number[],
  pulse: 0,
});
export const works = [
  "Dry dock",
  "Smelter",
  "Fusion reactor",
  "Research lab",
  "Trade pier",
  "Drone works",
  "Sky farm",
  "Shipyard",
];
export const benefits = [
  "Extra hold space",
  "Earn credits on stored gold",
  "Faster boost recharge",
  "Longer loot reach",
  "Higher export prices",
  "Collect idle salvage",
  "Regenerate shields",
  "Shorter shot cooldown",
];
export function cost(f: Flight, i: number) {
  return 4 + 3 * f.s.crown.modules[i];
}
export function construct(f: Flight, i: number) {
  if (!Number.isInteger(i) || i < 0 || i >= 8 || !f.home) return false;
  const s = f.s,
    n = cost(f, i);
  if (s.bank[1] < n) return false;
  s.bank[1] -= n;
  const name = "works" + i;
  f.bodies.set(name, moduleBody(i, ++s.crown.modules[i]));
  f.changes.delete(name);
  f.dirty = true;
  return true;
}
function moduleBody(i: number, rank: number) {
  const side = i % 2 ? 1 : -1,
    x = side * (25 + Math.floor(i / 2) * 11);
  const b = new Body(new V(x, -6, -43), 0.55),
    m: M = (
      ["aqua", "orange", "gold", "pink", "blue", "jet", "grass", "ruby"] as M[]
    )[i];
  b.box(-9, -2, -8, 19, 3, 17, "night");
  b.box(-9, 0, -8, 19, 1, 17, "white");
  for (let j = 0; j < 4; j++) {
    b.box(-8 + j, -3 - j, -7 + j, 17 - j * 2, 1, 15 - j * 2, "steel");
    b.box(-8, -1, 8, 17, 1, 1, m);
  }
  const h = 4 + Math.min(10, rank) * 2;
  if (i === 6) {
    for (let j = -6; j < 7; j += 4) tree(b, j, 1, 1, h, true);
  } else if (i === 0 || i === 7) {
    for (const s of [-1, 1]) b.box(7 * s, 1, -6, 2, h, 13, "white");
    b.box(-7, h, -6, 16, 2, 13, "ruby");
    b.box(-6, h, 7, 13, 1, 1, m);
    b.box(-3, 1, -3, 7, 2, 9, "blue");
  } else {
    for (let y = 1; y <= h + 3 + (i % 4) * 2; y++) {
      const r = y > h ? 2 : 5 - (i % 3);
      b.box(
        -r,
        y,
        -r,
        2 * r + 1,
        1,
        2 * r + 1,
        y % 4 === 1 ? m : y % 4 === 2 ? "steel" : "white",
      );
    }
    b.box(0, h + 4 + (i % 4) * 2, 0, 1, 5, 1, m);
  }
  return b;
}
export function install(f: Flight) {
  f.s.crown.modules.forEach((r, i) => {
    if (r) f.bodies.set("works" + i, moduleBody(i, r));
  });
}
function planet() {
  const b = new Body(center.clone(), 16);
  for (let x = -31; x <= 31; x++)
    for (let z = -31; z <= 31; z++)
      for (let y = -31; y <= 31; y++) {
        const d = x * x + y * y + z * z;
        if (d < 24 ** 2 || d > 32 ** 2) continue;
        // Access shaft through the upper shell to the molten chamber.
        if (y > 0 && Math.hypot(x + 5.5, z - 15.5) < 3.8) continue;
        const h =
          Math.sin(x * 0.35 + z * 0.16) +
          Math.cos(z * 0.42 - y * 0.31) +
          Math.cos(y * 0.63 + x * 0.19) +
          0.43 * Math.sin(z * 2 + x);
        const r = 27.5 + h * 0.92,
          depth =
            Math.min(
              r,
              y > 21 ? 24.8 + Math.min(3, Math.hypot(x, z) * 0.14) : 31,
            ) - Math.sqrt(d);
        if (depth < 0 || depth > 2.3) continue;
        b.put(
          x,
          y,
          z,
          depth > 1.4
            ? "deep"
            : h < -0.6
              ? "blue"
              : h < 0.32
                ? "mint"
                : h < 1
                  ? "leaf"
                  : h < 2
                    ? "grass"
                    : "lime",
        );
      }
  return b;
}
function mesa(j: number) {
  const side = j % 2 ? 1 : -1,
    z = [-4, -7, 54, 67, -106, -135, 178, 190, -37, -104, 32, 11][j];
  const b = new Body(
    at(side * (j < 2 ? 36 : j < 8 ? 98 : 155), j < 2 ? -4 : -24, z),
    j < 2 ? 1.49 : 2.35,
  );
  const rand = rng(700 + j);
  for (let x = -16; x <= 16; x++)
    for (let k = -14; k <= 14; k++) {
      const d =
        Math.hypot(x, k * 1.16) +
        Math.sin(k * 0.52) * 1.6 +
        Math.sin(x * 0.67 + k);
      if (d > 16.5) continue;
      const h = Math.floor(
        6 +
          0.27 * (13 - d) +
          2.65 * Math.sin(x * 0.34 + k * 0.22) +
          2 * Math.cos(k * 0.45 + j) +
          rand() * 1.5,
      );
      for (let y = -Math.floor(24 - d * 0.55); y <= h; y++) {
        if (
          d >
            13.2 +
              1.6 * Math.sin(y * 0.49 + x * 0.2) +
              1.2 * Math.cos(k * 0.45 - y * 0.37) +
              Math.min(0, (y + 7) * 0.52) ||
          Math.hypot(
            y + 4 + 2 * Math.sin(k * 0.21),
            x + 2 * Math.cos(k * 0.4),
          ) < 4
        )
          continue;
        const vein =
          Math.abs(y - 3 - 2 * Math.sin(x * 0.25 + k * 0.12)) < 2.1 &&
          x * side < -4;
        b.put(
          x,
          y,
          k,
          y === h
            ? rand() < 0.4
              ? "lime"
              : "grass"
            : y === h - 1
              ? "leaf"
              : vein
                ? rand() < 0.22
                  ? "gold"
                  : "orange"
                : y < -9
                  ? "deep"
                  : rand() < 0.18
                    ? "light"
                    : (x + y + k) % 7
                      ? "rock"
                      : "slate",
        );
      }
      if (!b.cells.has(key(x, h, k))) continue;
      if (rand() < 0.008) tree(b, x, h, k, 4 + Math.floor(rand() * 4));
      else if (rand() < 0.024)
        crystal(
          b,
          x,
          h,
          k,
          2 + Math.floor(rand() * 4),
          rand() < 0.6 ? "aqua" : "pink",
        );
      else if (rand() < 0.11)
        b.put(x, h + 1, k, rand() < 0.5 ? "nova" : "lime");
    }
  if (j < 2) {
    // A leaning crown tree, with stepped branches and hanging blossoms.
    const x = side * 4;
    b.box(x - 1, 4, 0, 3, 13, 3, "wood");
    for (let a = -7; a <= 7; a++)
      for (let z = -6; z <= 6; z++) {
        const d = Math.hypot(a, z * 1.24) + Math.sin(z + a * 0.6);
        if (d > 6.8) continue;
        const y = 17 + Math.floor(4 - d * 0.57 + Math.sin(a * 0.64 + side));
        b.box(x + a, y - 2, z, 1, 3, 1, "leaf");
        b.put(x + a, y + 1, z, rand() > 0.48 ? "lime" : "grass");
        if (d > 5 && rand() < 0.19) b.box(x + a, y - 4, z, 1, 2, 1, "haze");
      }
    for (const a of [-1, 1])
      b.box(x + (a < 0 ? -4 : 1), 14, 1, 4, 2, 1, "wood");
  }
  return b;
}
function meadow() {
  const b = new Body(at(0, -27, 23), 2.45);
  for (let x = -23; x <= 23; x++)
    for (let z = -30; z < 52; z++) {
      const h = Math.round(
        -7 +
          Math.sin(z * 0.23 + x * 0.35) * 2 +
          Math.sin(z * 0.5) +
          Math.pow(Math.abs(x) * 0.21, 1.65) -
          z * z * 0.004,
      );
      b.box(x, h - 7, z, 1, 7, 1, "deep");
      b.put(
        x,
        h,
        z,
        Math.abs(x + Math.sin(z * 0.19) * 5) < 3
          ? "aqua"
          : Math.abs(x) < 8
            ? "mint"
            : "grass",
      );
      if (Math.abs(x) > 12 && Math.sin(x * 67 + z * 12) > 0.97) {
        if (z % 3 === 0) tree(b, x, h, z, 5);
        else
          crystal(
            b,
            x,
            h,
            z,
            3 + (Math.abs(z) % 5),
            (x * z) % 3 ? "aqua" : "pink",
          );
      }
    }
  return b;
}
function seam() {
  const b = new Body(summit.clone(), 1.08);
  for (let x = -22; x <= 22; x++)
    for (let y = -9; y <= 9; y++)
      for (let z = -4; z <= 4; z++) {
        const r = Math.hypot(
          (y + 0.95 * Math.sin(0.48 * x)) / (0.67 + Math.abs(x) * 0.103),
          z,
        );
        if (
          r > 3.2 + 0.95 * Math.cos(0.6 * x + y * 0.54) &&
          !(y === 0 && z === 2)
        )
          continue;
        const charge = x % 4 === 0 && y === 0 && z === 2;
        b.put(
          x,
          y,
          z,
          charge
            ? "hot"
            : Math.abs(y) > 3 &&
                Math.abs(y) > Math.abs(x) * 0.23 + Math.cos(x * 0.85 + z)
              ? y > 6
                ? "lime"
                : y % 2
                  ? "rock"
                  : "deep"
              : r < 2
                ? "hot"
                : (x + y + z) % 6
                  ? "orange"
                  : "amber",
        );
        if (charge) b.cells.get(key(x, y, z))!.oreId = 601;
      }
  return b;
}
function bee(queen: boolean) {
  const b = new Body(new V(), queen ? 0.69 : 0.24);
  for (let z = -5; z <= 5; z++)
    for (let y = -3; y <= 3; y++)
      for (let x = -3; x <= 3; x++)
        if (x * x + y * y + z * z * 0.39 < 12)
          b.put(x, y, z, z % 3 ? "gold" : "night");
  for (const sign of [-1, 1]) {
    b.box(sign * 2, 0, -4, 1, 2, 1, "jet");
    for (let x = 2; x < 9; x++)
      b.box(
        sign * x,
        Math.round(2 + x * 0.47),
        -2,
        1,
        1,
        Math.max(1, 6 - Math.floor(x * 0.55)),
        "ice",
      );
    if (queen) b.box(sign * 2, 3, -2, 1, 3, 1, "hot");
  }
  return b;
}
function satellite() {
  const b = new Body(at(-184, 79, -378), 5);
  for (let x = -10; x <= 10; x++)
    for (let y = -10; y <= 10; y++)
      for (let z = -10; z <= 10; z++)
        if (Math.hypot(x, y, z) < 10) b.put(x, y, z, y % 4 ? "nova" : "amber");
  for (let k = 0; k < 240; k++) {
    const a = k * 0.47,
      r = 13 + (k % 5);
    b.put(
      Math.round(Math.cos(a) * r),
      Math.round(Math.cos(a) * r * 0.32),
      Math.round(Math.sin(a) * r),
      k % 3 ? "hot" : "pink",
    );
  }
  return b;
}
function ringRock(j: number) {
  const a = j * 2.399,
    r = 590 + 40 * Math.sin(a * 7);
  const b = new Body(
    center
      .clone()
      .add(new V(r * Math.sin(a), 86 * Math.cos(a), r * Math.cos(a))),
    3.2 + (j % 4),
  );
  for (let x = -3; x <= 3; x++)
    for (let y = -3; y <= 3; y++)
      for (let z = -3; z <= 3; z++) {
        const d = Math.hypot(x, y * 1.21, z);
        if (d <= 3 + 0.34 * Math.sin(z + j + x * y))
          b.put(x, y, z, d < 2 ? "amber" : j % 3 ? "rock" : "light");
      }
  return b;
}
function spire(j: number) {
  const a = j * 2.4,
    r = 245 + (j % 6) * 21,
    h = Math.sqrt(438 ** 2 - r * r);
  const b = new Body(
    center.clone().add(new V(r * Math.cos(a), h, r * Math.sin(a))),
    5,
  );
  const rand = rng(456 + j);
  for (let x = -7; x <= 7; x++)
    for (let z = -7; z <= 7; z++) {
      const d = Math.hypot(x, z);
      if (d > 7) continue;
      const y = Math.round(
        (8 - d) * (0.94 + rand() * 0.6) + 2 * Math.sin(x * 0.6),
      );
      b.box(x, -7, z, 1, 7 + y, 1, d < 5 ? "deep" : "rock");
      b.put(x, y, z, j % 3 ? "grass" : "mint");
    }
  if (j % 3 === 0) crystal(b, 0, 11, 0, 5, "aqua");
  return b;
}
export class Habitat {
  active = false;
  tick(f: Flight, dt: number) {
    const c = f.s.crown,
      t = f.s.clock,
      near =
        (f.s.crown.tour && f.s.expedition.expanded) ||
        f.p.distanceToSquared(center) < 2150 ** 2;
    if (near !== this.active) {
      this.active = near;
      if (!near) {
        for (const id of f.bodies.keys())
          if (id.startsWith("crown/") && !f.changes.has(id))
            f.bodies.delete(id);
      } else {
        const add = (name: string, create: () => Body) => {
          const id = "crown/" + name;
          if (!f.bodies.has(id)) f.bodies.set(id, create());
        };
        add(
          "planet",
          f.s.expedition.expanded ? () => globe(f.s.expedition.reborn) : planet,
        );
        if (f.s.expedition.expanded)
          for (let j = 0; j < 14; j++) add("isle" + j, () => isle(j));
        for (let i = 0; i < 44; i++) add("ring" + i, () => ringRock(i));
        for (let i = 0; i < 22; i++) add("peak" + i, () => spire(i));
        add("moon", satellite);
        add("delta", meadow);
        add("vein", seam);
        for (let i = 0; i < 12; i++) add("mesa" + i, () => mesa(i));
        for (let i = 0; i < 11; i++) add("bee" + i, () => bee(i === 0));
        for (let i = 0; i < 5; i++)
          add("city" + i, () => {
            const b = new Body(at(40 + i * 8, 8, -102), 0.74);
            b.box(-6, -33, -6, 13, 35 + i * 4, 13, "white");
            for (let y = 0; y <= i * 4; y += 3)
              b.box(-6, y, -6, 13, 1, 13, "aqua");
            house(b, 0, 2 + i * 4, 0);
            return b;
          });
      }
    }
    if (!near) return;
    // A returning colony can rebuild the seam only when the ship is clear of the seam.
    if (
      c.renewAt &&
      t >= c.renewAt &&
      f.bodies.get("crown/bee0")?.cells.size &&
      Array.from(
        { length: 10 },
        (_, i) => f.bodies.get("crown/bee" + (i + 1))?.cells.size,
      ).some(Boolean)
    )
      c.nectar = 12;
    for (let i = 0; i < 11; i++) {
      const id = "crown/bee" + i,
        b = f.bodies.get(id)!;
      if (f.changes.has(id)) continue;
      const a = t * (i ? 0.32 : 0.14) + i * 2.4;
      const queen = f.bodies.get("crown/bee0")!;
      if (!i)
        b.p.copy(
          at(18 * Math.cos(a), 12 + Math.sin(a * 2) * 3, 4 + Math.sin(a) * 14),
        );
      else {
        const forage = 0.5 + 0.5 * Math.sin(a),
          side = i % 2 ? 1 : -1;
        b.p
          .copy(queen.p)
          .lerp(
            at(side * (34 + Math.sin(i) * 5), 13, Math.cos(i) * 14),
            forage,
          );
        b.p.add(
          new V(Math.sin(a * 3) * 5, Math.cos(a * 4) * 2, Math.sin(i) * 4),
        );
        if (forage > 0.99 && f.bodies.get("crown/mesa" + (i % 2))!.cells.size)
          c.hive |= 1 << i;
        if (forage < 0.01 && queen.cells.size && c.hive & (1 << i)) {
          c.hive &= ~(1 << i);
          c.nectar = Math.min(12, c.nectar + 1);
          f.dirty = true;
        }
      }
      if (f.pilot.alarm > 0 && i) {
        const defend = f.pilot.alarm / 5;
        b.p.lerp(
          at(
            Math.sign(b.p.x - summit.x || 1) * (9 + i),
            6 + Math.sin(a * 3) * 3,
            18 + i * 1.5,
          ),
          Math.min(1, defend * 2),
        );
      }
      const d = b.p.distanceTo(f.p);
      if (d < 24) b.p.y += (24 - d) * (f.boostOn ? 1 : 0.54);
      if (
        i &&
        f.shots.length &&
        f.shots.some((s) => s.p.distanceToSquared(b.p) < 22 ** 2)
      )
        b.p.x += Math.sin(a) * 4;
      b.q.setFromAxisAngle(new V(0, 1, 0), a + Math.PI / 2);
      b.q.multiply(
        new Quaternion().setFromAxisAngle(
          new V(0, 0, 1),
          0.18 * Math.sin(t * 3 + i),
        ),
      );
    }
    if (
      c.spent.length === 11 &&
      c.nectar >= 12 &&
      c.chain.length === 0 &&
      f.p.distanceTo(summit) > 55 &&
      !f.loot.some(
        (l) => l.id === 601 && l.p.distanceToSquared(summit) < 180 ** 2,
      )
    ) {
      c.spent = [];
      c.renewAt = 0;
      c.cycles++;
      c.nectar = 0;
      f.bodies.set("crown/vein", seam());
      f.changes.delete("crown/vein");
      f.dirty = true;
    }
    if (c.chain.length) {
      c.pulse -= dt;
      if (c.pulse <= 0) {
        c.pulse = 0.146;
        const x = c.chain.shift()!,
          b = f.bodies.get("crown/vein")!;
        const cell = b.cells.get(key(x, 0, 2));
        if (cell) f.mine(b, cell, b.world(cell));
      }
    }
  }
}
export function motes(f: Flight, view: View, t: number) {
  if (f.s.crown.modules[5] && f.p.length() < 140) {
    for (let j = 0; j < Math.min(6, f.s.crown.modules[5] + 1); j++) {
      const a = t * 0.73 + j * 2.4;
      const drone = new V(
        32 + 15 * Math.cos(a),
        6 + 3 * Math.sin(a * 2),
        -46 + 12 * Math.sin(a),
      );
      view.cubes.addOne(drone, "jet", 1.3, a);
      view.lights.addOne(drone, "aqua", 4, 0, 0.66);
    }
  }
  if (!f.habitat.active) return;
  for (let j = 0; j < 184; j++) {
    const a = j * 2.4 + t * 0.016,
      r = 610 + Math.sin(j) * 57;
    const p = center
      .clone()
      .add(new V(Math.cos(a) * r, Math.sin(a) * 90, Math.sin(a) * r));
    view.cubes.addOne(p, j % 3 ? "gold" : "ice", 3 + (j % 9), a);
  }
  if (f.p.distanceTo(summit) > 260) return;
  if (f.speed > 4) {
    const ground = f.ray(f.p, new V(0, -1, 0), 22);
    if (ground) {
      for (let j = 0; j < 17; j++) {
        const u = (t * 1.6 + j * 0.13) % 1;
        const wake = new V(
          Math.cos(j * 13) * (1 + u * 6),
          0,
          u * (f.boostOn ? 18 : 10),
        ).applyQuaternion(f.q);
        wake.y = 4 * u * (1 - u) * (f.boostOn ? 4 : 2);
        view.cubes.addOne(
          wake.add(ground.point),
          ground.cell.m,
          0.28 * (1 - u),
          t + j,
        );
      }
    }
  }
  for (let j = 1; j < 11; j++) {
    const bee = f.bodies.get("crown/bee" + j);
    if (!bee?.cells.size) continue;
    for (const side of [-1, 1]) {
      const end = bee.world(new V(side * 8, 5 + 2 * Math.sin(20 * t + j), 0));
      view.cubes.addOne(end, "ice", 0.31, t);
    }
    if (f.s.crown.hive & (1 << j))
      view.lights.addOne(bee.p, "amber", 3, 0, 0.62);
  }
  for (let j = 0; j < 105; j++) {
    const a = j * 2.4 + t * 0.11,
      p = at(
        Math.sin(a) * (18 + (j % 35)),
        -9 + ((t * 2 + j * 5) % 43),
        Math.cos(a * 3) * 65,
      );
    view.cubes.addOne(p, j % 6 ? "hot" : "aqua", 0.12 + (j % 4) * 0.05, a);
  }
  const hive = f.bodies.get("crown/bee0")!;
  if (hive.cells.size) view.lights.addOne(hive.p, "gold", 13, 0, 0.45);
  for (const side of [-1, 1]) {
    const p = at(18 * side, 0, 3);
    view.lights.addOne(p, "orange", 24, 0, 0.56 + Math.sin(t * 3) * 0.14);
  }
}
