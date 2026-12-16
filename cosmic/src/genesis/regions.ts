import { observatory } from "./frontier";
import { Vector3 as V } from "three";
import { Body, rng, tree, key, type M } from "../vox";
import { house, crystal, island } from "../world";

// A region is a stretch of the flight corridor, not a separate level.
export const regions = [
  { name: "Haven Prime", z: 0, top: "grass", stone: "rock", gem: "amber" },
  { name: "Solaris", z: -465, top: "gold", stone: "slate", gem: "hot" },
  { name: "Eden", z: -760, top: "leaf", stone: "wood", gem: "mint" },
  { name: "Frostveil", z: -1015, top: "white", stone: "steel", gem: "ice" },
  { name: "Prism Reef", z: -1350, top: "mint", stone: "rock", gem: "aqua" },
  { name: "Emberfall", z: -1630, top: "ruby", stone: "night", gem: "orange" },
  { name: "Neon Drift", z: -1880, top: "steel", stone: "night", gem: "pink" },
  { name: "The Abyss", z: -2135, top: "night", stone: "deep", gem: "nova" },
  {
    name: "Ancient Echo",
    z: -2460,
    top: "cream",
    stone: "slate",
    gem: "amber",
  },
  { name: "Honeycore", z: -2830, top: "grass", stone: "rock", gem: "amber" },
] as const;

