import { habitats } from "./details";
import { indexAt, terrain } from "./strata";
import { landmarks, harbor } from "./regions";
import { populate, terraces, radiusScale, planetZ } from "./frontier";
import { Vector3 as V } from "three";
import { Body, fighter, key, rng, tree, type M } from "../vox";
import { crystal, house, island, tower } from "../world";

export const names = ["Iron", "Gold", "Crystal", "Amethyst"];
export const colors: M[] = ["ice", "amber", "aqua", "pink"];
export const sites = [
  "Iron Rift",
  "Gold Spur",
  "Sunlip",
  "Amber Vault",
  "Wax Arch",
];
export const yields = [
  [16, 0, 0, 0],
  [8, 4, 0, 0],
  [12, 4, 0, 0],
  [4, 4, 8, 0],
  [8, 4, 0, 4],
];
export const builds = ["Power", "Refinery", "Radar", "Hangar", "Cargo I"];
export const costs = [
  [8, 0, 0, 0],
  [8, 0, 0, 0],
  [4, 3, 0, 0],
  [8, 2, 3, 1],
  [4, 3, 0, 0],
];
export const lengths = [16, 12, 16, 16, 16];
export const dock = new V(0, 0, -80),
  honeyZ = planetZ;
export const total = (n: number[]) => n.reduce((a, b) => a + b, 0);
export function hull(level: number) {
  const b = fighter();
  for (const side of [-1, 1]) {
    for (let x = 8; x <= 16; x++) {
      const z = Math.floor((x - 8) * 0.79);
      b.box(side * x, 0, z, 1, 2, 4, x >= 15 ? "gold" : "red");
      if (x < 13) b.box(side * x, 2, z, 1, 1, 2, x === 8 ? "white" : "ruby");
    }
    b.box(side * 4, 3, 0, 1, 2, 6, "red");
    b.box(side * 6, 3, 5, 1, 1, 4, "ice");
    b.box(side * 11, 0, 6, 1, 1, 2, "hot");
  }
  b.box(-1, 3, 1, 3, 2, 7, "white");
  b.box(-1, 1, 9, 3, 2, 2, "white");
  if (level >= 5)
    for (const x of [-10, 10]) {
      b.box(x - 1, -3, 0, 3, 4, 8, "steel");
      b.box(x - 1, -2, 0, 3, 3, 7, "gold");
      for (const z of [1, 5]) b.box(x - 1, -3, z, 3, 4, 1, "night");
      b.box(x - 1, -2, 8, 3, 2, 1, "aqua");
    }
  return b;
}
export function haven(level: number) {
  const b = island(new V(0, -6, -40), 0.64, 32);
  for (let z = -47; z <= 47; z++) {
    b.box(-9, 0, z, 19, 2, 1, "slate");
    b.box(-8, 2, z, 17, 1, 1, "steel");
    for (const s of [-1, 1]) {
      b.put(s * 8, 2, z, level && z % 5 ? "aqua" : z % 4 ? "white" : "night");
      if (z % 9 === 0) {
        b.box(9 * s, 2, z, 1, 2, 1, "red");
        b.put(9 * s, 4, z, "hot");
      }
      for (let j = 0; j < 4; j++)
        if ((Math.abs(z) - j) % 13 === 6)
          b.put(j * s, 2, z, level ? "aqua" : "ice");
    }
  }
  for (let z = -9; z <= 9; z++) {
    for (let y = 2; y <= 20; y++) {
      const r = 10 - Math.max(0, y - 15);
      if (y <= 19)
        for (const s of [-1, 1]) {
          b.box(
            s === 1 ? r : -r - 5,
            y,
            z,
            6,
            1,
            1,
            Math.abs(z) === 9 ? "red" : y % 4 === 0 ? "ruby" : "white",
          );
          b.put(s * r, y, z, Math.abs(z) % 6 === 3 ? "hot" : "night");
        }
    }
    b.box(-10, 20, z, 21, 2, 1, Math.abs(z) === 9 ? "red" : "white");
    if (z % 4 === 0) b.box(-4, 19, z, 9, 1, 1, "aqua");
  }
  for (const s of [-1, 1]) {
    b.box(-4, 20, s * 10, 9, 3, 1, "steel");
    b.box(-3, 21, s * 10, 7, 1, 1, level ? "jet" : "hot");
    for (const x of [-13, 13]) {
      b.box(x - 1, 2, 10 * s, 3, 6, 2, "red");
      b.box(x - 1, 8, 10 * s, 3, 2, 2, "hot");
    }
  }
  for (const x of [-23, 23]) {
    tree(b, x, 1, 11, 6, true);
    tree(b, x, 1, -11, 5);
    for (const z of [-18, 18]) crystal(b, x, 1, z, 4, "aqua");
  }
  tower(b, 22, 0);
  house(b, -20, 1, 1);
  for (const z of [-17, 17]) for (const x of [-16, 16]) house(b, x, 1, z);
  if (level >= 1) for (const x of [-16, 16]) b.box(x, 10, 0, 1, 5, 1, "aqua");
  if (level >= 2)
    for (const x of [-31, -27]) {
      b.box(x - 1, 0, -2, 4, 13, 5, "slate");
      b.box(x - 1, 11, -2, 4, 2, 5, "orange");
      b.box(x - 1, 14, -2, 4, 1, 5, "hot");
    }
  if (level >= 3) {
    b.box(-1, 22, -1, 3, 9, 3, "steel");
    for (let x = -8; x <= 8; x++)
      b.box(x, 30 + Math.round((x * x) / 16), -1, 1, 2, 3, "ice");
    b.box(0, 30, 0, 1, 6, 1, "white");
    b.put(0, 36, 0, "hot");
  }
  if (level >= 4) {
    b.box(23, 0, -14, 22, 2, 29, "steel");
    for (const x of [26, 41]) b.box(x, 2, -12, 2, 12, 25, "ruby");
    b.box(26, 14, -12, 17, 2, 25, "white");
    for (let z = -12; z <= 12; z += 4) b.box(26, 15, z, 17, 1, 1, "red");
    for (const x of [29, 39]) b.box(x, 2, -13, 1, 1, 27, "aqua");
  }
  terraces(b);
  harbor(b);
  // A stepped customs tower overlooks the apron.
  b.box(24, 1, 9, 6, 16, 6, "white");
  for (let j = 0; j < 7; j++) {
    const r = j === 0 || j === 6 ? 5 : 4;
    b.box(
      27 - r,
      17 + j,
      12 - r,
      2 * r + 1,
      1,
      2 * r + 1,
      j === 1 || j === 5 ? "white" : j === 0 || j === 6 ? "red" : "ice",
    );
    if (j > 1 && j < 5)
      for (const x of [-4, 0, 4]) b.put(27 + x, 17 + j, 16, "steel");
  }
  b.box(25, 24, 10, 5, 2, 5, "red");
  b.box(27, 26, 12, 1, 5, 1, "steel");
  b.put(27, 31, 12, "hot");
  for (let j = 0; j < 3; j++)
    tree(b, -27 - j * 4, 2 + j * 3, 21 - j * 6, 7 + j, true);
  for (const sign of [-1, 1]) {
    for (let z = 24; z <= 42; z += 4)
      for (let k = 0; k < 4; k++)
        b.put(k * sign, 2, z + k, k === 3 ? "steel" : "aqua");
    for (let z = 15; z <= 39; z += 4) {
      b.box(sign * 8, 2, z, 1, 1, 2, "jet");
      b.put(sign * 8, 2, z + 2, "night");
    }
    for (let x = 18; x <= 31; x += 4)
      crystal(b, x * sign, 0, 22, 3 + (x % 4), "aqua");
  }
  // Raised launch canopy and inset runway lights.
  for (const sign of [-1, 1]) {
    for (let x = 0; x < 16; x++) {
      const y = 24 - Math.max(0, x - 5);
      b.box(sign * x, y - 3, 10, 1, 4, 2, "white");
      b.put(sign * x, y, 12, "red");
      if (x > 8) b.box(sign * x, y - 4, 12, 1, 4, 1, "red");
      if (x <= 3) b.box(sign * x, 21, 12, 1, 2, 1, "ice");
    }
    for (let z = 14; z <= 44; z++) {
      b.put(sign * 7, 2, z, z % 4 ? "aqua" : "night");
      if (z % 6 === 0) {
        b.box(sign * 9, 3, z, 1, 2, 1, "gold");
        b.put(sign * 9, 5, z, "hot");
      }
    }
    for (let x = 11; x < 27; x++)
      for (let z = 22; z <= 29; z++) {
        if (Math.hypot(x - 17, z - 22) > 7) continue;
        b.box(sign * x, -5, z, 1, 7, 1, "rock");
        b.put(sign * x, 2, z, x % 3 ? "grass" : "leaf");
        if ((x * 7 + z) % 13 === 1) b.box(sign * x, 3, z, 1, 2, 1, "mint");
      }
  }
  return b;
}
function vein(b: Body, id: number, x: number, y: number, z: number) {
  let j = 0;
  yields[id].forEach((qty, i) => {
    for (let n = 0; n < qty; n++) {
      const dx = (j % 4) - 2,
        dy = (Math.floor(j / 4) % 2) - 1,
        dz = Math.floor(j / 8);
      b.put(x + dx, y + dy, z + dz, colors[i]);
      b.cells.get(key(x + dx, y + dy, z + dz))!.oreId = id * 100 + i;
      j++;
    }
  });
}
function lode(id: number, cycle: number) {
  const b = new Body(
    new V(id === 0 ? -9 : 12, id === 0 ? 1 : -2, -300 - 12 * id - cycle * 34),
    0.78,
  );
  const rand = rng(30 + id);
  for (let x = -13; x <= 13; x++)
    for (let y = -8; y <= 7; y++)
      for (let z = -6; z <= 6; z++) {
        const h = Math.abs(x);
        if (
          ((h - 7) / 6.3) ** 2 + (y / 7) ** 2 + (z / 6) ** 2 >
            0.94 + rand() * 0.18 ||
          h < 2 + Math.abs(y) * 0.38
        )
          continue;
        b.put(
          x,
          y,
          z,
          y > 4
            ? "grass"
            : h < 6 && Math.abs(y) < 4
              ? colors[id]
              : rand() < 0.32
                ? "deep"
                : rand() < 0.22
                  ? "light"
                  : "rock",
        );
      }
  for (const s of [-1, 1]) {
    tree(b, 7 * s, 5, 0, 3, true);
    crystal(b, 9 * s, 4, 2, 2, "mint");
  }
  b.box(-5, -1, -2, 11, 3, 6, "deep");
  b.box(-4, -1, 3, 9, 2, 2, colors[id]);
  for (const side of [-1, 1])
    for (let j = 0; j < 23; j++) {
      const x = side * (2 + Math.floor(rand() * 4)),
        y = Math.round(rand() * 6) - 3;
      b.put(
        x,
        y,
        2 + Math.round(rand()),
        rand() < 0.56 ? colors[id] : "orange",
      );
    }
  vein(b, id, 0, 0, 3);
  b.box(-2, -1, 5, 4, 2, 1, "rock");
  return b;
}
function planet() {
  const b = new Body(new V(0, 0, honeyZ), radiusScale);
  const rand = rng(891);
  const density = terrain();
  for (let x = -30; x <= 30; x++)
    for (let z = -23; z <= 23; z++) {
      const u = Math.abs(x);
      let h = 30;
      while (h > -30 && density[indexAt(x, h, z)] < 0) h--;
      if (h <= -30) continue;
      for (let y = -30; y <= h; y++) {
        const d = density[indexAt(x, y, z)];
        if (d < 0) continue;
        const r = Math.hypot(x, y, z);
        // Open jaws above the resonator. A ragged spine at the rear carries
        // the two lobes until the last wave, including on a resumed save.
        const ridge = Math.abs(
          x + 0.22 * y + 1.5 * Math.sin(0.55 * y + z * 0.2),
        );
        if (
          z > 0 &&
          Math.abs(y) > 3 &&
          ridge < Math.abs(y) * 0.48 + z * 0.24 + Math.sin(z * 0.66) * 1.5
        )
          continue;
        if (
          z > 7 &&
          u < 4 + Math.max(0, z - 7) * 0.58 + Math.sin(0.68 * y + z) * 1.5 &&
          Math.abs(y) < 13
        )
          continue;
        if (z < 0 && y > 8 && ridge < (y - 8) * 0.46) continue;
        if (x === 0 && z > 6 && Math.abs(y) < 6) continue;
        if (z > 7 && u < 1.2 + Math.max(0, z - 9) * 0.21 && Math.abs(y) < 5)
          continue;
        if (
          Math.hypot(x + 1, y + 1) <
            4.3 + 0.9 * Math.sin(z * 0.8) + 0.55 * Math.cos(x + y) &&
          z > 7
        )
          continue;
        if (z > 11 && Math.hypot(x, y) < 4 + (z - 11) * 0.58) continue;
        if (Math.hypot(u - 11, y - 1) < 3.4 && z >= 9) continue;
        if (Math.hypot(y + 4, z + 4) < 3.3 && u > 5) continue;
        // A second lava tube threads a fossil bed across the rear face.
        if (z < -7 && Math.hypot(z + 12, y + 3 * Math.sin(x * 0.26)) < 3.8)
          continue;
        if (
          u > 8 &&
          z < -4 &&
          Math.abs(y - 5 * Math.sin(z * 0.45)) < 0.65 &&
          u % 3 === 0
        ) {
          b.put(x, y, z, "cream");
          continue;
        }
        const hot =
          r < 9 ||
          (z > 6 &&
            u < 5 &&
            Math.abs(y) < 11 &&
            Math.sin(y * 0.73 + z * 0.51 + x * 0.37) > -0.36) ||
          (u < 2 && y < h - 2 && z < 9) ||
          Math.abs(Math.sin(x * 0.36) + y * 0.48 + 0.6 * Math.sin(z * 0.67)) <
            0.6;
        b.put(
          x,
          y,
          z,
          y >= h - 1 && y > 5
            ? rand() < 0.55
              ? "grass"
              : "lime"
            : hot
              ? rand() < 0.55
                ? "amber"
                : "orange"
              : rand() < 0.32
                ? "deep"
                : rand() < 0.24
                  ? "light"
                  : "rock",
        );
      }
      if (u > 6 && h > 8 && b.cells.has(key(x, h, z))) {
        if (
          (u === 11 && z === 3) ||
          (u === 15 && z === -7) ||
          (u === 9 && z === 13)
        )
          tree(b, x, h, z, 4, true);
        else if (z % 4 === 0 && u % 4 === 0 && rand() < 0.82) {
          const top = h + 2 + Math.floor(rand() * 3);
          b.box(x, h, z, 1, top - h, 1, "wood");
          for (let layer = 0; layer < 4; layer++) {
            const radius = layer === 3 ? 0 : layer === 2 ? 1 : 2;
            for (let dx = -radius; dx <= radius; dx++)
              for (let dz = -radius; dz <= radius; dz++) {
                if (dx * dx + dz * dz <= radius * radius + 1)
                  b.put(
                    x + dx,
                    top + layer,
                    z + dz,
                    layer === 0 ? "leaf" : layer === 3 ? "lime" : "grass",
                  );
              }
          }
        } else if (rand() < 0.105)
          b.box(
            x,
            h,
            z,
            1,
            Math.ceil(rand() * 3) + 1,
            1,
            rand() < 0.5 ? "mint" : "ice",
          );
      }
    }
  // Each terrace grows from an actual exposed rock face.
  for (const sign of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const x = sign * [8, 14, 19, 22, 13, 17, 7][i],
        y = [11, 6, -5, 2, 13, -10, -8][i] + sign * 2;
      let z = 21;
      while (z > 1 && !b.cells.has(key(x, y, z))) z--;
      if (z < 2) continue;
      for (let a = -3; a <= 3; a++)
        for (let k = 0; k <= 4; k++) {
          const depth = Math.floor(5 - Math.hypot(a, k) + rand() * 1.4);
          if (depth < 1) continue;
          b.box(
            x + a,
            y - depth,
            z + k,
            1,
            depth,
            1,
            rand() < 0.35 ? "deep" : "rock",
          );
          b.put(x + a, y, z + k, rand() < 0.6 ? "grass" : "lime");
          if (rand() < 0.2) b.put(x + a, y + 1, z + k, "mint");
        }
      if (i % 2 === 0) tree(b, x, y, z + 1, 3 + (i % 3), true);
      else crystal(b, x, y, z + 1, 3, "ice");
    }
  // Eroded lips expose a stepped honeycomb, leaving the side seams intact.
  for (const [k, c] of b.cells) {
    const { x, y, z } = c;
    const edge =
      Math.abs(x + 0.17 * y + Math.sin(y * 0.72 + z * 0.47) * 1.6) -
      Math.abs(y) * 0.24;
    if (
      z > 7 &&
      edge < 2.4 + (z - 7) * 0.39 &&
      Math.abs(x) < 9 &&
      Math.abs(y) < 19
    ) {
      b.erase(k);
    } else if (z > 2 && edge < 5 && Math.abs(y) < 13 && Math.abs(x) < 9) {
      c.m = rand() < 0.36 ? "orange" : rand() < 0.52 ? "amber" : "gold";
    }
  }
  // Tapered basalt hanging from the lower lip.
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = side * (5 + i),
        z = 6 + Math.floor(rand() * 6),
        y = -7 - Math.floor(rand() * 3);
      b.box(x, y - 2, 2, 1, 3, z - 1, "deep");
      b.box(
        x,
        y + 1,
        z,
        1,
        1 + Math.floor(rand() * 3),
        1,
        i % 2 ? "amber" : "gold",
      );
    }
  b.box(-5, -2, -2, 11, 5, 6, "orange");
  b.box(-4, -1, 3, 9, 3, 2, "amber");
  // Erode the crown around the central seam. Keep a solid spine up to the
  // last fracture wave and the tunnels leading to both lateral deposits.
  for (const [k, c] of b.cells) {
    const { x, y, z } = c;
    if (Math.abs(x) > 7 || z < 0 || z > 10 || Math.abs(y) > 14) continue;
    const spine = Math.abs(x + 0.23 * y + 1.34 * Math.sin(0.65 * y));
    const cut =
      -1.5 +
      spine * 0.95 +
      2.2 * Math.cos(0.71 * y + x * 0.48) +
      Math.sin(x * 3 + y * 2);
    if (z > cut && (Math.abs(y) > 2 || Math.abs(x) > 2)) b.erase(k);
    else if (z > cut - 2)
      c.m = rand() < 0.19 ? "deep" : rand() < 0.42 ? "orange" : "amber";
  }
  for (const [id, x, z] of [
    [2, -11, 10],
    [3, 11, 10],
    [4, 0, 6],
  ]) {
    vein(b, id, x, 0, z);
    if (id !== 4) b.box(x - 2, -1, z + 2, 4, 2, 1, "deep");
    else
      for (let dx = -2; dx <= 1; dx++) {
        const y = dx % 2 ? -1 : 0;
        b.put(dx, y, z + 2, "rock");
        b.put(dx, y === 0 ? -1 : 0, z + 2, "amber");
        if (dx !== 0) b.put(dx, y, z + 3, "deep");
      }
  }
  // Retain a buried structural keel outside the excavated grotto.
  b.box(-7, -12, -5, 15, 3, 3, "deep");
  b.box(-4, -4, -10, 9, 8, 9, "amber");
  // Recesses give the three geodes a visible opening from the approach plane.
  for (const a of [...b.cells.values()])
    if (a.z > 12 && Math.hypot(Math.abs(a.x) - 11, a.y + 1) < 3.1)
      b.erase(key(a.x, a.y, a.z));
  return b;
}
function mite(i: number) {
  const b = new Body(new V(), 0.32);
  b.box(-2, -1, -2, 5, 3, 5, "gold");
  b.box(-1, 2, -1, 3, 1, 3, "orange");
  for (const x of [-1, 1]) {
    b.box(x, 0, 3, 1, 2, 1, "night");
    b.put(x, 1, 4, "jet");
    b.box(2 * x, 2, 1, 1, 2, 1, "red");
    b.put(2 * x, 4, 1, "hot");
    b.box(x < 0 ? -6 : 3, 1, -2, 4, 1, 4, i % 2 ? "aqua" : "ice");
    for (const z of [-1, 1]) b.box(2 * x, -3, z, 1, 2, 1, "ruby");
  }
  return b;
}
function orbit(p: V) {
  const b = new Body(p, 1.55);
  for (let x = -30; x <= 30; x++)
    for (let z = -30; z <= 30; z++) {
      const d = Math.hypot(x, z);
      if (d < 14)
        for (let y = -14; y <= 14; y++)
          if (Math.hypot(d, y) < 14)
            b.put(
              x,
              y,
              z,
              (["rose", "haze", "orange", "cream", "nova"] as M[])[
                Math.floor((y + 14) / 3) % 5
              ],
            );
      if (d > 19 && d < 29 && (d < 25 || d > 26))
        b.put(x, 0, z, d < 22 ? "cream" : d > 26 ? "pink" : "hot");
    }
  b.q.setFromAxisAngle(new V(1, 0, 1).normalize(), 0.49);
  return b;
}
export function generate(level: number, cycle: number) {
  const bodies = new Map<string, Body>();
  bodies.set("Haven", haven(level));
  bodies.set("Honeycore", planet());
  for (let i = 0; i < 2; i++) bodies.set("belt" + i, lode(i, cycle));
  for (let i = 0; i < 5; i++) bodies.set("mite" + i, mite(i));
  const sun = new Body(new V(41, 32, -211), 1.55);
  for (let x = -13; x <= 13; x++)
    for (let y = -13; y <= 13; y++)
      for (let z = -13; z <= 13; z++) {
        if (x * x + y * y + z * z < 169)
          sun.put(x, y, z, y % 4 ? "hot" : "amber");
      }
  bodies.set("Dawn", sun);
  bodies.set("Saturn", orbit(new V(-99, 19, -188)));
  for (let i = 0; i < 4; i++) {
    const giant = orbit(new V(i % 2 ? 114 : -108, 28, -725 - i * 612));
    giant.s = 1.95;
    bodies.set("giant" + i, giant);
  }
  const rand = rng(286);
  for (let i = 0; i < 19; i++) {
    const a = i * 2.39996,
      d = 107 + rand() * 79;
    const b = island(
      new V(Math.cos(a) * d, Math.sin(a) * d * 0.85, honeyZ + rand() * 86 - 45),
      0.95,
      5 + (i % 6),
    );
    if (i % 2) tree(b, 0, 1, 0, 4, true);
    crystal(b, 3, 0, 1, 4, "aqua");
    bodies.set("grove" + i, b);
  }
  // Distant bodies share the same collision grid when approached.
  for (let i = 0; i < 5; i++) {
    const satellite = orbit(
      new V((i % 2 ? 1 : -1) * (430 + i * 75), 110 - i * 38, -1150 - i * 720),
    );
    satellite.s = 4.6 + i * 0.85;
    bodies.set("horizon" + i, satellite);
  }
  populate(bodies);
  landmarks(bodies);
  habitats(bodies);
  return bodies;
}
export function drift(i: number) {
  const rand = rng(286 + Math.imul(i, 7907));
  const z = -i * 11.5 + 85,
    sign = i % 2 ? -1 : 1;
  const p = new V(sign * (24 + rand() * 92), -48 + 92 * rand(), z);
  if (z > -180 && p.x < 0 && p.y > 0) p.y = -p.y - 8;
  const r = 3 + Math.floor(rand() * 6);
  const reef = i % 4 === 0;
  const b =
    i % 5 === 0 ? island(p, 1, r, reef) : new Body(p, rand() * 0.7 + 0.37);
  if (i % 5 === 0) {
    if (reef) crystal(b, 0, 0, 0, 5, "pink");
    else tree(b, 0, 0, 0, 3);
  } else {
    for (let x = -r; x <= r; x++)
      for (let y = -r; y <= r; y++)
        for (let z = -r; z <= r; z++)
          if (Math.hypot(x, y, z) < r * (0.77 + rand() * 0.22))
            b.put(
              x,
              y,
              z,
              rand() < 0.27 ? "slate" : rand() < 0.19 ? "light" : "rock",
            );
  }
  if (i % 5 !== 0 && i % 3 === 0) {
    const ty = Math.floor(rand() * 4);
    for (let j = -1; j < 2; j++) {
      const z = Math.ceil(r * 0.55);
      b.put(j, 0, z, colors[ty]);
      b.cells.get(key(j, 0, z))!.oreId = 600 + ty;
    }
  }
  return b;
}

