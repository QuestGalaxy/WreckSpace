import { Vector3 as V } from "three";
import { systems, eventTints, occurrence, phenomenon } from "./galaxy";
import type { Flight } from "./sim";
import type { View } from "../render";
import { key, type M } from "../vox";

// Short lived fluid particles in the pilot's vicinity. Check the live terrain
// so a newly dug opening drains the stream without rebuilding the emitter.
export function ambience() {
  const drops: { p: V; v: V; life: number; m: M; bounce: number }[] = [];
  let delay = 0;
  return (f: Flight, view: View, dt: number) => {
    const i = f.ecology.active,
      t = f.s.clock;
    if (i < 0) {
      drops.length = 0;
      return;
    }
    const zone = systems[i],
      g = f.s.galaxy;
    if (f.p.distanceToSquared(zone.p) > 240 ** 2) {
      drops.length = 0;
      return;
    }
    const phase = occurrence(t, i),
      event = phase % 12;
    if (g.rewards[i] !== phase) {
      const marker = phenomenon(i, t),
        tint = eventTints[event];
      view.lights.addOne(marker, tint, 11, 0, 0.66);
      for (let j = 0; j < 36; j++) {
        const a = t * 0.92 + j * 2.4,
          r = 2.4 + 0.45 * Math.cos(j * 2 + t);
        const p = marker
          .clone()
          .add(new V(Math.sin(a) * r, Math.cos(a) * r, 0.5 * Math.sin(3 * a)));
        view.cubes.addOne(p, j % 6 ? tint : "jet", j % 6 ? 0.19 : 0.4, a);
      }
      for (let j = 0; j < 52; j++) {
        const a = j * 2.39996,
          u = (t * 0.29 + j * 0.171) % 1,
          r = u * 24;
        const v = new V();
        switch (event) {
          case 0:
            v.set(
              Math.cos(a) * 23 + u * 8,
              20 - u * 36,
              -15 + Math.sin(a) * 11,
            );
            break;
          case 1:
            v.set(r * Math.cos(a), r * Math.sin(a), -6);
            break;
          case 2:
            v.set(Math.sin(a) * j * 0.29, Math.sin(j) * 9, u * 5 - 10);
            break;
          case 3:
            v.set(
              8 * Math.cos(t + (j % 3) * 2) + u * 4,
              Math.sin(t + (j % 3) * 2) * 4,
              -r,
            );
            break;
          case 4:
            v.set(
              Math.cos(3 * u + a) * 8,
              u * 32 - 16,
              Math.sin(3 * u + a) * 8,
            );
            break;
          case 5:
            v.set(u * 44 - 22, 5 + 3 * Math.sin(u * 13 + a), -j * 0.32);
            break;
          case 6:
            v.set(
              r * Math.sin(a + 12 * u),
              r * Math.cos(a + 12 * u) * 0.4,
              -12 + u * 12,
            );
            break;
          case 7:
            v.set(13 * Math.sin(a) * u, 12 * u * (1 - u), 9 * Math.cos(a) * u);
            break;
          case 8:
            v.set(((j % 4) - 2) * 1.2, Math.floor(j / 4) - 6, Math.sin(j + t));
            break;
          case 9:
            v.set(
              (j % 2 ? 1 : -1) * Math.abs(15 - 30 * u),
              Math.sin(j) * 2,
              Math.cos(j),
            );
            break;
          case 10:
            v.set((j % 6) - 3, Math.floor(j / 6) - 5 + u, -4);
            break;
          default:
            v.set(6 * Math.sin(a), 6 * Math.cos(a), -3);
        }
        v.add(marker);
        view.cubes.addOne(v, tint, event === 2 ? 0.73 : 0.26, a + t);
        if (j % 5 === 0) view.lights.addOne(v, tint, 2, 0, 0.41);
      }
    }
    for (let j = 0; j < g.beacons.length; j++) {
      const b = f.bodies.get("beacon" + j);
      if (b?.cells.size && b.p.distanceToSquared(f.p) < 900 ** 2)
        view.lights.addOne(
          b.world(new V(0, 8, 0)),
          "jet",
          7,
          0,
          0.58 + 0.32 * Math.sin(t * 3),
        );
    }
    delay -= dt;
    if (delay <= 0) {
      delay = 0.052;
      for (const b of f.nearby) {
        if (
          b.s > 0.9 ||
          b.p.distanceToSquared(f.p) > 95 ** 2 ||
          drops.length >= 165
        )
          continue;
        if (!b.cells.has(key(0, 0, 5)) || !b.cells.has(key(0, -14, 5)))
          continue;
        const p = b.world(new V(Math.random(), -14, 5));
        drops.push({
          p,
          v: new V(Math.random() - 0.5, -2, Math.random()),
          life: 2.7,
          m: i === 5 ? "orange" : "aqua",
          bounce: 0,
        });
      }
    }
    for (let j = drops.length - 1; j >= 0; j--) {
      const d = drops[j];
      d.life -= dt;
      if (d.life < 0) {
        drops.splice(j, 1);
        continue;
      }
      if (f.p.distanceToSquared(d.p) < 22 ** 2 && f.boostOn)
        d.v.addScaledVector(d.p.clone().sub(f.p).normalize(), dt * 7);
      d.v.y -= dt * 8;
      if (
        d.bounce < 1 &&
        d.v.y < 0 &&
        f.ray(d.p, new V(0, -1, 0), -d.v.y * dt + 0.1)
      ) {
        d.bounce++;
        d.v.set(
          Math.random() * 3 - 1.5,
          1 + Math.random() * 3,
          Math.random() * 3 - 1.5,
        );
        d.life = 0.64;
      }
      d.p.addScaledVector(d.v, dt);
      view.cubes.addOne(
        d.p,
        d.bounce ? "ice" : d.m,
        Math.min(0.17, d.life * 0.47),
        t + j,
      );
    }
  };
}
