import { centerOf } from "./continents";
import { solve } from "./wilds";
import { cleaveCore, secrets } from "./reborn";
import {
  expedition,
  autopilot,
  Pilot,
  sites as fieldSites,
  award,
} from "./expedition";
import { Habitat, season, install, entry, landing, summit } from "./crown";
import {
  systems,
  systemState,
  Ecology,
  nearest,
  beacon,
  price,
  occurrence,
  populateGalaxy,
} from "./galaxy";
import { collide, cleave } from "./debris";
import { traffic, valleyExit, valleyStart, weather } from "./frontier";
import { Vector3 as V, Quaternion, Euler } from "three";
import { Body, key, type Cell, type M, palette } from "../vox";
import {
  drift,
  signals,
  cacheSite,
  costs,
  dock,
  generate,
  haven,
  honeyZ,
  hull,
  lengths,
  names,
  relay,
  sites,
  total,
} from "./world";

const navigatingSite = (n: number) => n >= 0 && n < 5;
const up = new V(0, 1, 0),
  axis = new V(0.21, 0.85, 0.48).normalize();
const materials = Object.keys(palette) as M[];
type Shot = { p: V; v: V; life: number };
type Loot = { p: V; v: V; id: number; age: number };
type Packed = {
  cells: string;
  p: number[];
  q: number[];
  s: number;
  v: number[];
  spin: number;
  pivot: number[];
};
export type Input = {
  x: number;
  y: number;
  thrust: boolean;
  boost: boolean;
  fire: boolean;
  brake: boolean;
};
function pack(b: Body) {
  const a: string[] = [];
  for (const c of b.cells.values())
    a.push(
      String.fromCharCode(
        c.x + 256,
        c.y + 256,
        c.z + 256,
        materials.indexOf(c.m) + 48,
        (c.oreId ?? -1) + 49,
      ),
    );
  return a.join("");
}
function unpack(r: Packed) {
  const b = new Body(new V().fromArray(r.p), r.s);
  b.q.fromArray(r.q);
  b.v.fromArray(r.v);
  b.pivot.fromArray(r.pivot);
  b.spin = r.spin;
  const s = r.cells;
  for (let i = 0; i < s.length; i += 5) {
    const x = s.charCodeAt(i) - 256,
      y = s.charCodeAt(i + 1) - 256,
      z = s.charCodeAt(i + 2) - 256;
    b.put(x, y, z, materials[s.charCodeAt(i + 3) - 48]);
    const id = s.charCodeAt(i + 4) - 49;
    if (id >= 0) b.cells.get(key(x, y, z))!.oreId = id;
  }
  return b;
}
function init() {
  return {
    galaxy: systemState(),
    crown: season(),
    expedition: expedition(),
    fault: 0,
    level: 0,
    cargo: [0, 0, 0, 0],
    bank: [0, 0, 0, 0],
    done: [0, 0, 0, 0, 0],
    target: 0,
    auto: true,
    yaw: 0,
    pitch: 0,
    clock: 0,
    parts: 0,
    stars: 0,
    boost: 100,
    shield: 100,
    cycle: 0,
    visited: false,
    returned: false,
    stored: 0,
    streak: 0,
    records: 0,
    scanner: 0,
    magnet: 0,
    cargoLevel: 0,
  };
}
export type Save = {
  version: 1;
  state: ReturnType<typeof init>;
  pos: number[];
  bodies: Record<string, Packed>;
  loot: { v: number[]; p: number[]; age: number; id: number }[];
};
export const idle: Input = {
  x: 0,
  y: 0,
  thrust: false,
  boost: false,
  fire: false,
  brake: false,
};
export class Flight {
  s = init();
  p = new V(0, 1.6, 14);
  q = new Quaternion();
  sensitivity = 1;
  assist = true;
  turnX = 0;
  turnY = 0;
  dodge = 0;
  dodgeSide = 1;
  evade(side: number) {
    if (this.dodge || this.s.boost < 15 || this.departure) return;
    this.s.auto = false;
    this.dodge = 0.4;
    this.dodgeSide = side;
    this.s.boost -= 15;
  }
  departure = 0;
  speed = 0;
  bankAngle = 0;
  firing = 0;
  cooldown = 0;
  bump = 0;
  dirty = false;
  boostOn = false;
  bodies: Map<string, Body>;
  changes = new Map<string, string>();
  nearby: Body[] = [];
  shots: Shot[] = [];
  loot: Loot[] = [];
  ship: Body;
  focus = new V();
  approach = new V();
  routePoint = new V();
  arrived = false;
  blocked = false;
  notice = (msg: string) => {};
  impact = (p: V, cells: Cell[], scale: number, big: boolean) => {};
  ping = (id: number) => {};
  ecology = new Ecology();
  habitat = new Habitat();
  pilot = new Pilot();
  glide = new V();
  charge = 0;
  descend(reset = true) {
    if (this.s.fault) return false;
    if (reset) {
      this.s.expedition.trackingPage = -1;
      this.s.expedition.orbiting = false;
      this.s.expedition.lastDiscovery = -1;
      this.s.expedition.signal = -1;
      this.s.expedition.tracking = false;
      this.s.expedition.target = 0;
      this.s.expedition.path = [];
      this.s.expedition.parked = false;
      this.p.copy(entry);
      this.s.yaw = 0;
      this.s.pitch = -0.49;
      this.shots.length = 0;
    }
    this.s.target = 5;
    this.s.galaxy.dest = -1;
    this.s.galaxy.cruise = false;
    this.s.crown.tour = true;
    this.s.auto = true;
    this.speed = this.turnX = this.turnY = this.departure = 0;
    this.glide.set(0, 0, 0);
    this.orient();
    this.animate(0);
    this.navigate();
    this.dirty = true;
    return true;
  }
  constructor(save?: Save) {
    if (save) {
      if (save.version !== 1) throw Error("Unknown save");
      this.s = {
        ...init(),
        ...save.state,
        expedition: { ...expedition(), ...save.state.expedition },
      };
      this.p.fromArray(save.pos);
      this.loot = save.loot.map((l) => ({
        ...l,
        p: new V().fromArray(l.p),
        v: new V().fromArray(l.v),
      }));
    }
    this.bodies = generate(this.s.level, this.s.cycle);
    signals.forEach((_, i) => this.bodies.set("signal" + i, cacheSite(i)));
    for (let j = 0; j < 16; j++) this.bodies.set("gate" + j, relay(j));
    this.ship = hull(this.s.level);
    populateGalaxy(this);
    install(this);
    this.s.galaxy.beacons.forEach((point, i) =>
      this.bodies.set("beacon" + i, beacon(point)),
    );
    if (save)
      for (const [id, r] of Object.entries(save.bodies)) {
        if (id === "pilot") this.ship = unpack(r);
        else this.bodies.set(id, unpack(r));
        this.changes.set(id, r.cells);
      }
    this.orient();
    this.navigate();
    this.animate(0);
  }
  save(): Save {
    const bodies: Record<string, Packed> = {};
    for (const [id, cells] of this.changes) {
      const b = id === "pilot" ? this.ship : this.bodies.get(id)!;
      bodies[id] = {
        cells,
        p: b.p.toArray(),
        s: b.s,
        q: b.q.toArray(),
        v: b.v.toArray(),
        spin: b.spin,
        pivot: b.pivot.toArray(),
      };
    }
    return {
      version: 1,
      state: this.s,
      pos: this.p.toArray(),
      bodies,
      loot: this.loot.map((l) => ({
        ...l,
        p: l.p.toArray(),
        v: l.v.toArray(),
      })),
    };
  }
  get inbound() {
    return (
      this.s.crown.chain.length > 0 ||
      this.loot.some(
        (l) =>
          (l.id === 601 || (l.id >= 700 && l.id < 750)) &&
          l.p.distanceToSquared(this.p) < 108 ** 2,
      )
    );
  }
  get canReturn() {
    return (
      (this.s.cargo[1] >= 4 && !this.inbound) ||
      total(this.s.cargo) >= this.capacity
    );
  }
  get capacity() {
    return (
      (this.s.expedition.perks >= 2 ? 15 : 0) +
      this.s.expedition.items[0] * 5 +
      (this.s.level >= 5 ? 90 + this.s.cargoLevel * 10 : 80) +
      5 * this.s.crown.modules[0]
    );
  }
  get home() {
    return this.p.distanceTo(dock) < 15 || this.p.length() < 17;
  }
  get wreck() {
    return this.ship.cells.size < 500;
  }
  get ready() {
    return costs[this.s.level]?.every((c, i) => this.s.bank[i] >= c);
  }
  found(i: number) {
    const bits = (this.s.records >> (i * 3)) & 7;
    return (bits & 1) + ((bits >> 1) & 1) + (bits >> 2);
  }
  get label() {
    const n = this.s.target;
    return n >= 6
      ? signals[n - 6].name
      : n < 0
        ? "Haven"
        : n === 5
          ? "Honeycore"
          : sites[n];
  }
  next(zone = this.s.level < 3 ? 0 : 2) {
    const n = this.s.done.findIndex(
      (count, i) => i >= zone && i < (zone === 0 ? 2 : 5) && count < lengths[i],
    );
    return n < 0 ? -1 : n;
  }
  get localPort() {
    const i = nearest(this.p);
    return this.p.distanceToSquared(systems[i].p) < 105 ** 2 ? i : -1;
  }
  course(i: number, jump = false) {
    const g = this.s.galaxy;
    if (!systems[i] || this.s.fault) return false;
    this.speed = this.turnX = this.turnY = this.dodge = this.departure = 0;
    this.s.target = i === 0 ? -1 : 5;
    this.s.crown.tour = false;
    g.dest = i;
    this.charge = 0;
    this.glide.set(0, 0, 0);
    g.cruise = false;
    g.via = [];
    if (!jump && this.p.distanceTo(systems[i].p) > 260) {
      const start = nearest(this.p);
      // The safe approach corridor above Haven also links the outer sectors.
      if (start !== i || this.p.distanceTo(dock) < 110)
        g.via.push([0, 96, -110]);
      if (i === 9 && start !== 9) g.via.push([0, 128, -2530], [0, 0, -2730]);
    }
    this.s.auto = true;
    this.blocked = false;
    if (jump) {
      this.p.copy(systems[i].p);
      this.s.yaw = i === 0 ? Math.PI : 0;
      this.s.pitch = 0;
      this.shots.length = 0;
      this.orient();
      this.animate(0);
      this.notice(systems[i].name + "  ·  Jump complete");
    }
    this.navigate();
    this.dirty = true;
    return true;
  }
  trade(i: number, buy: boolean) {
    if (i !== this.localPort || i < 0) return false;
    const g = this.s.galaxy,
      n = systems[i].ore;
    if (buy) {
      if (g.credits < 11 || total(this.s.cargo) >= this.capacity) return false;
      g.credits -= 11;
      this.s.cargo[n]++;
    } else {
      if (!this.s.cargo[n]) return false;
      this.s.cargo[n]--;
      g.credits += price(this, i);
    }
    if (!buy) g.reputation[systems[i].faction]++;
    g.trades++;
    this.dirty = true;
    return true;
  }
  deploy() {
    const g = this.s.galaxy;
    if (g.beacons.length >= 20 || g.credits < 4) return false;
    const point = this.p
      .clone()
      .add(new V(5, -2, -7).applyQuaternion(this.q))
      .toArray();
    g.credits -= 4;
    this.bodies.set("beacon" + g.beacons.length, beacon(point));
    g.beacons.push(point);
    this.dirty = true;
    return true;
  }
  claim(i: number) {
    const g = this.s.galaxy,
      phase = occurrence(this.s.clock, i);
    if (
      i < 0 ||
      this.localPort !== i ||
      g.rewards[i] === phase ||
      !this.ecology.reached
    )
      return false;
    g.rewards[i] = phase;
    g.credits += 8;
    this.dirty = true;
    return true;
  }
  track(n: number) {
    this.s.crown.tour = false;
    this.s.galaxy.dest = -1;
    this.s.galaxy.cruise = false;
    this.turnX = this.turnY = this.dodge = 0;
    this.departure = 0;
    this.s.target = n;
    this.s.auto = true;
    this.speed = 0;
    this.blocked = false;
    this.navigate();
    this.notice(n < 0 ? "Returning to Haven" : this.label + "  ·  Course set");
    this.dirty = true;
  }
  unload() {
    if (!this.home) return false;
    const qty = total(this.s.cargo);
    this.s.cargo.forEach((v, i) => {
      this.s.bank[i] += v;
      this.s.cargo[i] = 0;
    });
    this.s.stored += qty;
    if (this.s.visited) this.s.returned = true;
    this.dirty = true;
    return true;
  }
  build() {
    if (!this.home || !this.ready) return false;
    const s = this.s;
    costs[s.level].forEach((v, i) => (s.bank[i] -= v));
    s.level++;
    if (s.level === 5) {
      this.ship = hull(5);
      this.changes.delete("pilot");
    } else this.rebuild();
    this.dirty = true;
    return true;
  }
  price(gear: "scanner" | "magnet" | "cargoLevel") {
    const base =
      gear === "scanner"
        ? [2, 0, 3, 1]
        : gear === "magnet"
          ? [4, 1, 3, 1]
          : [4, 3, 0, 0];
    return base.map(
      (c) => c * (this.s[gear] + (gear === "cargoLevel" ? 2 : 1)),
    );
  }
  refit(gear: "scanner" | "magnet" | "cargoLevel") {
    const cost = this.price(gear);
    if (
      !this.home ||
      this.s.level < 5 ||
      cost.some((v, i) => v > this.s.bank[i])
    )
      return false;
    this.s.bank = this.s.bank.map((v, i) => v - cost[i]);
    this.s[gear]++;
    this.dirty = true;
    return true;
  }
  rebuild() {
    this.bodies.set("Haven", haven(this.s.level));
    this.changes.delete("Haven");
    this.dirty = true;
  }
  recover() {
    this.s.crown.tour = false;
    this.s.galaxy.dest = -1;
    this.s.galaxy.cruise = false;
    this.p.copy(dock);
    this.s.yaw = Math.PI;
    this.s.pitch = 0;
    this.s.shield = 100;
    this.s.auto = false;
    this.ship = hull(this.s.level);
    this.changes.delete("pilot");
    this.speed = 0;
    this.orient();
    this.dirty = true;
  }
  orient() {
    this.q.setFromEuler(new Euler(this.s.pitch, this.s.yaw, 0, "YXZ"));
    this.ship.p.copy(this.p);
    this.ship.q
      .copy(this.q)
      .multiply(
        new Quaternion().setFromAxisAngle(new V(0, 0, 1), this.bankAngle),
      );
  }
  // A material tag follows its cell even when the host is cut into moving pieces.
  locate(n: number) {
    const dropped = this.loot.find((l) => Math.floor(l.id / 100) === n);

    for (const [id, b] of this.bodies) {
      if (!(id === (n < 2 ? "belt" + n : "Honeycore") || id.startsWith("part")))
        continue;
      for (const a of b.cells.values())
        if (a.oreId !== undefined && Math.floor(a.oreId / 100) === n)
          return b.world(a);
    }
    return dropped?.p;
  }
  navKey = "";
  anchor = new V();
  navigate() {
    const s = this.s,
      n = s.target;
    if (s.crown.tour && s.expedition.enabled) {
      autopilot(this);
      return;
    }
    if (s.crown.tour) {
      this.approach.copy(landing);
      this.routePoint.copy(landing);
      this.focus.copy(summit);
      this.arrived = this.p.distanceToSquared(landing) < 2.5 ** 2;
      return;
    }
    const dest = s.galaxy.dest;
    if (dest >= 0) {
      this.approach.copy(systems[dest].p);
      this.focus.copy(this.approach).z += dest === 0 ? 40 : -48;
      const via = s.galaxy.via;
      if (
        via.length &&
        this.p.distanceTo(this.routePoint.fromArray(via[0])) < 3
      )
        via.shift();
      if (via.length) this.routePoint.fromArray(via[0]);
      else this.routePoint.copy(this.approach);
      this.arrived =
        !via.length && this.p.distanceToSquared(this.approach) < 2.5 ** 2;
      return;
    }
    const tag =
      n +
      ":" +
      s.done[n] +
      ":" +
      s.parts +
      ":" +
      (this.p.distanceTo(this.anchor) < 95 ? Math.floor(s.clock * 6) : 0);
    if (n >= 0 && n < 5 && this.navKey !== tag) {
      const pt = this.locate(n);
      if (
        pt &&
        // Do not turn to chase a drop that is already flying into the hold.
        (!this.loot.some((l) => l.p === pt) ||
          this.p.distanceTo(pt) >= 96 + 12 * s.magnet ||
          this.anchor.distanceTo(this.p) > 105)
      )
        this.anchor.copy(pt);
      this.navKey = tag;
    }
    this.focus.copy(
      n >= 6
        ? signals[n - 6].p
        : n < 0
          ? new V(0, 0, -40)
          : n === 5
            ? new V(0, 0, honeyZ)
            : this.anchor,
    );
    this.approach.copy(n < 0 ? dock : this.focus).z +=
      n < 0 ? 0 : n < 2 ? 24 : n === 5 ? 107 : n >= 6 ? 37 : n === 4 ? 77 : 66;
    this.routePoint.copy(this.approach);
    const z = this.p.z;
    if (n >= 6) {
      if (z > -110 && Math.abs(this.p.x) < 35) this.routePoint.set(0, 0, -111);
      this.arrived = this.p.distanceTo(this.approach) < 3;
      return;
    }
    if (n < 0 && z > -42) {
      this.routePoint.set(0, 0, 0);
      this.approach.copy(this.routePoint);
    }
    if ((n < 0 && z < -350) || (n >= 2 && z > -265))
      this.routePoint.set(0, 26, n < 0 ? -349 : -266);
    if ((n < 0 && z >= -350 && z < -260) || (n >= 2 && z <= -265 && z > -355))
      this.routePoint.set(0, 26, n < 0 ? -259 : -356);
    if (n < 0 && z < -402) this.routePoint.set(0, 0, -401);
    if (n >= 2 && z < -355 && z > -408) this.routePoint.set(0, 0, -409);
    if (n >= 2 && z <= -408 && z > -2820) this.routePoint.set(0, 0, -2821);
    if (n >= 2 && z > -100 && z < -52) this.routePoint.set(0, 0, -101);
    if (n >= 2 && z <= -2820 && z > valleyExit)
      this.routePoint.set(0, 0, valleyExit - 0.8);
    if (n < 0 && z < valleyStart && z > honeyZ - 100) {
      if (z < valleyExit - 6 && Math.abs(this.p.x) > 4)
        this.routePoint.set(0, 0, valleyExit - 5);
      else this.routePoint.set(0, 0, valleyStart + 1);
    }
    this.arrived =
      this.p.distanceTo(this.routePoint) < 2.6 &&
      this.routePoint.equals(this.approach);
  }
  // Regenerate untouched rocks from their individual seed. Modified bodies keep their saved identity.
  sector = Infinity;
  stream() {
    const sector = Math.floor((85 - this.p.z) / 11.5);
    if (sector === this.sector) return;
    this.sector = sector;
    for (const id of this.bodies.keys()) {
      if (
        id.startsWith("drift") &&
        Math.abs(Number(id.slice(5)) - sector) > 28 &&
        !this.changes.has(id)
      )
        this.bodies.delete(id);
    }
    for (
      let i = Math.max(0, sector - 24);
      i <= Math.min(269, sector + 24);
      i++
    ) {
      const id = "drift" + i;
      if (!this.bodies.has(id)) this.bodies.set(id, drift(i));
    }
  }
  // The incoming rock and its target are regular destructible bodies.
  raid() {
    const i = Math.round((-this.p.z - 714) / 467);
    if (i < 0 || i >= 5) return;
    const wreck = this.bodies.get("ruin" + i)!;
    if (
      this.p.distanceToSquared(wreck.p) > 86 ** 2 ||
      this.changes.has("ruin" + i)
    )
      return;
    const attackers = [2 * i, 2 * i + 1].filter(
      (j) => !this.changes.has("raider" + j),
    );
    return { wreck, attackers };
  }
  meteorPass(dt: number) {
    for (let i = 0; i < 5; i++) {
      const id = "meteor" + i;
      const b = this.bodies.get(id)!,
        target = this.bodies.get("outcrop" + i)!;
      if (
        !b.cells.size ||
        this.changes.has(id) ||
        this.changes.has("outcrop" + i)
      )
        continue;
      const offset = b.p.clone().sub(target.p);
      if (
        offset.lengthSq() >= 3599 &&
        this.p.distanceToSquared(target.p) > 88 ** 2
      )
        continue;
      const dir = offset.normalize().negate();
      const hit = target.ray(b.p, dir, dt * 24 + 1.5);
      if (!hit) {
        b.p.addScaledVector(dir, dt * 24);
        continue;
      }
      for (const k of b.cells.keys()) b.erase(k);
      this.changes.set(id, pack(b));
      const removed = target.dig(hit.cell, 4.8);
      this.separate("outcrop" + i, target, hit.point, removed);
      if (this.p.distanceToSquared(target.p) < 100 ** 2)
        this.notice("Meteor strike  ·  Gold exposed");
    }
  }
  private nextCollision = 0;
  private flightResponse = new WeakMap<Body, number>();
  animate(dt: number) {
    this.stream();
    this.ecology.tick(this);
    this.habitat.tick(this, dt);
    this.pilot.tick(this, dt);
    if (dt) this.meteorPass(dt);
    const t = this.s.clock;
    this.nearby = [];
    for (const [id, b] of this.bodies) {
      if (!b.cells.size) continue;
      // The enlarged surface uses a local coordinate frame. Galaxy props
      // otherwise cross the polar path and the outer research districts.
      if (this.s.expedition.reborn) {
        const local =
          id.startsWith("exp/") ||
          id.startsWith("land/") ||
          id.startsWith("crown/") ||
          id.startsWith("wild/");
        if (!id.startsWith("part") && this.s.crown.tour !== local) continue;
      }
      if (!this.changes.has(id) && traffic(id, b, t)) {
        if (id.startsWith("ray") || id.startsWith("whale")) {
          const near =
            b.p.distanceToSquared(this.p) <
            (id.startsWith("ray") ? 22 : 37) ** 2;
          const old = this.flightResponse.get(b) ?? 0;
          const target = near
            ? this.boostOn || this.shots.length
              ? 14
              : 7
            : 0;
          const lift =
            old + (target - old) * (1 - Math.exp(-dt * (near ? 2 : 0.42)));
          b.p.y += lift;
          this.flightResponse.set(b, lift);
        }
      } else if (id.startsWith("mite")) {
        const i = Number(id.slice(4)),
          a = i * 2.4 + t * (b.cells.size < 100 ? 0.25 : 0.58);
        b.p.set(
          Math.cos(a) * 9,
          Math.sin(a * 1.5) * 3 + 6,
          honeyZ + 102 + i * 10,
        );
        b.q.setFromAxisAngle(up, -a);
      } else if (b.v.lengthSq() > 0.00001 || Math.abs(b.spin) > 0.0001) {
        const v = b.pivot.clone().applyQuaternion(b.q);
        b.q.premultiply(new Quaternion().setFromAxisAngle(axis, b.spin * dt));
        b.p
          .add(v)
          .sub(b.pivot.clone().applyQuaternion(b.q))
          .addScaledVector(b.v, dt);
        const damping = Math.exp(-dt * 0.46);
        b.spin *= damping;
        b.v.multiplyScalar(damping);
        if (b.v.lengthSq() < 0.00001) b.v.set(0, 0, 0);
      }
      if (
        b.p.distanceToSquared(this.p) <
        (id.startsWith("land/")
          ? 1730
          : id.startsWith("wild/")
            ? 870
            : id === "crown/planet" && this.s.expedition.expanded
              ? this.s.expedition.reborn
                ? 38000
                : 9300
              : id.startsWith("exp/")
                ? 940
                : id.startsWith("crown/")
                  ? id.endsWith("planet") ||
                    id.endsWith("moon") ||
                    id.startsWith("crown/ring")
                    ? 2300
                    : id.includes("bee")
                      ? 240
                      : 1600
                  : id.startsWith("globe")
                    ? b.s * 20 + 7000
                    : id.includes("/continent")
                      ? 4800
                      : id.startsWith("sys")
                        ? 650
                        : id.startsWith("horizon")
                          ? 4500
                          : id === "Honeycore" || id.startsWith("giant")
                            ? 455
                            : 255) **
          2
      )
        this.nearby.push(b);
    }
    if (dt)
      for (const [id, b] of this.bodies)
        if (id.startsWith("part") && b.p.distanceToSquared(this.p) < 255 ** 2) {
          const hit = collide(b, this.nearby, dt);
          if (hit && t > this.nextCollision) {
            const id = [...this.bodies].find(
              ([, candidate]) => candidate === hit.body,
            )?.[0];
            if (id && /^(part|drift|outcrop|crown\/ring)/.test(id)) {
              this.nextCollision = t + 0.18;
              this.mine(hit.body, hit.cell, hit.point);
              break;
            }
          }
        }
  }
  ray(p: V, d: V, r: number) {
    let closest: ReturnType<Body["ray"]>;
    for (const b of this.nearby) {
      const reach =
        b.s *
        (this.s.expedition.reborn && (b.excavation || b.s === 1.36) ? 132 : 52);
      if (b.p.distanceToSquared(p) > (r + reach) ** 2) continue;
      const h = b.ray(p, d, r);
      if (h && (!closest || h.t < closest.t)) closest = h;
    }
    return closest;
  }
  mine(b: Body, cell: Cell, at: V) {
    const id = [...this.bodies].find(([, v]) => v === b)?.[0];
    if (!id) return;
    if (
      this.s.expedition.expanded &&
      ["grass", "leaf", "wood", "lime"].includes(cell.m)
    )
      this.s.expedition.bloom = Math.max(0, this.s.expedition.bloom - 1);
    if (id.startsWith("exp/") || id.startsWith("crown/"))
      this.pilot.wild.alarm = 5;
    const interception =
      id.startsWith("raider") &&
      !this.changes.has(id) &&
      this.raid()?.attackers.includes(Number(id.slice(6)));
    const tiny = id.startsWith("mite");
    const fragile = cell.m === "ice" || cell.m === "pink" || cell.m === "aqua";
    const r = tiny
      ? 1.25
      : b.s > 1.9
        ? 2.25
        : fragile && !id.startsWith("belt")
          ? 2.37
          : 1.85;
    const crown = this.s.crown;
    const removed = b.dig(
      cell,
      id === "crown/vein" ? 3.55 : b.s > 100 ? 0.99 : r,
    );
    if (
      (id.startsWith("wild/") ||
        id.startsWith("exp/cache") ||
        id.startsWith("exp/vault")) &&
      removed.some((c) => c.oreId !== undefined)
    ) {
      cleaveCore(b, removed);
    }
    if (id === "crown/vein") {
      for (const ore of removed) {
        if (ore.oreId !== 601 || crown.spent.includes(ore.x)) continue;
        crown.spent.push(ore.x);
        for (const x of [ore.x - 4, ore.x + 4])
          if (
            Math.abs(x) <= 20 &&
            !crown.spent.includes(x) &&
            !crown.chain.includes(x)
          )
            crown.chain.push(x);
      }
      if (crown.spent.length === 11 && !crown.renewAt) {
        crown.renewAt = this.s.clock + 36;
        for (const [k, c] of b.cells)
          if (Math.abs(c.x) < 10 + Math.sin(c.y * 2 + c.z) * 2)
            removed.push(b.erase(k)!);
        this.notice("Vein open  ·  Collect gold for Haven");
      }
    }
    if (id.endsWith("/ore") && removed.some((c) => c.oreId !== undefined))
      this.s.galaxy.harvest[id] ??= this.s.clock;
    // A mined resonator sends a fracture along its pre-formed fault.
    const through =
      id === "Honeycore" ? 4 : id.startsWith("belt") ? Number(id.slice(4)) : -1;
    if (
      through >= 0 &&
      removed.some((c) => Math.floor((c.oreId ?? -100) / 100) === through) &&
      !Array.from(b.cells.values()).some(
        (c) => Math.floor((c.oreId ?? -100) / 100) === through,
      )
    ) {
      if (id === "Honeycore") {
        this.s.fault = 1;
        this.notice("Core exposed  ·  Fault spreading");
      } else for (const [k, c] of b.cells) if (!c.x) removed.push(b.erase(k)!);
    }
    this.separate(id, b, at, removed);
    if (interception) {
      if (this.raid()?.attackers.length === 0) {
        this.s.shield = 100;
        this.s.boost = 100;
        this.ping(4);
        this.notice("Relay saved  ·  Shield and boost restored");
      } else this.notice("One raider left");
    }
  }
  // Each wave removes actual structural cells. Persist the next wave for interrupted saves.
  propagate() {
    const b = this.bodies.get("Honeycore")!;
    const stage = this.s.fault;
    if (!stage) return;
    this.s.fault = stage === 60 ? 0 : stage + 1;
    if (stage % 15) return;
    const lost: Cell[] = [];
    for (const [k, c] of b.cells)
      if (
        (Math.abs(c.x) <=
          Math.floor(
            0.83 +
              0.65 * Math.sin(0.8 * c.y + 0.41 * c.z) +
              0.61 * Math.cos(c.z * 1.7),
          ) ||
          c.x === 0) &&
        (stage === 60 || Math.hypot(c.y, c.z) <= stage * 0.246) &&
        (stage === 60 || c.y !== -12)
      )
        lost.push(b.erase(k)!);
    if (lost.length)
      this.separate("Honeycore", b, b.world(new V(0, 0, 6)), lost);
  }
  separate(id: string, b: Body, at: V, removed: Cell[]) {
    const { pieces, dust } =
      id === "crown/vein" && this.s.crown.chain.length
        ? { pieces: [], dust: [] }
        : b.split(128, b.excavation ? removed : undefined);
    for (const part of pieces)
      if (part.cells.size > 5000) {
        part.v.multiplyScalar(12);
        b.v.multiplyScalar(12);
        part.spin *= 1.18;
        b.spin *= 1.18;
        if (id === "Honeycore") {
          // Both lobes recoil away from the ejecta launched toward the pilot.
          for (const half of [b, part]) {
            const side = Math.sign(half.v.x) || 1;
            half.v.set(side * 32, side * 5, -92);
            half.spin = side * 0.17;
          }
        }
      }
    if (id === "Honeycore" && pieces.some((part) => part.cells.size > 5000)) {
      const front = removed
        .filter((c) => c.oreId === undefined)
        .sort((a, b) => b.z - a.z);
      for (const c of front.slice(0, 2)) pieces.push(...cleave(b, c));
    }
    const released = removed.some(
      (c) => c.oreId !== undefined && c.oreId >= 700 && c.oreId < 730,
    );
    if (released)
      for (const part of pieces) {
        part.v.copy(part.p).sub(b.p).normalize().multiplyScalar(12);
        part.spin *= 3;
      }
    const big =
      released ||
      id.startsWith("outcrop") ||
      pieces.some((a) => a.cells.size > 75);
    if (
      this.s.expedition.reborn &&
      (id.startsWith("exp/") || id.startsWith("land/"))
    )
      for (const part of pieces) {
        part.v.y -= Math.min(18, 3 + Math.sqrt(part.cells.size));
        part.v.z += 4;
        part.spin *= 1.7;
      }
    if (id === "crown/vein")
      for (const part of pieces) {
        part.v.y -= 9;
        part.v.z -= 7;
        part.spin *= 2;
      }
    if (id.startsWith("crown/mesa") || id === "crown/delta") {
      for (const part of pieces) {
        part.v.y -= 7;
        part.spin *= 1.5;
      }
    }
    if (
      id.startsWith("wild/") ||
      id.startsWith("land/") ||
      id === "Haven" ||
      id.startsWith("exp/") ||
      id.startsWith("crown/") ||
      id.startsWith("works")
    ) {
      b.v.set(0, 0, 0);
      b.spin = 0;
    }
    for (const part of pieces) {
      const partId = "part" + ++this.s.parts;
      this.bodies.set(partId, part);
      this.changes.set(partId, pack(part));
    }
    for (const c of [...removed, ...dust]) {
      if (c.oreId === undefined) continue;
      if (c.oreId >= 1000) {
        const index = c.oreId - 1000,
          bit = 1 << index;
        if (!(this.s.records & bit)) {
          this.s.records |= bit;
          const i = Math.floor(index / 3);
          this.notice(
            this.found(i) === 3
              ? signals[i].log
              : "Signal recovered  ·  " + this.found(i) + "/3",
          );
          this.ping(4);
          for (const j of [0, 0, 0, 1, 2, 3])
            this.loot.push({
              p: b.world(c),
              id: 600 + j,
              age: 0,
              v: new V().randomDirection().multiplyScalar(8),
            });
        }
        continue;
      }
      if (c.oreId === 900) {
        this.s.stars++;
        this.s.boost = 100;
        this.s.streak = 10;
        this.notice("Flux +1  ·  Overdrive 10s");
        this.ping(4);
        continue;
      }
      this.loot.push({
        p: b.world(c),
        id: c.oreId,
        age: 0,
        v: new V().randomDirection().multiplyScalar(5 + Math.random() * 7),
      });
    }
    this.impact(at, [...removed, ...dust], b.s, big);
    if (
      big &&
      at.distanceToSquared(this.p) < 230 ** 2 &&
      !removed.some((c) => (c.oreId ?? 0) >= 1000)
    )
      this.notice(
        id === "Honeycore"
          ? "Honeycore  ·  Fault released"
          : "Breach  ·  Mass separated",
      );
    if (!b.excavation) this.changes.set(id, pack(b));
    this.navKey = "";
    this.dirty = true;
  }
  collect(dt: number) {
    const s = this.s;
    this.loot = this.loot.filter((l) => {
      l.age += dt;
      const d = l.p.distanceTo(this.p);
      l.p.addScaledVector(l.v, dt);
      l.v.multiplyScalar(Math.exp(-dt * 4));
      if (l.id >= 740 && l.id < 750) {
        if (l.age > 0.3 && d < 145) l.p.lerp(this.p, 1 - Math.exp(-dt * 3.4));
        if (d > 1.65) return true;
        solve(this, l.id - 740);
        return false;
      }
      if (l.id >= 720 && l.id < 730) {
        if (l.age > 0.35 && d < 115) l.p.lerp(this.p, 1 - Math.exp(-dt * 3));
        if (d > 1.65) return true;
        const i = l.id - 720,
          e = s.expedition;
        if (!(e.echoes & (1 << i))) {
          e.echoes |= 1 << i;
          if (i === e.target) e.tracking = false;
          const credits = e.echoes === 1023 ? 300 : 30;
          s.galaxy.credits += credits;
          this.pilot.celebrate = 1.05;
          this.ping(4);
          this.notice(secrets[i] + "  ·  +" + credits + " CR");
          this.dirty = true;
        }
        return false;
      }
      if (l.id >= 700 && l.id < 710) {
        if (l.age > 0.32 && d < (s.expedition.assist ? 125 : 95))
          l.p.lerp(this.p, 1 - Math.exp(-dt * 3.2));
        if (d > 1.65) return true;
        const n = l.id - 700;
        if (!(s.expedition.cleared & (1 << n)))
          award(this, n, fieldSites[n].tier);
        return false;
      }
      if (total(s.cargo) >= this.capacity) return true;
      if (
        l.age > 0.34 &&
        d < 96 + this.s.magnet * 12 + this.s.crown.modules[3] * 12
      ) {
        const side = l.v.x >= 0 ? 1 : -1;
        const lateral = l.p.clone().sub(this.p).cross(up);
        l.p.addScaledVector(
          lateral,
          side * dt * Math.min(1.7, 15 / Math.max(d, 1)),
        );
        l.p.lerp(this.p, 1 - Math.exp(-dt * (2.5 + Math.min(3, l.age))));
      }
      if (d > 1.65) return true;
      const n = Math.floor(l.id / 100),
        i = l.id % 100;
      s.cargo[i]++;
      this.ping(i);
      if (n < 5) {
        s.done[n]++;
        this.notice(
          "+1 " +
            names[i] +
            "  ·  " +
            sites[n] +
            "  " +
            s.done[n] +
            "/" +
            lengths[n],
        );
        if (s.done[n] === lengths[n] && n === s.target) {
          const next = this.next(n < 2 ? 0 : 2);
          if (s.auto) {
            this.track(next);
            this.departure = n === 4 ? 3 : 1.2;
          } else s.target = next;
        }
      } else if (this.s.target < 6)
        this.notice("+1 " + names[i] + "  ·  Salvage");
      this.dirty = true;
      return false;
    });
    if (
      !s.crown.tour &&
      total(s.cargo) >= this.capacity &&
      s.target !== -1 &&
      s.auto
    ) {
      if (s.galaxy.dest > 0) this.course(0);
      else this.track(-1);
    }
  }
  shoot(aim: V) {
    if (this.s.fault || this.cooldown > 0 || this.departure > 0) return;
    // Intercept a moving patrol only when the player taps its silhouette.
    const rescue = this.raid();
    if (rescue && this.assist) {
      for (const i of rescue.attackers) {
        const target = this.bodies.get("raider" + i)!;
        if (target.p.distanceTo(aim) > 3.3) continue;
        const future = new Body();
        let t = target.p.distanceTo(this.p) / 72;
        for (let step = 0; step < 4; step++) {
          traffic("raider" + i, future, this.s.clock + t);
          t = future.p.distanceTo(this.p) / 72;
        }
        aim = future.p;
        break;
      }
    }
    const start = this.p
      .clone()
      .add(new V(this.firing++ % 2 ? 1 : -1, 0, -1.35).applyQuaternion(this.q));
    this.shots.push({
      p: start,
      v: aim.clone().sub(start).normalize(),
      life: 1.42,
    });
    this.cooldown =
      0.145 /
      (1 +
        (this.s.expedition.perks >= 4 ? 0.28 : 0) +
        this.s.expedition.items[2] * 0.1 +
        Math.min(1, this.s.crown.modules[7] * 0.12));
  }
  step(dt: number, input: Input) {
    const s = this.s;
    const mods = s.crown.modules;
    const prev = s.clock;
    s.clock += dt;
    if (Math.floor(prev / 30) !== Math.floor(s.clock / 30)) {
      if (mods[5]) s.bank[0] += mods[5];
      if (mods[1]) s.galaxy.credits += Math.min(mods[1], s.bank[1]);
      this.dirty = true;
    }
    if (s.shield > 0 && mods[6])
      s.shield = Math.min(100, s.shield + dt * mods[6] * 0.45);

    this.departure = Math.max(0, this.departure - dt);
    this.propagate();
    this.animate(dt);
    this.navigate();
    const dir = this.routePoint.clone().sub(this.p),
      dist = dir.length();
    const manual = input.x || input.y || input.thrust || input.brake;
    if (manual || input.boost) s.expedition.parked = false;
    if (manual) s.auto = false;
    if (s.auto && !this.departure && !s.fault) {
      const a = (
        dist < 1 || this.arrived || (navigatingSite(s.target) && dist < 45)
          ? this.focus
          : this.routePoint
      )
        .clone()
        .sub(this.p)
        .normalize();
      // Frame the landmark during the final descent while the autopilot
      // continues to fly toward the safe stand-off point.
      if (
        s.expedition.trackingPage >= 0 &&
        !s.expedition.path.length &&
        dist < 170
      ) {
        const weight = Math.min(1, (170 - dist) / 110);
        a.lerp(
          this.focus.clone().sub(this.p).normalize(),
          weight * weight * (3 - 2 * weight),
        ).normalize();
      }
      // Keep the limb in frame while the autopilot follows its tangent.
      if (
        s.expedition.orbiting &&
        s.expedition.path.length > 1 &&
        s.expedition.path.length < 42
      ) {
        a.addScaledVector(
          centerOf(s.expedition.reborn).clone().sub(this.p).normalize(),
          1.04,
        ).normalize();
      }
      const pitch = Math.asin(a.y);
      const angle =
        s.expedition.enabled && s.crown.tour && Math.abs(a.y) > 0.98
          ? Math.atan2(
              this.approach.x - this.focus.x,
              this.approach.z - this.focus.z,
            ) - s.yaw
          : Math.atan2(-a.x, -a.z) - s.yaw;
      s.yaw += Math.max(
        -2.5 * dt,
        Math.min(
          2.5 * dt,
          Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 5),
        ),
      );
      s.pitch += (pitch - s.pitch) * Math.min(1, dt * 5);
    } else {
      const gain = this.sensitivity * (this.boostOn ? 1.24 : 1.65);
      const smooth = (curr: number, val: number) =>
        curr +
        (Math.max(-1, Math.min(1, val)) - curr) *
          (1 - Math.exp(-dt * (val ? 13 : 22)));
      this.turnX = smooth(this.turnX, input.x);
      this.turnY = smooth(this.turnY, input.y);
      s.yaw -= this.turnX * dt * gain;
      s.pitch -= this.turnY * dt * gain * 0.81;
      s.pitch = Math.atan2(Math.sin(s.pitch), Math.cos(s.pitch));
    }
    if (s.auto) this.turnX = this.turnY = 0;
    const slip = this.dodgeSide * Math.sin((this.dodge * Math.PI) / 0.4);
    if (this.dodge > 0) {
      const right = new V(Math.sign(slip) || 1, 0, 0).applyQuaternion(this.q);
      const move = dt * 22 * Math.abs(slip);
      if (!this.ray(this.p, right, move + 2))
        this.p.addScaledVector(right, move);
      this.dodge = Math.max(0, this.dodge - dt);
    }
    this.bankAngle +=
      (-this.turnX * 0.53 - slip * 0.92 - this.bankAngle) *
      (1 - Math.exp(-dt * 9));
    this.orient();
    const front = new V(0, 0, -1).applyQuaternion(this.q);
    this.boostOn = (input.boost && s.boost > 1) || s.streak > 0;
    s.streak = Math.max(0, s.streak - dt);
    s.boost = Math.min(
      100,
      Math.max(
        0,
        s.boost +
          dt *
            (this.boostOn && !s.streak
              ? -10
              : 4 +
                (s.expedition.perks >= 6 ? 9 : 0) +
                s.expedition.items[1] +
                mods[2] * 1.5 +
                9 * weather(this.p.z)),
      ),
    );
    if (input.brake) s.galaxy.cruise = false;
    const far = this.p.distanceTo(systems[nearest(this.p)].p);
    const ridge = this.p.distanceTo(summit);
    const range = Math.max(0, Math.min(1, (Math.min(far, ridge) - 95) / 370));
    this.charge = Math.max(
      0,
      Math.min(
        1,
        this.charge + dt * (this.boostOn && range > 0.6 ? 0.52 : -1.4),
      ),
    );
    const transit =
      (s.auto && (s.galaxy.dest >= 0 || s.crown.tour)) ||
      (!s.auto && s.galaxy.cruise);
    const cruise =
      s.expedition.enabled && s.crown.tour && !s.auto
        ? (this.boostOn ? 34 : 18) +
          (s.galaxy.cruise || input.boost
            ? Math.min(
                1,
                Math.max(0, (this.p.distanceTo(this.approach) - 50) / 300),
              ) *
              (this.boostOn
                ? 145 +
                  this.charge ** 3 *
                    (180 +
                      (s.expedition.perks >= 5 ? 100 : 0) +
                      s.expedition.items[5] * 45)
                : 78)
            : 0)
        : s.auto && s.crown.tour
          ? s.expedition.trackingPage >= 0
            ? Math.min(530, 16 + dist * 0.75)
            : s.expedition.orbiting
              ? s.expedition.reborn
                ? 690
                : 305
              : Math.min(
                  s.expedition.signal >= 0 ? 280 : 128,
                  17 + dist * (s.expedition.signal >= 0 ? 0.57 : 0.29),
                )
          : (this.boostOn ? 16 : 10) +
            (transit
              ? range * (this.boostOn ? 195 + this.charge ** 3 * 165 : 116)
              : 0);
    let want =
      s.auto && (this.departure || s.fault)
        ? 0
        : s.auto
          ? Math.min(cruise, dist * 2)
          : input.brake
            ? -5
            : input.thrust || input.boost || s.galaxy.cruise
              ? cruise
              : 0;
    if (s.expedition.enabled && s.crown.tour && s.expedition.gate > 0.35)
      want = 0;
    if (s.expedition.enabled && s.expedition.heat > 0.65 && !s.auto)
      want = Math.min(want, 90);
    if (this.assist && !s.auto && want > 0) {
      const wall = this.ray(
        this.p,
        this.speed > 1 && this.glide.lengthSq() ? this.glide : front,
        Math.max(9, Math.abs(this.speed) * 0.85),
      );
      if (wall) want = Math.min(want, Math.max(0, (wall.t - 1.95) * 2.1));
    }
    this.speed +=
      (want - this.speed) *
      (1 -
        Math.exp(
          -dt *
            (s.auto ? 7.45 : input.brake ? 12 : want > this.speed ? 4.7 : 3.35),
        ));

