import { Quaternion, Euler, Vector3 as V } from "three";
import { key, Body, tree, rng, type M } from "./vox";
import type { Game } from "./game";
import type { View } from "./render";
import { note } from "./audio";

export function titan() {
  const random = rng(1402);
  const sides = [-1, 1].map((s) => {
    const b = new Body(new V(), 0.73);
    for (let u = -10; u <= 12; u++)
      for (let v = -11; v <= 10; v++) {
        const d = Math.hypot((u - 0.6) / 12.7, (v + 1) / 9.6);
        if (d > 1 + 0.05 * Math.sin(u * 1.3 + v) + 0.06 * random()) continue;
        // Carve the mouth into the inward face, leaving two stepped lips.
        const mouth = Math.abs(v + 0.33 * u - 1.2 * Math.sin(u * 0.7 + s));
        if (u < -5 && mouth < (-u - 4) * 0.66) continue;
        const depth = Math.floor(
          8 * Math.sqrt(Math.max(0.01, 1 - d * d)) + random() * 2,
        );
        const fault = Math.abs(v + 0.31 * u - 1.25 * Math.sin(u * 0.62 + s));
        for (let z = -depth; z <= depth; z++) {
          const ore =
            (u < -4 && Math.abs(v) < 7 && Math.abs(z) < 6) ||
            (fault < 1.4 + random() && u < 6 && z > 0);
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
    // Cliff shelves, crystal spires and small ledges follow the local slope.
    for (let j = 0; j < 13; j++) {
      const u = -7 + j,
        h = Math.floor(7.5 - u * u * 0.048);
      for (let z = -3; z < 4; z++) {
        const y = h - (Math.abs(z) > 2 ? 1 : 0);
        b.box(s * u, y - 2, z, 1, 3, 1, "grass");
        b.put(s * u, y + 1, z, random() > 0.35 ? "lime" : "grass");
      }
    }
    for (let j = 0; j < 7; j++) {
      const x = s * (j - 3),
        y = Math.floor(7.5 - x * x * 0.048);
      b.box(x, y + 1, -2, 1, 1 + ((j * 7) % 4), 1, j % 3 ? "mint" : "aqua");
    }
    tree(b, s * 3, 8, 1, 4, true);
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
  clusters: {
    pos: V;
    v: V;
    age: number;
    rot: Quaternion;
    scale: number;
    vox: { offset: V; m: M }[];
  }[] = [];
  cracks: { body: Body; points: V[]; age: number; color: M }[] = [];
  private q = new V();
  private rotation = new Quaternion();
  private axis = new V(0.6, 0.3, 0.8).normalize();
  private split(
    g: Game,
    b: Body,
    cut: ReturnType<Body["dig"]>,
    p: V,
    final: boolean,
  ) {
    if (!cut.length) return;
    const limit = final ? 6 : 1;
    const chosen = new Set<number>();
    for (let j = 0; j < limit; j++) {
      const c = cut[Math.floor(((j + 0.5) * cut.length) / limit)],
        pos = b.world(c);
      const vox: { offset: V; m: M }[] = [];
      for (const cell of cut) {
        const x = cell.x - c.x,
          y = cell.y - c.y,
          z = cell.z - c.z,
          k = key(cell.x, cell.y, cell.z);
        if (x * x + y * y + z * z > (final ? 3 : 2) || chosen.has(k)) continue;
        vox.push({ offset: new V(x, y, z), m: cell.m });
        chosen.add(k);
      }
      if (vox.length < 3) continue;
      if (this.clusters.length >= 14) this.clusters.shift();
      const v = pos.clone().sub(p);
      v.z = Math.abs(v.z) + 0.5;
      v.normalize().multiplyScalar((final ? 6 : 3) + g.random() * 4);
      this.clusters.push({ pos, v, age: 0, rot: b.q.clone(), scale: b.s, vox });
    }
  }
  private fracture(b: Body, p: V, color: M) {
    const origin = b.local(p),
      points: V[] = [];
    // Walk diverging paths along the remaining front surface.
    for (let j = 0; j < 5; j++) {
      let x = origin.x,
        y = origin.y;
      for (let i = 0; i < 10; i++) {
        const a = j * 1.257 + 0.42 * Math.sin(i * 2.7 + j);
        x += Math.cos(a);
        y += Math.sin(a);
        for (let z = Math.round(origin.z) + 5; z >= origin.z - 8; z--) {
          if (b.cells.has(key(Math.round(x), Math.round(y), z))) {
            points.push(new V(x, y, z + 0.56));
            break;
          }
        }
      }
    }
    if (this.cracks.length >= 4) this.cracks.shift();
    this.cracks.push({ body: b, points, age: 0, color });
  }
  rings: { p: V; age: number; m: M }[] = [];
  impact(g: Game, b: Body, p: V, m: M, power: number, final = false) {
    const at = b.local(p).round();
    const cut = b.dig({ ...at, m }, final ? 5.3 : 2.2 + power * 0.8);
    this.split(g, b, cut, p, final);
    if (cut.length && !final) this.fracture(b, p, m);
    if (final) g.rumble = Math.max(g.rumble, 0.17);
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
  tick(dt: number, magnet?: V) {
    // Separate overlapping rigid fragments. A fast collision chips the outer shell.
    for (let i = 0; i < this.clusters.length; i++) {
      const a = this.clusters[i];
      for (let j = 0; j < i; j++) {
        const b = this.clusters[j],
          r = (a.scale + b.scale) * 1.27;
        const n = this.q.copy(a.pos).sub(b.pos),
          d = n.length();
        if (d >= r || d < 0.001) continue;
        n.multiplyScalar(1 / d);
        a.pos.addScaledVector(n, (r - d) * 0.5);
        b.pos.addScaledVector(n, (d - r) * 0.5);
        const speed = b.v.dot(n) - a.v.dot(n);
        if (speed <= 0) continue;
        a.v.addScaledVector(n, speed * 0.8);
        b.v.addScaledVector(n, -speed * 0.8);
        if (speed > 3 && a.vox.length > 1 && this.pieces.length < 72) {
          const chip = a.vox.pop()!;
          this.pieces.push({
            p: a.pos.clone(),
            m: chip.m,
            r: a.scale * 0.54,
            v: a.v.clone().addScaledVector(n, 2),
            age: 0,
          });
        }
      }
    }
    this.cracks = this.cracks.filter((c) => (c.age += dt) < 0.73);
    this.clusters = this.clusters.filter((c) => {
      c.age += dt;
      c.v.y -= 4 * dt;
      c.pos.addScaledVector(c.v, dt);
      return c.age < 1.8 && c.pos.z < 3;
    });
    const a = this.pieces;
    for (let i = 0; i < a.length; i++) {
      const b = a[i];
      b.age += dt;
      if (magnet && b.age > 0.24) {
        const d = this.q.copy(magnet).sub(b.p);
        if (d.lengthSq() < 1.6) b.age = 3;
        b.v.lerp(d.multiplyScalar(5).clampLength(0, 43), Math.min(1, dt * 9));
      }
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
    if (!reduced)
      for (const c of this.cracks) {
        const heat = Math.min(1, (0.73 - c.age) * 2);
        for (let j = 0; j < c.points.length; j++) {
          if (j % 10 > c.age * 45) continue;
          const p = this.q
            .copy(c.points[j])
            .multiplyScalar(c.body.s)
            .applyQuaternion(c.body.q)
            .add(c.body.p);
          view.cubes.addOne(
            p,
            j % 4 ? c.color : "hot",
            c.body.s * 0.38 * heat,
            0,
            1.4,
          );
          if (j % 4 === 0) view.lights.addOne(p, c.color, 1.8, 0, heat * 0.55);
        }
      }
    for (const c of this.clusters) {
      const r = reduced ? 0 : c.age * 2.7;
      const rot = this.rotation.setFromAxisAngle(this.axis, r).multiply(c.rot);
      const scale = c.scale * Math.min(1, (1.8 - c.age) * 1.75);
      for (const cell of c.vox) {
        const p = this.q
          .copy(cell.offset)
          .multiplyScalar(scale)
          .applyQuaternion(rot)
          .add(c.pos);
        if (cell.m === "amber" || cell.m === "orange" || cell.m === "hot")
          view.cubes.addOne(p, cell.m, scale, r);
        else view.stones.addOne(p, cell.m, scale, r);
      }
    }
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

export function lockSurface(b: Body, p: V) {
  const ray = new V(0, 0, -1);
  const origin = p.clone();
  for (let j = 0; j < 9; j++) {
    const a = j * 2.4,
      r = Math.sqrt(j) * b.s * 1.28;
    origin.set(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, p.z + 9);
    const hit = b.ray(origin, ray, 19);
    if (hit) {
      p.copy(hit.point);
      return true;
    }
  }
  return false;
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
    b.p.set(s * (11.7 + open), 3.15 + Math.cos(t + s) * 0.6, -25 + cross * 32);
    b.q.setFromEuler(
      new Euler(
        -0.09,
        -s * (0.51 + 0.045 * Math.cos(t)),
        s * (-0.32 + 0.07 * Math.sin(t * 2) + 0.42 * k),
      ),
    );
  }
  const core = parts[2];
  core.s = 0.225 + 0.255 * cross;
  core.p.set(
    Math.sin(t * 1.4) * (phase === 2 ? 5 : 0.56),
    2.4 + 0.95 * Math.cos(t * 1.65) - (dead ? age * 6 : 0),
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
  lockSurface(b, focus);
}
