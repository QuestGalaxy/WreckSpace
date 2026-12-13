import { Vector3 as V } from "three";
import { Body, rng, tree, type M } from "./vox";
import type { Game } from "./game";
import type { View } from "./render";
import { note } from "./audio";
export const frontier = [
  [
    "Magma Rift",
    "Lava vents",
    "Amber",
    "Avoid red eruptions. Break the veins.",
    17,
    36,
    -125,
  ],
  [
    "Frost Haven",
    "Ice tunnel",
    "Prism",
    "Break the ice wall. The tunnel restores your shield.",
    42,
    20,
    -125,
  ],
  [
    "Eden Sky",
    "Sky garden",
    "Prism",
    "Fly through the ring to attract loot.",
    67,
    39,
    -125,
  ],
  [
    "Void Abyss",
    "Gravity well",
    "Nova",
    "Boost out of the dark pull. Mine purple rocks.",
    84,
    72,
    -125,
  ],
  [
    "Neon City",
    "Night Race",
    "Amethyst",
    "Pass three gates in order for 100 credits each.",
    33,
    74,
    -125,
  ],
  [
    "Storm Core",
    "Ion storm",
    "Nova",
    "Tap the bolt before lightning strikes to catch its charge.",
    55,
    63,
    -125,
  ],
  [
    "Solara",
    "Lost treasure",
    "Nova",
    "Find the treasure inside the gold ring.",
    50,
    49,
    -125,
  ],
] as const;
const hues: M[][] = [
  ["ruby", "deep", "amber", "orange"],
  ["steel", "blue", "aqua", "ice"],
  ["rock", "deep", "aqua", "grass"],
  ["deep", "night", "nova", "pink"],
  ["blue", "night", "pink", "ice"],
  ["steel", "deep", "nova", "aqua"],
  ["gold", "rock", "nova", "hot"],
];
export function islands(i: number) {
  const [base, bed, ore, cap] = hues[i - 6],
    r = rng(818 + i),
    bs: Body[] = [];
  for (let j = 0; j < 14; j++) {
    const side = j % 2 ? 1 : -1,
      x = side * (12 + r() * 6),
      y = j < 2 ? -1 : r() * 12 - 7;
    const b = new Body(
      new V(x, y, -145 - 6 * Math.floor(j / 2) - r() * 9),
      j < 4 ? 0.72 : 0.56,
    );
    b.zone = i;
    for (let a = -10; a <= 10; a++)
      for (let z = -9; z <= 9; z++) {
        const d = Math.hypot(a, z * 1.1),
          t = Math.round(3 + Math.cos(z * 0.6) + Math.sin(a * 0.75) + r());
        if (d > 8 + r() * 1.6) continue;
        for (let h = Math.floor(-10 + d * 0.86 + r() * 2); h <= t; h++) {
          const vein =
            Math.abs(h + 1 - 2 * Math.sin(a * 0.48 + z * 0.32)) < 1.15;
          b.put(
            a,
            h,
            z,
            h >= t - 1 ? cap : vein && r() < 0.8 ? ore : r() < 0.4 ? bed : base,
          );
        }
        if (r() < 0.045) b.box(a, t + 1, z, 1, 1 + Math.floor(r() * 5), 1, ore);
      }
    if (i === 8 || i === 12) {
      tree(b, 0, 3, 0, 7);
      for (let k = 0; k < 14; k++) {
        const x = Math.floor(r() * 12 - 6),
          z = Math.floor(r() * 10 - 5);
        b.box(x, 4, z, 1, 2, 1, "leaf");
        b.put(x, 6, z, k % 3 ? "rose" : "hot");
      }
    }
    if (i === 7)
      for (let k = 0; k < 6; k++)
        b.box(
          k - 3,
          -12 + Math.floor(r() * 4),
          0,
          1,
          7,
          1,
          k % 2 ? "aqua" : "ice",
        );
    if (i === 6)
      for (let k = 0; k < 12; k++)
        b.box(k - 6, 4, 0, 1, 1 + Math.floor(r() * 4), 1, "deep");
    if (i === 10)
      for (let a = -4; a <= 4; a += 4) {
        const h = 7 + Math.floor(r() * 16);
        b.box(a, 4, -1, 4, h, 5, "night");
        for (let k = 5; k < h + 4; k += 2)
          b.box(a, k, 4, 3, 1, 1, k % 3 ? "pink" : "ice");
        b.box(a, 4 + h, 1, 1, 4, 1, "hot");
      }
    bs.push(b);
  }
  const hero = new Body(new V(0, 2.45, -151), 0.54);
  hero.zone = i;
  if (![8, 10, 12].includes(i)) {
    for (let x = -13; x <= 13; x++)
      for (let y = -12; y <= 12; y++)
        for (let z = -10; z <= 10; z++) {
          const tube = Math.hypot(x, y + 3);
          if (i === 9) {
            const cluster = Math.hypot(
              (Math.abs(x) - 8) * 0.95,
              y - 3 * Math.sign(x),
              z,
            );
            if (cluster < 4.6 + r())
              hero.put(
                x,
                y,
                z,
                cluster < 3.6 || r() < 0.17 ? ore : r() < 0.6 ? base : bed,
              );
            continue;
          }
          if (i === 11) {
            const ring = Math.abs(Math.hypot(x, y) - 10);
            if (
              Math.hypot(ring, z) < 1.8 ||
              Math.hypot(x, y, z) < 4.3 + r() ||
              (Math.abs(y - x) < 2 && z === 0)
            )
              hero.put(
                x,
                y,
                z,
                ring < 1 ? cap : ring < 3 ? bed : r() < 0.58 ? ore : "blue",
              );
            continue;
          }
          const d =
            i === 6
              ? Math.hypot(x * 0.89, y * 1.32, z * 1.2)
              : Math.hypot(x, y, z);
          if (
            d > 11.3 + Math.sin(x * 0.64 + z) * 0.64 + r() ||
            (tube < 7 && (z < 7 || (i === 7 && z < 8)))
          )
            continue;
          const seam = Math.abs(y + 2 * Math.sin(x * 0.5 + z * 0.26)) < 1.2;
          hero.put(
            x,
            y,
            z,
            tube < 7
              ? i === 7 && r() < 0.5
                ? "ice"
                : r() < 0.46
                  ? ore
                  : base
              : seam
                ? ore
                : d < 9
                  ? bed
                  : r() < 0.6
                    ? base
                    : cap,
          );
        }
    bs.push(hero);
  }
  return bs;
}
export const portal = (n: number) => new V(0, 0, -143 - 17 * n);
export class Encounter {
  earned = 0;
  hazard = 0;
  update(g: Game, i: number, t: number, dt: number) {
    this.hazard = Math.max(0, this.hazard - dt);
    if (
      i === 7 &&
      Math.abs(g.pos.z + 151) < 6 &&
      Math.hypot(g.pos.x, g.pos.y) < 4
    )
      g.hp = Math.min(100, g.hp + dt * 10);
    if (i === 9) {
      const d = new V(-6, 8, -163).sub(g.pos);
      if (!g.dash && d.length() < 38)
        g.pos.addScaledVector(d.normalize(), dt * 3);
    }
    if (i === 6 || i === 11) {
      const phase = t % 6;
      if (phase > 4 && phase < 4.1 && !this.hazard) {
        this.hazard = 3;
        if (i === 11 && g.pull) {
          g.arcade.rapid = 7;
          g.arcade.bonus += 90;
          g.arcade.notify("Ion charge • Rapid fire +90");
          note(330, 1800, 0.6);
        } else if (Math.abs(g.pos.x) < 4 && !g.dash && !g.hurt) {
          g.hp = Math.max(1, g.hp - 10);
          g.hurt = 1;
          g.arcade.notify("Shield −10");
        }
      }
    }
    if ([8, 10, 12].includes(i)) {
      const max = i === 10 ? 3 : 1;
      if (this.earned < max && portal(this.earned).distanceTo(g.pos) < 4.6) {
        this.earned++;
        note(440, 1290, 0.45);
        g.arcade.bonus += 100;
        if (i === 8) g.pull = 8;
        if (i === 12)
          for (let j = 0; j < 8; j++)
            g.add(g.pos.clone().add(new V(Math.sin(j) * 6, 2, -7)), "nova");
        g.arcade.notify(
          i === 8
            ? "Nature magnet +100"
            : i === 12
              ? "Solar treasure +100"
              : "Gate " + this.earned + "/3 • +100",
        );
      }
    }
  }
  draw(g: Game, v: View, i: number, clock: number, reduce: boolean) {
    const { cubes, lights, stones } = v,
      t = reduce ? 0 : clock,
      [, , ore, cap] = hues[i - 6];
    const p = new V();
    for (let n = 0; n < 132; n++) {
      const a = n * 2.4 + t * 0.025;
      p.set(34 * Math.sin(a), 17 * Math.cos(a * 2.05), -120 - n * 0.62);
      cubes.addOne(p, cap, 0.04 + (n % 4) * 0.035, a);
      if (n % 9 === 0) lights.addOne(p, ore, 2.3, 0, 0.65);
    }
    if ([8, 10, 12].includes(i))
      for (let k = this.earned; k < (i === 10 ? 3 : 1); k++) {
        const o = portal(k);
        for (let n = 0; n < 68; n++) {
          const a = (n * Math.PI) / 34 + t * 0.15;
          p.set(5 * Math.sin(a), 5 * Math.cos(a), 0).add(o);
          cubes.addOne(p, n % 4 ? ore : "hot", 0.38, a);
          if (n % 3 === 0) lights.addOne(p, ore, 2.4, 0, 0.65);
        }
      }
    if (i === 8 || i === 6)
      for (const side of [-1, 1])
        for (let n = 0; n < 135; n++) {
          const y = (n * 0.27 + t * 7) % 23;
          p.set(
            side * (9.5 + Math.sin(n * 3) * 0.78),
            0.6 - y,
            -149 + Math.cos(n) * 1.2,
          );
          cubes.addOne(p, i === 8 ? "ice" : "orange", 0.33, 0, 0.9, 1.1);
          if (n % 6 === 0) lights.addOne(p, ore, 2.4, 0, 0.54);
        }
    if (i === 9) {
      for (let n = 0; n < 180; n++) {
        const a = n * 2.4 + t,
          r = 4 + (n % 37) * 0.13;
        p.set(
          -6 + Math.sin(a) * r,
          8 + Math.cos(a) * r * 0.25 + Math.sin(a) * r * 0.3,
          -163 + Math.cos(a) * r,
        );
        cubes.addOne(p, n % 3 ? "nova" : "hot", 0.31, a);
        lights.addOne(p, ore, 1.6, 0, 0.58);
      }
      stones.addOne(p.set(-6, 8, -163), "night", 5, t * 0.1);
    }
    if (i === 6 || i === 11) {
      const u = clock % 6;
      if (u > 2.7 && u < 4.6)
        for (let n = 0; n < 66; n++) {
          p.set(
            Math.sin(n * 0.64 + Math.floor(t * 9)) * 0.5,
            14 - n * 0.39,
            g.pos.z - 10,
          );
          const active = u > 4 && !reduce;
          cubes.addOne(p, cap, active ? 0.64 : 0.12, n);
          lights.addOne(p, ore, active ? 4 : 1.4, 0, active ? 0.58 : 0.28);
        }
    }
  }
}