export function regionAt(z: number) {
  return regions.reduce((a, b) =>
    Math.abs(z - b.z) < Math.abs(z - a.z) ? b : a,
  );
}
function cap(b: Body, x: number, y: number, z: number, r: number) {
  b.box(x, y, z, 1, r + 3, 1, "wood");
  for (let i = -r; i <= r; i++)
    for (let k = -r; k <= r; k++) {
      const d = Math.hypot(i, k);
      if (d > r) continue;
      const h = Math.floor(Math.sqrt(r * r - d * d) * 0.68);
      b.box(x + i, y + r + 2, z + k, 1, h + 1, 1, "mint");
      b.put(x + i, y + r + 1, z + k, Math.abs(i * k) % 3 ? "cream" : "hot");
      b.put(x + i, y + r + 3 + h, z + k, d > r * 0.7 ? "aqua" : "leaf");
    }
}
function spire(b: Body, x: number, y: number, z: number, h: number, gem: M) {
  b.box(x - 2, y, z - 2, 5, h, 5, "slate");
  for (let j = 1; j < h; j += 3) b.box(x - 2, y + j, z - 2, 5, 1, 5, gem);
  b.box(x - 1, y + h, z - 1, 3, 2, 3, "white");
  b.box(x, y + h + 2, z, 1, 3, 1, gem);
}
function summit(index: number, side: number, step: number) {
  const zone = regions[index],
    r = rng(919 + index * 351 + side * 57 + step);
  const reef = index === 4;
  const b = new Body(
    new V(
      side * (reef ? 23 + 3 * Math.sin(step * 2 + side) : 41 + r() * 22),
      reef ? 4 + step * 4 + (side < 0 ? 4 : -2) : -4 + r() * 19,
      zone.z + step * 34,
    ),
    reef ? 0.79 : 1.13,
  );
  const width = reef ? 17 : 12;
  for (let x = -width; x <= width; x++)
    for (let z = -width; z <= width; z++) {
      const radius =
        Math.hypot(x, z * 0.95) +
        Math.sin(x * 0.59) * 1.5 +
        Math.sin(z * 0.74 + side);
      if (radius > width - r() * 1.3) continue;
      const level = Math.floor((width - radius) / 3);
      const y =
        Math.min(0, level - 3) * 3 +
        (reef
          ? Math.round(
              2 * Math.sin(x * 0.29 + step) + 1.6 * Math.sin(z * 0.37 + side),
            )
          : 0);
      const depth = Math.floor(4 + level * 3 + r() * 4);
      b.box(x, y - depth, z, 1, depth, 1, r() < 0.27 ? "deep" : zone.stone);
      b.put(x, y, z, zone.top);
      if (r() < 0.08) b.box(x, y - depth - 3, z, 1, 4, 1, zone.gem);
      if (reef && r() < 0.037) {
        const h = 2 + Math.floor(r() * 4);
        b.box(x, y + 1, z, 1, h, 1, "rose");
        for (const a of [-1, 1]) {
          b.box(x + a, y + h - 1, z, 1, 2, 1, "rose");
          b.put(x + a, y + h + 1, z, r() < 0.6 ? "pink" : "hot");
        }
      } else if (r() < 0.13) {
        const h = Math.ceil(r() * 3);
        b.box(x, y + 1, z, 1, h, 1, reef ? "rose" : zone.top);
        b.put(x, y + h + 1, z, reef && r() > 0.46 ? "pink" : zone.gem);
      }
    }
  if (reef) {
    cap(b, -side * 5, -2, 0, step === -1 && side < 0 ? 7 : 4);
    cap(b, 6, -2, 4, 3);
    for (const x of [-9, -7, 9])
      crystal(b, x, -4, 6, 5, side < 0 ? "aqua" : "pink");
  } else if (index === 6) {
    for (const x of [-5, 1, 6])
      spire(b, x, -4, 0, 9 + Math.floor(r() * 15), zone.gem);
  } else if (index === 2) {
    for (const x of [-6, 0, 6])
      tree(b, x, -3, 0, 8 + Math.round(r() * 5), true);
  } else if (index === 8) {
    for (const x of [-6, 6]) b.box(x - 1, -5, -1, 3, 16, 3, "cream");
    b.box(-7, 10, -1, 15, 3, 3, "gold");
    b.box(-5, 10, 2, 11, 1, 1, "amber");
  } else if (index === 5) {
    for (let j = 0; j < 8; j++) {
      const w = 8 - j;
      b.box(-w, j, -w, 2 * w + 1, 1, 2 * w + 1, "deep");
      b.box(-1, j, -w, 3, 1, 2, "orange");
    }
    b.box(-1, 8, -1, 3, 1, 3, "amber");
  } else {
    for (const x of [-6, -3, 1, 5])
      crystal(b, x, -3, 1, 5 + Math.round(r() * 8), zone.gem);
  }
  return b;
}
function bridge() {
  const b = new Body(new V(0, 0, -1350), 0.74);
  const rand = rng(984);
  for (let x = -37; x <= 37; x++)
    for (let z = -5; z <= 5; z++) {
      const y = Math.round(
        16 - 0.009 * x * x + 2 * Math.sin(x * 0.15) + 0.65 * Math.cos(z * 0.61),
      );
      const depth =
        3 +
        Math.floor(
          rand() * 2 + Math.abs(x) * 0.07 + Math.cos(x * 0.44 + z * 0.26),
        );
      if (Math.abs(z) > 3 && Math.sin(x * 0.29 + z * 0.42) > 0.48) continue;
      b.box(x, y - depth, z, 1, depth, 1, rand() > 0.4 ? "rock" : "deep");
      b.put(x, y, z, rand() > 0.33 ? "mint" : "aqua");
      if (rand() < 0.21) {
        b.box(x, y + 1, z, 1, 2, 1, "rose");
        b.put(x, y + 3, z, rand() < 0.48 ? "hot" : "pink");
      }
    }
  for (const x of [-15, 11, 19])
    crystal(b, x, 13, 1, 6, x < 0 ? "aqua" : "pink");
  return b;
}
export function landmarks(bodies: Map<string, Body>) {
  jewels(bodies);
  const random = rng(871);
  for (let i = 0; i < 18; i++) {
    const reef = i < 12;
    const b = island(
      new V(
        (i % 2 ? 1 : -1) * (7 + random() * 38),
        -16 + random() * 23,
        (reef ? -1406 : -110) - random() * 102,
      ),
      0.49 + random() * 0.38,
      5 + (i % 5),
    );
    if (i % 3) cap(b, 0, 0, 0, 3);
    else tree(b, 0, 0, 0, 5, true);
    if (i % 4 === 0) b.box(2, -17, 1, 1, 18, 1, "aqua");
    bodies.set("atoll" + i, b);
  }
  // Luminous reef shoals circle the garden terraces.
  for (let i = 0; i < 24; i++) {
    const b = new Body(new V(), 0.104);
    b.box(-1, 0, -2, 3, 2, 5, i % 3 ? "mint" : "rose");
    b.box(0, 1, -1, 1, 2, 3, "hot");
    b.box(-2, 0, 3, 5, 1, 1, "pink");
    b.put(0, 0, -3, "jet");
    bodies.set("sprite" + i, b);
  }
  // Broken cumulus ledges below the harbour, never a flat horizon.
  for (let i = 0; i < 9; i++) {
    const r = rng(i + 125);
    const b = new Body(
      new V((i - 4) * 24, -36 - r() * 13, -99 - r() * 62),
      1.65,
    );
    for (let j = 0; j < 9; j++) {
      const w = 3 + Math.floor(r() * 5),
        u = Math.floor(r() * 17) - 8,
        v = Math.floor(r() * 7) - 3;
      for (let x = -w; x <= w; x++)
        for (let z = -3; z <= 3; z++) {
          const h = Math.round(
            Math.sqrt(Math.max(0, w * w - x * x - z * z * 3)),
          );
          if (h === 0) continue;
          b.box(x + u, -1, z + v, 1, h, 1, "cloud");
          b.put(x + u, h - 1, z + v, "haze");
        }
    }
    bodies.set("cirrus" + i, b);
  }
  bodies.set("skybridge", bridge());
  for (const side of [-1, 1]) {
    for (let j = 1; j < 9; j++) {
      if (j === 4)
        for (const i of [-1, 0, 1])
          bodies.set("reef" + side + ":" + i, summit(j, side, i));
      else bodies.set("summit" + j + ":" + side, summit(j, side, 0));
    }
    const ledge = new Body(new V(side * 11, side === 1 ? 0 : -6, -1381), 0.43);
    for (let x = -12; x <= 12; x++)
      for (let z = -11; z <= 11; z++) {
        const d = Math.hypot(x, z);
        if (d > 11) continue;
        const h = Math.ceil(14 - d);
        ledge.box(x, -h, z, 1, h, 1, "rock");
        ledge.put(x, 0, z, "grass");
      }
    if (side === 1) observatory(ledge, 0, 1, -2);
    else cap(ledge, 1, 1, 0, 5);
    ledge.box(-2, 1, 0, 4, 1, 13, "aqua");
    ledge.box(-2, -33, 12, 4, 35, 1, "aqua");
    bodies.set("falls" + side, ledge);
  }
}
// Radiant peaks behind the port flank the traffic corridor.
export function harbor(b: Body) {
  const rand = rng(107);
  for (const sign of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const cx = sign * (23 + Math.floor(rand() * 13)),
        cz = -14 - k * 8,
        top = 8 + k * 3 + (sign < 0 ? 6 : 0);
      for (let i = -11; i <= 11; i++)
        for (let z = -9; z <= 9; z++) {
          const d = Math.hypot(i, z);
          if (d > 10 + rand()) continue;
          const y = top - Math.floor(d / 3) * 2;
          b.box(
            cx + i,
            -8,
            cz + z,
            1,
            y + 8,
            1,
            rand() < 0.45 ? "rock" : "slate",
          );
          b.put(cx + i, y, cz + z, rand() > 0.4 ? "grass" : "lime");
          if (rand() < 0.054) b.put(cx + i, y + 1, cz + z, "hot");
        }
      if (k % 2 === 0) tree(b, cx, top, cz, 5, true);
      else house(b, cx, top + 1, cz);
    }
    for (let j = 0; j < 9; j++) {
      const x = sign * (10 + j),
        z = 26 + Math.round(4 * Math.sin(j * 0.31));
      b.box(x, -11 - (j % 4), z, 1, 7 + (j % 4), 1, j % 3 ? "aqua" : "ice");
    }
  }
}