    if (s.auto || this.speed < 1 || !this.glide.lengthSq())
      this.glide.copy(front);
    else
      this.glide
        .lerp(
          front,
          1 - Math.exp(-dt * (input.brake ? 25 : this.boostOn ? 6 : 10)),
        )
        .normalize();
    const direction = s.auto
      ? dir.normalize()
      : this.glide.clone().multiplyScalar(Math.sign(this.speed));
    const travel = Math.min(
      Math.abs(this.speed) * dt,
      s.auto ? dist : Infinity,
    );
    const collision =
      travel > 0.001 && this.ray(this.p, direction, travel + 1.6);
    this.blocked = !!collision;
    this.bump = Math.max(0, this.bump - dt);
    if (collision) {
      if (!this.bump && (Math.abs(this.speed) > 6 || input.boost) && !s.auto) {
        this.bump = 1;
        s.shield = Math.max(0, s.shield - 25);
        if (!s.shield) {
          const c = this.ship.ray(
            this.p.clone().addScaledVector(front, 3),
            front.clone().negate(),
            6,
          );
          const cell = c?.cell ?? this.ship.cells.values().next().value;
          if (cell) {
            const removed = this.ship.dig(cell, 4);
            const { pieces, dust } = this.ship.split();
            for (const part of pieces) {
              const name = "part" + ++this.s.parts;
              this.bodies.set(name, part);
              this.changes.set(name, pack(part));
            }
            this.impact(
              this.ship.world(cell),
              [...removed, ...dust],
              0.13,
              !!pieces.length,
            );
            this.changes.set("pilot", pack(this.ship));
            this.dirty = true;
          }
        }
        this.notice("Impact  ·  Shield " + s.shield);
      }
      this.speed = 0;
    } else {
      this.p.addScaledVector(direction, travel);
      // Smooth PIP's offset in the moving ship frame even during warp.
      if (s.expedition.enabled)
        this.pilot.drone.p.addScaledVector(direction, travel);
    }
    if (this.p.distanceToSquared(systems[9].p) < 140 ** 2 || ridge < 120)
      s.visited = true;
    this.orient();
    this.cooldown -= dt;
    if (input.fire && this.cooldown <= 0 && !this.departure) {
      const aim = this.p.clone().addScaledVector(front, 36);
      const assist =
        !this.blocked &&
        s.auto &&
        this.arrived &&
        s.target >= 0 &&
        s.target < 5 &&
        front.dot(this.focus.clone().sub(this.p).normalize()) > 0.95;
      if (assist) aim.copy(this.focus);
      else if (
        !s.auto &&
        this.assist &&
        s.target >= 0 &&
        s.target < 5 &&
        this.p.distanceTo(this.focus) < 95 &&
        front.dot(this.focus.clone().sub(this.p).normalize()) > 0.987
      )
        aim.copy(this.focus);
      else if (
        s.auto &&
        (s.galaxy.dest > 0 || s.crown.tour) &&
        this.arrived &&
        !this.blocked
      )
        aim.copy(this.focus);
      else if (s.auto && !this.blocked)
        for (const [id, b] of this.bodies) {
          if (!id.startsWith("gate") || !b.cells.get(key(0, 7, 0))?.oreId)
            continue;
          const diff = b.p.clone().sub(this.p);
          if (diff.length() < 70 && diff.dot(front) > 0) {
            aim.copy(b.world(b.cells.get(key(0, 7, 0))!));
            break;
          }
        }
      this.shoot(aim);
    }
    this.shots = this.shots.filter((b) => {
      if (this.s.fault) return false;
      const d = dt * 72;
      const hit = this.ray(b.p, b.v, d);
      if (hit) {
        this.mine(hit.body, hit.cell, hit.point);
        return false;
      }
      b.p.addScaledVector(b.v, d);
      return (b.life -= dt) > 0;
    });
    this.collect(dt);
  }
}
