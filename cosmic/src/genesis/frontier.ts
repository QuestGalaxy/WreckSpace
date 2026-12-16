import { garden, seedLife, migration } from "./ecology";
import { Vector3 as V, Quaternion } from "three";
import { Body, tree, rng, key, type M } from "../vox";
import { crystal, house, island, tower } from "../world";

export const planetZ = -3000;
export const radiusScale = 4;
export const valleyStart = planetZ + 217;
export const valleyExit = planetZ + 116;
export const hazards = [-985, -1890, -2525];
export function weather(z: number) {
  const distance = Math.min(...hazards.map((c) => Math.abs(z - c)));
  return Math.max(0, Math.min(1, (92 - distance) / 48));
}

function lamp(b: Body, x: number, y: number, z: number) {
  b.box(x, y, z, 1, 3, 1, "wood");
  b.put(x, y + 3, z, "hot");
}
function crane(b: Body, x: number, y: number, z: number) {
  b.box(x - 2, y, z - 2, 5, 2, 5, "steel");
  b.box(x - 1, y + 2, z - 1, 3, 10, 3, "gold");
  b.box(x - 9, y + 12, z - 1, 13, 1, 3, "orange");
  for (let i = -8; i < 3; i++) b.put(x + i, y + 13 + (i & 1), z, "gold");
  b.box(x - 9, y + 5, z, 1, 8, 1, "night");
  b.box(x - 10, y + 4, z - 1, 3, 3, 3, "wood");
  b.box(x - 9, y + 4, z - 1, 1, 3, 3, "amber");
  b.box(x - 2, y + 9, z + 2, 5, 3, 2, "blue");
}
export function observatory(b: Body, x: number, y: number, z: number) {
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++) {
      const r = Math.hypot(i, j);
      if (r > 6) continue;
      const h = Math.round(Math.sqrt(36 - r * r));
      b.box(x + i, y, z + j, 1, 5, 1, "white");
      b.put(x + i, y + 3, z + j, "red");
      b.box(x + i, y + 5, z + j, 1, h + 1, 1, i % 4 && j % 4 ? "blue" : "ice");
    }
  b.box(x, y + 11, z, 1, 4, 1, "white");
  b.put(x, y + 15, z, "hot");
}
function flora(b: Body, x: number, y: number, z: number, rand: () => number) {
  for (let j = 0; j < 7; j++) {
    const a = x + Math.floor(rand() * 6) - 3,
      c = z + Math.floor(rand() * 4) - 2;
    if (!b.cells.has(key(a, y - 1, c))) continue;
    b.put(a, y, c, "leaf");
    if (rand() > 0.4) b.put(a, y + 1, c, rand() < 0.5 ? "rose" : "hot");
  }
}
export function terraces(b: Body) {
  const rand = rng(37);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = 16 - i * 15,
        x = side * (33 + i * 4),
        y = 2 + i * 5;
      for (let u = -10; u <= 10; u++)
        for (let v = -10; v <= 10; v++) {
          const d = Math.hypot(u, v);
          if (d > 10 + rand()) continue;
          const h = Math.floor(2 + (11 - d) * 1.25 + rand() * 4);
          b.box(x + u, y - h, z + v, 1, h, 1, rand() > 0.6 ? "slate" : "rock");
          b.put(x + u, y, z + v, rand() > 0.4 ? "grass" : "lime");
          if (rand() < 0.07)
            b.box(
              x + u,
              y - h - 3,
              z + v,
              1,
              3,
              1,
              rand() > 0.5 ? "mint" : "aqua",
            );
        }
      if (side < 0 || i === 2) {
        house(b, x, y + 1, z);
        tree(b, x + side * 6, y, z - 1, 6 + i, true);
      } else if (i === 1) crane(b, x + 2, y + 1, z);
      else
        for (let j = 0; j < 3; j++) {
          b.box(
            x - 4 + j * 4,
            y + 1,
            z,
            3,
            3 + (j % 2) * 3,
            3,
            j % 2 ? "wood" : "steel",
          );
          b.box(x - 3 + j * 4, y + 1, z + 2, 1, 3 + (j % 2) * 3, 1, "gold");
        }
      for (const u of [-5, 4]) lamp(b, x + u, y + 1, z + 5);
      flora(b, x, y + 1, z + 6, rand);
    }
  }
  for (let z = -36; z <= 36; z++)
    for (let i = 0; i < 3; i++) {
      if ((Math.abs(z) + i) % 12 === 4)
        for (const side of [-1, 1]) b.put(i * side, 2, z, "aqua");
    }
  for (const side of [-1, 1]) {
    for (let z = -40; z <= 40; z += 8) lamp(b, 9 * side, 2, z);
    for (const z of [-19, 18]) flora(b, side * 13, 2, z + 5, rand);
  }
}

