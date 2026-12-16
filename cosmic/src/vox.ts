import { Vector3 as V, Quaternion } from "three";
import type { Ore } from "./economy";
export const palette = {
  nova: 0xff4085,
  haze: 0xff99bf,
  cloud: 0xd37bec,
  dusk: 0x9857df,
  rock: 0x995ee4,
  deep: 0x6132a2,
  slate: 0x54488b,
  light: 0xc790ff,
  grass: 0x96ee16,
  lime: 0xc4f431,
  leaf: 0x49ba21,
  wood: 0x9a4633,
  amber: 0xffab12,
  aqua: 0x24ffe6,
  pink: 0xff7aff,
  ice: 0x63dbff,
  hot: 0xffef72,
  mint: 0x12d6b8,
  red: 0xfa0b25,
  ruby: 0xb70924,
  white: 0xfff1de,
  gold: 0xffbb07,
  steel: 0x13678d,
  blue: 0x047cfa,
  night: 0x17215b,
  jet: 0xc0ffff,
  rose: 0xf44696,
  orange: 0xff6720,
  cream: 0xffce90,
  grey: 0x9596bf,
};
export type M = keyof typeof palette;
export const ore = (m: M) =>
  ["amber", "aqua", "pink", "nova"].includes(m) ? (m as Ore) : null;
export const strength = (m: M) => (ore(m) ? 0.09 : m === "deep" ? 0.22 : 0.15);
export const key = (x: number, y: number, z: number) =>
  x + 512 * y + 262144 * z;