export function relay(i: number) {
  const b = new Body(
    new V(Math.sin(i * 4) * 4, Math.cos(i * 3) * 0.6, -460 - 155 * i),
    0.56,
  );
  for (let x = -17; x <= 17; x++)
    for (let y = -17; y <= 17; y++) {
      const d = Math.hypot(x, y);
      if (
        d >= 14 &&
        d < 17 &&
        (i % 4 === 0 ||
          (i % 4 === 1 ? Math.abs(x) > 11 : i % 4 === 2 ? y < -10 : false))
      )
        b.box(
          x,
          y,
          -1,
          1,
          1,
          3,
          d < 15 ? "aqua" : Math.abs(x * y) % 9 === 0 ? "gold" : "steel",
        );
    }
  b.box(-1, 6, -1, 3, 3, 3, "hot");
  b.cells.get(key(0, 7, 0))!.oreId = 900;
  return b;
}

// The last 30 metres are hand flown. Each record sits inside real, mineable cover.
export const signals = [
  {
    name: "Lost orchard",
    p: new V(-426, 64, -263),
    hint: "Search under the three trees.",
    log: "Haven sent the seedlings ahead of us.",
  },
  {
    name: "Silent ferry",
    p: new V(575, -72, -691),
    hint: "Cut into the gold cargo holds.",
    log: "Three children drew the same golden world.",
  },
  {
    name: "Ice choir",
    p: new V(-515, 175, -1212),
    hint: "Follow the veins under the ice.",
    log: "The crystal song is a navigation signal.",
  },
  {
    name: "Sunken relay",
    p: new V(855, 61, -1548),
    hint: "Open the red transmitter heads.",
    log: "The final transmission came from inside a planet.",
  },
  {
    name: "Royal hive",
    p: new V(-745, -96, -2340),
    hint: "Find the lights in the three combs.",
    log: "The mites were protecting a map.",
  },
  {
    name: "Keeper’s tomb",
    p: new V(670, 44, -3100),
    hint: "Crack the three violet seals.",
    log: "We were never alone in Cloudfall.",
  },
];
export function cacheSite(i: number) {
  const b = new Body(signals[i].p.clone(), 0.9);
  for (let n = 0; n < 3; n++) {
    const x = (n - 1) * 17,
      y = n === 1 ? 6 : -4,
      z = n === 1 ? -6 : 0;
    if (i === 0) {
      const ledge = island(new V(), 1, 7);
      for (const c of ledge.cells.values())
        b.put(c.x + x, c.y + y, c.z + z, c.m);
      tree(b, x, y + 1, z, 6, true);
      crystal(b, x + 4, y + 1, z, 3, "mint");
    } else if (i === 1) {
      b.box(x - 8, y - 4, z - 6, 17, 9, 12, "steel");
      b.box(x - 6, y - 3, z + 5, 13, 7, 1, "gold");
      for (const dx of [-7, 6]) b.box(x + dx, y - 4, z - 6, 2, 9, 13, "white");
    } else if (i === 2) {
      for (let j = -5; j <= 5; j++)
        b.box(
          x + j,
          y - 5,
          z - 4,
          1,
          17 - 2 * Math.abs(j),
          9,
          Math.abs(j) % 2 ? "blue" : "ice",
        );
    } else if (i === 3) {
      b.box(x - 2, y - 17, z - 1, 5, 16, 4, "steel");
      b.box(x - 5, y - 2, z - 4, 11, 7, 9, "red");
      b.box(x - 4, y + 5, z, 9, 1, 1, "ice");
    } else {
      for (let a = -7; a <= 7; a++)
        for (let c = -7; c <= 7; c++)
          for (let d = -6; d <= 6; d++) {
            if (Math.hypot(a, c, d) < 6.7)
              b.put(
                x + a,
                y + c,
                z + d,
                i === 4
                  ? c % 3
                    ? "gold"
                    : "orange"
                  : c % 3
                    ? "deep"
                    : "light",
              );
          }
    }
    b.box(x - 1, y - 2, z, 3, 3, 7, "night");
    b.box(x - 1, y - 2, z + 6, 3, 3, 1, i === 5 ? "pink" : "hot");
    b.put(x, y - 1, z + 5, "aqua");
    b.cells.get(key(x, y - 1, z + 5))!.oreId = 1000 + i * 3 + n;
  }
  return b;
}
