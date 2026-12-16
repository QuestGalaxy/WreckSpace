import { collide } from "./src/genesis/debris";
import { distanceMeshes } from "./src/genesis/distance";
import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 as V } from "three";
import { Flight, idle } from "./src/genesis/sim";
import { total } from "./src/genesis/world";
import { Body, key } from "./src/vox";
function reload(f: Flight) {
  return new Flight(JSON.parse(JSON.stringify(f.save())));
}
test("an ore cell follows the detached rigid body and survives rotation", () => {
  const b = new Body(new V(3, 2, -1), 0.61);
  b.q.setFromAxisAngle(new V(0, 1, 0), 0.9);
  b.box(-8, -1, -1, 6, 3, 3, "rock");
  b.box(-2, 0, 0, 5, 1, 1, "deep");
  b.box(3, -1, -1, 4, 3, 3, "rock");
  const c = b.cells.get(key(5, 0, 0))!;
  c.oreId = 2;
  const w = b.world(c),
    count = b.cells.size;
  b.erase(0);
  const { pieces, dust } = b.split();
  assert.equal(pieces.length, 1);
  const part = pieces[0];
  assert.equal(count, b.cells.size + part.cells.size + 1 + dust.length);
  const moved = [...part.cells.values()].find((c) => c.oreId === 2)!;
  assert.ok(w.distanceTo(part.world(moved)) < 1e-6);
  assert.ok(part.dig(moved, 1).length > 0);
});
test("first launch to Cargo I, two atomic unloads, navigation and full fault split", () => {
  let f = new Flight();
  const step = () =>
    f.step(1 / 60, { ...idle, fire: f.arrived && f.s.target >= 0 });
  for (let leg = 0; leg < 2; leg++) {
    for (let i = 0; i < 48000; i++) {
      step();
      if (f.arrived && f.s.target === -1) break;
    }
    assert.ok(f.home);
    assert.equal(total(f.s.cargo), leg ? 48 : 28);
    f = reload(f);
    assert.equal(f.unload(), true);
    const bank = f.s.bank.slice();
    f.unload();
    assert.deepEqual(f.s.bank, bank);
    while (f.build()) {}
    f = reload(f);
    assert.deepEqual(f.s.bank, leg ? [16, 8, 5, 3] : [4, 1, 0, 0]);
    if (!leg) f.track(2);
  }
  assert.equal(f.capacity, 90);
  assert.equal(f.s.level, 5);
  assert.equal(f.s.stored, 76);
  assert.ok(
    [...f.bodies].some(
      ([id, b]) => id.startsWith("part") && b.cells.size > 8000,
    ),
  );
  assert.deepEqual(f.s.done, [16, 12, 16, 16, 16]);
});
test("Haven recovery preserves pilot stocks and disconnected creature cells stay absent", () => {
  const f = new Flight();
  f.s.bank[0] = 7;
  const mite = f.bodies.get("mite1")!;
  const k = key(4, 1, 0);
  const c = mite.cells.get(k)!;
  f.mine(mite, c, mite.world(c));
  const r = reload(f);
  assert.ok(!r.bodies.get("mite1")!.cells.has(k));
  r.bodies.get("Haven")!.cells.clear();
  r.recover();
  r.rebuild();
  assert.ok(r.bodies.get("Haven")!.cells.size > 1000);
  assert.deepEqual(r.s.bank, [7, 0, 0, 0]);
});
test("all optional sites are reachable, and each log pays exactly once", () => {
  for (let i = 0; i < 6; i++) {
    const f = new Flight();
    f.track(i + 6);
    for (let j = 0; j < 25000 && !f.arrived; j++)
      f.step(1 / 60, { ...idle, fire: f.blocked });
    assert.ok(f.arrived);
    for (let j = 0; j < 3; j++) {
      for (const b of f.bodies.values())
        for (const cell of b.cells.values())
          if (cell.oreId === 1000 + i * 3 + j) f.shoot(b.world(cell));
      for (let k = 0; k < 190; k++) f.step(1 / 60, idle);
    }
    assert.equal(f.found(i), 3);
    assert.equal(reload(f).found(i), 3);
    assert.deepEqual(f.s.cargo, [9, 3, 3, 3]);
  }
});
test("cargo transfer, scanner and magnet cannot go below zero or charge twice", () => {
  const f = new Flight();
  f.s.level = 5;
  f.s.bank = [16, 8, 5, 3];
  assert.ok(f.refit("magnet"));
  assert.ok(!f.refit("scanner"));
  assert.ok(f.refit("cargoLevel"));
  assert.equal(f.capacity, 100);
  assert.deepEqual(f.s.bank, [4, 1, 2, 2]);
});