function freighter(i: number) {
  const b = new Body(new V(), 0.38 + (i % 3) * 0.05);
  b.box(-4, 0, -11, 9, 3, 22, "white");
  b.box(-4, 0, -12, 9, 1, 25, "steel");
  b.box(-3, 3, -11, 7, 3, 5, "white");
  b.box(-3, 4, -12, 7, 1, 5, "ice");
  b.box(0, 6, -10, 1, 3, 1, "slate");
  b.put(0, 9, -10, "hot");
  for (const x of [-3, 1]) {
    for (const z of [-5, 0, 5]) {
      b.box(x, 3, z, 3, 3, 4, i % 2 ? "orange" : "gold");
      b.box(x, 3, z + 1, 3, 3, 1, "wood");
    }
    b.box(x, 0, 11, 3, 3, 2, "night");
    b.box(x, 1, 13, 3, 2, 1, "aqua");
  }
  return b;
}
function moon(i: number) {
  const b = new Body(new V(), i ? 1.12 : 1.5);
  const rand = rng(i + 81);
  for (let x = -14; x <= 14; x++)
    for (let y = -14; y <= 14; y++)
      for (let z = -14; z <= 14; z++) {
        const r = Math.hypot(x, y, z);
        if (
          r > 13.7 + rand() * 0.6 ||
          y > 10 ||
          Math.hypot(x + 4, y - 3, z - 13) < 4
        )
          continue;
        b.put(
          x,
          y,
          z,
          y === 10 ? "grass" : rand() < 0.28 ? "slate" : i ? "rock" : "grey",
        );
      }
  if (i) observatory(b, 0, 11, 0);
  else crane(b, 1, 11, 0);
  return b;
}

function miningPort(i: number) {
  const s = i % 2 ? 1 : -1;
  const b = island(new V(s * 32, -5, -555 - i * 385), 0.86, 17, i % 3 === 1);
  if (i % 3 === 0) {
    crane(b, 3, 1, 0);
    b.box(-10, 1, -3, 7, 6, 7, "slate");
    b.box(-11, 6, -4, 9, 2, 9, "red");
    b.box(-9, 3, 4, 5, 2, 1, "hot");
  } else if (i % 3 === 1) observatory(b, 0, 1, 0);
  else {
    tower(b, 4, -2);
    house(b, -6, 1, 2);
  }
  tree(b, 9, 1, 4, 4, true);
  for (const x of [-10, -6, 7]) crystal(b, x, 1, 8, 4, "aqua");
  for (const z of [-7, 0, 7]) lamp(b, -s * 12, 1, z);
  return b;
}
function ruin(i: number) {
  const b = new Body(new V(i % 2 ? -19 : 22, 1, -714 - i * 467), 0.74);
  const rand = rng(36 + i);
  for (let z = -9; z <= 10; z++)
    for (let x = -10; x <= 10; x++) {
      if (rand() * 0.4 + Math.hypot(x, z) / 11 > 1.14) continue;
      b.box(x, -3, z, 1, 4, 1, "slate");
      if ((x === -8 || x === 8) && z % 3 === 0)
        b.box(x, 0, z, 1, 2 + Math.floor(rand() * 9), 1, "white");
      if (rand() < 0.16) b.put(x, 1, z, rand() > 0.33 ? "steel" : "orange");
    }
  b.box(-4, 1, -3, 9, 3, 6, "steel");
  b.box(-3, 4, -4, 7, 1, 7, "red");
  b.box(-2, 2, 3, 5, 1, 1, "amber");
  for (let x = -2; x <= 2; x++)
    b.cells.get(key(x, 2, 3))!.oreId = 600 + (i % 4);
  b.q.setFromAxisAngle(new V(0, 0, 1), i * 0.47 - 0.69);
  return b;
}

