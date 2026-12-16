import { Body, rng } from "../vox";
import { Vector3 as V } from "three";
import type { View } from "../render";
type Site = { p: V; q: Body["q"] };
export function grove(s: Site, scars: number[] = []) {
  const b = new Body(s.p.clone(), 1),
    random = rng(8531);
  b.q.copy(s.q);
  function crown(x: number, y: number, z: number, r: number) {
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        const d =
          Math.hypot(i, j) +
          0.8 * Math.sin(i * 1.7 + j * 0.51) +
          random() * 0.88;
        if (d > r) continue;
        const h =
          y +
          Math.floor(
            Math.sqrt(r * r - d * d) * 0.45 +
              0.69 * Math.cos(j * 1.41) +
              random() * 0.64,
          );
        b.put(x + i, h - 1, z + j, "leaf");
        b.put(
          x + i,
          h,
          z + j,
          d < r * 0.55 ? "lime" : random() < 0.73 ? "grass" : "leaf",
        );
        if (random() < 0.034)
          b.put(x + i, h + 1, z + j, random() < 0.5 ? "nova" : "hot");
      }
  }
  for (let z = -102; z < 65; z++)
    for (let x = -61; x <= 61; x++) {
      const bank = Math.abs(
        x - 7 * Math.sin(z * 0.073) - 3 * Math.sin(z * 0.15),
      );
      const wet = bank < 8 + 2 * Math.cos(z * 0.11);
      const h = wet
        ? -16
        : Math.floor(
            -15 +
              Math.min(1, (bank - 5) / 12) *
                (7 +
                  Math.sin(x * 0.17 + z * 0.07) * 3 +
                  Math.cos(z * 0.17) * 2 +
                  Math.max(0, Math.abs(x) - 30) * 0.42) +
              Math.max(0, -z - 65) * (0.4 + 0.28 * Math.cos(0.18 * x)),
          );
      b.box(x, h - 2, z, 1, 2, 1, "deep");
      b.put(x, h, z, wet ? "mint" : bank < 8 ? "cream" : "leaf");
      if (wet) continue;
      if (Math.abs(x) > (z > 0 ? 21 : 11) && random() < 0.009) {
        const high = 3 + Math.floor(random() * 6);
        b.box(x, h + 1, z, 1, high, 1, "wood");
        crown(x, h + high, z, 3 + Math.floor(random() * 4));
      } else if (random() < 0.05) {
        b.put(x, h + 1, z, "grass");
        b.put(x, h + 2, z, random() < 0.5 ? "rose" : "haze");
      }
    }
  // Braided arch, overhanging boughs and flowering vines
  for (const side of [-1, 1]) {
    for (let n = 0; n < 49; n++) {
      const x =
          side *
          Math.round(31 + Math.sin(n * 0.105) * 5 - Math.max(0, n - 20) * 0.32),
        z = -12 + Math.round(3 * Math.sin(n * 0.13));
      const radius = 5 + Math.max(0, 9 - n) * 0.66 + 1.4 * Math.cos(n * 0.18);
      for (let a = -9; a <= 9; a++)
        for (let c = -9; c <= 9; c++)
          if (
            Math.hypot(a, c) <
            radius + 0.72 * Math.sin(Math.atan2(a, c) * 8 + n * 0.18)
          )
            b.put(x + a, n - 17, z + c, "wood");
    }
    for (let j = 0; j < 13; j++)
      crown(
        side * (18 + Math.round(random() * 26)),
        23 + Math.floor(random() * 14),
        -10 + Math.floor(random() * 17),
        7 + Math.floor(random() * 6),
      );
    for (let j = 0; j < 6; j++) {
      const x = side * (30 + j * 5),
        z = 6 + j * 7;
      b.box(x, -11, z, 2, 10, 2, "wood");
      crown(x, -2 + (j % 3), z, 8);
    }
    for (let j = 0; j < 12; j++)
      crown(
        side * (26 + Math.floor(random() * 14)),
        -5 + Math.floor(random() * 6),
        34 + Math.floor(random() * 16),
        4,
      );
  }
  for (let x = -32; x <= 32; x++) {
    const y = Math.floor(19 - 0.012 * x * x + 1.3 * Math.cos(x * 0.23));
    for (let j = -4; j <= 4; j++)
      b.box(x, y + Math.abs(j >> 1), -11 + j, 1, 6, 1, "wood");
    if (x % 4 === 0) crown(x, y + 5, -9, 5);
    if (random() < 0.65) {
      const d = 3 + Math.floor(random() * 8);
      for (let n = 0; n < d; n++)
        b.put(
          x + Math.round(Math.sin(n * 0.6)),
          y + 2 - n,
          -6,
          n > d - 4 ? "rose" : "leaf",
        );
    }
  }
  for (const side of [-1, 1])
    for (let n = 0; n < 24; n++) {
      const x = side * (47 + Math.floor(2 * Math.sin(n * 0.2)));
      b.box(x - 5, n - 9, -31, 11, 1, 8, "rock");
      b.box(x - 4, n - 9, -23, 7, 1, 1, "ice");
    }
  for (const k of scars) b.erase(k);
  b.excavation = scars;
  return b;
}
export function cascade(v: View, s: Site, t: number) {
  const p = new V();
  for (let j = 0; j < 80; j++) {
    const z = 55 - ((j * 1.618 + t * 2) % 98);
    p.set(
      7 * Math.sin(z * 0.073) + 3 * Math.sin(z * 0.15) + Math.sin(j * 23) * 6,
      -15.39 + 0.06 * Math.sin(j + t * 2),
      z,
    )
      .applyQuaternion(s.q)
      .add(s.p);
    v.cubes.addOne(p, "ice", 0.36, t * 0.18, 0.65, 0.09);
  }
  for (const side of [-1, 1])
    for (let j = 0; j < 134; j++) {
      const u = (t * 0.55 + j * 0.618) % 1;
      p.set(side * 47 + (j % 7) - 4, 15 - u * u * 26, -22 + u * 4)
        .applyQuaternion(s.q)
        .add(s.p);
      v.cubes.addOne(p, j % 3 ? "ice" : "jet", 0.66, 0, 1, 1.6);
    }
}
