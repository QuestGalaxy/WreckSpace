import { Vector3 as V, Quaternion } from "three";
import { Titans } from "./titans";
import { Body, honey, rng, key, type M } from "./vox";
import { terrain, origin } from "./massif";
import { build } from "./world";
import { input, keys } from "./input";
import { hum, note } from "./audio";
import type { Game } from "./game";
import type { View } from "./render";

export const regions = [
  "HONEYCORE PRIME",
  "PRISM REEF",
  "MAGMA RIFT",
  "FROZEN KINGDOM",
  "SUNSET PORT",
];
export const ammo = ["Frost", "Magma", "Gravity", "Gold", "Titan"];
export const colors: M[] = ["ice", "orange", "pink", "gold", "red"];
const veins: M[] = ["amber", "aqua", "nova", "ice", "hot"];
const clamp = (v: number, r: number) => Math.min(r, Math.max(-r, v));

export function landscape(stage: number) {
  const rand = rng(717 + stage),
    island = honey();
  island.p.copy(origin);
  island.s = stage === 1 ? 0.45 : 0.66;
  // Continuous mineral bridge. Every cell, including the innermost vein, can be mined.
  for (let x = -9; x <= 9; x++)
    for (let z = -6; z <= 6; z++) {
      const height = Math.floor(
        3 + Math.abs(x) * 0.45 - Math.abs(z) * 0.32 + rand() * 1.6,
      );
      for (let y = -height; y <= height; y++) {
        const seam = Math.abs(y + Math.sin(x * 0.73 + z * 0.42) * 1.6);
        island.put(
          x,
          y,
          z,
          seam < height * 0.76 && (z < 5 || seam < 1.2)
            ? rand() < 0.6
              ? "amber"
              : "orange"
            : rand() < 0.33
              ? "deep"
              : "rock",
        );
      }
    }
  // Fractured strata, recessed facets and exposed crystalline seams.
  for (const a of [...island.cells.values()]) {
    const u = Math.abs(a.x);
    if (u > 7 && u < 24 && a.z >= 4 && a.y < 6 && a.y > -8) {
      const ridge =
        Math.sin(0.61 * a.x + 0.73 * a.z) +
        0.65 * Math.cos(a.y * 0.78 - a.x * 0.24);
      const band = Math.abs(a.y + 1.3 - 0.26 * (u - 11) + ridge);
      if (band < 2.45 && u < 17 && a.z < 8)
        island.put(a.x, a.y, a.z, rand() > 0.42 ? "amber" : "orange");
      else if (a.z >= 7 && ridge > 1.04) island.erase(key(a.x, a.y, a.z));
      else if (a.z > 6 && a.m === "rock" && ridge < -0.7)
        island.put(a.x, a.y, a.z + 1, rand() < 0.35 ? "light" : "rock");
    }
  }
  if (stage === 2 || stage === 3) {
    island.s = stage === 3 ? 0.53 : 0.59;
    for (const [k, c] of island.cells) if (c.y > 7) island.erase(k);
    for (const side of [-1, 1]) {
      if (stage === 2) {
        // A stepped volcanic cone with a molten caldera and descending lava channels.
        for (let h = 0; h <= 10; h++) {
          const radius = 11 - Math.floor(h * 0.8);
          for (let i = -radius; i <= radius; i++)
            for (let z = -radius; z <= radius; z++) {
              const d = Math.hypot(i, z);
              if (d > radius) continue;
              const lava =
                (h === 10 && d < 2.6) ||
                (Math.abs(i - Math.round(Math.sin(h * 0.61 + side) * 2)) <
                  1.4 &&
                  z > 0 &&
                  d > radius - 1.6);
              island.put(
                16 * side + i,
                h + 6,
                z,
                lava ? "amber" : rand() < 0.22 ? "rock" : "slate",
              );
            }
        }
      } else {
        // Parapets and three different heights of faceted ice spires.
        island.box(side * 17 - 9, 6, -3, 19, 6, 8, "slate");
        for (let i = -9; i <= 9; i += 2)
          island.box(side * 17 + i, 12, 4, 1, 2, 1, "slate");
        for (const x of [10, 17, 24]) {
          const h = x === 17 ? 18 : 12;
          for (let y = 6; y <= h; y++) {
            const r = y === h || y === h - 1 ? 3 : 2;
            island.box(
              x * side - r,
              y,
              -r + 2,
              2 * r + 1,
              1,
              2 * r + 1,
              "slate",
            );
            if (y % 3 === 1) island.put(x * side, y, r + 2, "amber");
          }
          for (let j = 0; j < 7; j++) {
            const r = 3 - Math.floor(j * 0.5);
            island.box(
              x * side - r,
              h + 1 + j,
              2 - r,
              r * 2 + 1,
              1,
              r * 2 + 1,
              j % 2 ? "deep" : "amber",
            );
          }
        }
      }
    }
  }
  for (const c of island.cells.values()) {
    if (stage === 0) continue;
    const bright = c.m === "amber" || c.m === "orange";
    if (stage === 1)
      c.m = bright
        ? rand() < 0.7
          ? "aqua"
          : "pink"
        : c.m === "grass" || c.m === "leaf"
          ? "mint"
          : c.m === "lime"
            ? "pink"
            : c.m;
    if (stage === 2)
      c.m = bright
        ? rand() < 0.28
          ? "amber"
          : "orange"
        : c.m === "grass" || c.m === "lime"
          ? "ruby"
          : c.m === "leaf"
            ? "orange"
            : c.m === "rock"
              ? "slate"
              : "deep";
    if (stage === 3)
      c.m = bright
        ? "aqua"
        : c.m === "rock"
          ? "blue"
          : c.m === "deep"
            ? "steel"
            : c.m === "slate"
              ? "white"
              : c.m === "leaf"
                ? "ice"
                : "cream";
  }
  let bg: Body[] = [];
  if (stage === 1 || stage === 4) {
    const port = stage === 4;
    bg = build(port ? 3 : 2, () => {}).filter(
      (b) => b.p.z < (port ? -390 : -260),
    );
    for (const b of bg) b.p.z += port ? 391 : 245;
  } else {
    bg = terrain(stage === 0 ? 0 : stage === 2 ? 2 : 1).filter(
      (_, i) => i >= 4,
    );
    if (!stage) {
      bg.at(-1)!.p.set(-70, 23, -89);
      bg.at(-1)!.s = 0.95;
    }
    for (const b of bg)
      if (stage === 3)
        for (const a of b.cells.values())
          a.m = a.m === "rock" ? "steel" : a.m === "mint" ? "white" : "ice";
  }
  if (stage !== 1) {
    const clouds = new Body(new V(0, 0, -75), 1.31);
    for (let i = 0; i < 54; i++) {
      const x = Math.round(rand() * 112 - 56),
        y = Math.round(-36 + 0.006 * x * x + rand() * 5),
        r = 2 + Math.floor(rand() * 6);
      for (let j = -r; j <= r; j++)
        for (let k = 0; k <= Math.sqrt(r * r - j * j); k++)
          clouds.put(
            x + j,
            y + k,
            i % 5,
            k > r * 0.65 ? "haze" : k > r * 0.23 ? "cloud" : "dusk",
          );
    }
    bg.push(clouds);
  }
  const core = new Body(origin.clone().add(new V(0, 0, -2)), 0.42);
  for (let x = -5; x <= 5; x++)
    for (let y = -5; y <= 5; y++)
      for (let z = -5; z <= 5; z++)
        if (Math.hypot(x, y, z) < 5.2)
          core.put(x, y, z, rand() > 0.23 ? veins[stage] : "hot");
  return { bg, island, core };
}