export const dirs = [1, -1, 512, -512, 262144, -262144];
export interface Cell {
  oreId?: number;
  x: number;
  y: number;
  z: number;
  m: M;
}
export class Body {
  preparing = false;
  cells = new Map<number, Cell>();
  chunks = new Map<number, Set<number>>();
  dirty = new Set<number>();
  q = new Quaternion();
  v = new V();
  spin = 0;
  pivot = new V();
  cache = false;
  fixed = false;
  zone = 1;
  constructor(
    public p = new V(),
    public s = 1,
  ) {}
  chunk(x: number, y: number, z: number) {
    return key(x >> 4, y >> 4, z >> 4);
  }
  put(x: number, y: number, z: number, m: M) {
    const k = key(x, y, z),
      c = this.chunk(x, y, z);
    if (!this.chunks.has(c)) this.chunks.set(c, new Set());
    this.chunks.get(c)!.add(k);
    this.dirty.add(c);
    this.cells.set(k, { x, y, z, m });
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, m: M) {
    for (let i = x; i < x + w; i++)
      for (let j = y; j < y + h; j++)
        for (let l = z; l < z + d; l++) this.put(i, j, l, m);
  }
  excavation?: number[];
  erase(k: number) {
    const a = this.cells.get(k);
    if (!a) return;
    this.excavation?.push(k);
    this.cells.delete(k);
    this.chunks.get(this.chunk(a.x, a.y, a.z))!.delete(k);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        for (const l of [-1, 1])
          this.dirty.add(this.chunk(a.x + i, a.y + j, a.z + l));
    return a;
  }
  world({ x, y, z }: V | Cell) {
    return new V(x, y, z)
      .multiplyScalar(this.s)
      .applyQuaternion(this.q)
      .add(this.p);
  }
  local(p: V) {
    return p
      .clone()
      .sub(this.p)
      .applyQuaternion(this.q.clone().invert())
      .divideScalar(this.s);
  }
  // Traverse voxel boundaries in local space. Parameter t stays in world units.
  ray(origin: V, dir: V, max: number) {
    const o = this.local(origin).addScalar(0.5),
      d = dir
        .clone()
        .applyQuaternion(this.q.clone().invert())
        .divideScalar(this.s);
    let { x, y, z } = o.clone().floor(),
      t = 0;
    const X = Math.sign(d.x),
      Y = Math.sign(d.y),
      Z = Math.sign(d.z);
    let a = X ? (x + (X > 0 ? 1 : 0) - o.x) / d.x : Infinity,
      b = Y ? (y + (Y > 0 ? 1 : 0) - o.y) / d.y : Infinity,
      c = Z ? (z + (Z > 0 ? 1 : 0) - o.z) / d.z : Infinity;
    while (t <= max) {
      const cell = this.cells.get(key(x, y, z));
      if (cell && cell.x === x && cell.y === y && cell.z === z)
        return {
          cell,
          t,
          body: this,
          point: origin.clone().addScaledVector(dir, t),
        };
      if (a <= b && a <= c) {
        x += X;
        t = a;
        a += Math.abs(1 / d.x);
      } else if (b <= c) {
        y += Y;
        t = b;
        b += Math.abs(1 / d.y);
      } else {
        z += Z;
        t = c;
        c += Math.abs(1 / d.z);
      }
    }
  }
  dig(at: Cell, r: number) {
    const out: Cell[] = [];
    for (let x = -Math.floor(r); x <= r; x++)
      for (let y = -Math.floor(r); y <= r; y++)
        for (let z = -Math.floor(r); z <= r; z++)
          if (x * x + y * y + z * z <= r * r) {
            const a = this.erase(key(at.x + x, at.y + y, at.z + z));
            if (a) out.push(a);
          }
    return out;
  }
  split(limit = 24, impact?: Cell[]) {
    const seen = new Set<number>(),
      groups: number[][] = [];
    // Large rooted terrain only needs connectivity checks at the cut.
    // Treat sections beyond the local fracture budget as anchored.
    const starts = impact
      ? impact.flatMap((c) => dirs.map((d) => key(c.x, c.y, c.z) + d))
      : this.cells.keys();
    const anchored = new Set<number>();
    for (const k of starts) {
      if (!this.cells.has(k) || seen.has(k)) continue;
      let rooted = false;
      const queue = [k];
      seen.add(k);
      for (let i = 0; i < queue.length && !rooted; i++)
        for (const d of dirs) {
          const n = queue[i] + d;
          if (impact && (queue.length > 2048 || anchored.has(n))) {
            rooted = true;
            break;
          }
          if (this.cells.has(n) && !seen.has(n)) {
            seen.add(n);
            queue.push(n);
          }
        }
      if (rooted) {
        for (const a of queue) anchored.add(a);
      } else groups.push(queue);
    }
    groups.sort((a, b) => b.length - a.length);
    const pieces: Body[] = [],
      dust: Cell[] = [];
    for (const g of groups.slice(impact && anchored.size ? 0 : 1)) {
      if (g.length < 10) {
        for (const k of g) dust.push(this.erase(k)!);
        continue;
      }
      if (pieces.length >= limit) continue;
      const mid = new V();
      for (const k of g) {
        const a = this.cells.get(k)!;
        mid.add(new V(a.x, a.y, a.z));
      }
      mid.divideScalar(g.length).round();
      const part = new Body(this.world(mid), this.s);
      part.zone = this.zone;
      part.q.copy(this.q);
      for (const k of g) {
        const a = this.erase(k)!;
        part.put(a.x - mid.x, a.y - mid.y, a.z - mid.z, a.m);
        if (a.oreId !== undefined)
          part.cells.get(key(a.x - mid.x, a.y - mid.y, a.z - mid.z))!.oreId =
            a.oreId;
      }
      const side = Math.sign(mid.x) || 1;
      const impulse = Math.max(1, Math.min(3.2, Math.sqrt(520 / g.length)));
      part.v
        .copy(this.v)
        .add(new V(side * 1.85, 0.38, -0.32).multiplyScalar(impulse));
      part.spin = -side * 0.19 * impulse;
      this.v.x -= side * Math.min(1.85, (3 * g.length) / this.cells.size);
      this.spin = side * Math.min(0.14, (0.2 * g.length) / this.cells.size);
      pieces.push(part);
    }
    // Keep chunk coordinates stable. Rotate the remnant about its own mass centre.
    if (!impact && pieces.length && this.cells.size) {
      this.pivot.set(0, 0, 0);
      for (const a of this.cells.values()) {
        this.pivot.x += a.x;
        this.pivot.y += a.y;
        this.pivot.z += a.z;
      }
      this.pivot.multiplyScalar(this.s / this.cells.size);
    }
    return { pieces, dust };
  }
}
export function rng(seed = 4321) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function tree(
  b: Body,
  x: number,
  y: number,
  z: number,
  h = 5,
  fruit = false,
) {
  b.box(x - 1, y, z - 1, 2, h, 2, "wood");
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++)
      for (let k = -1; k <= 3; k++) {
        const r = i * i + j * j + 3 * k * k;
        if (r < 19)
          b.put(
            x + i,
            y + h + k,
            z + j,
            fruit && r >= 14 && (i + j * 3 + k) % 4 === 0
              ? "orange"
              : k < 0
                ? "leaf"
                : k >= 2
                  ? "lime"
                  : "grass",
          );
      }
}
export function honey() {
  const b = new Body(new V(0, 2.5, -150), 0.53),
    rand = rng();
  for (let x = -29; x <= 29; x++)
    for (let z = -10; z <= 10; z++) {
      const u = Math.abs(x),
        r = ((u - 15) / 13.5) ** 2 + (z / 10) ** 2,
        top = Math.round(
          6.2 +
            0.23 * (u - 10) +
            rand() * 1.35 +
            Math.sin(z * 0.45 + x * 0.32) * 1.1,
        );
      if (r >= 1) continue;
      for (
        let y = Math.floor(-11 * Math.sqrt(1 - r) + rand() * 2);
        y <= top;
        y++
      ) {
        if (u < 3 + Math.abs(y) * 0.45 + rand() * 0.65) continue;
        if (z > 4 && r > 0.45 && y < top - 1 && rand() < 0.18 && u > 7)
          continue;
        const seam =
          Math.abs(
            y + 1.2 - 0.18 * (u - 10) + 1.3 * Math.sin(z * 0.75 + x * 0.7),
          ) +
          0.78 * Math.abs(z - 1);
        const core =
          seam < 6.15 + 1.3 * Math.sin(x * 2 + z * 1.3) + rand() * 1.6 &&
          u < 14 + rand() * 3 &&
          u > 3;
        if (
          u > 5 &&
          u < 19 &&
          z > 3 &&
          z > 5.15 + Math.abs(y) * 0.6 + rand() * 2.7
        )
          continue;
        b.put(
          x,
          y,
          z,
          y >= top - 1
            ? rand() < 0.4
              ? "lime"
              : "grass"
            : core ||
                (z > 4 &&
                  Math.abs(y + 2 - Math.sin(x * 0.6 + z * 0.5) * 1.45) < 0.58 &&
                  u < 22)
              ? rand() < 0.48
                ? "amber"
                : "orange"
              : rand() < 0.22
                ? "deep"
                : rand() < 0.18
                  ? "light"
                  : "rock",
        );
      }
    }
  b.box(-6, -1, -2, 13, 3, 5, "amber");
  for (let i = -5; i <= 5; i++)
    for (let j = -1; j <= 1; j++)
      for (let k = -2; k <= 1; k++) {
        if ((i + 2 * j + k) % 2 === 0) b.put(i, j, k, "orange");
      }
  b.box(-6, -1, 2, 13, 3, 1, "rock");
  for (const s of [-1, 1]) {
    tree(b, (s === 1 ? 18 : 16) * s, 6, 4, s === 1 ? 7 : 8);
    for (const u of [8, 11, 14, 21, 23]) {
      for (let j = 0; j < 3; j++) {
        const x = s * (u + (j % 2)),
          z = 5 + (j % 2);
        const y = Array.from({ length: 20 }, (_, i) => 17 - i).find((y) =>
          b.cells.has(key(x, y, z)),
        );
        if (y !== undefined && y < 13)
          b.box(x, y + 1, z, 1, 1 + ((j + u) % 3), 1, j === 1 ? "ice" : "mint");
      }
    }
    for (let i = 0; i < 4; i++)
      b.box(
        (8 + i) * s,
        5,
        3,
        1,
        Math.floor(3 + rand() * 4),
        1,
        i % 2 ? "ice" : "mint",
      );
  }
  return b;
}
export function fighter() {
  const b = new Body(new V(), 0.128);
  for (let z = -13; z <= 9; z++) {
    const w = Math.min(5, Math.round(1 + (z + 13) * 0.52), 12 - z);
    for (let x = -w; x <= w; x++) {
      const h = Math.min(3, w - 1, 5 - Math.abs(x), 10 - z);
      for (let y = -1; y <= h; y++)
        b.put(x, y, z, Math.abs(x) <= 1 ? "white" : y < 0 ? "ruby" : "red");
    }
    if (z >= -6 && z <= 2) {
      const span = Math.min(3, 7 + z, 3 - z);
      for (let x = -span; x <= span; x++)
        for (let y = 4; y <= Math.min(7, 8 - Math.abs(x), 6 - z, 10 + z); y++)
          b.put(
            x,
            y,
            z,
            y === 7 || (x === -2 && y > 4) ? "ice" : y === 4 ? "steel" : "blue",
          );
    }
  }
  for (const sign of [-1, 1]) {
    for (let x = 4; x <= 17; x++)
      for (
        let z = Math.floor(-6 + (x - 4) * 0.77);
        z <= Math.floor(8 - (x - 4) * 0.18);
        z++
      ) {
        b.put(sign * x, 0, z, x >= 15 ? "gold" : "ruby");
        if (x < 16)
          b.put(sign * x, 1, z, x === 14 ? "gold" : x === 8 ? "white" : "red");
        if (x < 9) b.put(sign * x, 2, z, x === 7 ? "white" : "red");
      }
    b.box(sign * 11 - (sign < 0 ? 1 : 0), 0, 7, 2, 1, 1, "hot");
    for (let x = 7; x <= 16; x++) {
      const z = Math.round((x - 6) * 0.65) - 5;
      b.box(x * sign, 1, z, 1, 1, 2, x > 13 ? "gold" : "red");
      if (x < 12) b.box(x * sign, 2, z, 1, 1, 3, x < 9 ? "white" : "ruby");
    }
    b.box(sign * 14, 1, 2, 1, 2, 4, "ruby");
    b.box(sign * 14, 3, 2, 1, 1, 3, "gold");
    b.box(sign * 10, 1, -3, 1, 1, 6, "steel");
    b.put(sign * 10, 1, -4, "jet");
    b.box(sign * 4, 2, 1, 1, 2, 6, "ruby");

    const x = sign * 6;
    b.box(x - 2, -3, 3, 5, 5, 8, "steel");
    b.box(x - 1, 2, 4, 3, 1, 6, "steel");
    b.box(x - 1, 2, 8, 3, 1, 2, "blue");
    b.box(x - 2, -3, 10, 5, 5, 1, "night");
    b.box(x - 1, -2, 10, 3, 3, 1, "steel");
    b.box(x - 1, 2, 5, 3, 1, 1, "night");

    b.box(x - 1, -2, 11, 3, 3, 1, "aqua");
    b.put(x, -1, 12, "jet");
  }
  b.box(-1, 6, -4, 3, 2, 4, "blue");
  b.box(-1, 7, -3, 3, 1, 1, "ice");
  b.box(-2, -1, 9, 5, 3, 1, "white");
  b.box(-1, -1, 10, 3, 2, 1, "ruby");
  return b;
}