test("a fracture resumes from the saved wave and separates the planet once", () => {
  let f = new Flight();
  f.s.fault = 1;
  const count = () => f.bodies.get("Honeycore")!.cells.size;
  let previous = count();
  for (let wave = 0; wave < 4; wave++) {
    for (let tick = 0; tick < 15; tick++) f.propagate();
    assert.ok(count() < previous);
    previous = count();
    if (wave === 1) f = reload(f);
  }
  assert.equal(f.s.fault, 0);
  const halves = [...f.bodies.values()].filter(
    (b) => b.s === 4 && b.cells.size > 8000,
  );
  assert.equal(halves.length, 2);
  assert.ok(halves[0].v.x * halves[1].v.x < 0);
  f.propagate();
  assert.equal(count(), previous);
});

test("debris rebounds from solid voxels, passes through holes and conserves pair momentum", () => {
  const a = new Body(new V(0.99, 0, 0)),
    b = new Body();
  a.put(0, 0, 0, "rock");
  b.put(0, 0, 0, "rock");
  a.v.x = -2;
  collide(a, [a, b], 1 / 60);
  assert.ok(a.v.x > 0);
  b.erase(0);
  b.put(0, 2, 0, "rock");
  b.put(0, -2, 0, "rock");
  a.v.x = -2;
  collide(a, [b], 1 / 60);
  assert.equal(a.v.x, -2);
  b.cells.clear();
  b.put(0, 0, 0, "rock");
  b.v.x = 1;
  collide(a, [b], 1 / 60);
  assert.ok(a.v.x > b.v.x);
  assert.ok(Math.abs(a.v.x + b.v.x + 1) < 1e-6);
});
test("distance mesh follows motion, preserves source and invalidates on excavation", () => {
  const b = new Body(new V(0, 0, 220));
  b.box(-7, -7, -7, 15, 15, 15, "rock");
  const lod = distanceMeshes(),
    p = new V();
  const proxy = lod(b, p);
  assert.ok(proxy.cells.size < b.cells.size);
  assert.equal(proxy.s, 2);
  assert.equal(b.cells.size, 3375);
  b.erase(0);
  assert.notEqual(lod(b, p), proxy);
  b.p.z = 100;
  assert.equal(lod(b, p), b);
});
test("storm recharge, flock motion and looted wrecks survive the trip", () => {
  const f = new Flight();
  f.p.z = -985;
  f.s.boost = 0;
  const ray = f.bodies.get("ray0")!;
  const start = ray.p.clone();
  for (let j = 0; j < 60; j++) f.step(1 / 60, idle);
  assert.ok(f.s.boost > 12);
  assert.ok(ray.p.distanceTo(start) > 1);
  const ruin = f.bodies.get("ruin0")!;
  const cache = ruin.cells.get(key(0, 2, 3))!;
  f.mine(ruin, cache, ruin.world(cache));
  assert.ok(f.loot.length > 0);
  const loaded = reload(f);
  assert.ok(!loaded.bodies.get("ruin0")!.cells.has(key(0, 2, 3)));
  assert.equal(loaded.loot.length, f.loot.length);
});
test("V41 evasive impulse spends boost once and the pilot assist brakes before impact", () => {
  const f = new Flight();
  f.p.set(0, 0, -130);
  f.evade(1);
  f.evade(1);
  assert.equal(f.s.boost, 85);
  for (let i = 0; i < 30; i++) f.step(1 / 60, idle);
  assert.ok(f.p.x > 5);
  assert.equal(f.dodge, 0);
  const wall = new Body(f.p.clone().add(new V(0, 0, -8)));
  wall.box(-6, -6, 0, 13, 13, 1, "deep");
  f.bodies.set("testWall", wall);
  for (let i = 0; i < 180; i++) f.step(1 / 60, { ...idle, thrust: true });
  assert.equal(f.s.shield, 100);
  assert.ok(f.p.z > -136 && f.p.z < -133);
});
test("V41 meteor cut persists without gifting salvage", () => {
  const f = new Flight();
  f.p.set(0, 0, -551);
  const rock = f.bodies.get("outcrop0")!,
    before = rock.cells.size;
  for (let i = 0; i < 180; i++) f.animate(1 / 60);
  assert.ok(rock.cells.size < before);
  assert.equal(f.loot.length, 0);
  assert.equal(reload(f).bodies.get("meteor0")!.cells.size, 0);
});
test("V41 rescue requires two different intercepts and cannot repeat after reload", () => {
  const f = new Flight();
  f.p.set(0, 0, -675);
  f.s.shield = 25;
  for (const id of [0, 1]) {
    const b = f.bodies.get("raider" + id)!;
    const c = b.cells.get(key(0, 1, 0))!;
    f.mine(b, c, b.world(c));
    assert.equal(f.s.shield, id ? 100 : 25);
  }
  assert.deepEqual(reload(f).raid()?.attackers, []);
});
test("V50 Prism Reef crystals retain mined gaps and loot after reload", () => {
  const f = new Flight();
  const jewel = f.bodies.get("jewel1:3")!;
  const c = jewel.cells.get(key(0, 1, 1))!;
  f.mine(jewel, c, jewel.world(c));
  assert.ok(f.loot.length > 0);
  const loaded = reload(f);
  assert.ok(!loaded.bodies.get("jewel1:3")!.cells.has(key(0, 1, 1)));
  assert.equal(loaded.loot.length, f.loot.length);
});
test("V50 the central flight path through the reef arch stays clear", () => {
  const bridge = new Flight().bodies.get("skybridge")!;
  assert.ok(bridge.cells.size > 2000);
  assert.ok(!bridge.ray(new V(0, 0, -1300), new V(0, 0, -1), 100));
});
test("V50 nearby whales lift away from the ship", () => {
  const f = new Flight();
  f.animate(0);
  const whale = f.bodies.get("whale0")!;
  const y = whale.p.y;
  f.p.copy(whale.p);
  f.animate(0.2);
  assert.ok(whale.p.y > y);
});