export class Prime extends Titans {
  ammo = 0;
  power = 0;
  split = false;
  clean = true;
  riches = 0;
  chill = 0;
  gravity = 0;
  pullPoint = new V();
  next?: ReturnType<typeof landscape>;
  island!: Body;
  heart!: Body;
  aim = new V();
  manual = false;
  hpMax = 1;
  initial = 0;
  get color() {
    return veins[this.stage];
  }
  get remaining() {
    return this.stage === 4
      ? Math.min(1, -(this.island.p.z + 6) / 28)
      : this.split
        ? (this.hp / this.hpMax) * 0.45
        : 0.45 + (0.55 * this.bridge()) / this.initial;
  }
  get open() {
    return this.stage !== 1 || !this.split || this.clock % 4 < 3;
  }
  get hint() {
    if (this.transition)
      return this.retry
        ? "Recharging shield"
        : this.clean
          ? "Perfect pass +250"
          : "Gate open";
    if (this.stage === 4)
      return Math.abs(this.aim.x) > 2.8
        ? this.aim.x > 0
          ? "← Align with runway"
          : "Align with runway →"
        : "Approach runway • Boost with »";
    if (this.warning)
      return this.stage % 2 ? "Dodge up or down" : "Dodge sideways";
    if (!this.open) return "Prism closed • Mine side veins";

    if (this.ammo === 4)
      return this.power >= 0.82
        ? "Titan ready • Release"
        : "Titan • Charge and release";
    if (this.split) return "Break the core or mine side veins";
    return [
      "Hold fire • Drag to steer",
      "Cut the crystal bridge",
      "Cool lava with Frost",
      "Melt ice with Magma",
    ][this.stage];
  }
  bridge() {
    let n = 0;
    for (let y = -7; y <= 7; y++)
      for (let z = -7; z <= 7; z++)
        if (this.island.cells.has(key(0, y, z))) n++;
    return n;
  }
  start(g: Game, stage = 0) {
    const l = this.next ?? landscape(stage);
    this.next = undefined;
    this.stage = stage;
    this.terrain = l.bg;
    this.island = stage === 4 ? l.bg[0] : l.island;
    this.heart = l.core;
    for (const b of this.warm) b.preparing = false;
    this.warm = [];
    this.split = false;
    this.clean = true;
    this.retry = false;
    this.warning =
      this.transition =
      this.clock =
      this.power =
      this.chill =
      this.gravity =
      this.riches =
        0;
    this.hp = this.hpMax = [30, 39, 53, 62, 1][stage];
    this.initial = Math.max(1, this.bridge());
    this.timer = 4.6;
    this.checkpoint = g.arcade.bonus;
    this.savedCargo = g.hold.items.length;
    g.bodies = stage === 4 ? [] : [l.island];
    g.shots = [];
    g.drops = [];
    g.dust = [];
    g.flashes = [];
    g.arcade.gates = [];
    g.fractureTime =
      g.rumble =
      g.hurt =
      g.arcade.slow =
      g.arcade.chain =
      g.focus =
        0;
    g.pos.set(stage === 4 ? 4 : 0, 0, 0);
    g.prev.copy(g.pos);
    g.hp = 100;
    g.dash =
      g.boost =
      g.pull =
      g.mag =
      g.turn =
      g.tilt =
      g.slip =
      g.bank =
      g.held =
      g.charge =
      g.arcade.timer =
      g.arcade.comboLeft =
        0;
    this.mark.copy(origin);
    this.aim.set(0, 0, 0);
  }
  target() {
    const manual = Math.hypot(input.ax, input.ay) > 0.03;
    this.manual = manual;
    const x = manual ? input.ax * 19 : 0,
      y = manual ? input.ay * 10 : 0;
    this.mark.copy(origin).add(new V(x, y, 0));
    if (this.split && !manual) {
      this.mark.copy(this.heart.p);
      return this.heart;
    }
    const b = this.island;
    if (!manual) {
      // Dig from the visible side, sweeping only the surviving bridge.
      for (let z = 7; z >= -7; z--)
        for (let i = 0; i <= 16; i++) {
          const a = b.cells.get(key(0, Math.ceil(i / 2) * (i % 2 ? 1 : -1), z));
          if (a) {
            this.mark.copy(b.world(a));
            return b;
          }
        }
    }
    return b;
  }
  strike(g: Game, p: V, k: number, heavy: boolean) {
    const front = p.clone();
    front.z = 0;
    const hit = g.ray(front, new V(0, 0, -1), 48);
    if (!hit) return;
    const { body: b, point, cell } = hit;
    if (b === this.heart && !this.open) return;
    this.burst(g, point, false);
    g.contact = 0.14;
    if (k === 2) {
      this.gravity = 1.3;
      this.pullPoint.copy(point);
      g.pull = Math.max(1.6, g.pull);
    }
    const cold = this.chill > 0;
    if (k === 0) this.chill = 1.1;
    const strong = k === 4 || heavy;
    if (b === this.heart) {
      this.hp -= strong
        ? 10
        : k === 1 && this.stage === 3
          ? 2.5
          : k === 0 && this.stage === 2
            ? 2
            : cold
              ? 1.25
              : 1;
      if (this.hp <= 0) {
        this.burst(g, this.heart.p, true);
        g.bodies = g.bodies.filter((v) => v !== b);
        this.transition = 3.6;
        this.warning = 0;
        g.shots = [];
        g.pull = 4;
        g.arcade.bonus += 450 + this.stage * 175 + (this.clean ? 250 : 0);
        for (let j = 0; j < 10; j++)
          g.add(
            point.clone().add(new V(g.random() * 8 - 4, g.random() * 6 - 3, 0)),
            this.stage === 1
              ? "aqua"
              : this.stage === 2
                ? "nova"
                : this.stage === 3
                  ? "pink"
                  : "amber",
          );
      }
      return;
    }
    const radius = strong ? 4.4 : k === 1 ? 1.9 : cold ? 1.72 : 1.32;
    let removed = b.dig(cell, radius);
    if (k === 1 || g.powers.active.has("chain"))
      removed = removed.concat(b.dig({ ...cell, z: cell.z - 2 }, 1.7));
    if (!removed.length) return;
    g.arcade.hit();
    if (g.arcade.chain % 6 === 0 && g.arcade.chain <= 12 && this.riches < 12)
      note(530, 1250, 0.18);
    if (
      this.riches < (this.split ? 10 : 8) &&
      removed.some((c) =>
        ["aqua", "amber", "orange", "nova", "ice", "pink"].includes(c.m),
      )
    ) {
      this.riches++;
      const rare =
        g.random() <
        (k === 3 ? 0.65 : g.powers.active.has("rare") ? 0.3 : 0.06);
      g.add(
        point.clone().add(new V(0, 0, 7)),
        rare
          ? "nova"
          : this.stage === 1
            ? "aqua"
            : this.stage === 3
              ? "pink"
              : "amber",
      );
      if (this.split) g.arcade.bonus += rare ? 120 : 45;
    }
    if (b.cells.size < 20) return;
    const { pieces } = b.split(5);
    // Expose the core even if a player has mined an entire side to dust.
    if (
      !this.split &&
      b === this.island &&
      !this.bridge() &&
      !pieces.some((a) => a.cells.size > 900)
    ) {
      this.split = true;
      this.riches = 0;
      g.bodies.push(this.heart);
      this.burst(g, point, true);
      g.arcade.bonus += 180;
    }
    for (const part of pieces) {
      if (g.bodies.length < 25) g.bodies.push(part);
      if (!this.split && part.cells.size > 900) {
        this.split = true;
        this.riches = 0;
        g.bodies.push(this.heart);
        this.burst(g, point, true);
        note(106, 29, 0.64, 0.18);
        g.arcade.bonus += 180;
        g.arcade.notify("Chain broken +180");
        for (const a of [b, part]) {
          const side = Math.sign(a.p.x + a.pivot.x) || 1;
          a.v.set(side * 2.65, 0.25, -0.24);
          a.spin = -side * 0.225;
        }
      } else if (part.cells.size > 65) {
        g.arcade.bonus += 25;
        note(285, 63, 0.23);
      }
    }
  }
  step(g: Game, dt: number, x: number, y: number, sense: number) {
    this.clock += dt;
    this.chill = Math.max(0, this.chill - dt);
    this.gravity = Math.max(0, this.gravity - dt);
    for (const b of g.bodies) {
      if (b === this.heart || !b.spin) continue;
      const h = dt * (g.arcade.slow ? 0.32 : 1);
      b.p.addScaledVector(b.v, h);
      const before = b.pivot.clone().applyQuaternion(b.q);
      b.q.multiply(tempQ.setFromAxisAngle(axis, h * b.spin));
      if (b.cells.size > 800) b.spin *= Math.exp(-0.46 * h);
      b.p.add(before.sub(b.pivot.clone().applyQuaternion(b.q)));
    }
    if (this.gravity)
      for (const a of g.dust)
        a.v.lerp(this.pullPoint.clone().sub(a.p).multiplyScalar(3), dt * 5);
    if (this.transition) {
      if (!this.next && this.transition < (this.retry ? 1.5 : 3.15)) {
        this.next = landscape(this.stage + Number(!this.retry));
        this.warm = [...this.next.bg, this.next.island, this.next.core];
        for (const a of this.warm) a.preparing = true;
      }
      if (!this.retry) {
        g.speed = 9;
        g.pos.z -= dt * 9;
        g.pos.x *= 0.96;
        g.pos.y *= 0.96;
      }
      this.transition -= dt;
      if (this.transition <= 0) {
        if (this.retry) {
          g.arcade.bonus = this.checkpoint;
          g.hold.items.length = this.savedCargo;
        }
        this.start(g, this.stage + Number(!this.retry));
      }
      return;
    }
    g.turn += (x - g.turn) * dt * 10;
    g.tilt += (y - g.tilt) * dt * 10;
    g.bank += (-g.turn * 0.48 - g.bank) * dt * 10;
    g.speed = g.dash ? 10 : 2;
    hum(g.speed);
    g.pos.x = clamp(
      g.pos.x + (g.turn * (g.dash ? 14 : 8) * sense + g.slip) * dt,
      8,
    );
    g.pos.y = clamp(g.pos.y - g.tilt * 8 * sense * dt, 3);
    g.slip *= 0.91;
    if (this.stage === 4) {
      this.aim.x = g.pos.x;
      g.pos.y *= 0.9;
      g.shots = [];
      g.firing = false;
      if (this.island.p.z < -15 || Math.abs(g.pos.x) < 2.8) {
        const dz = Math.min(-5 - this.island.p.z, (g.dash ? 9 : 4.2) * dt);
        for (const b of this.terrain) b.p.z += dz;
        if (this.island.p.z >= -5.01) g.dock = true;
      }
      return;
    }
    const releaseAim =
      this.ammo === 4 &&
      this.power > 0 &&
      !(input.fire || !!input.padFire) &&
      !keys.has("Space");
    if (input.cancelled) {
      this.power = 0;
      g.fireQueued = false;
      input.cancelled = false;
    }
    if (!releaseAim) {
      this.target();
      if (this.manual) {
        const front = this.mark.clone();
        front.z = 0;
        const face = g.ray(front, new V(0, 0, -1), 48);
        if (face) this.mark.copy(face.point);
      }
    }
    this.timer -= dt;
    if (this.timer <= 0) {
      this.warning = 1.48;
      this.hazard.copy(g.pos);
      this.timer = 5.6 - this.stage * 0.4;
      note(250, 580, 0.29);
    }
    if (this.warning > 0 && (this.warning -= dt) <= 0) {
      this.warning = 0;
      const d = Math.abs(
        this.stage % 2 ? g.pos.y - this.hazard.y : g.pos.x - this.hazard.x,
      );
      if (d < (this.stage % 2 ? 1.45 : 2.15) && !g.dash) {
        this.clean = false;
        g.hp -= 25;
        g.hurt = 1.4;
        this.burst(g, g.pos, false);
        if (!g.hp) {
          this.retry = true;
          this.transition = 1.6;
          g.shots = [];
          return;
        }
      } else {
        g.arcade.bonus += 75;
        g.arcade.notify("Dodge +75");
        note(590, 1190, 0.2);
      }
    }
    const held =
      input.fire || !!input.padFire || keys.has("Space") || g.fireQueued;
    g.fireQueued = false;
    const charged = this.ammo === 4;
    g.firing = held;
    if (charged && held) this.power = Math.min(1, this.power + dt / 0.95);
    if ((!charged && held) || (charged && !held && this.power > 0.05)) {
      const n = g.shots.length;
      if (charged) g.charge = 0;
      g.mine(g.pos, g.forward, dt);
      for (const s of g.shots.slice(n)) {
        s.goal = this.mark.clone();
        s.kind = charged && this.power < 0.82 ? 0 : this.ammo;
        if (charged) s.mega = this.power >= 0.82;
      }
      if (charged) this.power = 0;
    } else g.held = g.charge = 0;
    for (const s of g.shots) {
      const d = s.goal!.clone().sub(s.p);
      if (d.length() < 0.85) {
        s.life = 0;
        this.strike(g, s.goal!, s.kind!, !!s.mega);
        if (this.transition) break;
      } else {
        s.dir.copy(d.normalize());
        s.p.addScaledVector(s.dir, dt * 47);
      }
    }
    g.shots = g.shots.filter((s) => s.life > 0);
  }
}

