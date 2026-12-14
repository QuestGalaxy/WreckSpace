import { Odyssey } from "./odyssey";
import { stat } from "./legacy";
import { Vector3 as V } from "three";
import type { Game } from "./game";
import type { View } from "./render";
import { Body, M, rng, Cell } from "./vox";
import { landmark, haven, leviathan, rock, types } from "./archipelago";
import { Colony, worldName, credit, materials, plans, tier } from "./colony";
import { note } from "./audio";
import { build } from "./world";

const encounters = [
  "Golden comet",
  "Mayday · Free the courier",
  "Pirate raid",
  "Derelict · Salvage plans",
  "Wormhole",
  "Meteor shower",
];
const paint: M[] = ["white", "gold", "pink", "mint", "red", "blue"];
type Site = { kind: number; done: boolean };
export class Universe {
  od = new Odyssey();
  sites = new Map<Body, Site>();
  target?: Body;
  approach?: Body;
  base?: Body;
  event?: Body;
  enemy?: Body;
  hp = 0;
  max = 0;
  next = 16;
  eventId = -1;
  attack = 0;
  bolts: { p: V; v: V }[] = [];
  drones = new Map<number, V>();
  anchor = new V();
  nextMine = 0;
  nextShip = 0;
  docked = false;
  warning = 0;
  wave = 0;
  queue: V[] = [];
  original = new Set<Body>();
  escort = 0;
  autoSave = 0;
  lastCount = 0;
  rift?: V;
  storm = 0;
  nextStorm = 26;
  miner?: Body;
  mineClock = 0;