test("V51 reef shoals migrate, then mined creatures stay changed after reload", () => {
  const f = new Flight();
  const body = f.bodies.get("sprite0")!;
  const start = body.p.clone();
  f.s.clock += 4;
  f.animate(0);
  assert.ok(start.distanceTo(body.p) > 1);
  const c = body.cells.get(key(0, 0, -2))!;
  f.mine(body, c, body.world(c));
  const loaded = reload(f);
  assert.ok(!loaded.bodies.get("sprite0")!.cells.has(key(0, 0, -2)));
});
test("V51 the launch lane and reef remain clear through a migration cycle", () => {
  const f = new Flight();
  for (let tick = 0; tick < 90; tick++) {
    f.s.clock = tick;
    f.animate(0);
    for (const [id, b] of f.bodies) {
      if (
        id.startsWith("sprite") ||
        id.startsWith("cargo") ||
        id.startsWith("atoll")
      )
        assert.ok(Math.abs(b.p.x) > 4, id);
    }
  }
});
test("V51 five distant silhouettes have real, mineable voxel surfaces", () => {
  const f = new Flight();
  for (let i = 0; i < 5; i++) {
    const b = f.bodies.get("horizon" + i)!;
    const c = b.ray(b.p.clone().add(new V(0, 0, 400)), new V(0, 0, -1), 450);
    assert.ok(c);
    assert.ok(b.cells.has(key(c.cell.x, c.cell.y, c.cell.z)));
  }
});

import { cleave } from "./src/genesis/debris";
import { makeLightGrid } from "./src/genesis/radiance";
import { strata } from "./src/genesis/strata";
import { geometry, distant } from "./src/render";