function canyon(side: number, j: number) {
  const b = new Body(
    new V(
      side * (24 + (side === 1 ? j * 3 : 0)),
      side * (j - 1) * 3,
      planetZ + 198 - 28 * j,
    ),
    1.1,
  );
  const rand = rng(540 + side + j * 55);
  for (let z = -13; z < 13; z++)
    for (let u = -10; u <= 12; u++) {
      const x = u * side;
      const slope = Math.round(2 * Math.sin(z * 0.35 + j * 2) + rand() * 1.5);
      if (u < -8 + slope) continue;
      // Scalloped flanks and sight lines between isolated stacks.
      if (Math.hypot(z - 7 * side, u - 2) < 5.8 + j * 0.52) continue;
      if (Math.abs(z) > 8 && u > 2 + 3 * Math.sin(z * 0.5 + j)) continue;
      // Taper the mouths of the pass and give each bank its own profile.
      if (
        j === 0 &&
        z >
          5 + Math.sin(u * 0.63 + side) * 2.3 + rand() * 3 - Math.abs(u) * 0.27
      )
        continue;
      if (j === 2 && z < -10 + Math.sin(u * 0.7 + side) * 2.2 + rand() * 2)
        continue;
      let y =
        (u < -4 + slope ? -6 : u < 3 + slope ? 3 : 10) +
        Math.round(2 * Math.sin(z * 0.2 + j) + rand() * 1.3);
      if (Math.abs(z) < 3 && u < 4) y = 6 + j;
      const bottom =
        -15 +
        Math.round(
          rand() * 3 + Math.abs(u) * 0.57 + Math.cos(z * 0.46 + side) * 3,
        );
      if (Math.abs(z) > 4)
        y += Math.round(
          4 * Math.sin(z * 0.39 + side + j) + 1.6 * Math.cos(u * 0.52),
        );
      for (let k = bottom; k <= y; k++) {
        if (Math.hypot(z + 7, k + 1) < 3.5 && u < 5) continue;
        const m: M =
          k === y || k === y - 1
            ? rand() > 0.6
              ? "lime"
              : "grass"
            : Math.hypot(z + 7, k + 1) < 4
              ? "amber"
              : rand() < 0.2
                ? "deep"
                : rand() < 0.4
                  ? "light"
                  : "rock";
        b.put(x, k, z, m);
      }
      if ((z === 3 || z === -9) && u === 7) tree(b, x, y, z, 5, true);
      if (u === 2 && z === -5) tree(b, x, y, z, 4);
      if (u === -4 && z === 4) crystal(b, x, y, z, 3, "pink");
      if (rand() < 0.045)
        b.box(
          x,
          y,
          z,
          1,
          Math.ceil(rand() * 3),
          1,
          rand() > 0.5 ? "mint" : "rose",
        );
    }
  garden(b, side, j);
  const m: M = j === 1 && side < 0 ? "orange" : "aqua";
  for (let z = -1; z <= 1; z++) {
    if (side === 1) b.box(-11 * side, 6 + j, z, 14, 1, 1, m);
    if (side === -1) b.box(-2, 6 + j, z, 14, 1, 1, m);
    b.box(-11 * side, -14, z, 1, 21 + j, 1, m);
  }
  for (let x = -4; x <= 4; x++)
    for (let z = -4; z <= 4; z++) {
      const r = Math.hypot(x, z);
      if (r > 4.3) continue;
      const u = (-11 + x) * side;
      b.box(u, -21 + Math.floor(r), z, 1, 6 - Math.floor(r), 1, "deep");
      b.put(u, -15, z, r > 3.3 ? "rock" : m);
    }
  return b;
}
function arch() {
  const b = new Body(new V(0, 0, planetZ + 180), 1);
  for (let x = -22; x <= 22; x++) {
    const y = Math.floor(14 - Math.pow(x / 6, 2) + 1.6 * Math.sin(x * 0.28));
    const pendant = Math.floor(1.7 + 1.35 * Math.sin(x * 0.84));
    b.box(x, y - pendant, -3, 1, 4 + pendant, 7, "rock");
    if (x % 5 === 1) b.box(x, y - pendant - 2, 1, 1, 3, 1, "amber");
    if (x % 3 !== 0)
      b.box(x, y + 1, 4, 1, 3, 1, x % 4 === 0 ? "light" : "rock");
    if (x % 4 === 2) b.box(x, y + 5, 2, 1, 2, 1, "pink");
    b.box(x, y + 4, -3, 1, 1, 7, "grass");
    if (x % 3 === 0) b.box(x, y + 2, 4, 1, 3, 1, "leaf");
    if (x === -11 || x === 14) tree(b, x, y + 5, 0, 4);
  }
  return b;
}
function glider(i: number) {
  const b = new Body(new V(), 0.26);
  b.box(-1, 0, -3, 3, 2, 7, "blue");
  for (const sign of [-1, 1]) {
    for (let x = 2; x < 8; x++)
      b.box(
        x * sign,
        Math.floor((x * x) / 15),
        x - 5,
        1,
        1,
        8 - x,
        x === 7 ? "pink" : i % 2 ? "mint" : "ice",
      );
    b.put(sign, 1, -3, "hot");
  }
  b.box(0, 0, 4, 1, 1, 6, "rose");
  b.put(0, 0, 10, "pink");
  return b;
}
export function populate(list: Map<string, Body>) {
  for (let j = 0; j < 3; j++)
    for (const side of [-1, 1])
      list.set("cliff" + side + ":" + j, canyon(side, j));
  seedLife(list);
  list.set("arch", arch());
  for (let i = 0; i < 25; i++) list.set("ray" + i, glider(i));
  for (let i = 0; i < 2; i++) list.set("moon" + i, moon(i));
  for (let i = 0; i < 7; i++) list.set("port" + i, miningPort(i));
  for (let i = 0; i < 5; i++) list.set("ruin" + i, ruin(i));
  for (let i = 0; i < 12; i++) list.set("cargo" + i, freighter(i));
}
const up = new V(0, 1, 0),
  bank = new V(0, 0, 1);