// Jewel clusters are separate, shootable bodies. Each cluster contains one reward.
export function jewels(list: Map<string, Body>) {
  for (const side of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const reef = i >= 3;
      const center = reef
        ? new V(side * (10 + (i % 2) * 2), -3 + (i % 3) * 2, -1306 - i * 8)
        : new V(side * (10 + i * 3), -5.2 + i * 0.26, -12 - i * 4);
      const b = new Body(center, reef ? 0.63 : 0.48);
      const color = i % 3 === 1 ? "pink" : "aqua";
      b.box(-1, -3, -1, 3, 7, 3, color);
      b.box(-side * 2, -2, -1, 1, 3, 2, "ice");
      b.box(side * 2, -2, 0, 2, 4, 2, color);
      b.cells.get(key(0, 1, 1))!.oreId = color === "pink" ? 603 : 602;
      b.q.setFromAxisAngle(new V(1, 0, side).normalize(), 0.28 + i * 0.054);
      list.set("jewel" + side + ":" + i, b);
    }
  const moon = new Body(new V(13, 6, -1496), 0.69);
  for (let x = -13; x <= 13; x++)
    for (let y = -13; y <= 13; y++)
      for (let z = -13; z <= 13; z++) {
        const d = Math.hypot(x, y, z);
        if (d > 13) continue;
        moon.put(
          x,
          y,
          z,
          y > 7
            ? "ice"
            : Math.sin(y * 0.94 + x * 0.2) + Math.sin(z * 0.38) > 0.55
              ? "blue"
              : "steel",
        );
      }
  list.set("reefMoon", moon);
}