test("V52 a drilled opening admits only the remaining source channels", () => {
  const grid = makeLightGrid(),
    pos = new V(0, 0, -3000),
    wall = new Body(new V(0, 0, -3020), 4);
  wall.box(0, -8, -8, 1, 17, 17, "rock");
  wall.put(-1, 0, 0, "amber");
  wall.put(-1, 1, 0, "aqua");
  const light = () =>
    Array.from(
      (grid.map.image.data as Uint8Array).slice(
        4 * (17 + 32 * 16 + 1024 * 16),
        4 * (17 + 32 * 16 + 1024 * 16) + 3,
      ),
    );
  grid.update(pos, 0, [wall]);
  assert.deepEqual(light(), [0, 0, 0]);
  wall.erase(key(0, 0, 0));
  grid.update(pos, 0.2, [wall]);
  // The amber voxel itself occludes the cyan source until a second gap opens.
  assert.deepEqual(light(), [185, 0, 0]);
  wall.erase(key(0, 1, 0));
  grid.update(pos, 0.31, [wall]);
  assert.deepEqual(light(), [185, 150, 0]);
  wall.erase(key(-1, 0, 0));
  grid.update(pos, 0.51, [wall]);
  assert.deepEqual(light(), [0, 150, 0]);
});
test("V52 Voronoi shards conserve excavated volume and cannot pay ore twice", () => {
  const b = new Body(new V(4, 3, 2), 4);
  b.put(-2, 1, 0, "gold");
  const cell = b.cells.get(key(-2, 1, 0))!;
  cell.oreId = 401;
  const shards = cleave(b, cell);
  assert.equal(shards.length, 4);
  const visited = new Set<number>();
  for (const part of shards) {
    assert.ok(part.cells.size > 0);
    for (const [k, c] of part.cells) {
      assert.ok(!visited.has(k));
      visited.add(k);
      assert.equal(c.oreId, undefined);
    }
  }
  assert.equal(visited.size, 125);
  assert.ok(Math.abs(visited.size * shards[0].s ** 3 - b.s ** 3) < 1e-6);
});
test("V52 density generation repeats independently of game random numbers", () => {
  const a = strata(),
    b = strata();
  assert.deepEqual(a, b);
  assert.ok(a.some((n) => n < 0) && a.some((n) => n > 0));
});
test("V52 distant faces merge across a slab without closing a hole", () => {
  const b = new Body();
  b.box(0, 0, 0, 8, 1, 8, "rock");
  distant.add(b);
  const build = () => geometry(b, b.cells.keys());
  const slab = build();
  assert.equal(slab.index!.count, 36);
  b.erase(key(3, 0, 3));
  const perforated = build();
  assert.ok(perforated.index!.count > 36);
  assert.ok(perforated.index!.count < 6 * 8 * 8);
  slab.dispose();
  perforated.dispose();
});

import {
  deliver,
  order,
  phenomenon,
  systems,
  upgrade,
} from "./src/genesis/galaxy";
test("All ports can be surveyed once and preserve an independent chart", () => {
  const f = new Flight();
  for (let i = 1; i < 10; i++) {
    assert.ok(f.course(i, true));
    assert.equal(f.localPort, i);
    assert.ok(f.arrived);
    assert.ok(f.course(i, true));
    assert.equal(f.s.galaxy.credits, 12 * i);
  }
  const copy = reload(f);
  assert.equal(copy.s.galaxy.visitedMask, 1023);
  assert.equal(copy.s.galaxy.dest, 9);
  assert.ok(copy.p.equals(systems[9].p));
});
test("The Haven corridor clears the Honeycore arch and steering takes control", () => {
  const f = new Flight();
  f.course(9);
  for (let i = 0; i < 9000 && !f.arrived; i++) f.step(1 / 60, idle);
  assert.ok(f.arrived);
  f.course(0);
  f.step(1 / 60, { ...idle, x: 1 });
  assert.equal(f.s.auto, false);
  f.s.galaxy.cruise = true;
  f.step(1 / 60, { ...idle, brake: true });
  assert.equal(f.s.galaxy.cruise, false);
});
test("Ring rewards, faction orders, builds and beacons survive reload", () => {
  const f = new Flight();
  f.course(4, true);
  f.p.copy(phenomenon(4, f.s.clock));
  f.animate(0);
  f.animate(0);
  assert.equal(f.s.galaxy.credits, 20);
  const deal = order(f, 4);
  f.s.cargo[deal.ore] = 3;
  assert.ok(deliver(f));
  assert.ok(!deliver(f));
  assert.ok(upgrade(f, 4));
  assert.ok(f.deploy());
  assert.ok(!f.trade(2, true));
  const again = reload(f);
  assert.equal(again.s.galaxy.rank[4], 1);
  assert.equal(again.s.galaxy.reputation[systems[4].faction], 2);
  assert.equal(again.s.galaxy.credits, 4 + deal.reward);
  assert.ok(again.bodies.has("beacon0"));
});
test("Mined remote deposits recover after ten minutes of active simulation", () => {
  const f = new Flight();
  f.course(4, true);
  const id = "sys4/ore",
    b = f.bodies.get(id)!,
    count = b.cells.size;
  const ore = [...b.cells.values()].find((c) => c.oreId !== undefined)!;
  f.mine(b, ore, b.world(ore));
  f.course(1, true);
  const copy = reload(f);
  copy.course(4, true);
  assert.ok(copy.bodies.get(id)!.cells.size < count);
  copy.s.clock += 601;
  copy.animate(0);
  assert.equal(copy.bodies.get(id)!.cells.size, count);
  assert.ok(!copy.changes.has(id));
});