export function traffic(id: string, b: Body, t: number) {
  if (migration(id, b, t)) return true;
  if (id === "hoist") {
    b.p.set(21 + 2 * Math.sin(0.43 * t), 5 + 0.9 * Math.sin(0.8 * t), -28);
    return true;
  }
  if (id.startsWith("crew")) {
    const i = +id.slice(4),
      side = i % 2 ? -1 : 1,
      bot = i % 3 === 0;
    const phase = t * 0.51 + i * 2;
    b.p.set(
      side * (bot ? 6.7 : 4.17),
      bot
        ? -2.4 + 0.32 * Math.sin(phase * 4)
        : -4.13 + 0.031 * Math.sin(t * 11 + i),
      -22 - i * 1.41 + 3.2 * Math.sin(phase),
    );
    b.q.setFromAxisAngle(
      up,
      Math.PI * (0.5 + 0.5 * Math.tanh(5 * Math.cos(phase))),
    );
    return true;
  }
  if (id.startsWith("sprite")) {
    const i = Number(id.slice(6)),
      side = i < 12 ? -1 : 1;
    const a = t * 0.44 + i * 0.18,
      r = 4 + (i % 4) * 0.56;
    b.p.set(
      side * 11 + r * Math.cos(a),
      1 + side * 2 + Math.sin(a * 3) + (i % 3),
      -1332 - (i % 2) * 38 + r * Math.sin(a),
    );
    b.q.setFromAxisAngle(up, -a + Math.PI);
    return true;
  }
  if (id.startsWith("cirrus")) {
    const i = Number(id.slice(6)),
      rand = rng(i + 125);
    b.p.set(
      (i - 4) * 24 + 6 * Math.sin(t * 0.048 + i),
      -36 - rand() * 13 + Math.sin(0.08 * t + i),
      -99 - rand() * 62,
    );
    return true;
  }
  if (id.startsWith("cargo")) {
    const i = Number(id.slice(5)),
      group = Math.floor(i / 3),
      j = i % 3;
    const a = t * 0.077 + group * 2 + j * 0.32;
    if (!group) {
      b.p.set(
        30 + Math.sin(a) * 12,
        4 + j * 3 + 6 * (1 - Math.cos(a)),
        -63 + Math.cos(a) * 33 - j * 9,
      );
      b.q.setFromAxisAngle(up, a - Math.PI / 2);
    } else {
      const z = -450 - ((t * 8 + group * 710 + j * 17) % 2220);
      b.p.set(
        (group % 2 ? 1 : -1) * (13 + j * 5 + Math.sin(a) * 2),
        6 + 3 * Math.cos(a) + j,
        z,
      );
      b.q.setFromAxisAngle(up, 0.1 * Math.cos(a));
    }
    return true;
  }
  if (id.startsWith("ray")) {
    const i = Number(id.slice(3)),
      group = Math.floor(i / 5),
      j = i % 5;
    const a = t * 0.23 + group * 2 + j * 0.12;
    b.p.set(
      24 * Math.sin(a) + j * 2 - 4,
      10 + 2 * Math.sin(3 * a) + j * 0.9,
      -640 - 499 * group + 36 * Math.cos(a) + Math.abs(j - 2) * 5,
    );
    b.q
      .setFromAxisAngle(up, a - Math.PI / 2)
      .multiply(
        new Quaternion().setFromAxisAngle(bank, 0.38 * Math.cos(3 * a)),
      );
    return true;
  }
  if (id.startsWith("moon")) {
    const i = Number(id.slice(4)),
      a = t * 0.033 + i * Math.PI;
    b.p.set(
      152 * Math.cos(a),
      66 * Math.sin(a + 0.8),
      planetZ - 38 + 149 * Math.sin(a),
    );
    b.q.setFromAxisAngle(up, -a);
    return true;
  }
  return false;
}
