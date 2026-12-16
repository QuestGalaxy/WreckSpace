import { Vector3 as V, Quaternion } from "three";
import { Body, rng, key } from "../vox";

// Broken banks of clouds. Index each bank separately so a mined gap persists.
function cloud(i: number) {
  const r = rng(107 + i * 711),
    side = i % 2 ? 1 : -1;
  const b = new Body(
    new V(side * (38 + r() * 86), -32 - r() * 24, -121 - i * 83),
    1.32 + r() * 0.85,
  );
  for (let n = 0; n < 16; n++) {
    const x = Math.floor((r() - 0.5) * 52),
      z = Math.floor(r() * 11);
    const h = 2 + Math.floor(r() * 5);
    for (let u = -h; u <= h; u++)
      for (let v = -3; v <= 3; v++) {
        const y = Math.round(
          h * Math.sqrt(Math.max(0, 1 - (u * u) / (h * h) - (v * v) / 12)),
        );
        if (!y) continue;
        for (let k = -Math.ceil(y * 0.5); k <= y; k++)
          b.put(
            x + u,
            k,
            z + v,
            k === y ? "haze" : k < y * 0.43 ? "dusk" : "cloud",
          );
      }
  }
  return b;
}
function whale(i: number) {
  const b = new Body(new V(), 0.66);
  for (let z = -15; z <= 17; z++) {
    const radius =
      5.4 *
      Math.sqrt(Math.max(0, 1 - ((z + 4) / 17) ** 2)) *
      Math.min(1, (19 - z) / 15);
    for (let x = -6; x <= 6; x++)
      for (let y = -5; y <= 5; y++) {
        const d = Math.hypot(x, y * 1.18);
        if (d > Math.max(1, radius)) continue;
        b.put(
          x,
          y,
          z,
          y < -1
            ? "ice"
            : d > radius - 0.9 && (x + z) % 6 === 0
              ? "aqua"
              : y > 2
                ? "blue"
                : "night",
        );
      }
  }
  for (const side of [-1, 1]) {
    b.box(side * 4, 0, -10, 1, 1, 2, "hot");
    for (let x = 0; x < 12; x++) {
      b.box(
        side * x,
        -1 - Math.floor(x * 0.27),
        x - 5,
        1,
        1,
        Math.ceil((12 - x) * 0.43),
        x > 9 ? "aqua" : "blue",
      );
      b.box(
        side * x,
        0,
        15 + Math.floor(x * 0.36),
        1,
        1,
        Math.ceil((12 - x) * 0.33),
        x > 8 ? "aqua" : "blue",
      );
    }
  }
  return b;
}
function skiff() {
  const b = new Body(new V(), 0.35);
  b.box(-1, 0, -7, 3, 3, 12, "night");
  b.box(-1, 3, -4, 3, 1, 4, "pink");
  for (let x = -7; x <= 7; x++) {
    b.box(x, 0, Math.abs(x) - 4, 1, 1, 5, Math.abs(x) % 4 ? "ruby" : "white");
    if (Math.abs(x) === 5) b.put(x, 0, 6, "hot");
  }
  return b;
}
function comet() {
  const b = new Body(new V(), 0.62);
  for (let x = -4; x <= 4; x++)
    for (let y = -4; y <= 4; y++)
      for (let z = -4; z <= 4; z++)
        if (Math.hypot(x, y, z) < 4.2)
          b.put(x, y, z, (x + y + z) % 3 ? "ice" : "aqua");
  for (let x = -2; x <= 2; x++) b.cells.get(key(x, 0, 3))!.oreId = 602;
  return b;
}
export function seedLife(bodies: Map<string, Body>) {
  for (let i = 0; i < 5; i++) {
    const b = new Body(new V((i % 2 ? 1 : -1) * 26, -5, -616 - i * 452), 0.88);
    const rand = rng(83 * i + 53);
    for (let x = -8; x <= 8; x++)
      for (let y = -7; y <= 7; y++)
        for (let z = -7; z <= 7; z++) {
          const d = Math.hypot(x, y, z);
          if (d < 6 + rand() * 1.8)
            b.put(x, y, z, d < 4 ? "orange" : rand() > 0.25 ? "rock" : "deep");
        }
    for (let x = -2; x <= 2; x++) {
      b.put(x, -1, 4, "amber");
      b.cells.get(key(x, -1, 4))!.oreId = 601;
    }
    bodies.set("outcrop" + i, b);
    const meteor = new Body(b.p.clone().add(new V(0, 48, 36)), 0.59);
    meteor.box(-1, -1, -1, 3, 3, 3, "orange");
    meteor.put(0, 0, 2, "hot");
    bodies.set("meteor" + i, meteor);
  }
  for (let i = 0; i < 35; i++) bodies.set("cloud" + i, cloud(i));
  for (let i = 0; i < 5; i++) bodies.set("whale" + i, whale(i));
  for (let i = 0; i < 10; i++) bodies.set("raider" + i, skiff());
  for (let i = 0; i < 6; i++) bodies.set("comet" + i, comet());
}
const up = new V(0, 1, 0),
  bank = new V(0, 0, 1),
  roll = new Quaternion();