import { construct, landing, summit } from "./src/genesis/crown";
test("Crown flight crosses the atmosphere, mines and restores a live cascade once", () => {
  let f = new Flight();
  assert.ok(f.descend());
  for (let i = 0; i < 1250 && !f.arrived; i++) f.step(1 / 60, idle);
  assert.ok(f.arrived && !f.blocked);
  assert.ok(f.p.distanceTo(landing) < 3);
  for (let i = 0; i < 210 && !f.s.crown.chain.length; i++)
    f.step(1 / 60, { ...idle, fire: true });
  assert.ok(f.s.crown.chain.length);
  f = reload(f);
  for (let i = 0; i < 290; i++) f.step(1 / 60, idle);
  assert.equal(f.s.crown.spent.length, 11);
  assert.equal(f.s.cargo[1], 11);
  assert.ok(f.canReturn);
  f.course(0, true);
  assert.ok(f.unload());
  assert.ok(construct(f, 0));
  assert.ok(construct(f, 5));
  assert.ok(!construct(f, 0));
  assert.equal(f.s.bank[1], 3);
  f = reload(f);
  assert.ok(f.bodies.has("works5"));
  assert.equal(f.capacity, 85);
  f.s.clock += 50;
  f.descend();
  assert.equal(f.s.crown.cycles, 1);
  assert.equal(f.s.crown.spent.length, 0);
  assert.equal(f.s.cargo[1], 0);
  assert.equal(
    [...f.bodies.get("crown/vein")!.cells.values()].filter(
      (c) => c.oreId === 601,
    ).length,
    11,
  );
});
test("Old saves get an empty district plan without losing cargo", () => {
  const f = new Flight();
  f.s.cargo[1] = 3;
  const data = JSON.parse(JSON.stringify(f.save()));
  delete data.state.crown;
  const g = new Flight(data);
  assert.equal(g.s.cargo[1], 3);
  assert.deepEqual(g.s.crown.modules, Array(8).fill(0));
});
test("Crown surface tunnels persist and damaged hive workers stay damaged", () => {
  let f = new Flight();
  f.descend();
  f.p.copy(summit);
  f.animate(0);
  const id = "crown/mesa0",
    b = f.bodies.get(id)!,
    n = b.cells.size;
  const c = b.cells.values().next().value!;
  f.mine(b, c, b.world(c));
  assert.ok(b.cells.size < n);
  const bee = f.bodies.get("crown/bee1")!,
    cell = bee.cells.values().next().value!;
  f.mine(bee, cell, bee.world(cell));
  const left = bee.cells.size;
  f.course(0, true);
  f = reload(f);
  f.descend();
  assert.equal(f.bodies.get(id)!.cells.size, b.cells.size);
  assert.equal(f.bodies.get("crown/bee1")!.cells.size, left);
});
test("Free cruise can loop through vertical, charge and brake", () => {
  const f = new Flight();
  f.p.set(3100, 2800, 2000);
  f.s.auto = false;
  f.s.galaxy.cruise = true;
  let inverted = false;
  for (let i = 0; i < 180; i++) {
    f.step(1 / 60, { ...idle, y: -1, boost: true });
    if (Math.cos(f.s.pitch) < 0) inverted = true;
  }
  assert.ok(inverted && f.charge > 0.99 && f.speed > 200);
  for (let i = 0; i < 60; i++) f.step(1 / 60, { ...idle, brake: true });
  assert.ok(!f.s.galaxy.cruise && Math.abs(f.speed) < 6);
});
test("District upgrades only spend banked gold and unlock working services", () => {
  const f = new Flight();
  f.s.bank[1] = 60;
  f.descend();
  assert.equal(construct(f, 0), false);
  f.course(0, true);
  for (let i = 0; i < 8; i++) assert.ok(construct(f, i));
  assert.equal(f.s.bank[1], 28);
  f.s.shield = 60;
  f.s.clock = 29.999;
  f.step(1 / 60, idle);
  assert.ok(f.s.shield > 60 && f.s.bank[0] === 1 && f.s.galaxy.credits === 1);
});

