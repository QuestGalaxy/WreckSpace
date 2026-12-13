import { Vector3 as V } from "three";
import { Encounter, frontier, islands } from "./frontier";
import type { Game } from "./game";
import { Body, rng } from "./vox";
import { note } from "./audio";
import type { View } from "./render";

export const systems = [
  [
    "Cloudfall",
    "Ring gate",
    "Amber",
    "Fly through the gold ring between the falls.",
    17,
    36,
    0,
  ],
  [
    "Honeycore",
    "Honey mine",
    "Amber",
    "Cut the glowing vein and fly through the gap.",
    42,
    20,
    -125,
  ],
  [
    "Prism Reef",
    "Crystal reef",
    "Prism",
    "Tap the bolt near the arch to gather crystals.",
    67,
    39,
    -255,
  ],
  [
    "Sunset Port",
    "Orbital port",
    "Trade",
    "Enter the hangar via the blue runway to sell cargo.",
    84,
    72,
    -396,
  ],
  [
    "Vega IX",
    "Lost station",
    "Rescue",
    "Approach the green pod and tap the bolt to rescue the pilot.",
    33,
    74,
    -88,
  ],
  [
    "Umbra",
    "Black hole",
    "Nova",
    "Break into the purple cave inside the gravity field.",
    55,
    63,
    -213,
  ],
  ...frontier,
] as const;
export const jobs = [
  ["First haul", "Collect 8 cubes", 8, 240, 0],
  ["Missing pilot", "Pull the pod at Vega IX", 1, 600, 4],
  ["Star miner", "Collect 3 Nova cores", 3, 450, 5],
  ["Time trial", "Pass the ring in 22s", 1, 360, 0],
  ["Big break", "Split a large rock", 1, 480, 1],
  ["Purple treasure", "Collect 5 amethysts", 5, 380, 2],
  ["Explorer", "Visit 6 sectors", 6, 900, 0],
  ["Trader", "Land with 20 cubes", 20, 550, 3],
] as const;
export type Pilot = {
  xp: number;
  owned: number;
  oreBank: number;
  forged: number;
  daily: number;
  weekly: number;
  day: number;
  week: number;
  gift: number;
  trips: number;
  cargo: number;
  album: number;
  visited: number;
  progress: number[];
  claimed: number;
  tracked: number;
  paint: number;
  wings: number;
  cockpit: number;
  engine: number;
};
export const newPilot = (): Pilot => ({
  xp: 0,
  owned: 7,
  oreBank: 0,
  forged: 0,
  daily: 0,
  weekly: 0,
  day: -1,
  week: -1,
  gift: -1,
  trips: 0,
  cargo: 0,
  album: 0,
  visited: 0,
  progress: jobs.map(() => 0),
  claimed: 0,
  tracked: 0,
  paint: 0,
  wings: 0,
  cockpit: 0,
  engine: 0,
});
export const count = (n: number) => n.toString(2).replaceAll("0", "").length;
export const rank = (p: Pilot) =>
  Math.min(50, 1 + Math.floor((count(p.claimed) * 50 + p.xp) / 100));