export function migration(id: string, b: Body, t: number) {
  if (id.startsWith("whale")) {
    const i = +id.slice(5),
      a = t * 0.087 + i;
    b.p.set(
      54 * Math.sin(a),
      18 + 3 * Math.cos(a * 3),
      -565 - i * 483 + 37 * Math.cos(a),
    );
    b.q
      .setFromAxisAngle(up, a - Math.PI / 2)
      .multiply(roll.setFromAxisAngle(bank, 0.23 * Math.sin(a * 3)));
  } else if (id.startsWith("raider")) {
    const i = +id.slice(6),
      g = Math.floor(i / 2),
      a = t * 0.45 + g + (i % 2) * 0.34;
    b.p.set(
      39 * Math.sin(a),
      11 + 4 * Math.cos(2 * a) + (i % 2) * 3,
      -714 - g * 467 + 32 * Math.cos(a),
    );
    b.q
      .setFromAxisAngle(up, a - Math.PI / 2)
      .multiply(roll.setFromAxisAngle(bank, 0.48 * Math.sin(a)));
  } else if (id.startsWith("comet")) {
    const i = +id.slice(5),
      a = t * 0.18 + i * 1.46;
    b.p.set(
      62 * Math.sin(a),
      -11 + 3 * Math.cos(a),
      -365 - i * 435 + 56 * Math.cos(a),
    );
    b.q.setFromAxisAngle(up, a - Math.PI / 2);
  } else return false;
  return true;
}
// Stepped basalt, glowing coral and suspended crystal roots along the ravine.
export function garden(b: Body, side: number, j: number) {
  const rand = rng(314 + j + side * 17);
  for (let n = 0; n < 9; n++) {
    const z = 4 + Math.floor(rand() * 8),
      x = side * (Math.floor(rand() * 15) - 8);
    const top = Math.floor(rand() * 16) - 9;
    for (let u = -3; u <= 3; u++)
      for (let w = -3; w <= 3; w++) {
        const d = Math.hypot(u, w);
        if (d > 2.9 + rand()) continue;
        const y = top - Math.floor(0.42 * d),
          h = 2 + Math.floor((4 - d) * 1.55 + rand() * 2);
        b.box(x + u, y - h, z + w, 1, h, 1, rand() < 0.33 ? "deep" : "rock");
        b.put(x + u, y, z + w, rand() < 0.3 ? "mint" : "leaf");
        if (rand() < 0.16) {
          const size = 1 + Math.floor(rand() * 3);
          b.box(
            x + u,
            y + 1,
            z + w,
            1,
            size,
            1,
            rand() > 0.5 ? "rose" : "mint",
          );
          b.put(x + u, y + size + 1, z + w, rand() > 0.5 ? "hot" : "pink");
        }
        if (rand() < 0.12) b.box(x + u, y - h - 2, z + w, 1, 3, 1, "aqua");
      }
  }
}
