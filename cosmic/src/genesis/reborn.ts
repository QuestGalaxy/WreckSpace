import { Vector3 as V, Quaternion } from "three";
import { Body, key, rng, type M } from "../vox";
import type { Flight } from "./sim";
import type { View } from "../render";

type Site = { p: V; q: Quaternion };
export const secrets = [
  "Sunken hive",
  "Amber seed",
  "Falls grotto",
  "Lost freighter",
  "Royal nursery",
  "Star geode",
  "Moon temple",
  "Sky mine",
  "Magma vault",
  "Night beacon",
];
const up = new V(0, 1, 0);
const local = (site: Site, x: number, y: number, z: number) =>
  new V(x, y, z).applyQuaternion(site.q).add(site.p);
export function vault(site: Site, i: number) {
  const sign = i % 2 ? 1 : -1;
  const b = new Body(
    i ? local(site, sign * 9, 6, 16) : local(site, 0, 0, -10),
    i ? 0.61 : 0.88,
  );
  b.q.copy(site.q);
  const rand = rng(i + 617);
  for (let x = -9; x <= 9; x++)
    for (let y = -8; y <= 8; y++)
      for (let z = -6; z <= 6; z++) {
        const r = Math.hypot(x * 0.81, y, z);
        const hive = i === 0 || i === 4;
        const edge = hive
          ? Math.max(
              Math.abs(x) * 0.78,
              Math.abs(x) * 0.43 + Math.abs(y) * 0.73,
              Math.abs(z) * 1.2,
            )
          : r;
        if (
          edge >
          5.8 + Math.sin(x * 0.72 + y * 0.41 + i) * 0.84 + rand() * 0.6
        )
          continue;
        if (Math.hypot(x, y) < 2.3 && z < 0) continue;
        let m: M = hive
          ? Math.floor((y + 8) / 2) % 2
            ? "amber"
            : "orange"
          : i === 8
            ? "ruby"
            : i === 1
              ? "wood"
              : i === 2
                ? "ice"
                : i === 5
                  ? "light"
                  : "slate";
        if (r < 3) m = "pink";
        else if (
          Math.abs(x - Math.round(Math.sin(y * 0.72) * 1.6)) < 1 &&
          z > 1
        )
          m = "nova";
        else if (rand() < 0.2) m = hive ? "gold" : "deep";
        b.put(x, y, z, m);
      }
  if (i === 1) {
    b.box(-1, 4, -1, 3, 6, 3, "wood");
    for (const d of [-1, 1])
      for (let n = 0; n < 5; n++)
        b.box(d * (2 + n), 7 + n, -1, 1, 3, 3, n > 2 ? "lime" : "leaf");
  }
  if (i === 5 || i === 8)
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      for (let n = 4; n < 8 + (j % 4); n++)
        b.box(
          Math.round(n * Math.cos(a)),
          Math.round(n * Math.sin(a)),
          -1,
          2,
          2,
          2,
          i === 5 ? "aqua" : "orange",
        );
    }
  if (i === 2) {
    // A spring and cave lip around the core. Removing the spring stops the veil.
    for (let x = -10; x <= 10; x++) {
      const h = Math.round(10 - x * x * 0.12);
      b.box(x, h, -4, 1, 3, 10, "deep");
      b.box(x, h + 3, -3, 1, 1, 9, Math.abs(x) < 3 ? "aqua" : "rock");
      if (Math.abs(x) > 7) b.box(x, -9, -3, 1, 10 + h, 6, "rock");
    }
    b.box(-10, -9, -3, 21, 2, 6, "rock");
  }
  if (i === 3 || i === 7) {
    b.box(-12, -2, -2, 25, 3, 4, "steel");
    for (const x of [-10, 10]) {
      b.box(x - 1, -2, -4, 3, 4, 9, "white");
      b.box(x - 1, -1, 5, 3, 2, 1, "jet");
      if (i === 7) b.box(x, 2, 0, 1, 6, 1, "red");
    }
  }
  if (i === 6 || i === 9) {
    b.box(-9, -6, -2, 19, 2, 5, "cream");
    for (const x of [-8, 8]) {
      b.box(x - 1, -4, -1, 3, 12, 3, "slate");
      b.box(x, 0, 1, 1, 7, 1, "aqua");
    }
    b.box(-10, 8, -2, 21, 2, 5, "cream");
  }
  b.put(0, 0, 0, "nova");
  b.cells.get(key(0, 0, 0))!.oreId = 720 + i;
  return b;
}
// The two lobes remain real editable bodies after the core is exposed.
export function cleaveCore(b: Body, removed: import("../vox").Cell[]) {
  for (const [k, c] of b.cells)
    if (Math.abs(c.x - Math.round(Math.sin(c.y * 0.6 + c.z * 0.26))) <= 1)
      removed.push(b.erase(k)!);
}
const kinds = ["wing", "crawler", "worm", "whale", "guard", "golem"] as const;
export function fauna(k: number) {
  const b = new Body(new V(), [0.19, 0.27, 0.19, 1.28, 0.34, 0.66][k]);
  if (k === 0 || k === 4) {
    b.box(0, 0, -2, 1, 1, 5, "night");
    for (const d of [-1, 1]) {
      b.box(d > 0 ? 1 : -4, 0, -2, 4, 1, 3, k ? "gold" : "aqua");
      b.box(d * 3, 0, -1, 1, 1, 1, k ? "red" : "nova");
      b.box(d > 0 ? 1 : -2, 0, 1, 2, 1, 2, k ? "amber" : "pink");
    }
  } else if (k === 3) {
    for (let z = -11; z < 12; z++) {
      const r = Math.max(0.6, 4.7 - Math.abs(z + 3) * 0.31);
      for (let x = -5; x <= 5; x++)
        for (let y = -4; y <= 4; y++)
          if (Math.hypot(x, y * 1.2) < r)
            b.put(x, y, z, y < 0 ? "ice" : z % 4 ? "blue" : "mint");
    }
    for (const d of [-1, 1]) {
      b.box(d > 0 ? 1 : -6, 0, 10, 6, 1, 3, "mint");
      b.box(d > 0 ? 3 : -9, 0, -1, 7, 1, 3, "ice");
      b.put(d * 4, 0, -6, "jet");
    }
  } else if (k === 5) {
    b.box(-2, -2, -2, 5, 7, 5, "slate");
    b.box(-1, 5, -1, 3, 3, 3, "rock");
    b.box(-1, 6, 2, 3, 1, 1, "aqua");
    for (const d of [-1, 1]) {
      b.box(d * 4 - 1, -2, -1, 3, 6, 3, "deep");
      b.box(d * 2 - 1, -6, -1, 3, 4, 3, "slate");
    }
  } else {
    for (let n = -4; n <= 4; n++)
      b.box(
        -1,
        Math.round(Math.cos(n)),
        n,
        3,
        2,
        1,
        k === 2 ? (n % 2 ? "aqua" : "jet") : "rock",
      );
    if (k === 1)
      for (const d of [-1, 1])
        for (let j = -2; j <= 2; j += 2)
          b.box(d > 0 ? 1 : -3, -1, j, 3, 1, 1, "amber");
  }
  return b;
}
export const speciesName = (id: number) => {
  const i = Math.floor(id / 6),
    k = id % 6;
  return [
    i === 1 ? "Honey worker" : "Crystal butterfly",
    "Golden grazer",
    "Prism worm",
    i === 8 ? "Ember dragon" : i === 3 ? "Deep leviathan" : "Sky whale",
    "Void hunter",
    "Living mountain",
  ][k];
};
export function variant(k: number, i: number) {
  const b = fauna(k);
  if (k === 3 && i === 8) {
    for (let n = -9; n < 9; n++)
      for (const d of [-1, 1]) {
        b.box(d * 4, 2, n, 1, 2, 1, "orange");
        for (let a = 0; a < 7 - Math.abs(n) * 0.7; a++)
          b.put(d * (5 + a), a, n, "ruby");
      }
  }
  if (k === 1 && i === 1) {
    b.box(-1, 0, -5, 3, 4, 3, "wood");
    for (const d of [-1, 1]) b.box(d, 4, -5, 1, 3, 1, "gold");
  }
  if (k === 3 && i === 3)
    for (let n = 0; n < 9; n++)
      for (const d of [-1, 1])
        b.box(d * (2 + (n % 3)), -n, 4 + n, 1, 2, 2, "mint");
  if (k === 0 && i === 1) {
    const bee = new Body(new V(), 0.145);
    for (let z = -4; z <= 5; z++)
      for (let x = -3; x <= 3; x++)
        for (let y = -3; y <= 3; y++) {
          if (x * x + y * y + z * z * 0.28 < 11)
            bee.put(x, y, z, z === -1 || z === 2 || z === 3 ? "night" : "gold");
        }
    for (const d of [-1, 1]) {
      bee.box(d * 2, 0, -5, 1, 2, 1, "night");
      bee.put(d * 2, 1, -6, "jet");
      bee.box(d, 3, -3, 1, 2, 1, "wood");
      bee.put(d * 2, 5, -3, "night");
      for (let j = 1; j <= 5; j++) {
        bee.box(
          d * (j + 1),
          2 + Math.floor(j * 0.52),
          -1,
          1,
          1,
          j === 5 ? 2 : 4,
          "ice",
        );
        bee.put(d * (j + 1), 2 + Math.floor(j * 0.52), -2, "jet");
      }
      for (let j = -2; j <= 2; j += 2) bee.put(d * 2, -3, j, "wood");
    }
    bee.put(0, 0, 6, "night");
    return bee;
  }
  const color: M[] = [
    "amber",
    "gold",
    "aqua",
    "ice",
    "hot",
    "white",
    "pink",
    "mint",
    "orange",
    "nova",
  ];
  for (const c of b.cells.values())
    if ((c.z + 2 * c.y + i) % 5 === 0 && c.m !== "night") c.m = color[i];
  return b;
}
export class Wildlife {
  current = -1;
  alarm = 0;
  tick(f: Flight, i: number, site: Site | undefined, dt: number) {
    const t = f.s.clock;
    this.alarm = Math.max(0, this.alarm - dt);
    if (i !== this.current) {
      for (const id of f.bodies.keys())
        if (id.startsWith("exp/wild/") && !f.changes.has(id))
          f.bodies.delete(id);
      this.current = i;
    }
    if (!site) return;
    const close = site.p.distanceToSquared(f.p) < 108 ** 2;
    if (!close && dt && Math.floor(t * 12) === Math.floor((t - dt) * 12))
      return;
    const alert = this.alarm > 0 || f.boostOn;
    const group = [0, 0, 2, 3, 4, 1, 5, 3, 2, 5][i];
    const eco = f.s.expedition;
    const night = Math.sin(0.026 * t + 0.28) < 0;
    const preySpot = local(
      site,
      14 + 3 * Math.sin(t * 0.7),
      5 + Math.sin(t) * 2,
      13 + Math.cos(t * 0.64) * 6,
    );

    for (let j = 0; j < (eco.reborn ? 12 : 9); j++) {
      const hunter = eco.expanded && j === 7 && eco.predators >= 2;
      const k =
        j >= 9
          ? [1, 4, 5][j - 9]
          : hunter
            ? 4
            : j === 8
              ? 3
              : j < 5
                ? group === 3 || group === 5
                  ? j
                    ? 0
                    : group
                  : group
                : j % 3;
      const id = "exp/wild/" + i + "/" + kinds[k] + j;
      if (f.changes.has(id)) continue;
      if (eco.expanded) {
        if (j === 7) {
          const previous =
            "exp/wild/" + i + "/" + (hunter ? "crawler" : "guard") + j;
          if (!f.changes.has(previous)) f.bodies.delete(previous);
        }
        if (
          (j > 0 && j < 5 && eco.grazers < j * 2) ||
          (k === 2 && i !== 2 && !night)
        ) {
          f.bodies.delete(id);
          continue;
        }
      }
      let b = f.bodies.get(id);
      if (!b) {
        b = eco.reborn ? variant(k, i) : fauna(k);
        f.bodies.set(id, b);
      }
      const a = t * (k === 3 ? 0.084 : 0.54) + j * 2.39,
        side = j % 2 ? -1 : 1;
      let x = side * (14 + 4 * Math.sin(a)),
        y = 5 + Math.sin(a * 2) * 2,
        z = 14 + 10 * Math.cos(a);
      if (k === 3) {
        x = 94 * Math.sin(a);
        y = 30 + Math.cos(a * 2) * 6;
        z = -76 + Math.cos(a) * 27;
      } else if (k === 1 || k === 2) {
        x = side * (i === 0 ? 22 : 17);
        z = 4 + 3 * Math.sin(a);
        y = -5 + 6 * Math.cos(a * 0.6);
      } else if (k === 5) {
        x = j === 11 ? -32 : -16;
        y = -6 + (alert ? 5 : 0);
        z = 6 + (alert ? 6 : 0);
      } else if (k === 4) {
        x = side * (alert ? 7 : 13);
        z = alert ? 30 + Math.sin(a) * 4 : 7 + Math.cos(a) * 6;
      } else if (alert) {
        y += 10;
        x += side * 8;
      }
      if (eco.reborn && i === 1 && k === 3) {
        x = 37 * Math.sin(t * 0.084 - 0.63);
        y = 7 + Math.sin(t * 0.25) * 2;
        z = -33 + 5 * Math.sin(t * 0.15);
      }
      if (eco.reborn && i === 1 && k === 0 && !alert) {
        x = side * (9 + 5 * Math.sin(a));
        y = 2 + Math.sin(a * 2) * 5;
        z = 25 + Math.cos(a) * 12;
      }
      const dest = local(site, x, y, z);
      if (k === 1 || k === 2) {
        const wall = f.bodies.get(
          i ? "exp/site" + i : "crown/mesa" + (side > 0 ? 1 : 0),
        );
        const dir = new V(side, 0, 0).applyQuaternion(site.q);
        const hit = wall?.ray(local(site, 0, y + (alert ? 2 : 0), z), dir, 45);
        if (hit) dest.copy(hit.point).addScaledVector(dir, -0.67);
      }
      if (eco.reborn) {
        const species = i * 6 + k;
        if (
          !eco.species.includes(species) &&
          dest.distanceToSquared(f.p) < (eco.perks ? 62 : 42) ** 2 &&
          eco.assist
        ) {
          eco.species.push(species);
          f.s.galaxy.credits += 3;
          f.dirty = true;
        }
        if (eco.storm >= 0 && [0, 5, 6].includes(eco.storm) && k === 0)
          dest.y -= 4;
      }
      if (hunter) dest.lerp(preySpot, 0.75 + 0.18 * Math.sin(t * 0.61));
      if (
        eco.expanded &&
        k === 0 &&
        eco.predators >= 2 &&
        dest.distanceToSquared(preySpot) < 36
      )
        dest.y += 5;
      if (dest.distanceToSquared(f.p) < 81) dest.y += 12;
      if (!dt || b.p.distanceToSquared(dest) > 160 ** 2) b.p.copy(dest);
      else b.p.lerp(dest, 1 - Math.exp(-(close ? dt : 1 / 12) * 4));
      b.q
        .copy(site.q)
        .multiply(
          new Quaternion().setFromAxisAngle(
            up,
            k === 3
              ? eco.reborn && i === 1
                ? -1.57 + 0.35 * Math.sin(t * 0.4)
                : -a - Math.PI * 0.5
              : k === 5
                ? 0
                : a,
          ),
        );
      b.q.multiply(
        new Quaternion().setFromAxisAngle(
          new V(0, 0, 1),
          k === 0 ? 0.6 * Math.sin(11 * t + j) : 0.13 * Math.sin(a * 2),
        ),
      );
    }
  }
}
export function atmosphere(f: Flight, view: View, t: number) {
  if (!f.habitat.active || !f.s.expedition.enabled) return;
  const spring = f.bodies.get("exp/vault2");
  if (
    spring &&
    spring.cells.has(key(0, 13, 5)) &&
    spring.p.distanceToSquared(f.p) < 110 ** 2
  ) {
    for (let j = 0; j < 62; j++) {
      const v = (t * 0.74 + j * 0.383) % 1;
      const w = spring.world(new V((j % 5) - 2, 13 - v * v * 22, 6 + v * 3));
      view.cubes.addOne(w, "aqua", 0.31, t * 0.17, 0.8, 0.61);
    }
  }
  if (
    f.s.expedition.reborn &&
    f.p.distanceToSquared(new V(1582, -146, -2688)) < 155 ** 2
  )
    return;
  const high = view.ultra && view.quality < 2;
  const hub = new V(1450, 0, -3060);
  // Distant banks of wind-driven voxel clouds in planet coordinates.
  for (let j = 0; j < (high ? 26 : 15); j++) {
    const a = j * 2.4 + t * 0.003;
    const pos = hub
      .clone()
      .add(
        new V(
          Math.sin(a) * (220 + j * 14),
          (j % 4) * 32 - 105,
          Math.cos(a) * (220 + j * 14),
        ),
      );
    if (pos.distanceToSquared(f.p) > 860 ** 2) continue;
    for (let n = 0; n < 17; n++) {
      const h = Math.floor(2.5 * Math.sin(n * 0.21 + j) * Math.cos(n * 0.8));
      view.cubes.addOne(
        pos.clone().add(new V((n - 8) * 7, h * 6, Math.sin(n + j) * 8)),
        h > 0 ? "haze" : "cloud",
        10 + (n % 3) * 2,
        0,
        0.6,
      );
    }
  }
  if (f.s.expedition.expanded && f.p.distanceToSquared(hub) > 245 ** 2) {
    for (let j = 0; j < 25; j++) {
      const ang = j * 2.4 + t * 0.007,
        r = 540 + 38 * (j % 12);
      const center = hub
        .clone()
        .add(
          new V(
            Math.sin(ang) * r,
            -31 + 68 * Math.sin(j * 1.7),
            Math.cos(ang) * r,
          ),
        );
      if (center.distanceToSquared(f.p) > 1500 ** 2) continue;
      for (let k = -6; k < 7; k++) {
        const h = 1 + Math.round((6 - Math.abs(k)) * 0.43 + Math.sin(k + j));
        for (let y = 0; y < h; y++) vCloud(center, k, y, h);
      }
    }
  }
  function vCloud(p: V, x: number, y: number, h: number) {
    view.cubes.addOne(
      p.clone().add(new V(x * 10, y * 10, Math.sin(x) * 8)),
      y === h - 1 ? "haze" : "cloud",
      12,
      0,
      1.02,
    );
  }
  const phase = t % 38;
  if (!f.pilot.reduced && phase < 5)
    for (let j = 0; j < 6; j++) {
      const m = phase - j * 0.5;
      if (m < 0 || m > 2) continue;
      for (let k = 0; k < 13; k++)
        view.cubes.addOne(
          hub
            .clone()
            .add(
              new V(
                200 - m * 204 + k * 6,
                188 - m * 100 + k * 3,
                -180 - j * 22,
              ),
            ),
          k ? "gold" : "hot",
          3 - k * 0.21,
          t,
        );
    }
}