import {
  guide,
  sites as surveySites,
  upgradePip,
  scan,
} from "./src/genesis/expedition";
test("Honeycore expedition | manual and PIP recovery, bonuses and save continuity", () => {
  const f = new Flight(),
    e = f.s.expedition;
  e.enabled = true;
  e.launch = true;
  e.gate = 1;
  f.descend();
  e.launch = false;
  for (const [i, site] of surveySites.entries()) {
    guide(f, i);
    for (let n = 0; n < 4500 && (!f.arrived || n < 2) && !f.blocked; n++)
      f.step(1 / 60, idle);
    assert.ok(f.arrived, site.name);
    e.task = i % 2 ? i : -1;
    for (let n = 0; n < 315; n++)
      f.step(1 / 60, { ...idle, fire: i % 2 === 0 });
    assert.ok(e.cleared & (1 << i), site.name);
    if (i === 0) {
      scan(f);
      assert.notEqual(e.target, 0);
      assert.equal(f.s.auto, false);
    }
  }
  assert.equal(e.cycles, 1);
  assert.deepEqual(e.items, [1, 2, 2, 2, 2, 1]);
  assert.equal(f.capacity, 85);
  const before = f.s.galaxy.credits;
  for (let i = 0; i < 6; i++) upgradePip(f);
  const g = reload(f);
  assert.equal(g.s.expedition.rank, 5);
  assert.equal(g.s.galaxy.credits, before - 120);
  assert.equal(g.s.expedition.cleared, 1023);
});

import { trace } from "./src/genesis/expedition";
test("V75 | all ten buried cores survive travel and only pay once", () => {
  let f = new Flight();
  f.s.expedition.enabled = true;
  f.descend();
  for (const [i, site] of surveySites.entries()) {
    guide(f, i);
    for (let j = 0; j < 4500 && (!f.arrived || j < 2) && !f.blocked; j++)
      f.step(1 / 60, idle);
    assert.ok(f.arrived, site.name);
    for (let j = 0; j < 360; j++)
      f.step(1 / 60, { ...idle, fire: !(f.s.expedition.cleared & (1 << i)) });
    trace(f);
    assert.ok(f.s.expedition.tracking, site.name);
    const before = f.s.galaxy.credits;
    for (let j = 0; j < 360; j++) {
      f.step(1 / 60, { ...idle, fire: j > 35 && f.s.expedition.tracking });
      if (i === 0 && j === 122) f = reload(f);
    }
    assert.ok(f.s.expedition.echoes & (1 << i), site.name);
    assert.equal(f.s.galaxy.credits - before, i === 9 ? 300 : 30);
    trace(f);
    assert.ok(!f.s.expedition.tracking);
  }
  assert.equal(reload(f).s.expedition.echoes, 1023);
});
test("V75 | V70 checkpoint migration retains cargo and drone rank", () => {
  const f = new Flight();
  f.s.expedition.enabled = true;
  f.s.expedition.rank = 3;
  f.s.cargo[1] = 11;
  const snapshot = JSON.parse(JSON.stringify(f.save()));
  delete snapshot.state.expedition.echoes;
  delete snapshot.state.expedition.tracking;
  const g = new Flight(snapshot);
  assert.equal(g.s.expedition.echoes, 0);
  assert.equal(g.s.expedition.tracking, false);
  assert.equal(g.s.expedition.rank, 3);
  assert.equal(g.s.cargo[1], 11);
});
test("V75 | PIP can mine while the shield is damaged and resume repairs", () => {
  const f = new Flight();
  f.s.expedition.enabled = true;
  f.descend();
  guide(f, 2);
  for (let j = 0; j < 4500 && !f.arrived && !f.blocked; j++)
    f.step(1 / 60, idle);
  f.s.shield = 58;
  f.s.expedition.task = 2;
  for (let j = 0; j < 260; j++) f.step(1 / 60, idle);
  assert.ok(f.s.expedition.cleared & 4);
  assert.ok(f.s.shield > 58);
});

