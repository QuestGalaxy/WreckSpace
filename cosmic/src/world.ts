import { honey, Body, tree, rng, M } from "./vox";
import { Vector3 as V } from "three";
import type { Ore } from "./economy";
export const centers = [-42, -150, -285, -425];
export function island(p: V, s: number, r: number, reef = false) {
  const b = new Body(p, s),
    rand = rng(421 + r);
  for (let x = -r; x <= r; x++)
    for (let z = -r; z <= r; z++) {
      const d = Math.hypot(x, z * 1.13) / r;
      if (d > 1 + rand() * 0.06) continue;
      if (r === 41 && z >= 14) continue;
      const h = Math.floor(
        r * (1 - d) * (r === 41 ? 0.36 : 0.72) + 2 + rand() * 3,
      );
      for (let y = 0; y >= -h; y--)
        b.put(
          x,
          y,
          z,
          !y
            ? reef
              ? "mint"
              : rand() < 0.4
                ? "lime"
                : "grass"
            : y === -h && rand() < 0.06
              ? "aqua"
              : y < -h * 0.7
                ? "deep"
                : rand() < 0.23
                  ? "light"
                  : "rock",
        );
    }
  // Broken ledges, hanging roots and geode veins around the rim.
  if (r < 40)
    for (let j = 0; j < 78; j++) {
      const a = (2 * Math.PI * j) / 78,
        x = Math.round(Math.cos(a) * (r - 1)),
        z = Math.round((Math.sin(a) * (r - 1)) / 1.13);
      const h = Math.round(rand() * 5) + 3;
      b.box(x, -h, z, 2, h, 2, rand() > 0.6 ? "rock" : "deep");
      b.box(x, -1, z, 2, 2, 2, reef ? "mint" : "grass");
      if (j % 3 === 0)
        b.box(x, -h - 2, z, 1, 3, 1, reef ? (j % 2 ? "aqua" : "pink") : "ice");
      if (j % 4 === 0) b.put(x, 1, z, reef ? "rose" : "lime");
    }
  return b;
}
export function house(b: Body, x: number, y: number, z: number) {
  b.box(x - 3, y, z - 2, 7, 5, 5, "cream");
  b.box(x - 1, y, z + 1, 2, 3, 2, "wood");
  for (const s of [-2, 2]) b.box(x + s, y + 2, z + 3, 1, 2, 1, "hot");
  for (let a = 0; a < 4; a++)
    b.box(x - 4 + a, y + 5 + a, z - 3, 9 - a * 2, 1, 7, a % 2 ? "ruby" : "red");
  b.box(x + 2, y + 6, z - 1, 1, 4, 1, "white");
}
export function tower(b: Body, x: number, z: number, mill = false) {
  b.box(x - 2, 1, z - 2, 5, 10, 5, "white");
  for (let i = 0; i < 8; i++) {
    const r = [3, 4, 5, 5, 5, 5, 4, 2][i];
    b.box(
      x - r,
      10 + i,
      z - r,
      r * 2 + 1,
      1,
      r * 2 + 1,
      i < 2 || i >= 5 ? (i === 6 ? "white" : "red") : "ice",
    );
  }
  b.box(x, 18, z, 1, 4, 1, "steel");
  b.put(x, 22, z, "hot");
  if (mill) b.box(x - 1, 8, z + 2, 3, 3, 2, "ruby");
}
export function crystal(b: Body, x: number, y: number, z: number, h: number, m: M) {
  b.box(x, y, z, 2, h, 2, m);
  b.box(x + 2, y, z + 1, 1, Math.ceil(h * 0.55), 1, "ice");
  b.box(x - 1, y, z + 2, 1, Math.ceil(h * 0.38), 1, "aqua");
}
export function build(zone: number, add: (p: V, m: Ore) => void) {
  const rand = rng(zone + 792),
    list: Body[] = [],
    Z = centers[zone];
  if (zone === 1) list.push(honey());
  if (zone === 0) {
    const l = island(new V(-17, 1, -22), 0.54, 17),
      r = island(new V(18, 0.3, -26), 0.59, 17);
    list.push(l, r);
    tree(l, -9, 1, 3, 7, true);
    tree(l, 9, 1, -6, 4, true);
    for (let y = 1; y <= 14; y++) {
      const radius = y <= 8 ? 7 : Math.sqrt(49 - (y - 8) ** 2);
      for (let i = -7; i <= 7; i++)
        for (let k = -7; k <= 7; k++)
          if (Math.hypot(i, k) < radius)
            l.put(
              i + 1,
              y,
              k - 2,
              y <= 8
                ? y % 4 < 2
                  ? "red"
                  : "white"
                : i % 4 === 0 || y === 10
                  ? "ice"
                  : "blue",
            );
    }
    l.box(-1, 1, 5, 5, 5, 1, "night");
    l.box(0, 2, 6, 3, 3, 1, "hot");
    l.box(-1, 1, 7, 6, 1, 8, "aqua");
    l.box(-1, 0, 15, 6, 1, 2, "aqua");
    for (const x of [-7, 6]) {
      r.box(x - 2, 1, -5, 5, 11, 5, "white");
      for (let j = 0; j < 4; j++)
        r.box(x - 3 + j, 11 + j, -6, 7 - j * 2, 1, 7, "red");
    }
    for (const x of [-7, 6]) {
      r.box(x - 1, 1, 0, 3, 4, 1, "wood");
      r.box(x - 1, 5, 0, 3, 2, 1, "hot");
      r.box(x - 2, 7, 0, 5, 1, 1, "red");
    }
    for (let i = 0; i < 16; i++) {
      const x = Math.round(rand() * 24 - 12),
        z = Math.round(rand() * 15 - 7);
      if (Math.abs(x) > 7) crystal(l, x, 1, z, Math.ceil(rand() * 3), "ice");
    }
    r.box(-7, 0, 3, 13, 1, 9, "ice");
    tree(r, 11, 1, 2, 5, true);
    // Lantern gardens on the island rims.
    for (const b of [l, r]) {
      for (let n = 0; n < 23; n++) {
        const a = n * 0.31,
          x = Math.round(14 * Math.cos(a)),
          z = Math.round(12 * Math.sin(a));
        if (Math.abs(x) < 5) continue;
        b.box(x, 1, z, 1, 1 + (n % 2), 1, "leaf");
        b.put(x, 2 + (n % 2), z, n % 3 ? "orange" : "hot");
      }
    }
    const ring = new Body(new V(0, 0, Z), 0.5);
    ring.fixed = true;
    for (let x = -15; x <= 15; x++)
      for (let y = -15; y <= 15; y++) {
        const d = Math.hypot(x, y);
        if (d >= 11 && d < 14.5)
          ring.box(
            x,
            y,
            -1,
            1,
            1,
            3,
            d < 12
              ? "aqua"
              : Math.abs(x * y) % 7 === 0
                ? "gold"
                : d > 13.8
                  ? "steel"
                  : "white",
          );
      }
    list.push(ring);
    for (let i = 0; i < 19; i++)
      add(
        new V(
          Math.sin(i * 0.36) * 5,
          2 + Math.cos(i * 0.3) * 1.5,
          -8 - i * 2.2,
        ),
        "amber",
      );
  }
  if (zone === 2) {
    for (let side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const b = island(
          new V(
            side * [17, 21, 19][i],
            [-2, 4.1, -1.5][i] + side * 1.25,
            Z + [12, 1, -18][i],
          ),
          0.53,
          16,
          true,
        );
        list.push(b);
        for (let j = 0; j < 53; j++) {
          const x = Math.round(rand() * 23 - 12),
            z = Math.round(rand() * 17 - 8);
          b.box(
            x,
            1,
            z,
            1,
            1 + Math.floor(rand() * 3),
            1,
            j % 2 ? "rose" : "pink",
          );
          if (j % 7 === 0)
            crystal(
              b,
              x,
              1,
              z,
              Math.floor(rand() * 6 + 3),
              j % 3 ? "aqua" : "pink",
            );
        }
        for (let k = 0; k < 17; k++) {
          const x = Math.round(Math.cos(k * 0.4) * 13),
            z = Math.round(Math.sin(k * 0.4) * 12);
          b.box(x, 1, z, 1, 2, 1, "rose");
          b.box(x - 1, 3, z, 3, 1, 1, "rose");
          b.put(x + 1, 4, z, "pink");
          b.put(x - 1, 4, z, "hot");
        }
        const h = i === 1 ? 8 : 4;
        const trunk = side === -1 && i === 1 ? 7 : 0;
        b.box(trunk - 1, 1, -3, 3, h, 3, "cream");
        for (let y = 0; y < 5; y++) {
          const r = 5 - y;
          b.box(
            trunk - r,
            h + y,
            -2 - r,
            2 * r + 1,
            1,
            2 * r + 1,
            y === 0 ? "hot" : y === 4 ? "aqua" : "mint",
          );
        }
      }
    }
    for (let j = 0; j < 24; j++) {
      for (const side of [-1, 1])
        add(
          new V(
            side * (8 + rand() * 6),
            0.9 + rand() * 2.9,
            Z + 6 - rand() * 15,
          ),
          (["pink", "aqua", "amber", "aqua"] as Ore[])[j % 4],
        );
    }
    const lookout = island(new V(10, 2.5, Z - 26), 0.43, 13, true);
    tower(lookout, 0, 0);
    for (let i = -5; i <= 5; i++)
      for (let k = -5; k <= 5; k++) {
        const q = 25 - i * i - k * k;
        if (q >= 0)
          lookout.put(
            i,
            17 + Math.floor(Math.sqrt(q)),
            k,
            i % 3 && k % 3 ? "blue" : "ice",
          );
      }
    lookout.box(6, 1, 4, 1, 14, 1, "gold");
    lookout.put(6, 15, 4, "hot");
    lookout.box(-3, 1, 5, 3, 1, 8, "aqua");
    tree(lookout, -6, 1, 2, 4);
    list.push(lookout);
    const bridge = new Body(new V(0, 0, Z - 7), 0.56);
    for (let x = -31; x <= 31; x++) {
      const y = Math.round(21 - 0.013 * x * x + Math.sin(x * 0.23) * 1.2);
      const depth = Math.floor(2 + rand() * 2 + (x / 15) ** 2);
      bridge.box(x, y - depth, -3, 1, depth, 7, "rock");
      bridge.box(
        x,
        y - depth,
        4,
        1,
        Math.floor(rand() * depth) + 1,
        1,
        x % 4 ? "rock" : "light",
      );
      if (x % 2 === 0) bridge.box(x, y + 1, 3, 1, 1, 1, x % 6 ? "rose" : "hot");
      bridge.box(x, y, -4, 1, 1, 9, "mint");

      if (x % 3 === 0)
        bridge.box(x, y + 1, 2, 1, Math.floor(rand() * 4 + 1), 1, "pink");
      if (x % 11 === 0) crystal(bridge, x, y + 1, 0, 4, "ice");
    }
    list.push(bridge);
    for (const side of [-1, 1]) {
      const b = island(new V(side * 12, -3.15, Z + 22), 0.32, 14, true);
      for (let j = 0; j < 30; j++) {
        const x = Math.round(rand() * 17 - 9),
          z = Math.round(rand() * 13 - 7),
          h = 2 + Math.floor(rand() * 4);
        if (j % 6 === 0) crystal(b, x, 1, z, h + 4, j % 4 ? "pink" : "aqua");
        else {
          b.box(x, 1, z, 1, h, 1, "rose");
          b.box(x - 1, h, z, 3, 1, 1, "nova");
          b.put(x - 1, h + 1, z, "hot");
          b.put(x + 1, h + 1, z, "pink");
        }
      }
      list.push(b);
    }
  }
  if (zone === 3) {
    const b = island(new V(0, -1.65, Z), 0.46, 41);
    b.fixed = true;
    list.push(b);
    b.box(-11, -2, 13, 23, 2, 23, "steel");
    for (const s of [-1, 1]) {
      b.box(10 * s, -1, 35, 2, 2, 1, "gold");
      b.box(23 * s, -2, 13, 3, 2, 1, "ice");
      for (let i = 0; i < 4; i++)
        b.box(12 * s, 2 + i * 2, 8, 3, 2, 1, i === 1 ? "ice" : "white");
    }
    b.box(-11, 0, -16, 23, 1, 52, "slate");
    for (let z = -16; z <= 35; z++) {
      for (const side of [-1, 1]) {
        b.put(side * 10, 1, z, z % 3 ? "aqua" : "white");
        if (z > 9 && z % 10 < 5) b.box(side * (z % 10), 0, z, 1, 1, 2, "aqua");
        if (z % 6 === 0) b.box(side * 11, 1, z, 1, 2, 1, "hot");
      }
    }
    for (let x = -18; x <= 18; x++) {
      const h = Math.min(18, 25 - Math.abs(x)),
        lo = Math.abs(x) <= 10 ? Math.min(14, 19 - Math.abs(x)) : 1;
      for (let y = lo; y <= h; y++) {
        b.box(
          x,
          y,
          -14,
          1,
          1,
          22,
          y === lo && Math.abs(x) <= 10
            ? "steel"
            : y >= h - 1
              ? "red"
              : "white",
        );
        b.put(x, y, 8, y >= h - 1 || y <= lo + 1 ? "red" : "white");
      }
      if (Math.abs(x) <= 3) b.box(x, 16, 9, 1, 2, 1, "ice");
    }
    b.box(-12, 1, -15, 25, 15, 1, "night");
    for (const side of [-1, 1]) {
      b.box(11 * side, 1, -12, 1, 10, 19, "slate");
      b.box(side < 0 ? -16 : 13, 4, 9, 4, 3, 1, "steel");
      b.box(side < 0 ? -15 : 14, 5, 10, 2, 2, 1, "ice");
      for (let j = -12; j < 9; j += 5) {
        b.box(10 * side, 1, j, 1, 8, 1, "gold");
        b.box(8 * side, 9, j, 1, 2, 1, "hot");
        b.box(6 * side, 12, j, 1, 1, 1, "ice");
      }
    }

    for (const x of [-7, -3, 3, 7]) b.box(x, 1, -14, 1, 2, 1, "hot");
    for (let i = -12; i < 8; i += 5)
      for (const s of [-1, 1]) {
        b.box(s * 9, 2, i, 1, 1, 2, "hot");
        b.box(s * 3, 13, i, 2, 1, 2, "aqua");
      }
    for (const x of [-10, 10])
      for (let k = 0; k < 7; k++) {
        b.put(x, 1, 4 + k * 5, "steel");
        b.put(x, 2, 4 + k * 5, "ice");
      }
    for (let j = -12; j <= 10; j += 3) b.box(-1, 12, j, 3, 1, 1, "mint");
    // Cargo lift, crane truss and recessed runway lighting.
    for (let j = 0; j < 13; j++) {
      b.put(32 + j, 14, 1, "gold");
      b.put(32 + j, 12 + Math.abs((j % 4) - 2), 1, "orange");
    }
    b.box(33, 7, 2, 4, 3, 2, "red");
    b.box(34, 8, 4, 2, 1, 1, "ice");
    b.box(36, 1, 3, 1, 10, 1, "orange");
    for (let x = -39; x < 40; x++) {
      const height = Math.floor(3 + 6 * (1 - Math.abs(x) / 41) + rand() * 5);
      b.box(x, -height, 14, 1, height, 1, x % 3 ? "deep" : "rock");
      if (Math.abs(x) > 11) {
        b.box(x, 0, 14, 1, 1, 1, x < 0 ? "lime" : "steel");
        if (x % 5 === 0) b.box(x, -height - 2, 14, 1, 5, 1, "ice");
        if (x % 6 === 0) b.box(x, 1, 14, 1, 2, 1, "hot");
      }
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const x = side * (12 + j * 5);
        b.box(x, -2, 15, 2, 2, 1, "steel");
        b.put(x, -1, 16, "ice");
      }
      for (let j = 0; j < 3; j++) {
        for (let k = 0; k < 5; k++) b.put(side * k, 1, 15 + j * 7 + k, "mint");
      }
    }
    for (const x of [-38, -30, -21, -15]) {
      b.box(x, 1, 11, 3, 2, 2, "leaf");
      b.box(x + 1, 3, 11, 1, 2, 1, "mint");
      b.put(x, 3, 11, "hot");
    }
    tower(b, 25, 1);
    for (const x of [20, 23, 26, 29]) b.box(x, 12, 7, 1, 3, 1, "steel");
    b.box(24, 1, 4, 3, 5, 1, "hot");
    for (const x of [30, 35, 38]) {
      b.box(x - 1, 1, 8, 3, 3, 3, "wood");
      b.box(x, 1, 11, 1, 3, 1, "orange");
    }
    for (const x of [-38, -28, -21, -15])
      tree(b, x, 3 + ((x + 38) >> 2), 5, 7, true);
    for (let j = 0; j < 4; j++) {
      const x = -33 + j * 4,
        z = 10 - j * 8;
      b.box(x - 5, 1, z - 5, 11, 1 + j * 4, 11, "rock");
      b.box(x - 5, 2 + j * 4, z - 5, 11, 1, 11, "grass");
      house(b, x, 3 + j * 4, z);
      tree(b, x - 4, 3 + j * 4, z - 3, 5);
    }
    b.box(34, 1, 1, 2, 10, 2, "gold");
    b.box(32, 11, 1, 14, 2, 2, "gold");
    for (let j = 0; j < 5; j++) b.put(36 + j, 6 + j, 1, "gold");
    for (let i = 0; i < 12; i++) {
      const x = Math.round(rand() * 60 - 30);
      crystal(b, x, -9 - Math.floor(rand() * 7), 12, 8, "steel");
    }
  }
  // Small waypoints break up the long approaches.
  for (let j = 0; j < (zone === 3 ? 2 : 4); j++) {
    const x = (j % 2 ? 1 : -1) * (17 + rand() * 13);
    const c = island(
      new V(x, j % 3 === 0 ? -7 : rand() * 9 - 3, Z + 58 - j * 7),
      0.31,
      9,
      zone === 2,
    );
    if (zone === 2) crystal(c, 0, 1, 0, 9, "pink");
    else tree(c, 0, 1, 0, 4, zone === 0);
    list.push(c);
  }
  return list;
}