const tempQ = new Quaternion(),
  axis = new V(0, 0, 1);
export function glow(run: Prime, v: View, t: number) {
  const { cubes, lights } = v;
  if (run.stage === 4) {
    for (let i = 0; i < 12; i++) {
      const z = run.island.p.z + 3 + i * 1.1;
      for (const s of [-1, 1])
        lights.addOne(new V(s * 4.6, -1, z), "aqua", 1.8, 0, 0.69);
    }
    return;
  }
  for (let i = 0; i < 74; i++) {
    const a = t * 0.44 + i * 2.4,
      r = 3 + Math.sin(i * 7.3) * 2;
    const p = new V(
      Math.sin(a) * r,
      2.65 + Math.cos(a) * r * 0.76,
      -23 + Math.sin(i * 4 + t) * 4,
    );
    if (run.split || i % 5 === 0) {
      cubes.addOne(p, run.color, 0.09 + (i % 7) * 0.043, a);
      lights.addOne(p, run.color, 1.55, 0, 0.5);
    }
  }
  for (const s of [-1, 1]) {
    const p = origin.clone().add(new V(s * (run.split ? 5 : 3), 0, 4));
    lights.addOne(p, run.color, 13, 0, 0.48);
  }
  if (run.stage === 0) {
    for (let i = 0; i < 85; i++) {
      const p = new V(
        28 * Math.sin(i * 83.2 + t * 0.017),
        13 * Math.cos(i * 23.65 + t * 0.037),
        -31 + Math.sin(i * 7.3) * 18,
      );
      if (Math.abs(p.x) < 12 && Math.abs(p.y) < 9) continue;
      const rare = i % 4 === 1;
      (rare ? cubes : v.stones).addOne(
        p,
        rare ? "amber" : i % 3 ? "rock" : "light",
        0.16 + (i % 9) * 0.078,
        t * 0.42 + i,
      );
      if (rare) lights.addOne(p, "amber", 3, 0, 0.51);
    }
  }
  if (run.stage === 2 && !run.split)
    for (let j = 0; j < 48; j++) {
      const u = (j / 48 + t * 0.52) % 1;
      const p = new V(
        (j % 2 ? 1 : -1) * 9.44 + Math.sin(j * 71) * u * 3,
        12 + 14 * u * (1 - u),
        -26 + Math.cos(j * 77) * u * 4,
      );
      cubes.addOne(p, "amber", 0.33 - u * 0.2, t + j);
      lights.addOne(p, "orange", 2.2, 0, 0.85);
    }
  if (run.stage === 1 || run.stage === 2 || run.stage === 3)
    for (let i = 0; i < 120; i++) {
      const p = new V(
        Math.sin(i * 133) * 23,
        ((i * 13.78 + t * (run.stage === 2 ? 4 : -3)) % 24) - 10,
        -7 - (i % 22),
      );
      if (run.stage === 1) p.x = (i % 2 ? 1 : -1) * 15 + 0.8 * Math.sin(i);
      cubes.addOne(
        p,
        run.stage === 3 ? "jet" : run.color,
        0.075 + (i % 4) * 0.04,
        i,
        0.93,
        run.stage === 1 ? 0.65 : 0.16,
      );
    }
  if (run.warning) {
    for (let j = 0; j < 28; j++)
      for (const s of [-1, 1]) {
        const p = run.hazard.clone();
        p.z -= j * 0.85;
        if (run.stage % 2) p.y += s * 1.45;
        else p.x += s * 2.15;
        cubes.addOne(p, "red", 0.13);
        lights.addOne(p, "red", 1.6, 0, 0.97);
      }
    const p = run.hazard.clone().lerp(origin, run.warning / 1.48);
    v.stones.addOne(p, "ruby", 1.4, t * 4);
    lights.addOne(p, "orange", 5);
  }
}