import {
  investigate,
  interact,
  rune,
  known,
  mystery,
  succession,
  solve,
} from "./src/genesis/wilds";
import { globeCenter } from "./src/genesis/horizon";
function wildFlight(wide = false) {
  const f = new Flight(),
    e = f.s.expedition;
  e.reborn = wide;
  e.expanded = e.enabled = e.launch = true;
  f.descend();
  e.launch = false;
  return f;
}
for (const wide of [false, true])
  test(
    (wide ? "V85" : "V79") +
      " | clues reveal destinations, all ten incidents are playable and persistent",
    () => {
      let f = wildFlight(wide);
      assert.equal(known(f, 9), false);
      for (let i = 0; i < mystery.length; i++) {
        const before = f.s.galaxy.credits;
        investigate(f, i);
        for (
          let j = 0;
          j < 4800 && f.s.expedition.signal !== -1 && !f.blocked;
          j++
        ) {
          f.step(1 / 60, {
            ...idle,
            fire: f.arrived && ![2, 3, 6, 7, 9].includes(i),
          });
          if (f.arrived && f.s.expedition.signal === i) {
            if (i === 7) {
              rune(f, 1);
              assert.equal(f.s.expedition.order, 0);
              rune(f, 0);
              f = reload(f);
              f.navigate();
              assert.equal(f.s.expedition.order, 1);
              rune(f, 2);
              rune(f, 1);
            } else interact(f);
          }
        }
        assert.ok(f.s.expedition.log & (1 << i), mystery[i].name);
        const earned = f.s.galaxy.credits;
        assert.ok(earned > before);
        solve(f, i);
        assert.equal(f.s.galaxy.credits, earned);
      }
      assert.equal(f.s.crown.tour, false);
      assert.ok(f.s.galaxy.dest > 0);
      assert.equal(reload(f).s.expedition.log, 1023);
    },
  );
test("V79 | edits survive tile eviction and the food web changes away from the hive", () => {
  const f = wildFlight();
  for (let i = 0; i < 40; i++) f.step(1 / 60, idle);
  const [id, body] = [...f.bodies].find(([id]) => id.startsWith("land/"))!;
  const c = body.cells.values().next().value!;
  f.mine(body, c, body.world(c));
  const count = body.cells.size;
  f.p.copy(globeCenter).add(new V(0, -4050, 0));
  f.animate(0);
  assert.equal(
    [...f.bodies.keys()].filter((x) => x.startsWith("land/")).length,
    1,
  );
  f.s.clock = 360;
  succession(f);
  assert.ok(f.s.expedition.colonies > 1);
  f.bodies.get("crown/bee0")!.cells.clear();
  f.s.clock += 360;
  succession(f);
  assert.equal(f.s.expedition.bloom, 0);
  const g = reload(f);
  assert.equal(g.bodies.get(id)?.cells.size, count);
  assert.equal(g.s.expedition.bloom, 0);
});

import { orbitPlanet } from "./src/genesis/wilds";
test("V79 | guided flight completes a polar orbit and lands", () => {
  const f = wildFlight();
  orbitPlanet(f);
  let south = false;
  for (let j = 0; j < 12000 && !f.arrived && !f.blocked; j++) {
    f.step(1 / 60, idle);
    if (f.p.y < -7400) south = true;
    assert.ok(f.p.distanceToSquared(f.pilot.drone.p) < 12 ** 2);
  }
  assert.ok(south);
  assert.ok(f.arrived && !f.blocked);
});

import {
  records,
  setCourse,
  landmark,
  thresholds,
} from "./src/genesis/journal";
import { centerOf } from "./src/genesis/continents";
import { seasons } from "./src/genesis/seasons";

