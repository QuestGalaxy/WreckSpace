import { Vector3 as V } from "three";
import { Body, tree, rng, type M } from "./vox";
export const pigments: M[] = ["amber", "aqua", "nova"];
export const origin = new V(0, 2.65, -26);
export const tau = Math.PI * 2;
export function massif(zone: number) {
  const rnd = rng(713 + zone),
    n = [5, 6, 8][zone],
    parts = Array.from({ length: n }, () => new Body(origin.clone(), 0.57));
  for (let x = -34; x <= 34; x++)
    for (let y = -19; y <= 19; y++) {
      const a = Math.atan2(y, x),
        angle = a + Math.sin(x * 0.79 + y * 0.88) * 0.041;
      const sector = (n + Math.round((angle * n) / tau)) % n;
      const b = parts[sector];
      const l = Math.hypot(x, y);
      const d =
        zone === 0
          ? Math.hypot(x / 29, (y + 1.1 * Math.sin(x * 0.33)) / 15)
          : zone === 1
            ? (Math.abs(x) * 0.73 + Math.abs(y) * 1.12) / 21
            : Math.hypot(x / 24, y / 17);
      const ridge =
        0.057 * Math.cos(a * 9) +
        0.053 * Math.sin(0.7 * x + 0.31 * y) +
        0.035 * rnd();
      const edge = 1 + ridge - d;
      const hole = zone === 2 ? 0.57 : 0.23;
      if (edge < 0 || d < hole + ridge * 0.53) continue;
      const h = Math.floor(
        (zone === 2 ? 6 : 10) *
          Math.sqrt(Math.max(0, 1 - ((d - 0.52) * 1.74) ** 2)) +
          rnd() * 2.3 +
          1.3 * Math.sin(x * 0.44 + y * 0.61),
      );
      const seam = Math.abs(Math.sin(angle * n * 0.5));
      const vein = d < hole + 0.1 + ridge || (seam > 0.963 && d < 0.88);
      const moss = zone === 0 && y > 6 && edge < 0.15;
      const front = Math.max(1, h - (vein ? 2 : 0));
      for (let z = -Math.max(2, h - 2); z <= front; z++) {
        const color: M =
          zone === 0
            ? rnd() < 0.63
              ? "amber"
              : "orange"
            : zone === 1
              ? sector % 2
                ? "pink"
                : "aqua"
              : rnd() < 0.54
                ? "nova"
                : "rose";
        const strata =
          Math.sin(y * 0.83 + x * 0.27 + z * 0.28) +
          Math.cos(0.62 * x - 0.32 * z) +
          rnd() * 0.77;
        const stone: M =
          zone === 2
            ? strata > 1.6
              ? "deep"
              : strata > 0.63
                ? "slate"
                : "night"
            : zone === 1
              ? strata > 1.7
                ? "light"
                : strata > 0.6
                  ? "rock"
                  : "steel"
              : strata > 1.72
                ? "light"
                : strata > 0.05
                  ? "rock"
                  : "deep";
        b.put(
          x,
          y,
          z,
          moss
            ? edge < 0.072
              ? "lime"
              : "grass"
            : vein && rnd() > 0.24
              ? color
              : stone,
        );
      }
    }
  if (zone === 0) {
    for (const x of [-18, -10, 13, 21]) {
      let top = 0,
        host = parts[0];
      for (const part of parts)
        for (const c of part.cells.values())
          if (c.x === x && c.z === 1 && c.y > top) {
            top = c.y;
            host = part;
          }
      if (top) tree(host, x, top, 1, Math.abs(x) > 16 ? 5 : 3);
      for (let j = 0; j < 4; j++) {
        const u = x + (x < 0 ? 1 : -1) * (3 + (j % 2));
        host.box(u, top - 2, j + 2, 1, 3 + (j % 3), 1, j % 2 ? "aqua" : "mint");
      }
    }
  }
  for (let j = 0; j < n; j++) {
    const b = parts[j],
      a = (j * tau) / n;
    if (zone === 1) {
      for (let i = -2; i <= 2; i++) {
        const length = 6 + Math.floor(rnd() * 7),
          x = Math.round(Math.cos(a) * 14),
          y = Math.round(Math.sin(a) * 10);
        for (let k = 0; k < length; k++) {
          const u = x + Math.round(Math.cos(a) * k - Math.sin(a) * i * 2),
            v = y + Math.round(Math.sin(a) * k + Math.cos(a) * i * 2);
          b.box(
            u,
            v,
            3,
            2,
            2,
            Math.max(1, 7 - (k >> 1)),
            (j + i) % 2 ? "ice" : "pink",
          );
        }
      }
    }
  }
  const core = new Body(origin.clone(), 0.48);
  for (let x = -10; x <= 10; x++)
    for (let y = -10; y <= 10; y++)
      for (let z = -10; z <= 10; z++) {
        const d = Math.hypot(x, y, z);
        if (d > 9 + rnd() * 0.9) continue;
        core.put(
          x,
          y,
          z,
          zone === 2
            ? d > 8.4 && Math.abs(z) < 4
              ? "nova"
              : "night"
            : zone === 1
              ? (x + y + z) % 5
                ? "aqua"
                : "pink"
              : d > 7.9 && rnd() < 0.56
                ? "orange"
                : "amber",
        );
      }
  return { parts, core };
}
export function terrain(stage: number) {
  const rnd = rng(stage + 318),
    out: Body[] = [];
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1;
    const p = new V(
      side * (i < 4 ? 19 + i * 2 : 17 + rnd() * 56),
      i < 4 ? [-6, -5, 17, 13][i] : rnd() * 41 - 22,
      i < 4 ? -8 - i * 5 : -51 - rnd() * 38,
    );
    const b = new Body(p, i < 4 ? 0.47 : 0.38 + rnd() * 0.43);
    const r = i < 4 ? 9 : 4 + Math.floor(rnd() * 4);
    for (let x = -r; x <= r; x++)
      for (let z = -r; z <= r; z++) {
        const d = Math.hypot(x, z) / r;
        if (d > 1) continue;
        const h = 2 + Math.floor((1 - d) * r * 0.85 + rnd() * 3);
        const t =
          stage === 0
            ? Math.floor(Math.sin(x * 0.5) + 0.5)
            : stage === 1
              ? Math.floor((1 - d) * 7 + rnd() * 4)
              : Math.floor((1 - d) * 4);
        for (let y = -h; y <= t; y++)
          b.put(
            x,
            y,
            z,
            y === t
              ? stage === 0
                ? rnd() < 0.6
                  ? "grass"
                  : "lime"
                : stage === 1
                  ? "mint"
                  : "slate"
              : stage === 2
                ? rnd() < 0.08
                  ? "nova"
                  : "night"
                : rnd() < 0.22
                  ? "deep"
                  : "rock",
          );
        if (rnd() < 0.064) b.box(x, -h - 2, z, 1, 3, 1, pigments[stage]);
      }
    if (stage === 0 && i % 3 === 0) tree(b, 0, 2, 0, 4);
    if (stage === 1)
      for (let j = 0; j < 5; j++)
        b.box(
          j - 2,
          3,
          j % 2,
          1,
          Math.round(4 + rnd() * 11),
          2,
          j % 2 ? "ice" : "pink",
        );
    if (stage === 2)
      b.q.setFromAxisAngle(new V(0.38, 0.62, 0.68).normalize(), rnd() * 5);
    out.push(b);
  }
  if (stage === 0) {
    const moon = new Body(new V(-67, 19, -90), 0.85);
    for (let x = -23; x <= 23; x++)
      for (let z = -23; z <= 23; z++) {
        const d = Math.hypot(x, z);
        if (d < 12)
          for (let y = -12; y <= 12; y++) {
            if (Math.hypot(x, y, z) < 12)
              moon.put(
                x,
                y,
                z,
                y > 6
                  ? "gold"
                  : y % 5 === 0
                    ? "cream"
                    : y > 0
                      ? "orange"
                      : y % 3
                        ? "rose"
                        : "ruby",
              );
          }
        else if (d > 15 && d < 23 && (d < 20 || d > 21))
          moon.put(x, 0, z, d < 17 ? "pink" : "cream");
      }
    moon.q.setFromAxisAngle(new V(0.64, 0, 0.76), 0.38);
    out.push(moon);
  }
  return out;
}
