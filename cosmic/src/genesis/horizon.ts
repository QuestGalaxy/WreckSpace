import { Vector3 as V } from "three";
import { Body, rng, tree } from "../vox";
import type { Flight } from "./sim";
import type { View } from "../render";
export const summit = new V(1450, 0, -3060);

export const globeCenter = summit.clone().add(new V(0, -3520, 0));
const radius = 3200,
  span = 288;
// Deeper continuous shell under a streamed crust. Leave a shaft through both layers.
export function globe() {
  const b = new Body(globeCenter.clone(), 100);
  for (let x = -32; x <= 32; x++)
    for (let z = -32; z <= 32; z++)
      for (let y = -32; y <= 32; y++) {
        const r = x * x + y * y + z * z;
        if (r < 29.9 ** 2 || r > 31.6 ** 2) continue;
        if (
          y > 0 &&
          (Math.hypot(x + 1, z - 3) < 2.3 || Math.hypot(x + 10, z + 9) < 2.4)
        )
          continue;
        const n =
          Math.sin(x * 0.34 + z * 0.22) +
          Math.sin(z * 0.56 + y * 0.8) +
          Math.cos(y * 0.6 + x * 0.74);
        b.put(
          x,
          y,
          z,
          n < -0.65 ? "blue" : n < 0.24 ? "mint" : n > 1.6 ? "grass" : "leaf",
        );
      }
  return b;
}
function terrain(X: number, Z: number) {
  const rand = rng(75387 + 157 * X + 8191 * Z);
  const h = Math.sqrt(
    Math.max(0, radius ** 2 - (X * span) ** 2 - (Z * span) ** 2),
  );
  const b = new Body(globeCenter.clone().add(new V(X * span, h, Z * span)), 18);
  for (let x = -8; x < 8; x++)
    for (let z = -8; z < 8; z++) {
      const a = X * 16 + x,
        d = Z * 16 + z;
      const r = radius ** 2 - (a * a + d * d) * 324;
      if (
        Math.hypot(a + 56, d + 50) < 7 ||
        r < 1500 ** 2 ||
        Math.hypot(a + 5, d - 14) < 5
      )
        continue;
      const channel = Math.abs(
        a - 8 * Math.sin(0.13 * d) - 4 * Math.cos(d * 0.27),
      );
      const lava = Math.abs(a - 36 - 5 * Math.sin(d * 0.14));
      const height =
        Math.sin(0.18 * a + 0.042 * d) +
        Math.cos(0.21 * d - 0.15 * a) +
        0.38 * Math.sin(d * 0.81 + a * 0.74);
      const river = channel < 2.8;
      const y = Math.floor(
        (Math.sqrt(r) - h) / 18 +
          (river ? 0 : 1.6 + height + Math.min(2, channel * 0.14)),
      );
      b.box(x, y - 3, z, 1, 3, 1, "deep");
      b.put(
        x,
        y,
        z,
        lava < 1.4
          ? "orange"
          : river
            ? "aqua"
            : height > 1.7
              ? "lime"
              : height > 0.4
                ? "grass"
                : "leaf",
      );
      if (!river && lava > 2 && rand() < 0.064) b.put(x, y + 1, z, "lime");
    }
  return b;
}
export class Crust {
  last = "";
  queue: string[] = [];
  tick(f: Flight) {
    const p = f.p.clone().sub(globeCenter);
    const X = Math.round(p.x / span),
      Z = Math.round(p.z / span);
    const id =
      p.y > 980 && p.y < 5050 && X * X + Z * Z < 144 ? X + ":" + Z : "off";
    if (this.last !== id) {
      this.last = id;
      const wanted = new Set<string>();
      if (id !== "off")
        for (let n = 0; n <= 4; n++)
          for (let x = -n; x <= n; x++)
            for (let z = -n; z <= n; z++) {
              if (
                Math.max(Math.abs(x), Math.abs(z)) !== n ||
                x * x + z * z > 17
              )
                continue;
              wanted.add("land/" + (X + x) + "/" + (Z + z));
            }
      for (const k of f.bodies.keys())
        if (k.startsWith("land/") && !wanted.has(k) && !f.changes.has(k))
          f.bodies.delete(k);
      this.queue = [...wanted].filter((k) => !f.bodies.has(k));
    }
    for (let n = 0; n < 2 && this.queue.length; n++) {
      const k = this.queue.shift()!,
        [, x, z] = k.split("/");
      const b = terrain(+x, +z);
      if (b.cells.size) f.bodies.set(k, b);
    }
  }
}

