import { Vector3 as V, Euler } from "three";
import { input, keys } from "./input";
import { note, fracture } from "./audio";
import { Body, fighter, rng, type M } from "./vox";
import type { View } from "./render";
import type { Game } from "./game";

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
    return titles[this.id][this.stage];
  }
  get goal() {
    return [18, 16, 15][this.stage];
  }
  get radio() {
    return brief[this.stage];
  }
  get hint() {
    if (this.stage === 2 && this.drop)
      return "Crate locked · Pulling in";
    if (this.repair > 0) return "Shield restored · Progress saved";
    if (this.warning) return "Dodge the red trail!";
    if (this.hit > 0)
      return this.success ? "Hit!" : "Missed · Turn back";
    return [
      "Steer through rings · Double arrow to boost",
      "Hold fire · Protect the convoy",
      "Tap the bolt to pull a crate",
    ][this.stage];
  }
  constructor(
    public id: number,
    public stage: number,
    public color: M,
    g: Game,
  ) {
    this.origin.copy(g.pos);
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
    this.life = 8 + Math.floor(this.id * 0.62);
    this.warning = this.bolt = 0;
    this.mark.copy(passage(this.stage, this.count, this.id)).add(this.origin);
    this.mark.z -= 52;
    g.mag = g.pull = g.dash = g.boost = 0;
    g.shots = [];
    this.drop = false;
  }
  step(g: Game, dt: number) {
    g.kick *= 0.7;
    this.repair = Math.max(0, this.repair - dt);
    this.time += dt;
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
    const x = input.x + Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
      y = input.y + Number(keys.has("KeyS")) - Number(keys.has("KeyW"));
    g.bank += (-0.48 * x - g.bank) * 0.14;
    g.pos.x = Math.max(-7, Math.min(7, g.pos.x + x * dt * 7 + input.dx * 9));
    g.pos.y = Math.max(-3.6, Math.min(4, g.pos.y - y * dt * 7 - input.dy * 9));
    input.dx = input.dy = 0;
    const speed = this.stage === 0 && g.dash ? 2.1 : 1;
    this.progress += (dt * speed) / [5.8, 8.2, 6.6][this.stage];
    const f = this.progress;
    const base = passage(this.stage, this.count, this.id);
    this.mark.copy(this.origin).add(base);
    this.mark.z += -52 + 52 * f;
    if (this.stage === 1) {
      this.mark.x += Math.sin(this.time * 1.6) * 1.8;
      this.mark.z = Math.min(this.origin.z - 10, this.mark.z);
      if (f > 0.4 && f < 0.41 && !this.warning) {
        this.warning = 1.45;
        this.danger.copy(g.pos);
        note(240, 110, 0.42);
      }
      if (this.warning) {
        this.warning = Math.max(0, this.warning - dt);
        if (!this.warning && this.danger.distanceTo(g.pos) < 2.2 && !g.dash) {
          g.hurt = 1.36;
          g.hp = Math.max(0, g.hp - 20);
          this.combo = 0;
          fracture(false);
          if (!g.hp) {
            g.hp = 100;
            this.repair = 2.8;
            this.reset(g);
            return false;
          }
        }
      }
      g.firing = input.fire || keys.has("Space") || g.fireQueued;
      g.fireQueued = false;
      if (g.firing && g.charge === 0) {
        g.side *= -1;
        g.charge = 0.17;
        g.kick = 1;
        g.shots.push({
          p: g.pos.clone().add(new V(g.side, 0.2, 0)),
          dir: new V(),
          life: 1.7,
          side: g.side,
          wide: false,
          mega: false,
        });
        note(310, 90, 0.09, 0.04);
      }
      for (const a of g.shots) {
        a.dir.copy(this.mark).sub(a.p);
        if (a.dir.length() < 1.2) {
          a.life = 0;
          this.life--;
          g.contact = 0.11;
        } else a.p.addScaledVector(a.dir.normalize(), dt * 36);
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
    const dist = g.pos.distanceTo(this.mark);
    if (this.stage === 2 && g.pull) this.drop = true;
    const won =
      this.stage === 0
        ? dist < 2.8
        : this.stage === 1
          ? this.life <= 0
          : this.drop && dist < 17;
    if (won || f >= 1.03) {
      this.success = won;
      if (won) {
        this.count++;
        this.combo++;
        this.hit = 1.5;
        note(480, 1200, 0.28);
        if (this.stage === 1) fracture(true);
      } else {
        this.hit = 0.68;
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
    if (this.stage !== 1)
      for (let k = 0; k < 48; k++) {
        const a = (k * Math.PI) / 24 + t * 0.5,
          r = this.stage === 2 ? 1.9 : 2.8,
          q = p.clone().add(new V(Math.cos(a) * r, Math.sin(a) * r, 0));
        v.cubes.addOne(q, k % 6 ? this.color : "jet", 0.29, a);
        v.lights.addOne(q, this.color, 1.2, 0, 0.61);
      }
    if (this.stage === 2) {
      v.cubes.addOne(p, "gold", 1.63, t);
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