  constructor(
    public c: Colony,
    public id: number,
    public save: () => void,
  ) {}
  get sector() {
    return this.id % 9;
  }
  get galaxy() {
    return Math.floor(this.id / 9);
  }
  get name() {
    return worldName(this.id);
  }
  get pickup() {
    return (
      1 +
      stat(this.c, 2) +
      this.c.modules[2] * 0.12 +
      (this.c.active.includes(4) ? 0.35 : 0)
    );
  }
  get cargo() {
    return (
      80 +
      this.c.legacy.districts[0] * 5 +
      (this.c.level >= 5 ? 40 : 0) +
      10 * this.c.modules[6]
    );
  }
  get hazard() {
    return [3, 5, 7, 8].includes(this.sector) || this.galaxy > 0;
  }
  add(g: Game, p: V, k: number, seed: number) {
    const b = rock(p, k, seed);
    g.bodies.push(b);
    this.sites.set(b, { kind: k, done: false });
    return b;
  }
  start(g: Game, docked = false) {
    const c = this.c;
    g.space = this;
    g.hold.limit = this.cargo;
    this.docked = docked;
    if (this.id) g.bodies.push(landmark(this.id));
    if (!c.visited.includes(this.id)) c.visited.push(this.id);
    if (!this.id) {
      if (!docked) g.load();
      this.original = new Set(g.bodies);
      this.base = haven(c.level);
      g.bodies.push(this.base);
      if (docked) {
        g.pos.set(0, 2, 5);
        g.yaw = Math.PI;
        g.pitch = -0.12;
        g.prev.copy(g.pos);
        g.safe.copy(g.pos);
        this.od.start(this, g);
        this.target = this.base;
        return;
      }
    } else {
      g.arcade.gates = [];
      if ([1, 2, 6].includes(this.sector)) {
        const z = this.sector === 6 ? 3 : this.sector;
        for (const b of build(z, () => {})) {
          b.p.z += [0, 150, 285, 425][z] - 58;
          g.bodies.push(b);
        }
      }
    }
    if (this.sector === 8) {
      this.enemy = this.target = leviathan(this.galaxy);
      this.max = this.hp = 32 + this.galaxy * 14;
      g.bodies.push(this.enemy);
      this.next = Infinity;
    } else {
      const k = [0, 0, 1, 2, 8, 5, 4, 7][this.sector];
      const first = this.add(g, new V(0, 0, -19), k, c.runs + this.id);
      if (!docked) this.target = first;
    }
    this.od.start(this, g);
    if (this.galaxy === 4) {
      this.od.next = 8;
      this.next = 32;
    }
    const rand = rng(731 + this.id * 85 + c.runs);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4,
        r = 38 + rand() * 48;
      const k = (i + this.id + c.runs) % 9;
      this.add(
        g,
        new V(Math.sin(a) * r, (rand() - 0.5) * 45, Math.cos(a) * r),
        k,
        Math.floor(rand() * 90000),
      );
    }
    if (!docked && c.lost.length && c.lostAt === this.id) {
      this.target = this.event = this.add(g, new V(5, 2, -14), 4, 78);
      this.eventId = 6;
    }
    this.save();
  }
  focus(g: Game, b = this.target) {
    if (!b) return;
    this.target = b;
    const v = b.p.clone().sub(g.pos);
    g.yaw = Math.atan2(-v.x, -v.z);
    g.pitch = Math.atan2(v.y, Math.hypot(v.x, v.z));
    g.turn = g.tilt = 0;
  }
  scan(g: Game) {
    let list = [...this.sites].filter(
      ([b, s]) => !s.done && b.cells.size && b !== this.target,
    );
    list.sort(
      ([a], [b]) => a.p.distanceToSquared(g.pos) - b.p.distanceToSquared(g.pos),
    );
    const desired = [0, 0, 0, 1, 1, 5, 5, 2, 2, 7][this.c.level];
    const rare =
      this.c.level >= 3
        ? list.find(([, site]) => site.kind === desired)?.[0]
        : undefined;
    this.focus(
      g,
      this.enemy ??
        this.od.objective ??
        this.event ??
        rare ??
        list[0]?.[0] ??
        this.target,
    );
  }
  signal(g: Game) {
    const c = this.c;
    let k = (c.events++ + this.id) % 6;
    if (
      this.hazard &&
      g.hold.items.length > 40 &&
      k !== 2 &&
      c.events % 2 === 0
    )
      k = 2;
    if (!this.hazard && k === 2) k = 0;
    this.eventId = k;
    const p = new V(4, 1, -26).applyQuaternion(g.rot).add(g.pos);
    this.target = this.event = this.add(
      g,
      p,
      [0, 1, 4, 4, 5, 3][k],
      c.events + 400,
    );
    if (k === 2) {
      this.enemy = this.event;
      this.max = this.hp = 11 + this.galaxy * 4;
      this.attack = 0;
      this.escort = 1;
    }
    if (k === 5)
      for (let i = 0; i < 4; i++) {
        const b = this.add(
          g,
          p.clone().add(new V(-18 + i * 9, 12 + i, -5)),
          3,
          i,
        );
        b.spin = 0.18;
        b.v.set(1, -5, 2);
      }
    g.arcade.notify(encounters[k] + " · Follow the signal", 3);
    this.next = g.elapsed + 38;
    this.save();
  }
  break(g: Game, b: Body, cells: Cell[]) {
    const site = this.sites.get(b);
    if (!site || site.done || b === this.enemy || !cells.length) return;
    const core = cells.some(
      (v) => v.m === "nova" || Math.hypot(v.x, v.y, v.z) < 2,
    );
    if (!core && b.cells.size > 30) return;
    site.done = true;
    this.od.fracture(this, g, b);
    if (this.od.event === 0 || this.od.objective === b) this.od.progress++;
    this.od.loot(this, g, b.p, site.kind);

    const c = this.c,
      k = site.kind;
    if (!c.surveyed.includes(this.id)) {
      c.surveyed.push(this.id);
      c.bank[2] += c.legacy.districts[3] * 4;
    }
    if (!c.finds.includes(k)) c.finds.push(k);
    if (k === 2) c.bank[4] += 1 + this.galaxy;
    if (k === 7) c.bank[6]++;
    c.bank[5]++;
    const gain = [1, 2, 1, 3, 2, 3, 3, 6, 2][k];
    c.bank[gain] += k === 7 ? 0 : 4 + this.galaxy * 2;
    let text = types[k] + " · +1 Nova";
    if (b === this.event) {
      switch (this.eventId) {
        case 0:
          c.bank[1] += 24;
          text = "Comet cracked · +24 Gold";
          break;
        case 1:
          c.rescues++;
          c.legacy.crew++;
          c.legacy.rep[0] += 2;
          c.bank[2] += 16;
          text = "Courier safe · +16 Crystal";
          break;
        case 3:
          c.blueprint++;
          c.bank[3] += 12;
          text = "Hull paint unlocked · +12 Amethyst";
          break;
        case 4:
          this.rift = b.p.clone();
          c.bank[6]++;
          text = "Fly through the rift · Hidden vault";
          break;
        case 6:
          credit(c, materials(c.lost, c.level));
          c.lost = [];
          text = "Lost materials recovered";
          break;
      }
      this.event = undefined;
    }
    if (b === this.target) this.target = undefined;
    g.pull = Math.max(g.pull, 5);
    g.flashes.push({ p: b.p.clone(), life: 0.55, m: "hot", big: true });
    g.fractureTime = 1.85;
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      g.echoes.push({
        b,
        at: new V(Math.cos(a) * 4, Math.sin(a) * 4, (j % 3) - 1),
        delay: 0.07 * (j + 1),
      });
    }
    if (k === 3)
      for (const other of this.sites.keys())
        if (other !== b && other.p.distanceTo(b.p) < 15)
          g.echoes.push({ b: other, at: new V(), delay: 0.45 });
    g.arcade.notify(text, 2.5);
    note(470, 1780, 0.55);
    this.save();
  }
  hit(g: Game, b: Body, cell: Cell) {
    if (b !== this.enemy) return false;
    this.hp = Math.max(
      0,
      this.hp -
        (cell.m === "hot" || cell.m === "nova" ? 3 : g.gun === 1 ? 2 : 1),
    );
    g.contact = 0.14;
    g.rumble = 0.09;
    if (this.hp > 0) {
      if (this.hp % 4 === 0) g.breakCells(b, b.dig(cell, 1.1));
      return true;
    }
    if (
      this.sector === 8 &&
      this.od.event < 0 &&
      !this.c.trophies.includes(this.galaxy)
    )
      this.c.trophies.push(this.galaxy);
    if (this.od.objective === b) this.od.progress++;
    this.od.loot(this, g, b.p, this.sector === 8 ? 10 : 9);
    this.c.bank[6] += this.sector === 8 ? 3 : 1;
    this.c.bank[4] += 2;
    g.arcade.bonus += 1000;
    g.arcade.notify("Victory · Quantum recovered", 3);
    this.enemy = this.event = this.target = undefined;
    this.sites.delete(b);
    if (this.escort) {
      this.c.rescues++;
      this.escort = 0;
    }
    this.bolts = [];
    this.next = g.elapsed + 28;
    g.fractureTime = 1.85;
    g.flashes.push({ p: b.p.clone(), life: 0.7, big: true, m: "hot" });
    for (let i = -3; i <= 3; i++)
      g.breakCells(b, b.dig({ x: i * 4, y: 0, z: 0, m: "hot" }, 4));
    g.bodies = g.bodies.filter((x) => x !== b);
    note(880, 50, 0.8);
    this.save();
    return true;
  }
  loss(g: Game) {
    const c = this.c;
    if (!c.lost.length) {
      c.lost = g.hold.items.splice(Math.ceil(g.hold.items.length * 0.7));
      c.lostAt = this.id;
    }
    g.hp = 100;
    g.hurt = 4;
    g.pos.set(0, 0, 0);
    g.safe.copy(g.pos);
    g.prev.copy(g.pos);
    this.bolts = [];
    g.arcade.notify(
      c.lost.length
        ? "Rescued · Revisit system for lost cargo"
        : "Rescued · Shield restored",
      3,
    );
    this.save();
  }
  tick(g: Game, dt: number) {
    const c = this.c,
      t = g.elapsed;
    if (this.base && g.pos.distanceTo(this.base.p) < 9 && !this.docked)
      this.docked = true;
    if (
      this.target &&
      (!g.bodies.includes(this.target) || !this.target.cells.size)
    )
      this.target = undefined;
    this.od.tick(this, g, dt);
    if (this.od.event < 0 && !this.event && !this.enemy && t > this.next)
      this.signal(g);
    if (t > this.autoSave && this.lastCount !== g.hold.items.length) {
      this.autoSave = t + 1;
      this.lastCount = g.hold.items.length;
      this.save();
    }
    if (this.rift && this.rift.distanceToSquared(g.pos) < 49) {
      this.rift = undefined;
      const place = g.pos.clone().addScaledVector(g.forward, 160);
      g.pos.copy(place);
      g.prev.copy(place);
      g.safe.copy(place);
      this.target = this.add(
        g,
        place.clone().addScaledVector(g.forward, 24),
        7,
        c.events + 994,
      );
      g.arcade.notify("Hidden vault · Find the Quantum core", 3);
      g.voyage.warp = 0.65;
    }
    if (this.hazard && this.sector !== 8 && t > this.nextStorm) {
      this.nextStorm = t + 42;
      this.storm = 9;
      g.arcade.notify(
        [
          "Solar wind",
          "Ember storm",
          "Crystal tide",
          "Gravity surge",
          "Stardust wake",
        ][this.galaxy] + " · Boost to ride",
        3,
      );
    }
    if (this.storm > 0) {
      this.storm -= dt;
      if (g.dash) g.speed = Math.max(16, g.speed);
      else if (this.galaxy === 3) g.slip += dt * Math.sin(t) * 3;
      if (this.galaxy === 2) g.pull = Math.max(g.pull, 0.3);
    }
    if (t > this.mineClock) {
      this.mineClock = t + 3.2;
      this.miner = [...this.sites.keys()].find(
        (b) =>
          b !== this.target &&
          b !== this.event &&
          b.cells.size > 40 &&
          b.p.distanceTo(g.pos) < 68,
      );
      if (this.miner) {
        const b = this.miner;
        const h = b.ray(b.p.clone().add(new V(0, 15, 0)), new V(0, -1, 0), 12);
        if (h) {
          b.dig(h.cell, 1.4);
          g.flashes.push({ p: h.point, life: 0.28, big: false, m: "aqua" });
          g.add(h.point, "aqua");
        }
      }
    }
    if (this.queue.length && this.sites.size < 28) {
      const p = this.queue.shift()!;
      this.add(g, p, (this.wave++ + this.id) % 9, this.wave * 52);
    }
    if (
      this.event &&
      this.event !== this.enemy &&
      this.eventId !== 6 &&
      t > this.next
    ) {
      if (this.target === this.event) this.target = undefined;
      this.event = undefined;
      this.next = t + 10;
    }
    if (g.pos.distanceToSquared(this.anchor) > 55 ** 2) {
      this.anchor.copy(g.pos);
      for (const b of this.sites.keys())
        if (
          b !== this.event &&
          b !== this.od.objective &&
          b.p.distanceToSquared(g.pos) > 120 ** 2
        )
          this.sites.delete(b);
      g.bodies = g.bodies.filter(
        (b) =>
          b === this.base ||
          b === this.od.ark ||
          b === this.od.objective ||
          b === this.event ||
          b === this.enemy ||
          this.original.has(b) ||
          b.p.distanceToSquared(g.pos) < 120 ** 2,
      );
      g.drops = g.drops.filter(
        (d) => d.start || d.p.distanceToSquared(g.pos) < 95 ** 2,
      );
      this.queue = [];
      for (let i = 0; i < 7; i++) {
        const p = new V(Math.sin(i * 4) * 36, Math.cos(i * 3) * 16, -58 - i * 4)
          .applyQuaternion(g.rot)
          .add(g.pos);
        this.queue.push(p);
      }
    }
    if (!g.hurt)
      g.hp = Math.min(
        100,
        g.hp +
          dt *
            (c.legacy.districts[2] * 0.3 +
              c.modules[4] * 0.5 +
              (c.active.includes(3) ? 2 : 0)),
      );
    if (this.enemy) {
      const boss = this.sector === 8 || this.od.event === 5;
      const b = this.enemy;
      if (!boss && b.p.distanceTo(g.pos) > 65) {
        if (this.od.objective === b) this.od.expires = t;
        this.enemy = this.event = this.target = undefined;
        this.bolts = [];
        this.escort = 0;
        this.next = t + 22;
        return;
      }
      if (boss && this.od.event !== 5) {
        b.p.x = Math.sin(t * 0.7) * (2 + this.galaxy * 0.45);
        b.p.y = Math.sin(t * 1.1) * 1.2;
      }
      if (!boss)
        b.p.lerp(new V(0, 0, -21).applyQuaternion(g.rot).add(g.pos), dt * 1.4);
      this.attack += dt;
      const period = (this.hp < this.max * 0.5 ? 2 : 3) - this.galaxy * 0.14;
      this.warning = this.attack / period;
      if (this.attack >= period && b.p.distanceTo(g.pos) < 56) {
        this.attack = 0;
        for (let i = boss ? -1 : 0; i <= (boss ? 1 : 0); i++) {
          const v = g.pos
            .clone()
            .sub(b.p)
            .add(
              new V(
                i * 4 * Math.cos(t * this.galaxy),
                i * 4 * Math.sin(t * this.galaxy),
                0,
              ),
            )
            .normalize()
            .multiplyScalar(14);
          this.bolts.push({ p: b.p.clone(), v });
        }
      }
    }
    this.bolts = this.bolts.filter((a) => {
      a.p.addScaledVector(a.v, dt);
      const d = a.p.distanceTo(g.pos);
      if (d > 80) return false;
      if (d < 1.85) {
        if (!g.hurt) {
          g.hp -=
            (1 - stat(c, 3)) *
            (g.kit.cloak ? 0 : 1) *
            (c.active.includes(2) ? 6 : 13) *
            (1 - 0.1 * c.modules[3]);
          g.hurt = 1.3;
          if (g.hp <= 0) this.loss(g);
        }
        return false;
      }
      return true;
    });
    if (c.active.includes(1) && t > this.nextMine) {
      this.nextMine = t + 1.6;
      const h = g.ray(g.pos, g.forward, 32);
      if (h && !h.body.fixed && h.body !== this.enemy) g.impact(h, true, 1.9);
    }
    if (
      c.active.includes(5) &&
      g.hold.items.length >= g.hold.limit - 5 &&
      t > this.nextShip
    ) {
      this.nextShip = t + 8;
      credit(c, materials(g.hold.items.splice(0, 30), c.level));
      this.save();
      g.arcade.notify("Haul · 30 cubes sent home");
    }
    if (c.active.includes(0)) {
      const pip = this.drones.get(0) ?? g.pos.clone();
      const drop = g.drops.find(
        (d) => !d.start && d.p.distanceToSquared(g.pos) < 55 ** 2,
      );
      pip.lerp(
        drop?.p ?? new V(-3, 1, -2).applyQuaternion(g.rot).add(g.pos),
        dt * 5,
      );
      this.drones.set(0, pip);
      if (
        drop &&
        pip.distanceToSquared(drop.p) < 4 &&
        g.hold.items.length < g.hold.limit
      ) {
        for (const d of g.drops)
          if (!d.start && d.p.distanceToSquared(pip) < 24) {
            d.start = d.p.clone();
            d.side = -1;
          }
      }
    }
    if (g.drops.length > 500)
      g.drops = g.drops
        .filter((d) => d.start)
        .concat(g.drops.filter((d) => !d.start).slice(-320));
  }
  draw(g: Game, v: View, t: number) {
    this.od.draw(this, g, v, t);
    const { cubes, stones, lights } = v,
      c = this.c;
    const dot = (p: V, m: M, s: number) => {
      cubes.addOne(p, m, s);
      lights.addOne(p, m, s * 5, 0, 0.6);
    };
    if (this.base && this.base.p.distanceToSquared(g.pos) < 70 ** 2) {
      for (let i = 0; i < 4 + c.level; i++) {
        const p = this.base.world(
          new V(
            (i % 2 ? 1 : -1) * (6 + (i % 4)),
            2.5,
            Math.cos(t * 0.67 + i) * 10,
          ),
        );
        stones.addOne(p, "blue", 0.38, 0, 1, 0.58);
        dot(p.clone().add(new V(0, 0.44, 0)), "gold", 0.36);
      }
      if (c.level)
        for (let j = 0; j < 9; j++) {
          const age = (t * 0.6 + j / 9) % 1;
          dot(
            this.base.world(new V(-15 + Math.sin(age * 6), 11 + age * 7, -2)),
            "orange",
            0.34 * (1 - age),
          );
        }
    }
    if (this.docked) return;
    if (this.rift)
      for (let j = 0; j < 64; j++) {
        const a = (j * Math.PI) / 32 + t;
        const p = this.rift
          .clone()
          .add(new V(6 * Math.cos(a), 6 * Math.sin(a), Math.sin(a * 4)));
        dot(p, j % 2 ? "pink" : "aqua", 0.48);
      }
    if (this.storm > 0)
      for (let i = 0; i < 84; i++) {
        const p = new V(
          Math.sin(i * 17) * 26,
          Math.cos(i * 23) * 16,
          ((i * 31 + t * 23) % 55) - 50,
        )
          .applyQuaternion(g.rot)
          .add(g.pos);
        cubes.addOne(
          p,
          (["hot", "orange", "aqua", "pink", "gold"] as M[])[this.galaxy],
          0.13,
          t,
        );
      }
    for (const a of this.bolts) dot(a.p, "red", 0.64);
    if (this.enemy)
      dot(
        this.enemy.p.clone().add(new V(0, 0, 5)),
        this.warning > 0.7 ? "red" : "hot",
        0.65 + Math.min(1, this.warning),
      );
    if (this.target && this.target !== this.base) {
      const p = this.target.p.clone();
      p.y += this.target.s * 10 + 1 + Math.sin(t * 3) * 0.3;
      for (let j = -2; j <= 2; j++)
        dot(p.clone().add(new V(j * 0.32, Math.abs(j) * 0.3, 0)), "hot", 0.32);
    }
    for (let i = 0; i < 8; i++) {
      const a = t * (0.13 + i * 0.012) + i * 2.4;
      const p =
        this.event && this.eventId === 1 && i === 0
          ? this.event.p.clone().add(new V(0, 4, 0))
          : new V(
              32 * Math.cos(a),
              6 * Math.sin(a * 2) + 4,
              31 * Math.sin(a) - 20,
            ).add(this.anchor);
      if (i === 2 && this.miner) {
        p.copy(this.miner.p).add(new V(0, 13, 0));
        for (let k = 0; k < 3; k++)
          dot(
            p.clone().add(new V(0, -((k + t * 4) % 3) * 2.1, 0)),
            "aqua",
            0.19,
          );
      }
      if (this.escort && i === 0 && this.enemy)
        p.copy(this.enemy.p).add(new V(6, 1, -4));
      if (i === 1)
        p.copy(g.pos).add(
          new V(
            11 + Math.cos(t * 0.65) * 5,
            2,
            -18 + Math.sin(t * 0.65) * 5,
          ).applyQuaternion(g.rot),
        );
      const m = paint[i % 6];
      if (i === 1 || i === 2) {
        for (let cargo = 0; cargo < 4; cargo++) {
          const pod = p
            .clone()
            .add(new V((cargo % 2) - 0.5, 0.41, Math.floor(cargo / 2) - 0.5));
          stones.addOne(pod, i === 1 ? "gold" : "orange", 0.74);
        }
        dot(p.clone().add(new V(0, 0, -1.3)), "ice", 0.47);
      }

      for (let j = -2; j <= 2; j++)
        stones.addOne(p.clone().add(new V(0, 0, j * 0.47)), m, 0.56);
      for (const side of [-1, 1]) {
        stones.addOne(p.clone().add(new V(0.6 * side, 0, 0)), "steel", 0.62);
        dot(
          p.clone().add(new V(0.6 * side, 0, 0.48)),
          i % 2 ? "aqua" : "hot",
          0.29,
        );
      }
    }
    c.active.forEach((id, i) => {
      const p =
        id === 0 && this.drones.has(0)
          ? this.drones.get(0)!
          : new V(
              (i % 2 ? -1 : 1) * (3 + i * 0.49),
              0.8 + Math.sin(3 * t + i) * 0.36,
              -1 - i * 0.5,
            )
              .applyQuaternion(g.rot)
              .add(g.pos);
      const local = (x: number, y: number, z: number) =>
        new V(x, y, z).applyQuaternion(g.rot).add(p);
      stones.addOne(p, "white", 0.61);
      for (const s of [-1, 1]) {
        stones.addOne(local(s * 0.46, 0, 0), "steel", 0.28);
        dot(local(s * 0.46, -0.16, 0), "aqua", 0.17);
      }
      dot(local(0, 0.06, 0.32), paint[(id + 1) % 6], 0.29);
    });
    if (c.legacy.cockpit) return;
    for (const s of [-1, 1]) {
      const local = (x: number, y: number, z: number) =>
        new V(s * x, y, z).applyQuaternion(this.od.rotation).add(this.od.hull);
      for (const tile of c.wings) {
        const x = tile % 6,
          y = Math.floor(tile / 6);
        stones.addOne(
          local(1.65 + x * 0.21, 0.18 + 0.05 * x, 0.27 + y * 0.22),
          paint[c.paint],
          0.226,
        );
      }
      for (let i = 0; i < c.modules[0] + tier(c); i++)
        stones.addOne(
          local(2.1 + i * 0.14, 0.08 + i * 0.08, 0.78),
          paint[c.paint],
          0.21,
        );
      for (let i = 0; i < c.modules[3]; i++)
        stones.addOne(local(0.36 + i * 0.18, 0.44, 1), paint[c.paint], 0.22);
      if (c.level >= 2 || c.modules[1])
        dot(
          local(0.8, 0, 1.97),
          (["aqua", "pink", "hot"] as M[])[c.trail],
          0.22 + 0.04 * c.modules[1],
        );
    }
  }
  objective(g: Game) {
    if (this.enemy)
      return [
        this.nameForEnemy + " · " + this.hp + " HP",
        this.hp,
        this.max,
      ] as const;
    const plan = plans[this.c.level];
    if (!plan && this.c.legacy.ark === 5)
      return [
        "Starfall · " + this.c.trophies.length + "/5 guardians",
        this.c.trophies.length,
        5,
      ] as const;
    if (!plan)
      return [
        "Guardians · " + this.c.trophies.length + "/4",
        this.c.trophies.length,
        4,
      ] as const;
    const gain = materials(g.hold.items, this.c.level);
    const i = plan[2].findIndex((n, j) => this.c.bank[j] + gain[j] < n);
    if (i < 0) return ["Base · Build " + plan[0], 1, 1] as const;
    const n = this.c.bank[i] + gain[i];
    return [
      plan[0] +
        " · " +
        ["Iron", "Gold", "Crystal", "Amethyst", "Magma", "Nova", "Quantum"][i] +
        " " +
        n +
        "/" +
        plan[2][i],
      n,
      plan[2][i],
    ] as const;
  }
  get nameForEnemy() {
    return this.od.event === 5
      ? "World Boss"
      : this.sector === 8
        ? this.name
        : "Pirate";
  }
  get hint() {
    if (this.od.event >= 0)
      return this.od.event === 4
        ? "Seek the blue whale"
        : "Base · Radar to find the objective";
    if (this.rift) return "Fly through the ring · Hidden vault";
    if (this.enemy)
      return this.warning > 0.72
        ? "Incoming · Double tap stick to dodge"
        : "Hold fire on the glowing core";
    if (this.event)
      return (
        (encounters[this.eventId] ?? "Recover cargo") + " · Break the core"
      );
    if (this.target && this.sites.has(this.target))
      return types[this.sites.get(this.target)!.kind] + " · Hold fire to drill";
    return "Base to unload · Scan for a new vein";
  }
}