type Site = { p: V; q: Body["q"] };
function canopy(b: Body, x: number, y: number, z: number, r: number) {
  for (let i = -r; i <= r; i++)
    for (let j = -r; j <= r; j++) {
      const d = Math.hypot(i, j) + 0.74 * Math.sin(i * 0.92 + j * 0.74);
      if (d > r) continue;
      const h = Math.floor(y + (r - d) * 0.58 + Math.sin(i * 0.61) * 0.68);
      b.box(x + i, h - 2, z + j, 1, 2, 1, "leaf");
      b.put(x + i, h, z + j, d < r * 0.45 ? "lime" : "grass");
      if ((i * 131 + j * 137) % 31 === 0) b.put(x + i, h + 1, z + j, "hot");
    }
}
function vine(b: Body, x: number, y: number, z: number, h: number) {
  for (let a = 0; a < h; a++) {
    const dx = Math.round(Math.sin(a * 0.45));
    b.put(x + dx, y - a, z, a >= h - 3 ? "nova" : "leaf");
    if (a % 3 === 0) b.put(x + dx + 1, y - a, z, a >= h - 4 ? "pink" : "lime");
  }
}
export function vista(s: Site, i: number) {
  const b = new Body(s.p.clone(), 1.36),
    rand = rng(i + 756);
  b.q.copy(s.q);
  const forest = i === 1;
  for (let x = -32; x <= 32; x++)
    for (let z = -28; z < 30; z++) {
      const stream = Math.abs(x - Math.sin(z * 0.18) * 3);
      const d = Math.abs(x) + 2 * Math.sin(z * 0.25 + x * 0.16);
      let y = Math.floor(
        -10 +
          Math.max(0, d - 9) * 0.82 +
          Math.sin(x * 0.34 + z * 0.11) * 2 +
          Math.cos(z * 0.24) * 2,
      );
      if (stream < (forest ? 4 : 11)) y = -9;
      if (d < 11) y = Math.min(-6, y);
      const wet = y === -9 && stream < (forest ? 4 : 11);
      b.box(x, y - 4, z, 1, 4, 1, "deep");
      b.put(
        x,
        y,
        z,
        wet ? "mint" : forest ? (d > 15 ? "grass" : "lime") : "rock",
      );
      if (d > 12 && rand() < (forest ? 0.009 : 0.028)) {
        if (forest) {
          b.box(x, y, z, 2, 5, 2, "wood");
          canopy(b, x, y + 5, z, 4);
        } else {
          const h = 1 + Math.floor(rand() * 4);
          b.box(x, y + 1, z, 1, h, 1, "cream");
          b.box(
            x - 1,
            y + h + 1,
            z - 1,
            3,
            1,
            3,
            rand() < 0.54 ? "haze" : "hot",
          );
          b.put(x, y + h + 2, z, "nova");
        }
      }
    }
  for (const side of [-1, 1]) {
    const x = side * 16;
    for (let n = 0; n < 25; n++) {
      const a = x + Math.round(2 * Math.cos(n * 0.31 + side));
      const r = n < 6 ? 5 : n < 19 ? 3 : 4;
      b.box(
        a - r,
        n - 8,
        -8 - r,
        2 * r + 1,
        1,
        2 * r + 1,
        forest ? "wood" : "rock",
      );
      if (forest) b.box(a - 1, n - 8, -4, 2, 1, 1, n % 5 ? "wood" : "amber");
    }
    if (forest) {
      canopy(b, x, 17, -8, 10);
      canopy(b, x + side * 8, 12, -5, 7);
      canopy(b, x - side * 6, 20, -9, 6);
      for (let k = 0; k < 9; k++) vine(b, x + k - 4, 16, -1, 3 + (k % 5));
    } else {
      for (let j = 0; j < 6; j++) {
        const z = -14 + j * 6;
        const h = 9 + Math.floor(rand() * 12);
        const m = side < 0 ? "aqua" : "pink";
        for (let n = 0; n < h; n++) {
          const r = n > h - 3 ? 0 : 1;
          const a =
            side *
            (18 + Math.round(3 * Math.sin(j * 2)) - Math.floor(n * 0.36));
          b.box(
            a - r,
            n - 6,
            z - r,
            r * 2 + 1,
            1,
            r * 2 + 1,
            n === h - 1 ? "jet" : m,
          );
        }
      }
    }
  }
  for (let x = -19; x <= 19; x++) {
    const h = Math.floor(8 - x * x * 0.014 + 1.6 * Math.sin(x * 0.29));
    b.box(x, h, -10, 1, 4, 6, forest ? "wood" : "deep");
    b.box(x, h + 4, -10, 1, 1, 6, forest ? "grass" : "rock");
    if (forest && x % 3 === 0)
      vine(b, x, h + 4, -4, 3 + Math.floor(rand() * 5));
    if (!forest && x % 3 === 0)
      b.box(x, h - 2, -6, 1, 3, 1, x < 0 ? "ice" : "pink");
  }
  return b;
}
export function isle(n: number) {
  const a = n * 2.4,
    d = 130 + ((n * 83) % 460);
  const b = new Body(
    summit
      .clone()
      .add(
        new V(Math.cos(a) * d, 40 + 58 * Math.sin(n * 0.77), Math.sin(a) * d),
      ),
    2.3,
  );
  const rand = rng(903 + n);
  for (let x = -9; x <= 9; x++)
    for (let z = -9; z <= 9; z++) {
      const r = Math.hypot(x, z) + rand() * 1.5;
      if (r > 9) continue;
      const y = Math.round(1.8 * Math.sin(0.34 * x + z * 0.12));
      const h = Math.ceil((10 - r) * 1.1);
      b.box(x, y - h, z, 1, h, 1, "rock");
      b.put(x, y, z, "grass");
      if (rand() < 0.017) tree(b, x, y, z, 5, false);
    }
  return b;
}
export function spray(v: View, s: Site, i: number, t: number) {
  const p = new V();
  for (const side of [-1, 1])
    for (let k = 0; k < 106; k++) {
      const u = (t * 0.69 + k * 0.618) % 1;
      const x =
        side * (side < 0 ? 16 + u * 1.8 : 21 + u * 1.6) + (k % 5) * 0.47;
      p.set(x, 7 - 19 * u * u, -2 + side * 2 + u * 2)
        .applyQuaternion(s.q)
        .add(s.p);
      v.cubes.addOne(p, k % 6 ? "ice" : "jet", 0.52, 0, 0.95, 0.99);
      if (k % 3 === 0) {
        p.set(
          x + Math.cos(k + t) * u * 3,
          -11.8 + Math.sin(t * 4 + k) * 0.37,
          side * 2 + Math.sin(k) * 2,
        )
          .applyQuaternion(s.q)
          .add(s.p);
        v.cubes.addOne(p, "jet", 0.34, k);
      }
    }
  for (let n = 0; n < 52; n++) {
    p.set(
      Math.sin(n * 1.8) * (i === 1 ? 3 : 10),
      -11.45 + 0.2 * Math.sin(t * 2 + n),
      n - 20,
    )
      .applyQuaternion(s.q)
      .add(s.p);
    v.cubes.addOne(p, "ice", 0.67, 0, 0.72, 0.12);
  }
}