export function reward(p: Pilot, i: number) {
  if (!jobs[i] || p.progress[i] < jobs[i][2] || p.claimed & (1 << i)) return 0;
  p.claimed |= 1 << i;
  if (p.tracked === i)
    p.tracked = jobs.findIndex((_, j) => !(p.claimed & (1 << j)));
  return jobs[i][3];
}
export class Voyage {
  free = false;
  auto = false;
  lock = false;
  lift = 0;
  trial = false;
  get outer() {
    return this.sector >= 6;
  }
  spaces = new Map<
    number,
    { bodies: Game["bodies"]; drops: Game["drops"]; event: Encounter }
  >();
  event = new Encounter();
  target(g: Game) {
    let best = Infinity,
      center: V | undefined;
    for (const b of g.bodies) {
      if (b.fixed || !b.cells.size) continue;
      const p = b.pivot.clone().applyQuaternion(b.q).add(b.p);
      const vector = p.clone().sub(g.pos),
        r = vector.length();
      if (r > 75 || r < 3) continue;
      const cost = r + 22 * (1 - vector.normalize().dot(g.forward));
      if (cost < best) {
        center = p;
        best = cost;
      }
    }
    return center;
  }
  steer(g: Game, dt: number) {
    if (!this.free) return;
    if (this.auto && g.ray(g.pos, g.forward, 6)) {
      this.cruise = 0;
      this.auto = false;
      g.arcade.notify("Auto paused • Clear the path");
      return;
    }
    const dest = this.lock
      ? this.target(g)
      : this.auto
        ? new V(0, 0, this.outer ? -197 : -425)
        : undefined;
    if (!dest) return;
    const v = dest.sub(g.pos),
      yaw = Math.atan2(-v.x, -v.z);
    g.yaw += Math.atan2(Math.sin(yaw - g.yaw), Math.cos(yaw - g.yaw)) * dt * 5;
    g.pitch +=
      (Math.atan2(v.y - (this.lock ? 2.45 : 0), Math.hypot(v.x, v.z)) -
        g.pitch) *
      dt *
      5;
    if (this.auto && this.outer && v.length() < 4) {
      this.cruise = 0;
      this.auto = false;
    }
  }
  cruise = 1;
  warp = 0;
  landing = 0;
  sector = 0;
  sectorTime = 0;
  saved = false;
  found = false;
  timer = 9;
  wave = 0;
  origin = new V();
  capsule = new V(0, 1, -105);
  sink = new V(-19, 5, -235);
  ores = 0;
  rare = 0;
  pink = 0;
  gate = false;
  passed = false;
  clock = 0;
  seed = Math.floor(Math.random() * 1e5);
  track(g: Game, p: Pilot) {
    const items = g.hold.items;
    if (this.ores !== items.length) {
      this.ores = items.length;
      this.rare = items.filter((m) => m === "nova").length;
      this.pink = items.filter((m) => m === "pink").length;
    }
    const bit =
      this.outer ||
      (this.free && Math.abs(g.pos.z - systems[this.sector][6]) < 40)
        ? this.sector
        : g.zone;
    const old = p.visited;
    p.visited |= 1 << bit;
    let changed = old !== p.visited;
    const totals = [
      items.length,
      +this.saved,
      this.rare,
      +this.gate,
      g.broken,
      this.pink,
      count(p.visited),
      g.dock ? items.length : 0,
    ];
    for (let i = 0; i < jobs.length; i++) {
      const value = Math.min(jobs[i][2], totals[i]);
      if (value <= p.progress[i]) continue;
      p.progress[i] = value;
      changed = true;
      if (value === jobs[i][2]) {
        note(650, 1500, 0.32);
        g.arcade.notify("✓ " + jobs[i][0] + " • Reward ready", 2);
      }
    }
    return changed;
  }
  jump(g: Game, i: number) {
    if (!systems[i] || g.titans || g.dock) return;
    const prev = this.outer ? this.sector : 0,
      next = i >= 6 ? i : 0;
    if (prev !== next) {
      this.spaces.set(prev, {
        bodies: g.bodies,
        drops: g.drops,
        event: this.event,
      });
      const space = this.spaces.get(next) ?? {
        bodies: next ? islands(next) : [],
        drops: [],
        event: new Encounter(),
      };
      g.bodies = space.bodies;
      g.drops = space.drops;
      this.event = space.event;
    }
    this.auto = this.lock = false;
    this.lift = 0;
    g.hurt = g.rumble = g.kick = 0;
    this.free = true;
    this.sector = i;
    this.cruise = 1;
    this.warp = 0.88;
    this.sectorTime = 0;
    this.timer = 10;
    this.wave = 0;
    g.pos.set(i === 5 ? -4 : 0, 0, systems[i][6]);
    g.prev.copy(g.pos);
    g.safe.copy(g.pos);
    g.yaw =
      g.pitch =
      g.cameraX =
      g.cameraY =
      g.bank =
      g.turn =
      g.tilt =
      g.speed =
      g.slip =
      g.dash =
      g.held =
      g.charge =
        0;
    g.follow = 1;
    g.firing = g.fireQueued = false;
    g.shots = [];
    g.dust = [];
    g.flashes = [];
    g.echoes = [];
    g.fractureTime = 0;
    g.drops.forEach((a) => {
      if (a.start) a.p.copy(a.start);
      a.start = undefined;
      a.progress = 0;
    });
    g.load();
    if (!this.outer && !this.found) {
      this.found = true;
      g.bodies.push(...outposts(this.seed));
    }
    g.arcade.notify(systems[i][0] + "  •  " + systems[i][1], 2.2);
    note(100, 950, 0.57);
  }
  tick(g: Game, dt: number) {
    this.clock += dt;
    this.sectorTime += dt;
    this.warp = Math.max(0, this.warp - dt);
    if (g.ring && !this.passed) {
      this.passed = true;
      this.gate = this.sectorTime <= 22 && (!this.free || this.sector === 0);
    }
    if (g.dock) return;
    if (this.outer) {
      this.event.update(g, this.sector, this.sectorTime, dt);
      if (g.pos.distanceToSquared(new V(0, 0, -151)) > 105 ** 2)
        this.jump(g, this.sector);
      return;
    }
    if (this.free) {
      if (!this.saved && g.pull && g.pos.distanceTo(this.capsule) < 25) {
        this.saved = true;
        g.arcade.notify("Pilot rescued");
        note(350, 970, 0.48);
      }
      const r = this.sink.distanceTo(g.pos);
      if (r < 27 && !g.dash) {
        const delta = this.sink.clone().sub(g.pos);
        if (r < 3.5) {
          g.hp = Math.max(1, g.hp - 15);
          g.hurt = 1.4;
          g.pos.set(-4, 0, -213);
          g.safe.copy(g.pos);
          g.arcade.notify("Core hit −15");
        } else g.pos.addScaledVector(delta, (dt * (27 - r) * 0.29) / r);
      }
      if (g.pos.z > 45 || g.pos.z < -460 || Math.hypot(g.pos.x, g.pos.y) > 95) {
        this.jump(g, this.sector);
        g.arcade.notify("Orbit restored");
      }
    }
    if (g.zone === 3) return;
    this.timer -= dt;
    if (this.timer < 0) {
      this.timer = 21 + (this.seed % 7);
      this.wave = 5;
      this.origin.copy(g.pos).addScaledVector(g.forward, 19);
      if (this.free || this.clock > 3)
        g.arcade.notify("Meteor shower • Tap bolt to collect");
    }
    if (this.wave > 0) {
      const prev = this.wave;
      this.wave -= dt;
      if (prev > 2.5 && this.wave <= 2.5) {
        for (let i = 0; i < 6; i++)
          g.add(
            this.origin.clone().add(new V(i * 2 - 5, Math.sin(i * 4) * 3, 0)),
            i === 2 ? "pink" : "amber",
          );
      }
    }
  }
  draw(g: Game, view: View, reduced: boolean) {
    const { cubes, lights, stones } = view;
    const t = reduced ? 0 : this.clock;
    if (this.warp && !reduced)
      for (let i = 0; i < 55; i++) {
        const a = i * 2.4,
          p = new V(
            Math.sin(a) * 6,
            Math.cos(a) * 4,
            -((this.warp * 60 + i * 3) % 32),
          );
        cubes.addOne(p.add(g.pos), "ice", 0.07, 0, 1.5, 0.45);
      }
    if (this.outer) {
      this.event.draw(g, view, this.sector, this.sectorTime, reduced);
      return;
    }
    if (this.wave > 0)
      for (let i = 0; i < 24; i++) {
        const u = ((5 - this.wave) * 0.42 + i * 0.173) % 1;
        const p = this.origin
          .clone()
          .add(
            new V(
              25 - u * 50,
              13 - u * 26 + Math.sin(i * 12) * 7,
              (i % 13) - 6,
            ),
          );
        stones.addOne(p, "rock", 0.27 + (i % 4) * 0.12, i + t);
        for (let j = 1; j < 6; j++)
          lights.addOne(
            p.clone().add(new V(j * 0.48, j * 0.25, 0)),
            "orange",
            2.5 - j * 0.28,
            0,
            0.8 - j * 0.12,
          );
      }
    if (g.zone === 3) {
      const approach = Math.max(0, Math.min(1, (-g.pos.z - 385) / 34));
      for (let i = 0; i < 24; i++) {
        const z = -421 + ((i * 1.7 + t * 4) % 39);
        const x = (i % 2 ? 1 : -1) * 4.1;
        lights.addOne(new V(x, -0.77, z), "aqua", 2.8, 0, 0.86 * approach);
      }
    }
    if (!this.free) return;
    if (!this.saved && g.pos.distanceTo(this.capsule) < 80) {
      const p = this.capsule.clone();
      p.y += 0.4 * Math.sin(t * 2);
      cubes.addOne(p, "mint", 1.7, t);
      lights.addOne(p, "aqua", 10, 0, 1.2);
      for (let i = 0; i < 28; i++) {
        const a = (i * Math.PI) / 14 + t;
        cubes.addOne(
          p.clone().add(new V(2.8 * Math.sin(a), 2.8 * Math.cos(a), 0)),
          "mint",
          0.19,
          a,
        );
      }
    }
    if (g.pos.distanceTo(this.sink) < 80) {
      for (let j = 0; j < 28; j++) {
        const a = j * 2.4,
          r = 2.4 * Math.sqrt(j / 28);
        stones.addOne(
          this.sink.clone().add(new V(Math.cos(a) * r, Math.sin(a) * r, 0)),
          "night",
          1.52,
          t * 0.23 + j,
        );
      }
      lights.addOne(this.sink, "nova", 23, 0, 0.38);
      for (let i = 0; i < 190; i++) {
        const a = i * 2.4 + t * ((i % 3) + 1) * 0.63,
          r = 4 + (i % 23) * 0.26;
        const p = this.sink
          .clone()
          .add(
            new V(
              Math.sin(a) * r,
              Math.cos(a) * r * 0.36 + Math.sin(a) * r * 0.35,
              Math.cos(a) * r,
            ),
          );
        cubes.addOne(p, i % 4 ? "pink" : "hot", 0.14 + (i % 5) * 0.056, a);
        lights.addOne(p, "nova", 2.3, 0, 0.83);
      }
    }
  }
}
function outposts(seed: number) {
  const r = rng(seed);
  const tower = new Body(new V(11, 2, -113), 0.43);
  tower.fixed = true;
  for (let i = -15; i <= 15; i++)
    for (let j = -15; j <= 15; j++) {
      const d = Math.hypot(i, j);
      if (d < 15 && d > 11)
        tower.box(
          i,
          j,
          -2,
          1,
          1,
          5,
          d > 14 ? "white" : d < 12 ? "aqua" : "steel",
        );
    }
  tower.box(-16, -1, 0, 33, 3, 2, "white");
  tower.box(-3, -4, -3, 7, 9, 7, "red");
  tower.box(-2, -2, 4, 5, 5, 1, "ice");
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      tower.box(side * 20 - 4, -7 + 5 * i, 0, 9, 4, 1, "blue");
      tower.box(side * 20 - 4, -7 + 5 * i, 1, 9, 1, 1, "ice");
    }
  const geode = new Body(new V(-4, 2.45, -232), 0.49);
  for (let x = -10; x <= 10; x++)
    for (let y = -10; y <= 10; y++)
      for (let z = -10; z <= 10; z++) {
        const d = Math.hypot(x, y, z);
        if (d > 9 + r() || (Math.hypot(x, y) < 5 && z < 6 && z > -5)) continue;
        geode.put(
          x,
          y,
          z,
          d < 7 || (Math.abs(Math.hypot(x, y) - 5) < 0.6 && z > 3)
            ? "nova"
            : d < 8
              ? "pink"
              : r() < 0.3
                ? "deep"
                : "rock",
        );
      }
  return [tower, geode];
}
