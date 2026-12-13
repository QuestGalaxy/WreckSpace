import { Quaternion, Vector3 as V } from "three";
import type { Game } from "./game";
import type { View } from "./render";
import type { Universe } from "./universe";
import { leviathan } from "./archipelago";
import { Body, M, tree } from "./vox";
import { island, house, tower, crystal } from "./world";
import { award, stage, rarities, relicName, equipped } from "./legacy";
import { note } from "./audio";

const colors: M[] = ["white", "grass", "ice", "pink", "amber", "red", "aqua"];
export const festivals = [
  "Golden Rush",
  "Pirate Invasion",
  "Meteor Festival",
  "Lost Civilization",
  "Giant Space Whale",
  "World Boss",
  "Supernova Escape",
  "Treasure Galaxy",
];
export const goals = [
  "Mine 3 seams",
  "Stop the raider",
  "Collect 12 cubes",
  "Crack the ruins",
  "Fly within 12 m",
  "Defeat the guardian",
  "Fly 90 m from the flare",
  "Open the vault",
];
const quotas = [3, 1, 12, 1, 1, 1, 90, 1];
export class Odyssey {
  bursts: { p: V; start: number; rank: number }[] = [];
  toast = "";
  until = 0;
  throttle = 1;
  hull = new V();
  rotation = new Quaternion();
  shot = 0;
  next = 36;
  event = -1;
  expires = 0;
  progress = 0;
  collected = 0;
  center = new V();
  whale = new V();
  track = new V();
  convoy = new V();
  raider = new V();
  nextFire = 0;
  duel = 0;
  escape = 0;
  objective?: Body;
  ark?: Body;
  hollow?: Body;
  passed = new WeakSet<Body>();
  nearTime = 0;
  start(u: Universe, g: Game) {
    const l = u.c.legacy;
    if (l.ark && (u.docked || l.ark === 5)) {
      const b = (this.ark = new Body(new V(-14, 7, -24), 0.42));
      b.fixed = true;
      for (let z = -21; z <= 21; z++) {
        const w = 2 + Math.floor((21 - Math.abs(z)) * 0.24);
        b.box(-w, 0, z, w * 2 + 1, 2, 1, z % 5 ? "steel" : "gold");
        b.box(-1, 2, z, 3, 1, 1, "aqua");
        if (l.ark >= 2)
          for (const s of [-1, 1])
            b.box(s * (w + 1), -1, z, 2, 5, 1, z % 4 ? "white" : "ice");
      }
      if (l.ark >= 3)
        for (const s of [-1, 1]) {
          b.box(s * 10 - 2, 0, 0, 5, 4, 21, "white");
          b.box(s * 10 - 1, 1, 21, 3, 2, 2, "aqua");
          b.box(s * 7 - 4, 1, 6, 9, 1, 6, "gold");
        }
      if (l.ark >= 4) {
        b.box(-3, 3, 1, 7, 5, 9, "white");
        b.box(-3, 6, 0, 7, 1, 11, "blue");
      }
      if (l.ark === 5) b.box(-1, 8, 3, 3, 4, 3, "hot");
      if (u.docked) {
        b.p.set(0, 11, 43);
        b.q.setFromAxisAngle(new V(0, 1, 0), 1.06);
      }
      g.bodies.push(b);
    }
    if (u.base) {
      const b = u.base;
      for (let i = 0; i < 4; i++) {
        const n = l.districts[i];
        if (!n) continue;
        const x = i % 2 ? 1 : -1,
          z = i < 2 ? -13 : 13;
        b.box(Math.min(15 * x, 35 * x), 0, z - 1, 21, 1, 3, "steel");
        for (let j = 16; j < 35; j += 3) b.put(x * j, 1, z, "aqua");
        const r = 5 + n;
        for (let a = -r; a <= r; a++)
          for (let d = -r; d <= r; d++) {
            const h = Math.round(r - Math.hypot(a, d));
            if (h < 0) continue;
            b.box(35 * x + a, -h, z + d, 1, h + 1, 1, "rock");
            b.put(35 * x + a, 0, z + d, "grass");
          }
        if (i === 0) house(b, 35 * x, 1, z);
        if (i === 1) tower(b, 35 * x, z);
        if (i === 2)
          for (let j = 0; j < n; j++)
            tree(b, 35 * x + j * 3 - 3, 1, z, 4 + j, true);
        if (i === 3) crystal(b, 35 * x, 1, z, n * 3, "aqua");
        for (let j = 0; j < n; j++)
          b.box(35 * x - 2 + j * 2, -9, z + 4, 1, 10, 1, "ice");
      }
    }
  }
  loot(u: Universe, g: Game, p: V, kind: number) {
    const c = u.c,
      r = award(c, u.id, kind);
    this.bursts.push({ p: p.clone(), start: g.elapsed, rank: r.rank });
    if (this.bursts.length > 4) this.bursts.shift();
    const action = c.legacy.loadout.includes(r.id)
      ? "Equipped"
      : c.legacy.relics.includes(r)
        ? "Ship › Loot"
        : "Recycled";
    this.toast =
      rarities[r.rank] +
      " · " +
      relicName(r) +
      " +" +
      r.value +
      "% · " +
      action;
    this.until = g.elapsed + 3.3;
    if (r.rank >= 3) {
      g.arcade.slow = 0.22;
      note(680, 1800, 0.7, 0.09);
      if (g.vibration) navigator.vibrate?.([16, 40, 22]);
    }
    note(330 + r.rank * 90, 990, 0.42);
  }
  fracture(u: Universe, g: Game, b: Body) {
    // Carve an irregular connected fault; the normal connected-component pass
    // resolves the two masses and their angular momentum.
    const seam = [];
    for (const [k, v] of b.cells) {
      const x = Math.round(0.23 * v.y + Math.sin(v.z * 0.52) * 0.85);
      if (Math.abs(v.x - x) > 1) continue;
      const piece = b.erase(k)!;
      if (seam.length < 160 || piece.m === "nova") seam.push(piece);
    }
    g.breakCells(b, seam);
    g.rumble = 0.16;
  }
  begin(u: Universe, g: Game, id: number) {
    this.event = id;
    this.progress = 0;
    this.expires = g.elapsed + [180, 300, 240, 600, 300, 600, 180, 480][id];
    this.center.copy(g.pos);
    this.collected = g.hold.items.length;
    const p = g.pos.clone().addScaledVector(g.forward, 30);
    this.whale.copy(p);
    this.track.copy(g.forward);
    if (id === 1 || id === 5) {
      const boss = id === 5;
      this.objective =
        u.target =
        u.enemy =
          u.add(g, p, boss ? 5 : 4, u.c.legacy.sequence + 325);
      u.hp = u.max = boss ? 65 : 16;
      u.attack = 0;
      u.escort = 1;
    } else if (id === 3 || id === 7) {
      this.objective = u.target = u.add(g, p, 7, u.c.events + 788);
    } else if (id === 2) {
      for (let j = 0; j < 18; j++)
        g.add(
          p.clone().add(new V(Math.sin(j) * 6, Math.cos(j) * 4, j * 0.6)),
          j % 2 ? "pink" : "aqua",
        );
    } else if (id === 0) {
      for (let j = -1; j < 2; j++)
        u.target = u.add(g, p.clone().add(new V(j * 11, 0, 0)), 0, j + 754);
      this.hollow = island(
        p
          .clone()
          .addScaledVector(g.forward, 32)
          .add(new V(0, -4, 0)),
        0.72,
        16,
        true,
      );
      const b = this.hollow;
      b.q.copy(g.rot);
      for (let x = -17; x <= 17; x++)
        for (let y = 0; y <= 17; y++)
          for (let z = -17; z <= 17; z++) {
            const d = Math.hypot(x, y, z);
            if (d >= 15 && d < 17 && Math.hypot(x, y - 6) > 6)
              b.put(x, y, z, d < 16 ? "deep" : "rock");
          }
      house(b, -8, 1, 0);
      crystal(b, 8, 1, 1, 8, "pink");
      tree(b, 4, 1, -8, 6, true);
      g.bodies.push(b);
    }
    g.arcade.notify(festivals[id] + " · " + goals[id], 3);
  }
  tick(u: Universe, g: Game, dt: number) {
    const c = u.c,
      l = c.legacy,
      t = g.elapsed;
    if (this.ark && l.ark === 5)
      this.ark.p.lerp(
        new V(-29, 8, -38).applyQuaternion(g.rot).add(g.pos),
        Math.min(1, dt * 0.45),
      );
    // Freight patrol and raider orbit the local belt independently of the camera.
    const a = t * 0.19 + u.id;
    this.convoy
      .copy(u.anchor)
      .add(
        new V(25 * Math.cos(a), 6 + Math.sin(2 * a) * 3, 19 * Math.sin(a) - 32),
      );
    this.raider
      .copy(this.convoy)
      .add(
        new V(Math.sin(a * 4) * 14, 4 * Math.cos(3 * a), 7 + Math.cos(a) * 3),
      );
    if (
      t >= this.escape &&
      t >= this.nextFire &&
      this.convoy.distanceToSquared(g.pos) < 60 ** 2
    ) {
      this.nextFire = t + 1.6;
      this.duel++;
      const defended =
        l.rep[0] >= 5 || g.pos.distanceToSquared(this.convoy) < 18 ** 2;
      const p = defended ? this.raider : this.convoy;
      g.flashes.push({
        p: p.clone(),
        life: 0.23,
        big: false,
        m: defended ? "aqua" : "orange",
      });
      if (this.duel >= 5) {
        this.escape = t + 18;
        this.duel = 0;
        if (defended) {
          g.arcade.bonus += 160;
          l.rep[0]++;
          g.arcade.notify("Convoy safe · +160 credits");
          u.save();
        } else {
          for (let j = 0; j < 4; j++)
            g.add(p.clone().add(new V(j - 2, 0, 0)), "amber");
        }
      }
    }
    if (this.event < 0 && t >= this.next && !u.enemy && !u.event) {
      this.begin(u, g, (u.id + l.finished.length + c.runs) % 8);
    }
    if (this.event >= 0) {
      const i = this.event;
      if (i === 4) {
        this.whale
          .copy(this.center)
          .addScaledVector(this.track, 34)
          .add(new V(Math.sin((t - this.expires) * 0.2) * 10, 3, 0));
        if (g.pos.distanceToSquared(this.whale) < 144) this.progress = 1;
      }
      if (i === 2)
        this.progress = Math.max(
          this.progress,
          g.hold.items.length - this.collected,
        );
      if (i === 6) this.progress = Math.floor(this.center.distanceTo(g.pos));
      if (this.progress >= quotas[i] || t >= this.expires) {
        if (this.progress >= quotas[i]) {
          l.finished.push(i);
          l.rep[i % 5] += 2;
          c.bank[6]++;
          this.loot(u, g, g.pos.clone().addScaledVector(g.forward, 8), 9);
          g.arcade.notify(festivals[i] + " complete · Engineer rescued", 3);
          u.save();
        } else if (this.objective && u.enemy === this.objective) {
          u.enemy = undefined;
          u.bolts = [];
          u.escort = 0;
        }
        if (this.objective === u.target) u.target = undefined;
        this.event = -1;
        this.objective = undefined;
        this.next = t + 52;
        u.next = t + 12;
      }
    }
    if (g.speed > 5 && t > this.nearTime) {
      for (const b of u.sites.keys()) {
        if (this.passed.has(b)) continue;
        const v = b.p.clone().sub(g.pos);
        if (v.lengthSq() < 100 && Math.abs(v.dot(g.forward)) < 1.2) {
          this.passed.add(b);
          l.near++;
          l.xp += 12;
          g.arcade.bonus += 75;
          this.nearTime = t + 1.2;
          g.arcade.notify("Close pass · +75 credits");
          break;
        }
      }
    }
  }
  caption(g: Game) {
    const i = this.event;
    return i < 0
      ? ""
      : festivals[i] +
          " · " +
          goals[i] +
          " " +
          this.progress +
          "/" +
          quotas[i] +
          " · " +
          Math.ceil(this.expires - g.elapsed) +
          "s";
  }
  draw(u: Universe, g: Game, v: View, t: number) {
    const l = u.c.legacy;
    const { cubes, stones, lights } = v;
    if (u.docked) {
      for (let i = 0; i < 4; i++) {
        const a = t * 0.55 + i * 1.57;
        const p = new V(
          Math.sin(a) * 14,
          2 + Math.max(0, Math.cos(a)) * 6,
          30 + Math.cos(a) * 13,
        );
        stones.addOne(p, "white", 0.85);
        cubes.addOne(p.clone().add(new V(0, 0, 0.5)), "amber", 0.41);
      }
      return;
    }
    if (
      g.elapsed >= this.escape &&
      this.convoy.distanceToSquared(g.pos) < 70 ** 2
    ) {
      for (const side of [-1, 1]) {
        const p = side < 0 ? this.raider : this.convoy;
        for (let j = -3; j <= 3; j++) {
          const q = p.clone().add(new V(j * 0.65, 0, Math.abs(j) * 0.47));
          stones.addOne(q, side < 0 ? "ruby" : "steel", 0.85);
          if (Math.abs(j) === 2)
            lights.addOne(q, side < 0 ? "red" : "aqua", 2.5);
        }
        cubes.addOne(
          p.clone().add(new V(0, 0.5, 0)),
          side < 0 ? "red" : "aqua",
          0.55,
        );
        const shot = this.raider
          .clone()
          .lerp(this.convoy, (t * 1.3 + (side < 0 ? 0.5 : 0)) % 1);
        cubes.addOne(shot, side < 0 ? "orange" : "aqua", 0.32);
      }
    }
    this.bursts = this.bursts.filter((x) => g.elapsed - x.start < 1.55);
    for (const burst of this.bursts) {
      const age = g.elapsed - burst.start,
        m = colors[burst.rank],
        r = 1 + age * 8;
      const count = t === 0 ? 0 : v.quality >= 2 ? 24 : 66;
      for (let i = 0; i < count; i++) {
        const a = (6.283 * i) / count;
        const p = burst.p
          .clone()
          .add(
            new V(
              Math.cos(a) * r,
              Math.sin(a) * r,
              Math.sin(3 * a) * r * 0.18,
            ).applyQuaternion(g.rot),
          );
        cubes.addOne(p, i % 3 ? m : "hot", 0.18 * (1.55 - age), a + age);
        lights.addOne(p, m, 1.7, 0, 0.29 * (1.55 - age));
      }
      const p = burst.p.clone().lerp(g.pos, Math.min(0.82, age * 0.65));
      p.y += Math.sin(age * 2) * 3;
      cubes.addOne(p, m, 0.75 * (1.55 - age), t * 2);
      lights.addOne(p, m, 6, 0, 1.55 - age);
    }
    if (this.event === 4) {
      for (let j = -10; j <= 10; j++) {
        const p = this.whale
          .clone()
          .add(new V(j * 0.86, Math.sin(j * 0.38 + t) * 1.2, 0));
        const r = 1 + 3.1 * Math.exp(-((j - 4) ** 2) / 27);
        stones.addOne(p, "blue", r, 0, 1, r * 0.8);
        cubes.addOne(p.clone().add(new V(0, r * 0.37, 0)), "aqua", 0.39);
        if (j === -10 || j === 2)
          for (const s of [-1, 1])
            for (let k = 1; k < 5; k++)
              stones.addOne(
                p.clone().add(new V(-k * 0.5, 0, s * k)),
                "ice",
                1.2,
              );
      }
    }
    if (this.event === 6) {
      const r = Math.min(90, 3 + (180 - (this.expires - g.elapsed)) * 1.55);
      lights.addOne(this.center, "orange", 36, 0, 2);
      for (let j = 0; j < 66; j++) {
        const a = (j * Math.PI) / 33;
        const p = this.center
          .clone()
          .add(new V(r * Math.cos(a), Math.sin(a * 5) * 3, r * Math.sin(a)));
        cubes.addOne(p, j % 2 ? "hot" : "orange", 0.74);
        lights.addOne(p, "orange", 6);
      }
    }
    if (l.cockpit) return;
    const tier = stage(u.c);
    for (const side of [-1, 1]) {
      const local = (x: number, y: number, z: number) =>
        new V(side * x, y, z).applyQuaternion(this.rotation).add(this.hull);
      for (let j = 0; j < tier; j++) {
        const p = local(1.66 + j * 0.16, 0.16 + j * 0.07, 0.7 + j * 0.15);
        stones.addOne(p, j % 2 ? "white" : "ruby", 0.32);
        cubes.addOne(
          local(1.66 + j * 0.16, 0.16 + j * 0.07, 0.89 + j * 0.15),
          "gold",
          0.14,
        );
      }
      if (tier >= 2) {
        stones.addOne(local(1.38, 0.11, 1.28), "steel", 0.48);
        cubes.addOne(local(1.38, 0.1, 1.58), "aqua", 0.32);
      }
      if (tier >= 3)
        for (let i = 0; i < 6; i++)
          stones.addOne(
            local(1.2, 0.33, 0.57 - i * 0.27),
            i < 3 ? "white" : "night",
            0.28,
          );
      if (tier >= 5)
        for (let n = 0; n < 5; n++) {
          const p = local(2.22 + n * 0.22, 0.26, 0.4 + n * 0.23);
          stones.addOne(p, n === 4 ? "gold" : "white", 0.39);
          cubes.addOne(
            local(2.22 + n * 0.22, 0.48, 0.4 + n * 0.23),
            "aqua",
            0.12,
          );
        }
      if (tier === 6) {
        stones.addOne(local(2.4, 0.52, 1.35), "night", 0.62);
        cubes.addOne(local(2.4, 0.54, 1.7), "hot", 0.46);
        lights.addOne(local(2.4, 0.54, 1.7), "amber", 1.9);
      }
      if (tier >= 4)
        for (let j = 0; j < 8; j++)
          cubes.addOne(
            local(Math.cos(j * 0.16) * 3, Math.sin(j * 0.16) * 1.5, 0),
            "aqua",
            0.09,
          );
      const r = equipped(u.c, 0);
      if (r) cubes.addOne(local(1.45, 0.27, 0.24), colors[r.rank], 0.21);
    }
  }
}
