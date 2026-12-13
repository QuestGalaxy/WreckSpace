import { guns } from "./combat";
import { colors } from "./prime";
import { Vector3 as V } from "three";
import { blast, fissure, type View } from "./render";
import type { Game } from "./game";
import type { M } from "./vox";
export function effects(
  g: Game,
  view: View,
  t: number,
  alpha: number,
  reduced: boolean,
) {
  const { cubes, lights } = view;
  g.reactions.draw(view, reduced);
  g.impactFX.draw(g, view, reduced);
  const spread = g.powers.active.has("triple");
  for (const a of g.shots) {
    const p = a.p.clone().addScaledVector(a.dir, (alpha - 1) * 0.7);
    const m =
      a.gun !== undefined && a.gun > 0
        ? guns[a.gun].color
        : a.kind !== undefined
          ? colors[a.kind]
          : a.mega
            ? "amber"
            : g.arcade.rapid
              ? "pink"
              : "aqua";
    cubes.addOne(
      p,
      m,
      a.gun === 5
        ? 1.22
        : a.gun === 6
          ? 0.88
          : a.mega
            ? 0.84
            : spread || a.gun === 2
              ? 0.33
              : 0.48,
      t * 7 + a.side,
      1.22,
    );
    if (a.gun === 5 || a.gun === 6) {
      for (let j = 0; j < 5; j++) {
        const angle = (reduced ? 0 : t * 9) + j * 1.257;
        cubes.addOne(
          p
            .clone()
            .add(
              new V(Math.cos(angle), Math.sin(angle), 0).multiplyScalar(0.86),
            ),
          a.gun === 5 ? "hot" : "pink",
          0.21,
          angle,
        );
      }
    }
    lights.addOne(p, m, spread ? 1.48 : 2.1, 0, spread ? 0.51 : 0.78);
    for (let j = 1; j <= (spread ? 1 : 3); j++) {
      const q = p.clone().addScaledVector(a.dir, -j * 0.61);
      cubes.addOne(
        q,
        j === 1 ? "jet" : m,
        0.21 - j * 0.042,
        t * 6 + j,
        1.1 - j * 0.14,
      );
    }
  }
  blast.value.w = 0;
  fissure.value.w *= 0.925;
  if (g.powers.vortex > 0) {
    const c = g.pos.clone().addScaledVector(g.forward, 8);
    lights.addOne(c, "pink", 7, 0, 0.35);
    for (let i = 0; i < 56; i++) {
      const u = i / 56,
        a = 12 * u + t * (reduced ? 0.6 : 4),
        r = 0.3 + 2.4 * u;
      const p = new V(Math.cos(a) * r, Math.sin(a) * r * 0.62, -u)
        .applyQuaternion(g.rot)
        .add(c);
      cubes.addOne(p, i % 2 ? "ice" : "pink", 0.085, a);
      lights.addOne(p, "pink", 0.62, 0, 0.72);
    }
  }
  if (g.dash && g.powers.active.has("meteor")) {
    for (let j = 0; j < 28; j++) {
      const a = (j * Math.PI) / 14 + t * 2;
      const o = new V(
        2.5 * Math.cos(a),
        0.83 * Math.sin(a),
        -1 + Math.sin(a * 2),
      )
        .applyQuaternion(g.rot)
        .add(g.pos);
      lights.addOne(o, "orange", 1.8, 0, 0.74);
      cubes.addOne(o, "amber", 0.11, a);
    }
  }
  for (const f of g.flashes) {
    const phase = 1 - f.life / (f.big ? 0.7 : 0.23);
    const size = f.big ? 7 : 1.35;
    const intensity =
      (1 - phase) * (f.big ? 2.65 : 0.79) * (reduced ? 0.24 : 1);
    if (Math.abs(f.p.z + 150) < 10 && f.life > 0.1 && Math.abs(f.p.x) < 13)
      fissure.value.set(
        f.p.x,
        f.p.y,
        f.p.z,
        (reduced ? 0.38 : 1) * (f.big ? 1.36 : 1.12),
      );
    if (intensity > blast.value.w)
      blast.value.set(f.p.x, f.p.y, f.p.z, intensity);
    if (f.big && !reduced) {
      lights.addOne(f.p, f.m, 31, 0, (1 - phase) ** 2 * 1.65, 2.3);
      for (let i = 0; i < 115; i++) {
        const a = i * 2.39996,
          r =
            (1 - (1 - phase) ** 3) *
            (1.4 + 7.7 * (0.5 + 0.5 * Math.sin(i * 43.45)));
        const d = new V(
          Math.cos(a),
          Math.sin(a) * 0.73,
          0.6 * Math.cos(i * 17.41),
        ).applyQuaternion(g.rot);
        const p = f.p.clone().addScaledVector(d, r);
        lights.addOne(p, f.m, 1.35, 0, 0.92 * (1 - phase));
        cubes.addOne(p, i % 4 ? f.m : "hot", 0.12 * (1 - phase), a);
        for (let k = 1; k <= 3; k++)
          lights.addOne(
            p.clone().addScaledVector(d, -k * 0.19),
            f.m,
            0.72,
            0,
            (1 - phase) * (0.8 - k * 0.17),
          );
      }
    }
    lights.addOne(f.p, f.m, size * 2, 0, (1 - phase) * 1.28);
    if (reduced) continue;
    const count = f.big ? 0 : 9;
    for (let j = 0; j < count; j++) {
      const a = (j * Math.PI * 2) / count;
      const p = new V(Math.cos(a), Math.sin(a), 0.12 + 0.14 * Math.sin(a * 6))
        .applyQuaternion(g.rot)
        .multiplyScalar(Math.sqrt(phase) * size)
        .add(f.p);
      cubes.addOne(
        p,
        j % 3 ? f.m : "hot",
        (0.04 + 0.19 * (1 - phase)) * (f.big ? 1 : 0.55),
        j + phase * 6,
      );
      lights.addOne(p, f.m, f.big ? 1.3 : 0.42, 0, 0.8 * (1 - phase));
    }
  }
  for (const a of g.arcade.gates) {
    if (a.used || a.p.distanceToSquared(g.pos) > 55 * 55) continue;
    const m = (["pink", "aqua", "hot"] as M[])[a.kind];
    for (let j = 0; j < 8; j++) {
      const u = j * 0.7854 + t;
      cubes.addOne(
        a.p.clone().add(new V(Math.cos(u), Math.sin(u), 0).multiplyScalar(1.1)),
        m,
        0.16,
        u,
      );
    }
    cubes.addOne(a.p, m, 0.7, t * 2.35);
    lights.addOne(a.p, m, 5, 0, 1.1);
  }
  if (!reduced && g.speed > 4) {
    for (let i = 0; i < 50; i++) {
      const z = ((t * 31 + i * 13.9) % 29) - 22;
      const p = new V(Math.sin(i * 3.77) * 8, Math.cos(i * 3.77) * 4, z)
        .applyQuaternion(g.rot)
        .add(g.pos);
      cubes.addOne(p, "jet", 0.056, t, 0.87);
      lights.addOne(p, "ice", 0.6, 0, 0.58);
    }
  }
}
