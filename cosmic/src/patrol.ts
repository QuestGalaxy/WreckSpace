import { Vector3 as V, Euler } from "three";
import { volley, arrives, guns } from "./combat";
import { input, keys } from "./input";
import { note, fracture } from "./audio";
import { Body, fighter, rng, type M } from "./vox";
import type { View } from "./render";
import type { Game } from "./game";

export const convoyTarget = 2000;
export function convoyShields(complete: boolean, points: number) {
  return complete ? 1 + Number(points >= convoyTarget) : 0;
}
const titles = [
  ["Missing fleet", "Pirate blockade", "Pod corridor"],
  ["Miners’ call", "Hive pirates", "Amber cave"],
  ["Mirror pass", "False fleet", "Crystal pit"],
  ["Lava escape", "Ash hunters", "Evacuation stations"],
  ["Frozen convoy", "Icebreakers", "Old logs"],
  ["Seed convoy", "Root cutters", "Life springs"],
  ["Courier route", "Night hunters", "Neon tunnel"],
  ["Lightning rods", "Ion raiders", "Charged tunnel"],
  ["Silent corridor", "Shadow fleet", "Lost buoys"],
  ["Final evacuation", "Architect’s guards", "Ten beacons"],
];
const brief = [
  "Mira • Fly through the rings. The convoy will follow.",
  "Captain • Stop the red ships. Dodge their trails.",
  "Pilot • Pull hidden crates with the bolt.",
];
export const passage = (stage: number, index: number, id: number) => {
  const t = (index + 1) * 2.37 + id * 1.8 + stage * 0.68;
  return new V(Math.sin(t) * 4.7, Math.cos(t * 1.8) * 2.4, 0);
};
export class Patrol {
  assist = false;
  gold = new V();
  collected = new V();
  pullStart = new V();
  feedback = "";
  award = 0;
  maxLife = 0;
  missed = 0;
  trail = 0;
  get fork() {
    return this.stage === 0 && this.count % 3 === 1;
  }
  get captain() {
    return this.stage === 1 && this.count === this.goal - 1;
  }
  get fraction() {
    const progress =
      this.stage === 1
        ? 1 - this.life / this.maxLife
        : Math.min(0.96, this.progress);
    return Math.min(1, (this.count + Math.max(0, progress)) / this.goal);
  }
  get readout() {
    if (this.stage === 1)
      return (
        (this.captain ? "Captain" : "Hull") +
        " · " +
        Math.max(0, Math.ceil(this.life)) +
        "/" +
        this.maxLife
      );
    if (this.stage === 2 && this.drop)
      return this.bolt >= 0.45
        ? "Perfect · +50"
        : "Locked · " +
            Math.max(0, Math.ceil(this.origin.z - this.mark.z)) +
            " m";
    return (
      (this.combo >= 2 ? "×" + Math.min(4, this.combo) + "  ·  " : "") +
      Math.max(0, Math.ceil(this.origin.z - this.mark.z)) +
      " m"
    );
  }
  repair = 0;
  success = false;
  count = 0;
  combo = 0;
  progress = 0;
  time = 0;
  life = 0;
  bolt = 0;
  warning = 0;
  hit = 0;
  drop = false;
  mark = new V();
  danger = new V();
  origin = new V();
  ship = fighter();
  fleet = [fighter(), fighter()];
  port = new Body(new V(), 0.35);
  scenery: Body[] = [];
  get title() {
    return (
      titles[this.id][this.stage] +
      (this.stage === 1 && this.count === this.goal - 1 ? " · Captain" : "")
    );
  }
  get goal() {
    return [9, 8, 7][this.stage];
  }
  get radio() {
    return brief[this.stage];
  }
  get hint() {
    if (this.stage === 2 && this.drop) return "Cargo locked · Pulling in";
    if (this.fork)
      return this.assist
        ? "Auto route · Turn off for gold"
        : "Blue · Safe path     Gold · +100 pts";
    if (this.stage === 0 && this.missed)
      return "Steer to the ring or tap Auto route";
    if (this.repair > 0) return "Shield restored · Progress saved";
    if (this.warning)
      return this.captain
        ? "Captain incoming · Boost now"
        : "Dodge the red trail!";
    if (this.captain)
      return this.life > this.maxLife * 0.5
        ? "Break the captain’s armor · Hold fire"
        : "Core open · Keep firing";
    if (this.stage === 2 && this.progress > 0.45)
      return "Tap the bolt now · Precision bonus";
    return [
      "Steer through rings · Double arrow to boost",
      "Hold fire · Protect the convoy",
      "Bolt to collect · Wait for gold for +50",
    ][this.stage];
  }
  constructor(
    public id: number,
    public stage: number,
    public color: M,
    g: Game,
  ) {
    this.origin.copy(g.pos);
    this.origin.x = this.origin.y = 0;
    this.ship.s = 0.24;
    for (const c of this.ship.cells.values())
      if (c.m === "white") c.m = "night";
    for (const ally of this.fleet)
      for (const c of ally.cells.values()) if (c.m === "red") c.m = "aqua";
    this.ship.q.setFromAxisAngle(new V(0, 1, 0), Math.PI);
    for (let i = -7; i <= 7; i++)
      for (let j = -7; j <= 7; j++)
        if (Math.abs(Math.hypot(i, j) - 6) < 0.8)
          this.port.box(i, j, 0, 1, 1, 2, (i + j) % 3 ? "steel" : "jet");
    this.port.box(-1, -1, -1, 3, 3, 4, color);
    const rand = rng(514 + id);
    for (let k = 0; k < 12; k++) {
      const b = new Body(new V(), 0.61);
      for (let x = -4; x <= 4; x++)
        for (let y = -5; y <= 5; y++)
          for (let z = -3; z <= 3; z++) {
            const r = Math.hypot(x, y * 0.8, z * 1.2);
            if (r < 3.8 + rand() * 0.9)
              b.put(
                x,
                y,
                z,
                y > 2
                  ? id === 1
                    ? "grass"
                    : color
                  : rand() > 0.82
                    ? "slate"
                    : id === 3
                      ? "ruby"
                      : "deep",
              );
          }
      this.scenery.push(b);
    }
    this.reset(g);
  }
  get bodies() {
    return [...this.scenery, ...this.fleet, this.ship, this.port];
  }
  reset(g: Game) {
    this.progress = 0;
    this.life = this.maxLife =
      (this.count === this.goal - 1 ? 28 : 12) + Math.floor(this.id * 0.62);
    this.warning = this.bolt = 0;
    g.firing = false;
    this.mark.copy(passage(this.stage, this.count, this.id)).add(this.origin);
    this.mark.z -= 52;
    g.mag = g.pull = g.dash = g.boost = 0;
    g.shots = [];
    this.drop = false;
  }
  step(g: Game, dt: number) {
    this.award = 0;
    if (this.count >= this.goal) return true;
    this.trail = Math.max(0, this.trail - dt);
    g.flashes = g.flashes.filter((a) => (a.life -= dt) > 0);
    g.kick *= 0.7;
    this.repair = Math.max(0, this.repair - dt);
    this.time += dt;
    g.reactions.tick(dt);
    g.elapsed += dt;
    for (const k of [
      "dash",
      "boost",
      "mag",
      "pull",
      "hurt",
      "rumble",
      "charge",
      "contact",
    ] as const)
      g[k] = Math.max(0, g[k] - dt);
    this.hit = Math.max(0, this.hit - dt);
    g.prev.copy(g.pos);
    const x =
        input.x +
        input.padX +
        Number(keys.has("KeyD")) -
        Number(keys.has("KeyA")),
      y =
        input.y +
        input.padY +
        Number(keys.has("KeyS")) -
        Number(keys.has("KeyW"));
    g.bank += (-0.48 * x - g.bank) * 0.14;
    g.pos.x = Math.max(
      -7,
      Math.min(
        7,
        g.pos.x +
          x *
            dt *
            7 *
            g.kit.thrust *
            g.kit.sensitivity *
            (g.model === 1 ? 1.18 : 1) +
          input.dx * 9,
      ),
    );
    g.pos.y = Math.max(
      -3.6,
      Math.min(
        4,
        g.pos.y -
          y *
            dt *
            7 *
            g.kit.thrust *
            g.kit.sensitivity *
            (g.model === 1 ? 1.18 : 1) -
          input.dy * 9,
      ),
    );
    input.dx = input.dy = 0;
    if (this.assist && this.stage === 0) {
      g.pos.x += (this.mark.x - g.pos.x) * dt * 3;
      g.pos.y += (this.mark.y - g.pos.y) * dt * 3;
    }
    const speed = this.stage === 0 && g.dash ? 2.1 : 1;
    const duration =
      this.stage === 0
        ? this.count === 0
          ? 4.8
          : this.fork
            ? 4.15
            : 3.45
        : this.stage === 1
          ? 8.2
          : 5.2;
    this.progress += (dt * speed * (this.drop ? 1.7 : 1)) / duration;
    if (this.stage === 1) this.progress = Math.min(0.98, this.progress);
    const f = this.progress;
    const base = passage(this.stage, this.count, this.id);
    this.mark.copy(this.origin).add(base);
    this.mark.z += -52 + 52 * f;
    if (this.fork) {
      // Both choices stay inside the steering envelope, including mirrored chapters.
      this.mark.x = (base.x < 0 ? -1 : 1) * 3.65;
      this.gold.set(-this.mark.x, -this.mark.y, this.mark.z);
    }
    if (this.stage === 1) {
      this.mark.x += Math.sin(this.time * 1.6) * 1.8;
      this.mark.z = Math.min(
        this.origin.z - 10,
        this.captain ? this.origin.z - 32 + f * 36 : this.mark.z,
      );
      this.bolt += dt * (g.reactions.cold ? 0.48 : 1);
      if (this.bolt > (this.captain ? 1.55 : 3.28) && !this.warning) {
        this.bolt = 0;
        this.warning = 1.45;
        this.danger.copy(g.pos);
        note(240, 110, 0.42);
      }
      if (this.warning) {
        this.warning = Math.max(0, this.warning - dt);
        if (
          !this.warning &&
          this.danger.distanceTo(g.pos) < 2.2 &&
          !g.dash &&
          !g.kit.cloak
        ) {
          g.hurt = 1.36;
          g.hp = Math.max(0, g.hp - 20 * g.kit.armor);
          this.combo = 0;
          this.feedback = "Shield hit · Keep firing";
          this.hit = 1;
          fracture(false);
          if (!g.hp) {
            g.hp = 100;
            this.repair = 2.8;
            this.reset(g);
            return false;
          }
        }
      }
      if (this.captain && this.life > this.maxLife * 0.5)
        this.mark.y += Math.sin(this.time * 2) * 0.9;
      g.firing =
        input.fire || !!input.padFire || keys.has("Space") || g.fireQueued;
      g.fireQueued = false;
      if (g.firing && g.charge === 0) {
        g.charge = guns[g.gun].interval / g.kit.rate;
        volley(g, this.mark, g.gun);
      }
      for (const a of g.shots) {
        if (!arrives(a, this.mark, dt)) continue;
        a.life = 0;
        const crit = g.impactFX.hit(g, this.mark, a.mega);
        const breach = this.captain && this.life > this.maxLife * 0.5;
        const multiplier = breach && a.gun !== 1 && a.gun !== 5 ? 0.68 : 1;
        this.life -=
          (a.goal?.x ?? 1) * multiplier +
          g.reactions.hit(a.gun ?? 0, this.mark) +
          g.kit.impact(g, this.mark, crit) +
          (crit ? 2 : 0);
        if (breach && this.life <= this.maxLife * 0.5) {
          this.feedback = "Armor shattered · Exposed core";
          this.hit = 1;
          g.flashes.push({
            p: this.mark.clone(),
            m: "orange",
            big: true,
            life: 0.29,
          });
          fracture(false);
        }
      }
      g.shots = g.shots.filter((a) => a.life > 0);
    }
    if (this.id === 8 && f < 0.72) g.pos.x *= 0.996;
    if (this.id === 4 && this.stage === 0)
      this.mark.y += Math.sin(this.time * 1.7) * 0.7;
    if (this.id === 6 && this.stage === 0)
      this.mark.x += Math.cos(this.time * 1.6);
    if (this.id === 1 && this.stage === 2)
      this.mark.y += Math.sin(this.time * 1.8) * 0.7;

    const risky =
      this.fork && !this.assist && g.pos.distanceTo(this.gold) < 1.95;
    if (this.stage === 2 && g.pull && !this.drop) {
      this.drop = true;
      this.bolt = f;
      this.pullStart.copy(this.mark);
      note(330, 820, 0.18);
    }
    if (this.stage === 2 && this.drop) {
      const pull = Math.min(1, (f - this.bolt) * 2.6);
      this.mark.x = this.pullStart.x + (g.pos.x - this.pullStart.x) * pull;
      this.mark.y = this.pullStart.y + (g.pos.y - this.pullStart.y) * pull;
    }
    const dist = g.pos.distanceTo(this.mark);
    const won =
      this.stage === 0
        ? risky || dist < 2.8
        : this.stage === 1
          ? this.life <= 0
          : this.drop && dist < (g.kit.has(2) ? 34 : 17);
    if (won || f >= 1.03) {
      this.success = won;
      if (won) {
        const precision = this.stage === 2 && this.bolt >= 0.45;
        const captain = this.captain;
        const center =
          this.stage === 0 &&
          !this.assist &&
          Math.hypot(this.mark.x - g.pos.x, this.mark.y - g.pos.y) < 0.94;
        this.combo++;
        const multiplier = Math.min(4, this.combo);
        this.award =
          25 * multiplier +
          (risky || captain ? 100 : precision || center ? 50 : 0);
        this.feedback =
          (risky
            ? "Gold path"
            : captain
              ? "Captain defeated"
              : precision
                ? "Perfect pull"
                : center
                  ? "Bullseye"
                  : ["Ring cleared", "Pirate down", "Cargo secured"][
                      this.stage
                    ]) +
          " · +" +
          this.award +
          " pts";
        this.missed = 0;
        this.collected.copy(risky ? this.gold : this.mark);
        this.trail = 0.48;
        if (this.stage === 1)
          g.flashes.push({
            p: this.collected.clone(),
            m: "orange",
            big: captain,
            life: 0.3,
          });
        this.count++;
        this.hit = 1.5;
        note(480, 1200, 0.28);
        if (this.stage === 1) fracture(true);
      } else {
        this.feedback =
          "Missed · Retry this " + (this.stage === 0 ? "ring" : "crate");
        this.missed++;
        this.hit = 1.1;
        this.combo = 0;
        note(175, 74, 0.32);
      }
      this.reset(g);
    }
    return this.count >= this.goal;
  }
  draw(g: Game, v: View, reduce: boolean) {
    const t = reduce ? 0 : this.time,
      p = this.mark;
    if (this.id === 3 || this.id === 5) {
      for (let j = 0; j < 90; j++) {
        const q = this.origin
          .clone()
          .add(
            new V(
              (j % 2 ? 1 : -1) * (9 + Math.cos(j) * 0.84),
              9 - ((j * 3.11 + 8 * t) % 21),
              -22 + Math.sin(j),
            ),
          );
        v.cubes.addOne(q, this.id === 5 ? "ice" : "orange", 0.38, 0, 1, 1.6);
      }
    }
    if (this.id === 7 && this.warning)
      for (let j = 0; j < 48; j++) {
        v.cubes.addOne(
          this.danger
            .clone()
            .add(new V(Math.sin(j * 2 + t * 30) * 0.4, j * 0.35 - 6, 0)),
          "ice",
          0.35,
          j,
        );
      }
    if (this.id === 2 && this.stage === 1) {
      const mirror = p.clone();
      mirror.x *= -1;
      for (let j = 0; j < 13; j++)
        v.cubes.addOne(
          mirror.clone().add(new V((j - 6) * 0.58, 0, Math.abs(j - 6) * 0.5)),
          "pink",
          0.61,
          t,
        );
    }
    this.port.p.copy(this.origin).add(new V(-15, 6, -38));
    this.port.q.setFromEuler(new Euler(0.3, t * 0.45, 0.2));
    this.ship.s = this.count === this.goal - 1 ? 0.37 : 0.24;
    this.ship.p.copy(this.stage === 1 ? p : this.port.p);
    for (let k = 0; k < 2; k++)
      this.fleet[k].p
        .copy(this.origin)
        .add(
          new V(
            (k ? 1 : -1) * (6 + Math.sin(t)),
            1 + Math.cos(k + t),
            -12 - k * 6,
          ),
        );
    for (let k = 0; k < this.scenery.length; k++) {
      const b = this.scenery[k],
        a = k * 2.38;
      const r = this.stage === 2 ? 11 : 16;
      b.p
        .copy(this.origin)
        .add(
          new V(
            Math.cos(a) * r,
            Math.sin(a) * r,
            -64 + ((this.time * 9 + k * 7) % 72),
          ),
        );
      b.q.setFromEuler(new Euler(a, t * 0.12, 0));
    }
    if (this.stage === 2) {
      const q = g.kit.temp;
      for (let i = 0; i < 15; i++)
        for (let j = 0; j < 18; j++) {
          const a = (j * Math.PI) / 9 + 0.09 * Math.sin(i);
          const z = ((i * 5 + this.time * 8) % 75) - 68;
          const r = 12.5 + 1.45 * Math.sin(i * 4 + j * 7);
          q.set(Math.cos(a) * r, Math.sin(a) * r * 0.84, this.origin.z + z);
          const crystal = (i * 13 + j * 7) % 9 < 2;
          if (crystal) {
            v.cubes.addOne(q, j % 2 ? this.color : "aqua", 1.65, a, 0.97, 3.9);
            if (j % 3 === 0) v.lights.addOne(q, this.color, 6, 0, 0.55);
          } else v.stones.addOne(q, j % 3 ? "deep" : "rock", 4.42, a * 0.12);
        }
    }
    const q = g.kit.temp;
    if (this.trail > 0 && !reduce) {
      const u = 1 - this.trail / 0.48;
      for (let j = 0; j < 28; j++) {
        const a = j * 2.4,
          r = (this.stage === 1 ? 6 : 2.4) * u;
        q.copy(this.collected);
        if (this.stage === 2) q.lerp(g.pos, u);
        q.x += r * Math.cos(a);
        q.y += r * Math.sin(a);
        q.z += u * Math.sin(j) * 3;
        v.cubes.addOne(q, j % 3 ? "gold" : "hot", 0.38 * (1 - u), a + t);
      }
    }
    if (this.fork) {
      for (let j = 0; j < 32; j++) {
        const a = (j * Math.PI) / 16 - t * 0.6;
        q.set(1.95 * Math.cos(a), 1.95 * Math.sin(a), 0).add(this.gold);
        v.cubes.addOne(q, j % 4 ? "gold" : "hot", 0.33, a);
        if (j % 4 === 0) v.lights.addOne(q, "orange", 2, 0, 0.9);
      }
      v.cubes.addOne(this.gold, "gold", 0.83, t);
      v.lights.addOne(this.gold, "gold", 4);
    }
    if (this.stage === 1) {
      const armored = this.captain && this.life > this.maxLife / 2;
      for (let i = 0; i < 18; i++) {
        q.copy(p);
        q.y += this.captain ? 3.3 : 2.1;
        q.x += (i - 8.5) * 0.27;
        v.cubes.addOne(
          q,
          i < (this.life / this.maxLife) * 18
            ? armored
              ? "aqua"
              : "red"
            : "night",
          0.25,
        );
      }
      if (armored)
        for (const side of [-1, 1])
          for (let i = 0; i < 6; i++) {
            q.copy(p);
            q.x += side * (2.9 + i * 0.49);
            q.z += 1.6;
            q.y += Math.sin(i * 0.6);
            v.stones.addOne(q, i % 2 ? "steel" : "aqua", 0.88, 0);
          }
    }
    if (this.stage === 2 && this.drop)
      for (const side of [-1, 1])
        for (let j = 0; j < 22; j++) {
          const u = (j / 22 + t * 0.9) % 1;
          q.copy(p).lerp(g.pos, u);
          q.x += side * (1.1 * u + Math.sin(u * Math.PI) * 2);
          q.y += Math.sin(u * Math.PI) * 1.5;
          v.cubes.addOne(q, j % 4 ? "aqua" : "hot", 0.15 + 0.13 * (1 - u), t);
        }
    if (this.stage !== 1)
      for (let k = 0; k < 48; k++) {
        const a = (k * Math.PI) / 24 + t * 0.5,
          r = this.stage === 2 ? 1.9 : 2.8,
          q = p.clone().add(new V(Math.cos(a) * r, Math.sin(a) * r, 0));
        v.cubes.addOne(
          q,
          k % 6
            ? this.fork
              ? "aqua"
              : this.stage === 2 && !this.drop && this.progress < 0.45
                ? "ice"
                : this.color
            : "jet",
          0.29,
          a,
        );
        v.lights.addOne(q, this.color, 1.2, 0, 0.61);
      }
    if (this.stage === 2) {
      v.cubes.addOne(
        p,
        this.progress < 0.45 && !this.drop ? "ice" : "gold",
        1.63,
        t,
      );
      v.lights.addOne(p, "amber", 6);
    }
    if (this.warning) {
      const q = p.clone().lerp(this.danger, 1 - this.warning / 1.45);
      v.cubes.addOne(q, "red", 1, t);
      for (let k = 0; k < 36; k++)
        v.cubes.addOne(
          this.danger
            .clone()
            .add(
              new V(Math.cos(k * 0.175) * 2.2, Math.sin(k * 0.175) * 2.2, 0),
            ),
          "ruby",
          0.23,
          k,
        );
    }
  }
}
