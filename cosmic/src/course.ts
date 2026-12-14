import { Skyway, outcrop } from "./skyway";
import { guns, arrives, volley } from "./combat";
import { Vector3 as V, Euler } from "three";
import { Body, fighter, rng, tree, type M } from "./vox";
import { clamp, type Game } from "./game";
import { input, keys } from "./input";
import { note, fracture } from "./audio";
import type { View } from "./render";
import { lockSurface, Fragments } from "./rift";
import { chapters } from "./chapters";

export type Action = "fire" | "mag" | "boost";

export function targetFor(id: number, node: number) {
  const part = node % 3,
    section = Math.floor(node / 3);
  const action: Action =
    part === 2 ? (chapters[id][5].split(",")[section] as Action) : "fire";
  return {
    action,
    kind: part === 0 ? "rock" : part === 1 ? "pirate" : action,
    name:
      part === 0
        ? "Break the energy rock"
        : part === 1
          ? "Destroy the pirate"
          : chapters[id][4].split("|")[section],
  };
}
function asteroid(id: number, node: number) {
  const b = new Body(new V(), 0.62),
    rand = rng(205 + id * 7 + node);
  for (let x = -7; x <= 7; x++)
    for (let y = -6; y <= 6; y++)
      for (let z = -6; z <= 6; z++) {
        const r = Math.hypot(x * (node % 3 === 0 ? 0.76 : 0.91), y, z);
        const stratum =
          Math.sin(x * 0.89 + z * 0.41) +
          Math.cos(y * 1.1 - z * 0.56) +
          rand() * 0.42;
        if (r > 5.35 + rand()) continue;
        const vein = Math.abs(y + 0.48 * x + Math.cos(x + id)) < 1.35;
        b.put(
          x,
          y,
          z,
          vein || r < 3
            ? rand() > 0.4
              ? "amber"
              : "orange"
            : rand() < 0.28
              ? "deep"
              : rand() < 0.8
                ? "rock"
                : "light",
        );
      }
  if (node % 3 === 0) {
    const top: M = id < 2 ? "lime" : chapters[id][7];
    for (let x = -4; x <= 4; x++)
      for (let z = -2; z <= 2; z++) {
        const y = Math.floor(Math.sqrt(34 - x * x * 0.64 - z * z));
        b.put(x, y, z, top);
      }
    if (id === 0 || id === 1 || id === 5) tree(b, -2, 5, 0, 3, true);
    for (let x = 1; x <= 3; x++)
      b.box(x, 5, 1, 1, x === 2 ? 4 : 2, 1, x === 2 ? "aqua" : "mint");
  }
  return b;
}
export class Course {
  field: Body[] = [];
  skyway = new Skyway();
  target = new Body();
  focus = new V();
  danger = new V();
  fragments = new Fragments();
  node = 0;
  distance = 0;
  hp = 0;
  max = 0;
  attack = 0;
  warning = 0;
  age = 0;
  wait = 0;
  burst = 0;
  armed = false;
  message = "";
  notice = 0;
  get objective() {
    return targetFor(this.id, this.node);
  }
  get bodies() {
    return this.wait ? this.field : [...this.field, this.target];
  }
  constructor(
    public id: number,
    node: number,
    public color: M,
    g: Game,
  ) {
    const rand = rng(724 + id);
    for (let k = 0; k < 20; k++) {
      const b = new Body(new V(), 0.53 + rand() * 0.62);
      for (let x = -5; x <= 5; x++)
        for (let z = -5; z <= 5; z++) {
          const d = Math.hypot(x, z);
          if (d > 4.3 + rand()) continue;
          for (let y = -Math.floor(7 - d + rand()); y <= 0; y++)
            b.put(
              x,
              y,
              z,
              y === 0
                ? id < 2
                  ? "grass"
                  : color
                : rand() < 0.36
                  ? "deep"
                  : "rock",
            );
        }
      outcrop(b, k, this.id, this.color);
      this.field.push(b);
    }
    this.node = node;
    this.distance = node * 60;
    this.spawn(g);
  }
  spawn(g: Game) {
    this.skyway.reset(this.node);
    const kind = this.objective.kind;
    this.age = this.attack = this.warning = this.wait = 0;
    this.armed = false;
    g.shots = [];
    g.dash = g.pull = g.boost = g.mag = g.charge = 0;
    this.hp = this.max =
      kind === "pirate"
        ? 21 + this.id + Math.floor(this.node / 3) * 3
        : kind === "rock"
          ? 13
          : 9;
    if (kind === "pirate") {
      this.target = fighter();
      if (this.node === 7) {
        for (const side of [-1, 1]) {
          this.target.box(
            side * 10 - 3,
            -2,
            -8,
            6,
            5,
            16,
            chapters[this.id][8],
          );
          this.target.box(side * 10 - 2, 3, -6, 4, 2, 11, chapters[this.id][7]);
        }
        this.hp = this.max += 12;
      }
      this.target.s = this.node === 7 ? 0.32 : 0.23;
      this.target.q.setFromAxisAngle(new V(0, 1, 0), Math.PI);
      for (const c of this.target.cells.values())
        if (c.m === "white") c.m = "night";
    } else if (kind === "boost" || kind === "mag") {
      this.target = new Body(new V(), 0.43);
      if (kind === "mag") {
        this.target.box(-2, -3, -2, 5, 7, 5, "white");
        this.target.box(-2, 0, 2, 5, 2, 1, "steel");
        for (const y of [-4, 4]) this.target.box(-2, y, -2, 5, 1, 5, "ruby");
      }
    } else this.target = asteroid(this.id, this.node);
    this.pose(g);
  }
  pose(g: Game) {
    const kind = this.objective.kind;
    const a = this.node * 2.4;
    const offset =
      kind === "pirate" ? Math.sin(this.age * 1.4) * 4.3 : Math.sin(a) * 3.3;
    this.target.p.set(
      offset,
      1.95 + 0.95 * Math.sin(this.age + a),
      g.pos.z - 15 - Math.max(0, (this.node + 1) * 60 - this.distance),
    );
    if (kind === "rock" || kind === "fire")
      this.target.q.setFromEuler(
        new Euler(
          0.13 * Math.cos(this.age),
          0.24 * Math.sin(this.age),
          this.age * 0.16,
        ),
      );
    this.focus.copy(this.target.p);
    if (kind === "rock" || kind === "fire")
      this.focus.add(
        new V(
          (this.hp / this.max - 0.5) * 4,
          0,
          1.25 + (this.hp / this.max) * 1.5,
        ),
      );
    if (kind === "rock" || kind === "fire")
      lockSurface(this.target, this.focus);
  }
  get pattern() {
    return Math.floor(this.node / 3);
  }
  get escape() {
    return (
      ["Leave the circle", "Dodge sideways", "Dodge up or down"][this.pattern] +
      " · Boost at impact"
    );
  }
  threatened(p: V) {
    const x = p.x - this.danger.x,
      y = p.y - this.danger.y;
    return this.pattern === 0
      ? Math.hypot(x, y) < 2.4
      : this.pattern === 1
        ? Math.abs(x) < 1.8
        : Math.abs(y) < 1.25;
  }
  say(s: string) {
    this.message = s;
    this.notice = 1.85;
  }
  step(g: Game, dt: number, heavy: boolean) {
    this.notice = Math.max(0, this.notice - dt);
    this.burst = Math.max(0, this.burst - dt);
    this.fragments.tick(dt, g.pull || g.kit.has(2) ? g.pos : undefined);
    this.age += dt;
    g.elapsed += dt;
    g.reactions.tick(dt);
    for (const k of [
      "dash",
      "boost",
      "mag",
      "pull",
      "hurt",
      "rumble",
      "charge",
      "contact",
      "kick",
    ] as const)
      g[k] = Math.max(0, g[k] - dt);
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
    g.bank += (-0.45 * x - g.bank) * 0.14;
    g.pos.x = clamp(
      g.pos.x +
        x *
          dt *
          7 *
          g.kit.thrust *
          g.kit.sensitivity *
          (g.model === 1 ? 1.18 : 1) +
        input.dx * 9,
      -6,
      6,
    );
    g.pos.y = clamp(
      g.pos.y -
        y *
          dt *
          7 *
          g.kit.thrust *
          g.kit.sensitivity *
          (g.model === 1 ? 1.18 : 1) -
        input.dy * 9,
      -3,
      3,
    );
    input.dx = input.dy = 0;
    if (this.skyway.flyby(this.distance, g))
      this.say("Close pass · +35 on clear");
    if (this.skyway.collect(this.distance, g))
      this.say("Gold cache · +50 on clear");
    g.collect(dt);
    g.flashes = g.flashes.filter((a) => (a.life -= dt) > 0);
    if (this.wait) {
      const glide = Math.min((this.node + 1) * 60 - this.distance, dt * 16);
      this.distance += glide;
      g.pos.z -= glide;
      g.speed = glide / dt;
      this.wait = Math.max(0, this.wait - dt);
      if (
        this.wait === 0 &&
        (g.drops.length || this.distance < (this.node + 1) * 60)
      )
        this.wait = 0.05;
      return this.wait === 0;
    }
    const action = this.objective.action;
    if ((action === "mag" && g.pull) || (action === "boost" && g.dash))
      this.armed = true;
    const advance = Math.min(
      dt * (g.dash ? 26 : 14),
      Math.max(0, (this.node + 1) * 60 - this.distance),
    );
    this.distance += advance;
    g.pos.z -= advance;
    g.speed = advance / dt;
    this.pose(g);
    const near = this.distance >= (this.node + 1) * 60 - 8;
    if (this.objective.kind === "pirate" && this.age > 0.4) {
      this.attack += dt * (g.reactions.cold ? 0.55 : 1);
      if (this.attack > 0.7 && !this.warning) {
        this.warning = 1.6;
        this.danger.copy(g.pos);
        note(280, 110, 0.34);
      }
      if (this.warning) {
        this.danger.z = g.pos.z;
        this.warning = Math.max(
          0,
          this.warning - dt * (g.reactions.cold ? 0.55 : 1),
        );
        if (!this.warning) {
          this.attack = 0;
          if (this.threatened(g.pos) && !g.dash && !g.kit.cloak) {
            g.hurt = 1.36;
            g.hp -= 18 * g.kit.armor;
            fracture(false);
            if (g.hp <= 0) {
              g.hp = 100;
              this.say("Shield restored · Progress saved");
            } else
              this.say(
                "−" +
                  Math.round(18 * g.kit.armor) +
                  " shield · Leave the red zone",
              );
          } else if (g.impactFX.evade(g)) {
            this.burst = Math.max(4, this.burst);
            this.say("Perfect dodge · Next hit critical");
          } else this.say("Dodged!");
        }
      }
    }
    g.firing =
      action === "fire" &&
      (input.fire || !!input.padFire || keys.has("Space") || g.fireQueued);
    g.fireQueued = false;
    if (g.firing && !g.charge) {
      const id = heavy ? 1 : g.gun;
      g.charge = (guns[id].interval * (this.burst ? 0.64 : 1)) / g.kit.rate;
      volley(g, this.focus, id);
    }
    for (const shot of g.shots) {
      if (arrives(shot, this.focus, dt)) {
        shot.life = 0;
        const crit = g.impactFX.hit(g, this.focus, shot.mega);
        const id = shot.gun ?? 0;
        this.hp = Math.max(
          0,
          this.hp -
            (shot.goal?.x ?? 1) -
            g.reactions.hit(id, this.focus) -
            g.kit.impact(g, this.focus, crit) -
            (crit ? 2 : 0),
        );
        if (id === 6) this.burst = Math.max(this.burst, 1.1);
        g.flashes.push({
          p: this.focus.clone(),
          m: guns[id].color,
          life: 0.19,
          big: false,
        });
        if ((shot.mega || crit || this.hp % 2 === 0) && this.hp > 0)
          this.fragments.impact(
            g,
            this.target,
            this.focus,
            guns[id].color,
            1 - this.hp / this.max,
          );
        if (!this.hp) break;
      }
    }
    g.shots = g.shots.filter((s) => s.life > 0);
    if (action === "fire" ? this.hp <= 0 : near && this.armed) {
      this.wait = 1.15;
      this.warning = 0;
      g.shots = [];
      g.firing = false;
      if (action === "fire") {
        this.fragments.impact(g, this.target, this.focus, "amber", 1, true);
        fracture(true);
      }
      for (let j = -1; j <= 1; j++) {
        const p = this.focus.clone().add(new V(j * 1.4, Math.abs(j), 0));
        g.add(p, "amber");
        const d = g.drops[g.drops.length - 1];
        d.start = p.clone();
        d.side = j < 0 ? -1 : 1;
      }
      this.say(
        action === "fire"
          ? "Target down · Collecting cubes"
          : "Signal locked · Collecting cubes",
      );
    }
    return false;
  }
  draw(g: Game, v: View, reduced: boolean) {
    const t = reduced ? 0 : g.elapsed;
    this.fragments.draw(v, reduced);
    this.skyway.draw(v, g, this.distance, this.color, t, reduced);
    this.field.forEach((b, k) => {
      const z = -124 + ((this.distance + k * 23) % 136),
        s = k % 2 ? 1 : -1;
      b.p.set(
        s * (13 + ((k * 7) % 20)),
        Math.sin(k * 3.75) * 12 - 3 + Math.sin(t * 0.75 + k) * 0.65,
        g.pos.z + z,
      );
      if (k % 5 === 0 && z < 0 && z > -72) {
        const water = this.skyway.point;
        for (let j = 0; j < 17; j++) {
          const y = (j + t * 6) % 17;
          water.set(b.p.x - s * b.s * 3, b.p.y - y * b.s, b.p.z + 4 * b.s);
          v.cubes.addOne(
            water,
            this.id === 3 ? "orange" : "aqua",
            b.s * (1 - y * 0.035),
            0.04,
            0.92,
            b.s * 1.05,
          );
        }
      }
    });
    for (let j = 0; j < 3; j++) {
      const depth = (j + 1) * 180 - this.distance;
      if (depth > 125 || depth < -25) continue;
      for (let k = 0; k < 60; k++) {
        const a = (k * Math.PI) / 30;
        const ring = new V(13 * Math.cos(a), 12 * Math.sin(a), g.pos.z - depth);
        v.stones.addOne(ring, k % 5 ? "steel" : "jet", 1.19, a);
        if (k % 5 === 0) v.lights.addOne(ring, "aqua", 4, 0, 0.63);
      }
    }
    if (!reduced && g.speed > 0) {
      const flow = this.distance;
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4,
          r = 8 + (i % 7) * 0.62;
        const d = (i * 13.5 + flow) % 46;
        const spark = new V(Math.cos(a) * r, Math.sin(a) * r, g.pos.z - 46 + d);
        v.cubes.addOne(spark, i % 3 ? "ice" : "aqua", g.dash ? 0.21 : 0.105, a);
        if (g.dash)
          for (let j = 1; j < 4; j++) {
            spark.z -= 0.53;
            v.cubes.addOne(spark, "aqua", 0.18 - j * 0.033, a);
          }
      }
    }
    if (this.wait) {
      if (!reduced && this.wait > 0.48) {
        const u = (1.15 - this.wait) / 0.67;
        const radius = 1 + 8 * (1 - (1 - u) ** 3);
        const point = new V();
        for (let j = 0; j < 36; j++) {
          const a = (j * Math.PI) / 18;
          point
            .set(
              radius * Math.cos(a),
              radius * 0.43 * Math.sin(a),
              0.5 * Math.sin(a * 2),
            )
            .add(this.focus);
          v.cubes.addOne(point, j % 3 ? "amber" : "hot", 0.28 * (1 - u), a + u);
          if (j % 3 === 0)
            v.lights.addOne(point, "amber", 2.4, 0, 0.56 * (1 - u));
        }
      }
      return;
    }
    const p = this.target.p;
    const type = this.objective.kind;
    for (let k = 0; k < 44; k++) {
      const a = t * 0.5 + (k * Math.PI) / 22,
        r = type === "boost" ? 4.7 : type === "mag" ? 2.7 : 5;
      const q = p.clone().add(new V(Math.sin(a) * r, Math.cos(a) * r, 0));
      v.cubes.addOne(
        q,
        type === "pirate" ? "red" : type === "mag" ? "aqua" : "hot",
        type === "boost" ? 0.46 : 0.19,
        a,
      );
    }
    v.lights.addOne(this.focus, type === "pirate" ? "red" : "amber", 7, 0, 0.7);
    if (this.warning) {
      for (let k = 0; k < 44; k++)
        v.cubes.addOne(
          this.danger
            .clone()
            .add(
              this.pattern === 1
                ? new V(k % 2 ? 1.8 : -1.8, Math.floor(k / 2) * 0.6 - 6.3, 0)
                : this.pattern === 2
                  ? new V(
                      Math.floor(k / 2) * 1.2 - 12.6,
                      k % 2 ? 1.25 : -1.25,
                      0,
                    )
                  : new V(
                      Math.cos(k * 0.143) * 2.4,
                      Math.sin(k * 0.143) * 2.4,
                      0,
                    ),
            ),
          "red",
          0.24,
          k,
        );
      const bolt = p.clone().lerp(this.danger, 1 - this.warning / 1.6);
      v.cubes.addOne(bolt, "ruby", 1, t * 4);
      v.lights.addOne(bolt, "red", 4, 0, 0.78);
      if (!reduced)
        for (let j = 1; j <= 5; j++) {
          const trail = bolt.clone().lerp(p, j * 0.043);
          v.cubes.addOne(
            trail,
            j === 1 ? "hot" : "red",
            0.66 - j * 0.09,
            t * 4 - j,
          );
        }
    }
  }
}
