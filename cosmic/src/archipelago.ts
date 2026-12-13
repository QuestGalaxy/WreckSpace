import { Vector3 as V } from "three";
import { Body, tree, rng, M } from "./vox";
import { island, house, tower, crystal } from "./world";
export function haven(level: number) {
  const b = island(new V(0, -3, 30), 0.51, level >= 10 ? 34 : 24);
  b.fixed = true;
  for (let z = -19; z < 10; z++) {
    b.box(-5, 1, z, 11, 1, 1, "slate");
    for (const s of [-1, 1]) {
      b.put(s * 5, 1, z, z % 3 ? "white" : "aqua");
      if (z < -3) b.put(s * Math.abs(z % 4), 1, z, "aqua");
    }
  }
  for (let y = 2; y <= 10; y++) {
    const w = 9 - Math.max(0, y - 6);
    b.box(-w, y, 5, w * 2 + 1, 1, 8, y === 8 ? "ice" : y > 8 ? "red" : "white");
    if (y < 8) b.box(-5, y, 4, 11, 1, 2, y === 7 ? "hot" : "night");
  }
  for (const s of [-1, 1]) {
    tree(b, s * 15, 1, -9, 5, true);
    crystal(b, s * 8, 1, -13, 4, "aqua");
  }
  if (level)
    for (const x of [-16, -12]) {
      b.box(x, 1, -3, 3, 7, 3, "steel");
      b.box(x, 8, -3, 3, 2, 3, "orange");
      b.box(x, 10, -3, 3, 1, 3, "hot");
    }
  if (level >= 2) b.box(-4, 10, 6, 9, 2, 4, "aqua");
  if (level >= 3) tower(b, 14, 0);
  if (level >= 4) house(b, -14, 1, 6);
  if (level >= 5)
    for (let i = 0; i < 3; i++)
      b.box(7, 2 + i * 2, -7, 4, 2, 4, i === 1 ? "gold" : "steel");
  if (level >= 6) house(b, 13, 1, 9);
  if (level >= 7) tower(b, 0, 15);
  if (level >= 8)
    for (let i = 0; i < 100; i++)
      b.box(
        Math.round(Math.cos(i * 0.063) * 13),
        15 + Math.round(Math.sin(i * 0.063) * 13),
        18,
        2,
        2,
        2,
        i % 4 ? "aqua" : "white",
      );
  if (level >= 9) b.box(-22, 2, -7, 3, 2, 15, "gold");
  if (level >= 10)
    for (let j = 0; j < 12; j++)
      tree(
        b,
        Math.round(27 * Math.cos(j * 0.524)),
        1,
        Math.round(24 * Math.sin(j * 0.524)),
        4 + (j % 4),
        true,
      );
  return b;
}
export const types = [
  "Gold seam",
  "Crystal cave",
  "Magma heart",
  "Volatile vein",
  "Wreck",
  "Giant geode",
  "Living reef",
  "Ancient vault",
  "Ice moon",
];
export function rock(p: V, k: number, seed: number) {
  const rand = rng(seed + 105),
    r = [6, 10, 8, 6, 7, 13, 8, 10, 9][k],
    b = new Body(p, k === 5 ? 0.83 : 0.62);
  const ore: M = (
    [
      "amber",
      "aqua",
      "amber",
      "pink",
      "aqua",
      "pink",
      "pink",
      "nova",
      "aqua",
    ] as M[]
  )[k];
  for (let x = -r; x <= r; x++)
    for (let y = -r; y <= r; y++)
      for (let z = -r; z <= r; z++) {
        const d = Math.hypot(x, y * 1.12, z);
        if (d > r - 0.85 + rand() * 1.4) continue;
        if ((k === 1 || k === 5) && Math.hypot(x, y) < r * 0.3 && z > 0)
          continue;
        if (k === 4 && Math.abs(y) > 2 && Math.abs(x) > 2) continue;
        const vein = Math.abs(y + Math.sin(x * 0.56 + z * 0.35) * 1.8) < 1.1;
        const stone: M =
          k === 8
            ? "ice"
            : k === 4
              ? "steel"
              : k === 2
                ? "ruby"
                : k === 6
                  ? "mint"
                  : rand() < 0.35
                    ? "light"
                    : "rock";
        b.put(
          x,
          y,
          z,
          d < 0.9
            ? "nova"
            : d < r * 0.46
              ? rand() < 0.12
                ? ore
                : "deep"
              : vein && rand() < 0.24
                ? ore
                : rand() < 0.21
                  ? "slate"
                  : stone,
        );
      }
  if (k === 6 || k === 7) {
    b.box(-4, 6, -4, 9, 1, 9, "grass");
    if (k === 6) tree(b, 0, 7, 0, 5, true);
    else house(b, 0, 7, 0);
  }
  if (k === 1 || k === 8)
    for (const s of [-1, 1]) crystal(b, s * 4, 6, -1, 6, "aqua");
  if (k === 4) b.box(-9, 0, -1, 19, 1, 3, "white");
  return b;
}
export function leviathan(id: number) {
  const b = new Body(new V(0, 0, -32), 0.63);
  const skin: M = (["gold", "red", "aqua", "rose", "mint"] as M[])[id];
  for (let x = -17; x <= 17; x++)
    for (let y = -11; y <= 11; y++) {
      const r = Math.hypot(x, y),
        wing =
          Math.abs(x) > 5 && Math.abs(y - Math.sin(x * 0.45 + id) * 4) < id + 2;
      if (r < 8 || wing || Math.abs(r - 11) < 0.7) {
        const h = r < 8 ? Math.ceil(Math.sqrt(64 - r * r)) : 2;
        b.box(x, y, -h, 1, 1, 2 * h, wing ? "slate" : "night");
        b.put(
          x,
          y,
          h,
          r < 2
            ? "hot"
            : r < 3
              ? "nova"
              : (Math.abs(x) + Math.abs(y)) % 4
                ? skin
                : "white",
        );
      }
    }
  return b;
}

