import { Vector3 as V } from "three";
import { Body, type M, tree } from "./vox";
import type { View } from "./render";
import type { Game } from "./game";
import { note } from "./audio";

// Set dressing stays inside each island's existing chunk meshes.
export function outcrop(b: Body, k: number, id: number, color: M) {
  const ore: M = id === 1 ? "amber" : color;
  if (k % 5 === 1) {
    b.box(-3, 1, -2, 6, 2, 4, "white");
    b.box(-2, 2, 2, 4, 1, 1, ore);
    b.box(-3, 3, -2, 6, 1, 5, "ruby");
    b.box(-2, 4, -1, 4, 1, 3, "red");
    b.box(2, 1, -2, 1, 7, 1, "steel");
    b.put(2, 8, -2, "hot");
  } else if (k % 5 === 2) {
    for (let i = -3; i <= 3; i++) {
      const h = 2 + ((7 * i * i + id) % 6);
      b.box(i, 1, i % 2, 1, h, 1, i % 2 ? ore : "aqua");
      b.put(i, h + 1, i % 2, "ice");
    }
  } else if (k % 5 === 3) {
    for (const s of [-1, 1]) b.box(s * 3, 0, 0, 1, 6, 2, "deep");
    b.box(-3, 5, 0, 7, 1, 2, "rock");
    b.box(-2, 6, 0, 5, 1, 2, ore);
  } else tree(b, k % 2 ? 2 : -2, 0, 0, 3 + (id % 3), true);
  for (let i = -2; i < 3; i++)
    b.box(i, -7, 2, 1, 3 + ((i * i) % 3), 1, i % 2 ? ore : "deep");
}

export class Skyway {
  point = new V();
  bonus = 0;
  skim = 0;
  passed = false;
  side = 1;
  cacheZ = 0;
  reset(node: number) {
    this.bonus = 0;
    this.skim = 0;
    this.passed = false;
    this.side = node % 2 ? -1 : 1;
    this.cacheZ = node % 3 === 0 ? node * 60 + 43 : -1;
  }
  flyby(distance: number, g: Game) {
    if (this.cacheZ >= 0 || this.passed || distance % 60 < 38) return false;
    this.passed = true;
    const gap = Math.hypot(g.pos.x - this.side * 8, g.pos.y);
    if (gap > 3.9) return false;
    this.skim = 35;
    note(640, 1680, 0.37);
    return true;
  }
  collect(distance: number, g: Game) {
    if (this.cacheZ < 0 || this.bonus || Math.abs(distance - this.cacheZ) > 2.4)
      return false;
    if (
      Math.hypot(g.pos.x - this.side * 4.7, g.pos.y) >
      (g.kit.has(2) ? 4.2 : 2.1)
    )
      return false;
    this.bonus = 50;
    note(520, 1550, 0.36, 0.11);
    g.hp = Math.min(100, g.hp + 10);
    return true;
  }
  draw(
    v: View,
    g: Game,
    distance: number,
    ore: M,
    t: number,
    reduced: boolean,
  ) {
    const p = this.point;
    if (this.cacheZ < 0 && !this.passed) {
      const z = g.pos.z - 38 + (distance % 60);
      for (let j = 0; j < 22; j++) {
        const a = j * 2.4,
          r = 1.37 * Math.sin(j * 2);
        p.set(
          this.side * 8 + Math.sin(a) * r,
          Math.cos(a) * r,
          z + (j % 3) * 0.63,
        );
        v.stones.addOne(p, j % 5 ? "rock" : ore, 1.04, j);
      }
      p.set(this.side * 5.4, 0, z);
      v.cubes.addOne(p, "aqua", 0.52, t);
      v.lights.addOne(p, "aqua", 3);
    }
    const depth = this.cacheZ - distance;
    if (!this.bonus && this.cacheZ >= 0 && depth >= -2.4) {
      const x = this.side * 4.7;
      p.set(x, 0, g.pos.z - depth);
      v.cubes.addOne(p, "gold", 1.12, t * 2, 1.3);
      v.lights.addOne(p, "amber", 4.2, 0, 0.8);
      for (let j = 0; j < 18; j++) {
        const a = (j * Math.PI) / 9 + t;
        p.set(x + 1.72 * Math.cos(a), 1.72 * Math.sin(a), g.pos.z - depth);
        v.cubes.addOne(p, "hot", 0.22, a);
      }
    }
    // Three striated tunnel mouths, with clearance for the full steering envelope.
    const d = 180 - (distance % 180);
    if (d < 110 || d > 155) {
      const z = g.pos.z - (d > 155 ? d - 180 : d);
      for (let j = 0; j < 54; j++) {
        const a = (j * Math.PI) / 27,
          s = Math.sin(a),
          c = Math.cos(a);
        for (let k = 0; k < 3; k++) {
          const r = 14.3 + k * 0.75 + Math.cos(j * 4.8 + k) * 0.8;
          p.set(c * r, s * r * 0.88, z - 4 - k * 2.3);
          v.stones.addOne(
            p,
            k === 0 && j % 4 === 0 ? ore : k % 2 ? "deep" : "rock",
            2.58,
            0.1 * Math.sin(a * 5),
          );
        }
      }
    }
    if (reduced) return;
    for (let j = 0; j < 9; j++) {
      const u = (t * 0.29 + j * 0.277) % 1;
      const x = 49 - j * 9 - u * 21,
        y = 25 - u * 45,
        z = g.pos.z - 50 - (j % 4) * 10;
      if (Math.abs(x) < 11 && Math.abs(y) < 9) continue;
      for (let k = 0; k < 5; k++) {
        p.set(x + k * 0.37, y + k * 0.8, z);
        v.cubes.addOne(p, k ? "orange" : "hot", 0.57 - k * 0.093, t);
      }
      v.lights.addOne(p.set(x, y, z), "amber", 3, 0, 0.46);
    }
  }
}
