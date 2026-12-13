import { Euler, Vector3 as V } from "three";
import { Body, tree, rng, type M } from "./vox";
import type { Game } from "./game";
import type { View } from "./render";
import { note } from "./audio";

export function titan() {
  const random = rng(1402);
  const sides = [-1, 1].map((s) => {
    const b = new Body(new V(), 0.66);
    for (let u = -10; u <= 12; u++)
      for (let v = -11; v <= 10; v++) {
        const d = Math.hypot((u - 0.6) / 11.6, (v + 1) / 10.2);
        if (d > 1 + 0.05 * Math.sin(u * 1.3 + v) + 0.06 * random()) continue;
        const depth = Math.floor(
          9 * Math.sqrt(Math.max(0.01, 1 - d * d)) + random() * 2,
        );
        const fault = Math.abs(v + 0.31 * u - 1.25 * Math.sin(u * 0.62 + s));
        for (let z = -depth; z <= depth; z++) {
          const ore =
            (u < -4 && Math.abs(v) < 8 && Math.abs(z) < 7) ||
            (fault < 1.7 + random() && u < 6 && z > 0);
          const a =
            Math.cos(u * 0.62 + v * 0.33) +
            Math.sin(v * 0.9 - z * 0.7) +
            random() * 0.65;
          const m: M =
            v >= 6 && z <= depth
              ? "lime"
              : v > 4 && d > 0.83
                ? "grass"
                : ore
                  ? random() < 0.55
                    ? "orange"
                    : random() < 0.14
                      ? "hot"
                      : "amber"
                  : a > 1.52
                    ? "light"
                    : a > 0.02
                      ? "rock"
                      : a > -0.9
                        ? "deep"
                        : "slate";
          b.put(s * u, v, z, m);
        }
      }
    tree(b, s * 2, 8, 0, 4, true);
    for (const k of [-6, -5, -4, 6, 7])
      b.box(s * k, 5, 1, 1, 3 + (Math.abs(k) % 3), 1, k % 2 ? "aqua" : "mint");
    return b;
  });
  const heart = new Body(new V(), 0.48);
  for (let x = -8; x <= 8; x++)
    for (let y = -8; y <= 8; y++)
      for (let z = -7; z <= 7; z++) {
        const d = Math.hypot(x, y, z);
        if (d < 7.6)
          heart.put(
            x,
            y,
            z,
            d < 5
              ? "hot"
              : Math.abs(y) < 2 && z > 3
                ? "night"
                : (x + y + z) % 5
                  ? "orange"
                  : "gold",
          );
      }
  for (const s of [-1, 1]) {
    heart.box(s * 3 - 1, 0, 7, 3, 1, 1, "jet");
    for (let k = 0; k < 6; k++)
      heart.box(
        s * (5 + Math.floor(k * 0.6)),
        3 + k,
        1,
        2,
        2,
        3,
        k === 5 ? "hot" : "gold",
      );
  }
  return [...sides, heart];
}
type Shard = { p: V; v: V; m: M; r: number; age: number };
export class Fragments {
  pieces: Shard[] = [];
  rings: { p: V; age: number; m: M }[] = [];
  impact(g: Game, b: Body, p: V, m: M, power: number, final = false) {
    const at = b.local(p).round();
    const cut = b.dig({ ...at, m }, final ? 5.3 : 2.2 + power * 0.8);
    const size = final ? 23 : Math.min(7, Math.ceil(cut.length / 4));
    for (let j = 0; j < size; j++) {
      const c = cut[j % cut.length];
      const v = new V(
        g.random() - 0.5,
        g.random() - 0.5,
        g.random() * 0.7,
      ).normalize();
      if (this.pieces.length < 72)
        this.pieces.push({
          p: c ? b.world(c) : p.clone(),
          v: v.multiplyScalar((final ? 7 : 3) + g.random() * 6),
          m: c?.m ?? m,
          r: 0.18 + g.random() * (final ? 0.61 : 0.29),
          age: 0,
        });
    }
    if (final || cut.length > 0) {
      this.rings.push({ p: p.clone(), age: 0, m });
      note(
        final ? 92 : 195,
        final ? 28 : 62,
        final ? 0.62 : 0.13,
        final ? 0.19 : 0.06,
        "triangle",
      );
    }
  }
  tick(dt: number) {
    const a = this.pieces;
    for (let i = 0; i < a.length; i++) {
      const b = a[i];
      b.age += dt;
      b.v.y -= 2.6 * dt;
      b.p.addScaledVector(b.v, dt);
      for (let j = 0; j < i; j++) {
        const c = a[j],
          r = b.r + c.r;
        if (b.p.distanceToSquared(c.p) >= r * r) continue;
        const n = b.p.clone().sub(c.p).normalize();
        const speed = b.v.dot(n) - c.v.dot(n);
        if (speed < 0) {
          b.v.addScaledVector(n, -0.86 * speed);
          c.v.addScaledVector(n, 0.86 * speed);
        }
      }
    }
    this.pieces = a.filter((b) => b.age < 2.2 && b.p.z < 3);
    this.rings = this.rings.filter((r) => (r.age += dt) < 0.52);
  }
  draw(view: View, reduced: boolean) {
    for (const b of this.pieces) {
      const r = b.r * Math.min(1, 2.2 - b.age),
        t = reduced ? 0 : b.age * 3;
      view.stones.addOne(b.p, b.m, r * 1.65, t);
      if (!reduced)
        view.stones.addOne(
          b.p.clone().add(new V(Math.cos(t) * r, Math.sin(t) * r, 0)),
          b.m,
          r,
          t,
        );
    }
    if (!reduced)
      for (const r of this.rings) {
        for (let k = 0; k < 26; k++) {
          const a = (k * Math.PI) / 13,
            p = r.p
              .clone()
              .add(
                new V(Math.cos(a), Math.sin(a), 0.2).multiplyScalar(
                  1 + r.age * 11,
                ),
              );
          view.cubes.addOne(
            p,
            k % 3 ? r.m : "hot",
            0.35 * (1 - r.age / 0.52),
            a,
          );
        }
      }
  }
}