// A system's skyline is stable across visits. Only the smaller seams move.
export function landmark(id: number) {
  const a = Math.floor(id / 9),
    s = id % 9,
    rand = rng(id * 921 + 65);
  const hue: M = (["aqua", "orange", "pink", "ice", "gold"] as M[])[a];
  const stone: M = (["rock", "ruby", "steel", "deep", "blue"] as M[])[a];
  const p = new V((id % 2 ? -1 : 1) * 33, 3, -44);
  const b = new Body(p, 0.86);
  b.fixed = true;
  if (s === 3 || s === 7) {
    for (let i = -15; i <= 15; i++)
      for (let j = -12; j <= 12; j++) {
        const d = Math.hypot(i, j);
        if (d > 13 + rand()) continue;
        const h = Math.floor((14 - d) * 0.65 + rand() * 3);
        b.box(i, -h, j, 1, h + 1, 1, d < 4 ? "orange" : stone);
        b.put(
          i,
          1,
          j,
          d < 3 || Math.abs(i - Math.sin(j) * 2) < 1 ? "hot" : hue,
        );
      }
    if (s === 7) {
      for (let i = 0; i < 8; i++)
        b.box(
          i - 8,
          i + 2,
          i - 8,
          17 - 2 * i,
          1,
          17 - 2 * i,
          i % 2 ? stone : "gold",
        );
      b.box(-1, 10, -1, 3, 4, 3, "nova");
    } else
      for (let j = 0; j < 14; j++)
        b.put(
          Math.floor(rand() * 4 - 2),
          j + 2,
          Math.floor(rand() * 4 - 2),
          "amber",
        );
  } else if (s === 5 || s === 6) {
    for (let j = 0; j < 124; j++) {
      const u = (j * Math.PI) / 62;
      const x = Math.round(Math.cos(u) * 14),
        y = Math.round(Math.sin(u) * 14);
      b.box(x, y, -1, 2, 2, 3, j % 8 < 2 ? hue : stone);
      if (j % 8 === 0) b.box(x - 1, y - 1, 2, 4, 4, 1, "white");
    }
    if (s === 6) b.box(-19, -2, 0, 39, 4, 6, "steel");
  } else {
    for (let x = -13; x <= 13; x++)
      for (let y = -13; y <= 13; y++)
        for (let z = -13; z <= 13; z++) {
          const r = Math.hypot(x, y, z);
          if (r < 11.6 || r > 13) continue;
          const stripe = Math.floor(y + 0.22 * x + 2 * Math.sin(z * 0.3));
          b.put(
            x,
            y,
            z,
            Math.abs(y) > 10
              ? "white"
              : stripe % 6 === 0
                ? hue
                : stripe % 4 === 0
                  ? "light"
                  : s === 4
                    ? "ice"
                    : stone,
          );
        }
    for (let i = 0; i < 200; i++) {
      const u = i * 0.031416;
      b.put(
        Math.round(19 * Math.cos(u)),
        Math.round(5 * Math.cos(u) + 3 * Math.sin(u)),
        Math.round(17 * Math.sin(u)),
        i % 8 === 0 ? "hot" : hue,
      );
    }
  }
  return b;
}
