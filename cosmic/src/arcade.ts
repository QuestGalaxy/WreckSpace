import { Vector3 as V } from "three";
import { Body, rng } from "./vox";

export const modules = [
  { name: "Ion drive", description: "Boost more often", cost: 400 },
  { name: "Magnetic field", description: "Wider pickup range", cost: 550 },
  { name: "Cube launcher", description: "Fire cubes faster", cost: 650 },
];
export class Arcade {
  levels = [0, 0, 0];
  cores = 0;
  nova() {
    this.cores++;
    const left = this.cores % 3;
    if (left) {
      this.notify("Nova core  " + left + "/3");
      return false;
    }
    this.rapid = Math.max(this.rapid, 10);
    this.bonus += 300;
    this.notify("NOVA • Rapid fire + magnet • +300", 2.6);
    return true;
  }
  chain = 0;
  comboLeft = 0;
  bonus = 0;
  slow = 0;
  rapid = 0;
  message = "";
  timer = 0;
  gates = Array.from({ length: 20 }, (_, i) => ({
    p: new V(
      (i % 2 ? 1 : -1) * (i % 3 === 0 ? 5 : 2.8),
      Math.sin(i * 3.7) * 1.6,
      -(i === 6 ? 119 : 13 + i * 19.5),
    ),
    kind: i % 3,
    used: false,
  })).filter((g) => ![42, 150, 285].some((z) => Math.abs(z + g.p.z) < 14));
  notify(text: string, sec = 1.45) {
    this.message = text;
    this.timer = sec;
  }
  hit() {
    this.chain = this.comboLeft > 0 ? Math.min(this.chain + 1, 12) : 1;
    this.comboLeft = 2.25;
    this.bonus += Math.max(0, this.chain - 1) * 2;
  }
  tick(dt: number, p: V) {
    this.comboLeft = Math.max(0, this.comboLeft - dt);
    this.rapid = Math.max(0, this.rapid - dt);
    this.timer = Math.max(0, this.timer - dt);
    for (const gate of this.gates) {
      if (gate.used || gate.p.distanceToSquared(p) > 2.15 ** 2) continue;
      gate.used = true;
      return gate.kind;
    }
  }
}
// Sealed side passages. Carving the plug exposes the geode beyond it.
export function caves(zone: number) {
  const seed = rng(1991 + zone),
    result: Body[] = [];
  const zs = [[-18, -64], [-97, -190], [-237, -326], [-367]][zone];
  for (const [i, z] of zs.entries()) {
    const side = (zone + i) % 2 ? -1 : 1;
    const b = new Body(
      new V(side * (z === -18 ? 9.4 : 13.8), z === -18 ? -2.2 : 1.45, z),
      z === -18 ? 0.32 : 0.54,
    );
    for (let x = -10; x <= 10; x++)
      for (let y = -10; y <= 10; y++)
        for (let l = -8; l <= 8; l++) {
          const r = Math.hypot(x, y),
            d = Math.hypot(x, y, l * 1.16);
          if (d > 9.1 + seed() * 1.45) continue;
          if (r < 6 && (l < 3 || l > 4)) continue;
          const rare = r < 6.7 && l < 2 && l > -4;
          b.put(
            x,
            y,
            l,
            rare
              ? seed() < 0.15
                ? "nova"
                : "pink"
              : r < 6
                ? Math.abs(x) + Math.abs(y) < 3
                  ? "amber"
                  : seed() < 0.35
                    ? "rock"
                    : "deep"
                : y > 7
                  ? "mint"
                  : d < 8
                    ? "slate"
                    : seed() < 0.16
                      ? "light"
                      : "rock",
          );
        }
    result.push(b);
  }
  // Small floating caches sit above the automatic cruise line, within the reticle.
  for (const z of [[-26, -75], [-109, -184, -213], [-254, -318, -343], [-383]][
    zone
  ]) {
    const b = new Body(new V(0, 2.45, z), 0.32);
    b.cache = true;
    for (let x = -3; x <= 3; x++)
      for (let y = -3; y <= 3; y++)
        for (let d = -3; d <= 3; d++) {
          if (Math.abs(x) + Math.abs(y) + Math.abs(d) > 4) continue;
          const core = x === 0 && y === 0;
          b.put(
            x,
            y,
            d,
            core && d === 0
              ? "nova"
              : core && d > 1
                ? "amber"
                : Math.abs(x) === 2 && Math.abs(y) === 2
                  ? "aqua"
                  : y > 1
                    ? "mint"
                    : seed() > 0.6
                      ? "light"
                      : "rock",
          );
        }
    result.push(b);
  }
  return result;
}
export function upgrade(levels: number[], cash: number, index: number) {
  const part = modules[index],
    level = levels[index];
  if (!part || level >= 3 || cash < part.cost * (level + 1)) return cash;
  levels[index]++;
  return cash - part.cost * (level + 1);
}