function forestFlight() {
  const f = new Flight(),
    e = f.s.expedition;
  e.reborn = e.expanded = e.enabled = true;
  f.descend();
  e.target = 1;
  f.p.copy(surveySites[1].stop);
  f.p.y += 3;
  f.s.auto = false;
  f.s.yaw = 0.34;
  f.s.pitch = -Math.atan2(7, 58);
  f.orient();
  f.animate(0);
  f.navigate();
  return f;
}
test("V80 | edits to rooted terrain survive zone changes and compact saves", () => {
  const f = forestFlight(),
    b = f.bodies.get("exp/site1")!;
  const c = b.cells.values().next().value!;
  f.mine(b, c, b.world(c));
  const data = f.save();
  assert.ok(!data.bodies["exp/site1"]);
  assert.ok(data.state.expedition.groveScars.length > 0);
  const g = reload(f),
    restored = g.bodies.get("exp/site1")!;
  assert.equal(restored.cells.size, b.cells.size);
  assert.ok(!restored.cells.has(key(c.x, c.y, c.z)));
});
test("V81 | expanded polar orbit returns to the north after crossing the southern limb", () => {
  const f = forestFlight();
  orbitPlanet(f);
  let south = false;
  for (
    let j = 0;
    j < 15500 && (!f.arrived || f.s.expedition.path.length) && !f.blocked;
    j++
  ) {
    f.step(1 / 60, idle);
    south ||= f.p.y < -32000;
  }
  assert.ok(south && f.arrived && !f.blocked);
  assert.ok(centerOf(true).distanceTo(f.p) > 16000);
});
test("V82 | twelve encounters expire, repeat only in another epoch and pay once", () => {
  const f = forestFlight(),
    seen = new Set();
  for (let i = 0; i < 12; i++) {
    f.s.clock = i * 54 + 21;
    seasons(f);
    const e = f.s.expedition;
    seen.add(e.storm);
    f.p.fromArray(e.eventOrigin);
    const before = f.s.galaxy.credits;
    seasons(f);
    seasons(f);
    assert.equal(f.s.galaxy.credits, before + 18);
    f.s.clock = (i + 1) * 54;
    seasons(f);
    assert.equal(e.storm, -1);
  }
  assert.equal(seen.size, 12);
});
test("V83 | local fractures only detach newly unsupported voxel groups", () => {
  const b = new Body();
  b.box(-16, -8, -7, 16, 16, 16, "wood");
  b.box(0, 0, 0, 8, 1, 1, "wood");
  b.box(7, -2, -2, 3, 5, 5, "grass");
  b.put(20, 10, 4, "rose");
  const cut = b.erase(key(4, 0, 0))!,
    pieces = b.split(8, [cut]).pieces;
  assert.equal(pieces.length, 1);
  assert.ok(pieces[0].cells.size >= 75);
  assert.ok(b.cells.has(key(20, 10, 4)));
});
test("V84 | all one hundred records, nine landmark types and six equipment milestones persist", () => {
  const f = forestFlight(),
    e = f.s.expedition;
  assert.equal(new Set(records.map((r) => r.zone)).size, 12);
  assert.equal(new Set(records.map((r) => r.name)).size, 100);
  assert.equal(new Set(records.map((r) => r.k)).size, 9);
  for (const r of records) {
    assert.ok(landmark(r.id).cells.size > 200);
    f.p.copy(r.stop);
    f.speed = 0;
    setCourse(f, r.id);
    for (let n = 0; n < 125; n++) f.step(1 / 60, idle);
    assert.equal(e.pages.length, r.id + 1);
    assert.equal(e.perks, thresholds.filter((x) => x <= r.id + 1).length);
    setCourse(f, r.id);
    assert.equal(e.trackingPage, -1);
  }
  const g = reload(f);
  assert.equal(g.s.expedition.pages.length, 100);
  assert.equal(g.capacity, 95);
});
test("V85 | PIP recovers the tree, manual override and journal guidance coexist", () => {
  const f = forestFlight(),
    e = f.s.expedition;
  e.task = 1;
  for (let n = 0; n < 210; n++) f.step(1 / 60, idle);
  assert.ok(e.cleared & 2);
  setCourse(f, 8);
  f.step(1 / 60, { ...idle, x: 1 });
  assert.ok(!f.s.auto);
  setCourse(f, 8);
  for (let n = 0; n < 1800 && !e.pages.length; n++) f.step(1 / 60, idle);
  assert.deepEqual(e.pages, [8]);
  const bearing = records[8].p.clone().sub(f.p).normalize();
  assert.ok(new V(0, 0, -1).applyQuaternion(f.q).dot(bearing) > 0.99);
  guide(f, 2);
  assert.equal(e.trackingPage, -1);
});
