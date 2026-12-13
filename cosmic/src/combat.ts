import { Vector3 as V } from "three";
import type { Game } from "./game";
import type { M } from "./vox";
import type { View } from "./render";
import { note, fracture } from "./audio";

type Gun = {
  name: string;
  hint: string;
  color: M;
  interval: number;
  speed: number;
  damage: number;
  pitch: number;
};
export const guns: Gun[] = [
  {
    name: "Pulse Cube",
    hint: "Rapid precision fire",
    color: "aqua",
    interval: 0.14,
    speed: 54,
    damage: 1,
    pitch: 560,
  },
  {
    name: "Heavy Cube",
    hint: "Pierces armor",
    color: "amber",
    interval: 0.45,
    speed: 42,
    damage: 4,
    pitch: 166,
  },
  {
    name: "Scatter Cube",
    hint: "Five converging cubes",
    color: "pink",
    interval: 0.53,
    speed: 48,
    damage: 1,
    pitch: 315,
  },
  {
    name: "Thunder Cube",
    hint: "Chains through enemies",
    color: "gold",
    interval: 0.36,
    speed: 66,
    damage: 2.5,
    pitch: 880,
  },
  {
    name: "Frost Cube",
    hint: "Slow, then shatter",
    color: "ice",
    interval: 0.28,
    speed: 50,
    damage: 1.5,
    pitch: 1050,
  },
  {
    name: "Nova Bomb",
    hint: "Blast the entire wave",
    color: "orange",
    interval: 1.18,
    speed: 36,
    damage: 10,
    pitch: 99,
  },
  {
    name: "Gravity Core",
    hint: "Pull enemies together",
    color: "nova",
    interval: 0.66,
    speed: 43,
    damage: 5,
    pitch: 240,
  },
];
type Shot = Game["shots"][number];
export function fireSound(i: number) {
  const f = guns[i].pitch;
  note(
    f,
    i === 6 ? 870 : i === 4 ? 760 : 60,
    i === 5 ? 0.42 : 0.14,
    0.07,
    i === 3 ? "sawtooth" : "triangle",
  );
  if (i === 1 || i === 5) note(119, 32, 0.25, 0.11);
}
export function volley(
  g: Game,
  target: V,
  id: number,
  split = false,
  bonus = 0,
) {
  const spec = guns[id];
  g.side *= -1;
  g.kick = id === 5 ? 1.45 : id === 1 ? 1 : 0.47;
  const count = (id === 2 ? 2 : 0) + (split ? 1 : 0);
  for (let j = -count; j <= count; j++) {
    const p = g.pos.clone().add(new V(g.side * 1.12, 0.22, 0));
    const flank = Math.abs(j) > (id === 2 ? 2 : 0);
    g.shots.push({
      gun: id,
      wing: j,
      side: g.side,
      p,
      dir: target.clone().sub(p).normalize(),
      mega: !j && (id === 1 || id === 5 || bonus > 0),
      wide: false,
      life: 3,
      goal: new V(
        flank
          ? 0.5
          : spec.damage * (g.model === 6 && id === 1 ? 1.4 : 1) +
              (j === 0 ? bonus : 0),
        0,
        0,
      ),
    });
  }
  if (g.kit.wingmen(g) && !g.kit.drones) {
    g.kit.drones = 0.6;
    for (const side of [-1, 1]) {
      const p = g.pos.clone().add(new V(side * 2.7, 0.56, -0.48));
      g.shots.push({
        p,
        side,
        dir: target.clone().sub(p).normalize(),
        life: 3,
        wide: false,
        gun: 0,
        goal: new V(0.68, 0, 0),
      });
    }
  }
  fireSound(id);
}
// A fan opens in the first half of the flight, then converges on the moving lock.
export function arrives(shot: Shot, target: V, dt: number) {
  const spec = guns[shot.gun ?? 0],
    d = shot.dir.copy(target).sub(shot.p),
    len = d.length();
  if (len < Math.max(1.12, dt * spec.speed)) return true;
  if (shot.wing) {
    const w = shot.wing;
    d.x +=
      w *
      Math.min(1, len / 9) *
      Math.max(0, 1 - (3 - shot.life) * 3.7) *
      len *
      0.24;
    d.y += Math.sin(w * 3.9) * Math.min(1, len / 7) * len * 0.11;
  }
  shot.p.addScaledVector(d.normalize(), dt * spec.speed);
  shot.life -= dt;
  return false;
}
export class Reactions {
  cold = 0;
  frost = 0;
  field = 0;
  point = new V();
  wave = -1;
  age = 0;
  arcs: V[] = [];
  tick(dt: number) {
    this.age += dt;
    this.field = Math.max(0, this.field - dt);
    this.cold = Math.max(0, this.cold - dt);
    if (!this.cold) this.frost = 0;
  }
  hit(id: number, p: V) {
    if (id === 0 || id === 1 || id === 2) return 0;
    this.wave = id;
    this.age = 0;
    this.point.copy(p);
    this.arcs.length = 0;
    if (id === 4) {
      this.cold = 1.4;
      if (++this.frost === 3) {
        this.frost = 0;
        note(1690, 280, 0.35, 0.09);
        return 3;
      }
    }
    if (id === 6) this.field = 1.2;
    if (id === 5) fracture(true);
    return 0;
  }
  draw(v: View, reduced: boolean) {
    if (this.wave < 0) return;
    const u = this.age / (this.wave === 6 ? 1.2 : 0.38);
    if (u >= 1) return;
    const m = guns[this.wave].color;
    v.lights.addOne(this.point, m, this.wave === 5 ? 13 : 6, 0, (1 - u) * 0.8);
    if (reduced) return;
    const q = new V();
    for (const to of this.arcs)
      for (let i = 0; i < 27; i++) {
        q.copy(this.point).lerp(to, i / 27);
        q.y += Math.sin(i * 7.8) * 0.28;
        v.cubes.addOne(q, i % 3 ? "hot" : "jet", 0.19 * (1 - u), i);
      }
    const pull = this.wave === 6;
    for (let i = 0; i < 42; i++) {
      const a = i * 2.4 + u * (pull ? 7 : 1),
        r = pull
          ? 6 * (1 - u) * (1 - (i % 5) * 0.12)
          : 0.5 + Math.sqrt(u) * (this.wave === 5 ? 9 : 3);
      q.set(
        Math.cos(a) * r,
        Math.sin(a) * r * (pull ? 0.52 : 1),
        Math.sin(i) * u * 2,
      ).add(this.point);
      v.cubes.addOne(
        q,
        i % 4 ? m : "jet",
        (0.28 + (pull ? 0.13 : 0)) * (1 - u),
        a,
      );
      if (i % 4 === 0) v.lights.addOne(q, m, 1.6, 0, 0.6 * (1 - u));
    }
  }
}
export const types = [
  "Scout",
  "Raider",
  "Tank",
  "Swarm",
  "Sniper",
  "Carrier",
  "Elite",
  "Medic",
  "Shield relay",
  "Corsair",
  "Hunter",
];
class Enemy {
  p = new V();
  hp: number;
  max: number;
  age = 0;
  constructor(
    public role: number,
    public side: number,
  ) {
    this.hp = this.max = [4, 6, 9, 3, 6, 9, 12, 5, 6, 7, 6][role];
  }
}
// Escort formations intercept incoming shots. The boss resumes attacking when the formation breaks.
export class Wing {
  units: Enemy[] = [];
  wave = -1;
  clock = 0;
  lock = new V();
  warning = 0;
  spawned = false;
  loot = 0;
  flash = 0;
  get target() {
    return this.units[0];
  }
  deploy(chapter: number, phase: number, advanced = false) {
    this.wave = phase;
    this.clock = this.warning = 0;
    this.spawned = false;
    const role = chapter === 1 ? [3, 5, 6][phase] : (chapter * 3 + phase) % 7;
    const formation =
      role === 3
        ? [3, 3, 3]
        : role === 0
          ? [0, 1]
          : role === 5
            ? [5, 0]
            : [role];
    if (advanced) {
      if (phase === 0) formation.push(10);
      if (phase === 1) formation.unshift(9, 7);
      if (phase === 2) formation.unshift(8);
    }
    this.units = formation.map(
      (r, i) => new Enemy(r, i % 2 ? -1 : i === 2 ? 0 : 1),
    );
  }
  step(g: Game, dt: number, fx: Reactions) {
    const leader = this.target;
    if (!leader) return;
    const rate = fx.cold ? 0.55 : 1;
    this.clock += dt * rate;
    if (leader.role === 5 && !this.spawned && this.clock > 0.65) {
      this.units.push(new Enemy(3, 0));
      this.spawned = true;
    }
    for (const unit of this.units) {
      unit.age += dt * rate;
      const t = unit.age,
        s = unit.side,
        role = unit.role;
      let x = s * 6 + Math.sin(t * 2) * 2,
        y = 2 + s * Math.sin(t * 3),
        z = -15;
      if (role === 0) {
        x = s * Math.cos(t * 3) * 9;
        z = -17 + Math.sin(t * 4) * 6;
      }
      if (role === 1) {
        x = g.pos.x * 0.84 + Math.cos(t * 2) * 2;
        y = g.pos.y + 1;
        z = -13 + 4 * Math.sin(t);
      }
      if (role === 2) {
        x = 3 * Math.sin(t);
        z = -17;
      }
      if (role === 3) {
        x = s * 5 + Math.sin(t * 3) * 3;
        y = 2 + 1.75 * Math.cos(s * 2 + t * 3);
      }
      if (role === 4) {
        x = -7;
        y = 4.5;
        z = -19;
      }
      if (role === 5) {
        x = Math.sin(t) * 4;
        y = 4;
        z = -18;
      }
      if (role === 6) {
        x = Math.sin(t * 2.3) * 7;
        y = 2 + 2 * Math.sin(t * 4);
      }
      if (role === 7) {
        x = -5 + Math.sin(t);
        y = 4;
        z = -18;
        const ally = this.units.find((a) => a.role !== 7 && a.hp < a.max);
        if (ally) ally.hp = Math.min(ally.max, ally.hp + dt * 1.65);
      }
      if (role === 8) {
        x = -4 + Math.sin(t * 2);
        y = 1.8;
        z = -12;
      }
      if (role === 9) {
        x = 5 * Math.cos(t * 1.35);
        y = 1;
        z = -10;
        const amount = Math.min(
          this.loot,
          Math.floor(t * 4) - Math.floor((t - dt * rate) * 4),
        );
        this.loot -= amount;
      }
      if (role === 10) {
        x = Math.sin(t * 2) * 5;
        y = 1.5;
        z = Math.max(-16, 5 - t * 16);
      }
      unit.p.set(x, y, role === 10 ? z : z - 9 * Math.max(0, 1 - t * 3));
      if (fx.field) unit.p.lerp(fx.point, Math.min(0.85, fx.field));
    }
    const delay = leader.role === 6 ? 0.5 : 0.82;
    if (this.clock >= delay && !this.warning) {
      this.lock.copy(g.pos);
      this.warning = leader.role === 4 ? 1.35 : 1;
      note(390, 105, 0.25);
    }
    if (this.warning) {
      this.warning = Math.max(0, this.warning - dt * rate);
      if (!this.warning) {
        this.clock = 0;
        if (!g.dash && !g.kit.cloak && this.lock.distanceTo(g.pos) < 2) {
          g.hp = Math.max(0, g.hp - (leader.role === 4 ? 17 : 9) * g.kit.armor);
          g.hurt = 1;
          g.rumble = 0.13;
          fracture(false);
        } else g.impactFX.evade(g);
      }
    }
  }
  hit(g: Game, fx: Reactions, id: number, damage: number) {
    const leader = this.target;
    if (!leader) return;
    const p = leader.p;
    const crit = g.impactFX.hit(g, p, damage >= 3);
    const n =
      damage + fx.hit(id, p) + g.kit.impact(g, p, crit) + (crit ? 2 : 0);
    for (const unit of this.units) {
      const main = unit === leader;
      const splash =
        crit && g.kit.has(1)
          ? 0.9
          : (g.kit.has(4) || g.model === 3) && id !== 3 && id !== 5
            ? 0.42
            : id === 3
              ? 0.82
              : id === 5
                ? 0.95
                : id === 6
                  ? 0.65
                  : 0;
      if (!main && (!splash || leader.role === 8)) continue;
      if (!main && id === 3) fx.arcs.push(unit.p.clone());
      const plated = unit.role === 2 && unit.hp > 4 && id !== 1 && id !== 5;
      unit.hp -= n * (main ? 1 : splash) * (plated ? 0.55 : 1);
      g.flashes.push({
        p: unit.p.clone(),
        life: unit.hp <= 0 ? 0.23 : 0.13,
        big: false,
        m: guns[id].color,
      });
      if (unit.hp <= 0) {
        this.loot += unit.role === 6 ? 30 : 8;
        note(470, 1250, 0.19, 0.08);
      }
    }
    this.units = this.units.filter((u) => u.hp > 0);
    if (this.target !== leader) this.warning = this.clock = 0;
    if (!this.target) this.flash = 1.05;
  }
  draw(v: View, fx: Reactions, reduced: boolean) {
    const q = new V();
    for (const unit of this.units) {
      const r = unit.role,
        scale = [
          0.35, 0.42, 0.54, 0.32, 0.38, 0.53, 0.45, 0.4, 0.5, 0.41, 0.39,
        ][r];
      const m: M = fx.cold
        ? "ice"
        : (
            [
              "orange",
              "red",
              "steel",
              "pink",
              "ruby",
              "blue",
              "gold",
              "mint",
              "aqua",
              "orange",
              "pink",
            ] as M[]
          )[r];
      const block = (x: number, y: number, z: number, size: number, c: M) => {
        q.set(x, y, z).multiplyScalar(scale).add(unit.p);
        v.stones.addOne(q, c, scale * size, 0);
      };
      if (r === 8 || r === 7) {
        for (const ally of this.units)
          if (ally !== unit) {
            for (let i = 1; i < 18; i++) {
              q.copy(ally.p).lerp(unit.p, i / 18);
              v.cubes.addOne(q, m, 0.115, 0);
            }
          }
        if (r === 7) {
          block(0, 2, 1, 1.5, "mint");
          for (const s of [-1, 1]) block(s * 1.3, 2, 1, 1, "mint");
        } else
          for (let j = 0; j < 18; j++) {
            const a = (j * Math.PI) / 9;
            block(4 * Math.sin(a), 4 * Math.cos(a), 1, 0.86, "aqua");
          }
      }
      if (r === 6)
        for (let j = 0; j < Math.ceil(unit.hp / 2); j++)
          block(((j % 3) - 1) * 1.8, Math.floor(j / 3) * 1.5, 2, 1.42, "gold");
      block(0, 0, 0, 2.9, "night");
      block(0, 1.3, -0.22, 1.47, "steel");
      block(0, 1.55, 0.43, 1.08, "ice");
      block(0, -0.77, 1.1, 1.15, "ruby");
      for (const side of [-1, 1]) {
        block(side * 1.45, 0.21, 0.98, 0.94, "white");
        block(side * 1.5, -0.6, 0.7, 1.14, m);
        block(side * 2.5, 0.17, -0.11, 1.2, m);
        block(side * 3.5, 0, -1.25, 0.85, "hot");
        const glow = q
          .set(side * 2.35 * scale, -0.49 * scale, 0.62 * scale)
          .add(unit.p);
        v.lights.addOne(glow, m, 1.5, 0, 0.81);
      }
      block(0, 0.4, 1.4, 1.4, m);
      for (const s of [-1, 1]) {
        for (let j = 1; j <= (r === 5 ? 6 : r === 4 ? 5 : 3); j++)
          block(
            s * (j + 0.7),
            r === 6 ? j * 0.8 : r === 3 ? -j * 0.45 : 0,
            -j * 0.42,
            1.27,
            j % 2 ? m : "slate",
          );
        if (r === 2 && unit.hp > 4) block(s * 2, 0, 1, 2.2, "grey");
        if (r === 4) block(s, 0, 2, 1.2, "ruby");
        if (r === 5 || r === 1) block(s * 3, -1, 0, 1.65, "night");
      }
      q.copy(unit.p);
      q.z += scale * 2.4;
      v.cubes.addOne(q, "red", scale, 0);
      v.lights.addOne(q, "red", scale * 6, 0, 0.94);
      if (unit === this.target) {
        for (let j = 0; j < 12; j++) {
          q.copy(unit.p);
          q.x += (j - 5.5) * 0.21;
          q.y += 1.62;
          v.cubes.addOne(
            q,
            j < (12 * unit.hp) / unit.max ? "red" : "night",
            0.17,
            0,
          );
        }
      }
    }
    if (this.warning && this.target) {
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16;
        q.set(2 * Math.sin(a), 2 * Math.cos(a), 0).add(this.lock);
        v.cubes.addOne(q, "red", 0.22, a);
      }
      q.copy(this.target.p).lerp(
        this.lock,
        1 - this.warning / (this.target.role === 4 ? 1.35 : 1),
      );
      v.cubes.addOne(q, "ruby", 0.86, reduced ? 0 : this.clock * 6);
      v.lights.addOne(q, "red", 3);
    }
  }
}