export function poseTitan(
  parts: Body[],
  t: number,
  phase: number,
  age: number,
  hp: number,
  focus: V,
  cross: number,
  dead: boolean,
) {
  for (let j = 0; j < 2; j++) {
    const s = j ? 1 : -1,
      b = parts[j];
    const k = j < phase ? Math.min(1, age * 0.77 + (phase - j - 1)) : 0;
    const open = Math.sin(t * 1.5) * 0.65 + k * 3;
    b.p.set(s * (11.1 + open), 3.75 + Math.cos(t + s) * 0.6, -25 + cross * 32);
    b.q.setFromEuler(
      new Euler(
        -0.09,
        -s * (0.44 + 0.045 * Math.cos(t)),
        s * (-0.32 + 0.07 * Math.sin(t * 2) + 0.42 * k),
      ),
    );
  }
  const core = parts[2];
  core.p.set(
    Math.sin(t * 1.4) * (phase === 2 ? 5 : 0.56),
    3.4 + 1.4 * Math.cos(t * 1.65) - (dead ? age * 6 : 0),
    phase === 2 ? -32 + Math.min(1, age * 0.5) * 10 : -34,
  );
  core.q.setFromEuler(
    new Euler(
      0.08,
      Math.sin(t) * 0.34,
      dead ? age * 3 : 0.12 * Math.sin(t * 2),
    ),
  );
  const b = parts[phase];
  focus.copy(
    b.world(
      phase === 2
        ? new V(0, -2, 7 - hp * 6)
        : new V(
            (phase ? 1 : -1) * (-6 + hp * 10),
            Math.round(1.6 * Math.sin(hp * 6)),
            7 - hp * 3,
          ),
    ),
  );
}
