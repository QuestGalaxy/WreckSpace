import test from "node:test";
import assert from "node:assert/strict";
import { Body, honey, key, ore } from "./src/vox";
import { geometry } from "./src/render";
import { ores } from "./src/economy";
import { Game } from "./src/game";
import { input } from "./src/input";
import { Vector3 as V } from "three";
test("chunk border reveals the correct face and clears collision", () => {
  const b = new Body();
  b.box(15, 0, 0, 2, 1, 1, "rock");
  const faces = (chunk: number) =>
    geometry(b, b.chunks.get(chunk)!).index!.count / 6;
  assert.equal(faces(0), 5);
  assert.equal(faces(1), 5);
  b.dirty.clear();
  b.dig(b.cells.get(key(15, 0, 0))!, 0);
  assert.ok(b.dirty.has(0) && b.dirty.has(1));
  assert.equal(faces(1), 6);
  assert.equal(faces(0), 0);
  assert.equal(b.ray(new V(15, 0, 0), new V(1, 0, 0), 1)?.t, 0.5);
});
test("different cuts split Honeycore by connectivity and permit new damage", () => {
  function cut(x: number) {
    const b = honey(),
      initial = b.cells.size;
    assert.equal(b.split().pieces.length, 0);
    for (let y = -2; y <= 2; y++)
      for (let z = -3; z <= 3; z++) b.erase(key(x, y, z));
    const remaining = b.cells.size;
    const { pieces, dust } = b.split();
    assert.equal(pieces.length, 1);
    const part = pieces[0];
    assert.equal(remaining, b.cells.size + part.cells.size + dust.length);
    assert.ok(remaining < initial);
    const size = part.cells.size;
    part.q.setFromAxisAngle(new V(0, 1, 0), 0.512);
    const origin = part.world(new V(0, 0, 30));
    const hit = part.ray(origin, new V(0, 0, -1).applyQuaternion(part.q), 50);
    assert.ok(hit);
    assert.equal(part.dig(hit.cell, 0).length, 1);
    assert.equal(part.cells.size, size - 1);
    return [b.cells.size, size];
  }
  assert.notDeepEqual(cut(-1), cut(2));
  assert.deepEqual(cut(-1), cut(-1));
});
test("ship flies through an excavated tunnel with material removed", () => {
  const g = new Game(),
    b = new Body(new V(0, 0, -12));
  g.loaded = new Set([0, 1, 2, 3]);
  g.bodies.push(b);
  b.box(-10, -6, -4, 21, 13, 9, "rock");
  assert.ok(g.ray(g.pos, g.forward, 30));
  for (let z = 4; z >= -4; z--) b.dig({ x: 0, y: 0, z, m: "rock" }, 3);
  assert.equal(g.ray(g.pos, g.forward, 30), undefined);
  for (let i = 0; i < 600; i++) g.step(1 / 60, 1, false);
  assert.equal(g.hp, 100);
  assert.ok(g.pos.z < -18);
});
test("full cargo retains surplus, duplicate pickups and sales are rejected", () => {
  const g = new Game();
  for (let i = 0; i < 90; i++) g.add(new V(28, 0, 0), "pink");
  g.collect(0.1);
  assert.ok(!g.drops[0].start);
  g.pull = 3;
  const a = g.drops[0];
  g.collect(0.1);
  assert.equal(g.hold.items.length, 0);
  for (let i = 0; i < 360; i++) g.collect(1 / 60);
  assert.equal(g.hold.items.length, 80);
  assert.equal(g.drops.length, 10);
  assert.equal(g.hold.sell(), 80 * 34);
  assert.equal(g.hold.sell(), 0);
  assert.equal(g.hold.take(a), false);
});
test("complete route, real drilling, persistent split, conservation of count and value", () => {
  const g = new Game(),
    all = new Set<number>();
  let initialValue = 0;
  for (let i = 0; i < 15000 && !g.dock; i++) {
    const before = g.loaded.size;
    g.load();
    if (g.loaded.size !== before) {
      for (const b of g.bodies)
        if (!all.has(b.zone))
          for (const c of b.cells.values()) {
            const m = ore(c.m);
            if (m) initialValue += ores[m][0];
          }
      all.add([...g.loaded].at(-1)!);
    }
    input.fire = g.pos.z < -129 && g.pos.z > -132 && g.elapsed < 56;
    g.step(1 / 60, 1, false);
  }
  input.fire = false;
  assert.ok(g.dock && g.ring && g.elapsed > 180 && g.elapsed < 300);
  assert.equal(g.broken, 1);
  assert.equal(g.hold.items.length, 80);
  assert.equal(g.hp, 100);
  const count = g.bodies.reduce((n, b) => n + b.cells.size, 0);
  assert.equal(
    count + g.hold.items.length + g.lost + g.drops.length,
    g.initial,
  );
  const remaining = g.bodies
    .flatMap((b) => [...b.cells.values()].map((c) => ore(c.m)))
    .reduce((n, m) => (m ? n + ores[m][0] : n), 0);
  const bonus = new Game();
  bonus.pos.z = 0;
  bonus.load();
  bonus.pos.z = -280;
  bonus.load();
  const value = (a: Game) => a.drops.reduce((s, d) => s + ores[d.ore][0], 0);
  assert.equal(
    remaining + g.hold.sell() + value(g),
    initialValue + value(bonus),
  );
  g.pos.z = -125;
  g.load();
  assert.equal(g.bodies.filter((b) => b.zone === 1 && b.spin !== 0).length, 2);
  assert.equal(new Game().hold.items.length, 0);
});

test("after a slow or boosted approach both severed masses clear the route", () => {
  for (const delay of [1, 3, 15]) {
    const g = new Game();
    g.pos.z = -129;
    g.safe.copy(g.pos);
    g.load();
    input.fire = true;
    for (let j = 0; j < 60 * delay; j++) g.step(1 / 60, 1, false);
    input.fire = false;
    assert.equal(g.broken, 1);
    if (delay === 1) g.dash = 1.6;
    for (let j = 0; j < 60 * 30 && g.pos.z > -171; j++)
      g.step(1 / 60, 1, false);
    assert.ok(g.pos.z <= -171);
    assert.equal(g.hp, 100);
  }
});
test("Prism Reef pickup reserves space for both wings even near capacity", () => {
  const g = new Game();
  g.pos.z = -264;
  g.load();
  for (let i = 0; i < 78; i++) g.hold.take({ ore: "amber", taken: false });
  g.pull = 4;
  g.collect(1 / 60);
  const flying = g.drops.filter((a) => a.start);
  assert.deepEqual(
    flying.map((a) => a.side),
    [-1, 1],
  );
  for (let i = 0; i < 120; i++) g.collect(1 / 60);
  assert.equal(g.hold.items.length, 80);
  assert.equal(g.drops.length, 46);
});
test("shield damage, grace period, empty landing and protected infrastructure", () => {
  const g = new Game();
  g.pos.set(6, 0, -40.8);
  g.safe.copy(g.pos);
  g.load();
  const gate = g.bodies.find((b) => b.fixed)!;
  const count = gate.cells.size;
  g.mine(g.pos, g.forward, 0.017);
  assert.equal(gate.cells.size, count);
  for (let i = 0; i < 40; i++) g.step(1 / 60, 1, false);
  assert.equal(g.hp, 80);
  assert.ok(g.hurt > 0);
  const landing = new Game();
  landing.pos.set(0, 0, -421);
  for (let i = 0; i < 240 && !landing.dock; i++) landing.step(1 / 60, 1, false);
  assert.ok(landing.dock);
  assert.equal(landing.hold.sell(), 0);
});
import { upgrade, Arcade } from "./src/arcade";
test("cubes travel before impact and alternate between wings", () => {
  const g = new Game();
  g.load();
  const cache = g.bodies.find((b) => b.cache)!;
  const before = cache.cells.size;
  g.mine(g.pos.clone().add(g.offset), g.forward, 1 / 60);
  assert.equal(g.shots.length, 1);
  g.advanceShots(1 / 60);
  assert.equal(cache.cells.size, before);
  for (let j = 0; j < 15; j++)
    g.mine(g.pos.clone().add(g.offset), g.forward, 1 / 60);
  assert.equal(g.shots.length, 2);
  assert.equal(g.shots[0].side, -g.shots[1].side);
  for (let j = 0; j < 50; j++) g.advanceShots(1 / 60);
  assert.ok(cache.cells.size < before);
  assert.ok(g.arcade.chain > 0);
});
test("gates, combo timeout, insufficient funds and maximum level", () => {
  const a = new Arcade(),
    gate = a.gates[0];
  assert.equal(a.tick(0.1, gate.p), gate.kind);
  assert.equal(a.tick(0.1, gate.p), undefined);
  a.hit();
  a.hit();
  assert.equal(a.bonus, 2);
  a.tick(3, new V());
  a.hit();
  assert.equal(a.chain, 1);
  assert.equal(upgrade(a.levels, 399, 0), 399);
  let cash = 3000;
  for (let i = 0; i < 4; i++) cash = upgrade(a.levels, cash, 0);
  assert.equal(cash, 600);
  assert.equal(a.levels[0], 3);
});
test("unused caches clear the camera without damaging the ship", () => {
  const g = new Game();
  for (let i = 0; i < 1800; i++) {
    g.step(1 / 60, 1, false);
    assert.ok(g.follow > 0.95);
  }
  assert.equal(g.hp, 100);
});
test("Nova challenge pays once per three distinct cache cores", () => {
  const g = new Game();
  for (let n = 1; n <= 6; n++) {
    const b = new Body();
    b.cache = true;
    b.put(0, 0, 0, "nova");
    g.breakCells(b, b.dig(b.cells.get(key(0, 0, 0))!, 0));
    assert.equal(g.arcade.cores, n);
    assert.equal(g.arcade.bonus, 300 * Math.floor(n / 3));
  }
  assert.equal(g.pull, 10);
  assert.equal(g.arcade.rapid, 10);
  assert.equal(new Game().arcade.cores, 0);
});
test("flight upgrades stay pending, exclude duplicates and reset on a new run", () => {
  const p = new Game().powers;
  p.tick(34.9, 0.1);
  assert.equal(p.offer.length, 0);
  for (let i = 1; i <= 7; i++) {
    p.tick(i * 35, 0.1);
    const list = [...p.offer];
    assert.equal(new Set(list).size, Math.min(3, 8 - i));
    assert.ok(list.every((x) => !p.active.has(x)));
    p.tick(i * 35 + 1, 0.1);
    assert.deepEqual(p.offer, list);
    assert.ok(p.take(list[0], i * 35));
    assert.ok(!p.take(list[0], i * 35));
  }
  p.tick(400, 1);
  assert.equal(p.offer.length, 0);
  assert.equal(new Game().powers.active.size, 0);
});
test("triple shot and mega combine without changing the base cooldown", () => {
  const g = new Game();
  g.powers.active.add("triple");
  g.powers.active.add("mega");
  for (let i = 0; i < 4; i++) g.mine(g.offset, g.forward, 1);
  assert.equal(g.shots.length, 12);
  assert.equal(g.shots.filter((s) => s.mega).length, 1);
  assert.equal(new Set(g.shots.map((s) => s.dir.x)).size, 6);
});
test("gravity and vortex extend pickup range, consume each drop once and expire", () => {
  const g = new Game();
  g.add(new V(28, 0, 0), "amber");
  g.add(new V(65, 0, 0), "pink");
  g.collect(0.1);
  assert.ok(!g.drops[0].start);
  g.powers.active.add("gravity");
  g.collect(0.1);
  assert.ok(g.drops[0].start);
  assert.ok(!g.drops[1].start);
  g.powers.active.add("vortex");
  g.activateMagnet();
  for (let i = 0; i < 250; i++) {
    g.powers.tick(i / 60, 1 / 60);
    g.collect(1 / 60);
  }
  assert.equal(g.powers.vortex, 0);
  assert.equal(g.hold.value, 46);
  assert.equal(g.drops.length, 0);
});
test("crystal hunter converts some mined amber, without duplicating loot", () => {
  const g = new Game(),
    b = new Body();
  g.powers.active.add("rare");
  b.box(0, 0, 0, 10, 2, 10, "amber");
  g.breakCells(b, [...b.cells.values()]);
  assert.equal(g.drops.length, 200);
  assert.ok(g.drops.some((x) => x.ore === "nova"));
});
test("meteor tunnels through a mineable wall but not protected port walls", () => {
  for (const fixed of [false, true]) {
    const g = new Game(),
      b = new Body(new V(0, 0, -3), 0.5);
    b.fixed = fixed;
    b.box(-8, -4, 0, 17, 9, 1, "rock");
    g.bodies = [b];
    g.loaded = new Set([0, 1, 2, 3]);
    g.dash = 1.6;
    g.powers.active.add("meteor");
    for (let i = 0; i < 40; i++) g.step(1 / 60, 1, false);
    if (fixed) assert.equal(b.cells.size, 153);
    else {
      assert.ok(g.pos.z < -3);
      assert.equal(g.hp, 100);
    }
  }
});
test("chain blasts remove secondary cells after impact", () => {
  const g = new Game(),
    b = new Body(new V(0, 0, -4), 0.5);
  b.box(-8, -4, -4, 17, 9, 5, "rock");
  g.loaded = new Set([0, 1, 2, 3]);
  g.bodies = [b];
  g.powers.active.add("chain");
  g.mine(g.offset, g.forward, 0.01);
  for (let i = 0; i < 9; i++) g.step(1 / 60, 1, false);
  const size = b.cells.size;
  assert.equal(g.echoes.length, 2);
  for (let i = 0; i < 18; i++) g.step(1 / 60, 1, false);
  assert.equal(g.echoes.length, 0);
  assert.ok(b.cells.size < size);
});
test("titans lose physical sectors before exposing their core", () => {
  const g = new Game().expedition(),
    r = g.titans!;
  const first = r.rock.parts[0],
    n = first.cells.size;
  const hp = r.limit;
  // One critical on the sixth hit adds two damage to the first sector.
  for (let i = 0; i < hp - 3; i++) r.hit(g, r.mark, false);
  assert.equal(r.phase, 0);
  assert.equal(r.hp, 1);
  r.hit(g, r.mark, false);
  assert.equal(r.hp, r.limit);
  assert.equal(r.phase, 1);
  assert.ok(first.cells.size < n);
  assert.ok(first.v.length() > 0);
  assert.equal(r.remaining, 5 / 6);
});
test("closed prism rejects hits and reopens on its cycle", () => {
  const g = new Game().expedition(),
    r = g.titans!;
  r.start(g, 1);
  r.clock = 3.2;
  r.hit(g, r.mark, true);
  assert.equal(r.hp, r.limit);
  r.clock = 3.8;
  r.hit(g, r.mark, true);
  assert.equal(r.hp, r.limit - 4);
});
test("void restores material and shield unless magnetic pulse is active", () => {
  const g = new Game().expedition(),
    r = g.titans!;
  r.start(g, 2);
  r.hp = 3;
  r.nextHeal = 0.05;
  for (let i = 0; i < 8; i++) g.step(1 / 60, 1, false);
  assert.equal(r.hp, 10);
  g.activateMagnet();
  r.hp = 3;
  r.nextHeal = 0.05;
  for (let i = 0; i < 120; i++) g.step(1 / 60, 1, false);
  assert.equal(r.hp, 3);
});
test("failed encounter restores only the current stage's checkpoint", () => {
  const g = new Game().expedition(),
    r = g.titans!;
  g.arcade.bonus = 615;
  g.hold.items.push("amber");
  r.start(g, 1);
  g.hold.items.push("nova");
  g.arcade.bonus += 55;
  g.hp = 25;
  r.warning = 0.01;
  r.hazard.copy(g.pos);
  g.step(1 / 60, 1, false);
  assert.ok(r.retry);
  for (let i = 0; i < 105; i++) g.step(1 / 60, 1, false);
  assert.equal(r.stage, 1);
  assert.equal(g.hp, 100);
  assert.equal(g.arcade.bonus, 615);
  assert.deepEqual(g.hold.items, ["amber"]);
});
test("all three encounters, award once and dock with no repeated reward", () => {
  const g = new Game().expedition(),
    r = g.titans!;
  for (let stage = 0; stage < 3; stage++) {
    assert.equal(r.stage, stage);
    for (let i = 0; i < 120 && !r.transition; i++) r.hit(g, r.mark, true);
    const bonus = g.arcade.bonus;
    assert.ok(r.transition > 0);
    r.hit(g, r.mark, true);
    assert.equal(g.arcade.bonus, bonus);
    for (let i = 0; i < 160 && !g.dock; i++) g.step(1 / 60, 1, false);
  }
  assert.ok(g.dock);
  assert.equal(g.arcade.bonus, 600 + 900 + 1400 + 19 * 15);
  assert.ok(!new Game().titans);
});

test("voxel buffers keep outward winding and full indices for large meshes", () => {
  const b = new Body();
  for (let i = 0; i < 2800; i++)
    b.put(2 * (i % 70), 2 * Math.floor(i / 70), 0, "rock");
  const mesh = geometry(b, b.cells.keys());
  const p = mesh.getAttribute("position"),
    n = mesh.getAttribute("normal");
  assert.equal(p.count, 2800 * 24);
  assert.equal(mesh.index!.count, 2800 * 36);
  assert.ok(mesh.index!.array instanceof Uint32Array);
  const at = (i: number) => new V().fromBufferAttribute(p, mesh.index!.getX(i));
  for (const start of [0, mesh.index!.count - 36]) {
    for (let i = start; i < start + 36; i += 3) {
      const normal = at(i + 1)
        .sub(at(i))
        .cross(at(i + 2).sub(at(i)));
      assert.ok(
        normal.dot(new V().fromBufferAttribute(n, mesh.index!.getX(i))) > 0,
      );
    }
  }
  mesh.dispose();
});

import { Prime } from "./src/prime";
import { Craft } from "./src/fleet";
function primeRun(stage = 0) {
  const g = new Game(),
    r = new Prime();
  g.titans = r;
  r.start(g, stage);
  Object.assign(input, {
    ax: 0,
    ay: 0,
    x: 0,
    y: 0,
    fire: false,
    cancelled: false,
  });
  return { g, r };
}
test("Prime detaches actual chunks along different cut planes", () => {
  function cut(x: number) {
    const { g, r } = primeRun();
    for (let pass = 0; pass < 10 && !r.split; pass++)
      for (let y = -5; y <= 5 && !r.split; y += 2)
        r.strike(g, r.island.world(new V(x, y, 0)), 1, false);
    assert.ok(r.split);
    assert.ok(g.bodies.includes(r.heart));
    const rocks = g.bodies.filter((b) => b !== r.heart && b.cells.size > 900);
    assert.equal(rocks.length, 2);
    assert.ok(rocks[0].v.x * rocks[1].v.x < 0);
    return rocks.map((b) => b.cells.size).sort((a, b) => a - b);
  }
  assert.notDeepEqual(cut(0), cut(2));
});
test("Titan holds target on release and does not fire on pointer cancellation", () => {
  const { g, r } = primeRun();
  r.ammo = 4;
  for (const cancel of [true, false]) {
    input.ax = 0.45;
    input.fire = true;
    for (let i = 0; i < 60; i++) g.step(1 / 60, 1, false);
    assert.equal(r.power, 1);
    assert.equal(g.shots.length, 0);
    input.fire = false;
    input.ax = 0;
    input.cancelled = cancel;
    g.step(1 / 60, 1, false);
    assert.equal(g.shots.length, cancel ? 0 : 1);
    if (!cancel) {
      assert.equal(g.shots[0].kind, 4);
      assert.ok(g.shots[0].goal!.x > 7);
    }
  }
});
test("Prime ordnance has distinct excavation, pull and rare yield effects", () => {
  function strike(k: number) {
    const { g, r } = primeRun();
    g.random = () => 0.44;
    const count = r.island.cells.size;
    r.strike(g, r.mark, k, false);
    return { removed: count - r.island.cells.size, g, r };
  }
  const frost = strike(0),
    magma = strike(1),
    gravity = strike(2),
    gold = strike(3),
    titan = strike(4);
  assert.ok(frost.r.chill > 0 && magma.removed > frost.removed);
  assert.ok(gravity.g.pull > 0 && gravity.r.gravity > 0);
  assert.ok(gold.g.drops.some((a) => a.ore === "nova"));
  assert.ok(titan.removed > magma.removed);
});
test("Sunset approach waits off-axis until the player steers into the runway", () => {
  const { g, r } = primeRun(4);
  for (let i = 0; i < 720; i++) g.step(1 / 60, 1, false);
  assert.equal(g.dock, false);
  assert.ok(r.island.p.z <= -14);
  input.x = -1;
  for (let i = 0; i < 30; i++) g.step(1 / 60, 1, false);
  input.x = 0;
  for (let i = 0; i < 240; i++) g.step(1 / 60, 1, false);
  assert.equal(g.dock, true);
});
test("Ten distinct flight models with two independent wing pivots", () => {
  const counts = new Set();
  for (let i = 0; i < 10; i++) {
    const c = new Craft(i);
    c.flex(0.4, 1);
    assert.equal(c.wings.length, 2);
    assert.notEqual(c.wings[0].rotation.z, c.wings[1].rotation.z);
    let size = 0;
    c.traverse((o: any) => {
      if (o.geometry) {
        size += o.geometry.index.count;
        o.geometry.dispose();
      }
    });
    counts.add(size);
  }
  assert.equal(counts.size, 10);
});

import { jobs, newPilot, rank, reward, systems } from "./src/voyage";
test("claim requires completion and survives round trip without duplicate payout", () => {
  const p = newPilot();
  assert.equal(reward(p, 1), 0);
  p.progress[1] = 1;
  assert.equal(reward(p, 1), 600);
  assert.equal(reward(JSON.parse(JSON.stringify(p)), 1), 0);
  assert.equal(rank(p), 1);
  p.progress[0] = 8;
  reward(p, 0);
  assert.equal(rank(p), 2);
  for (let i = 2; i < jobs.length; i++) {
    p.progress[i] = jobs[i][2];
    reward(p, i);
  }
  assert.equal(p.tracked, -1);
  assert.equal(rank(p), 5);
});
test("six jumps preserve ore and count each system once", () => {
  const g = new Game(),
    p = newPilot(),
    v = g.voyage;
  g.hold.items.push("nova", "nova", "nova");
  for (let i = 0; i < systems.length; i++) {
    v.jump(g, i);
    v.track(g, p);
    assert.equal(g.hold.value, 540);
    assert.equal(v.track(g, p), false);
  }
  assert.equal(p.visited, (1 << systems.length) - 1);
  assert.equal(p.progress[6], 6);
  assert.equal(reward(p, 2), 450);
});
test("a late gate crossing cannot be replayed through warp", () => {
  const g = new Game(),
    v = g.voyage;
  v.sectorTime = 23;
  g.ring = true;
  v.tick(g, 0.01);
  v.jump(g, 0);
  v.tick(g, 0.01);
  assert.equal(v.gate, false);
});
test("early gate rewards only one crossing", () => {
  const g = new Game(),
    p = newPilot();
  g.ring = true;
  g.voyage.tick(g, 0.01);
  g.voyage.track(g, p);
  assert.equal(reward(p, 3), 360);
  assert.equal(reward(p, 3), 0);
});
test("rescue requires pull within range", () => {
  const g = new Game(),
    v = g.voyage;
  v.jump(g, 4);
  v.tick(g, 0.01);
  assert.equal(v.saved, false);
  g.activateMagnet();
  v.tick(g, 0.01);
  assert.equal(v.saved, true);
});
test("exploration can stop and resume", () => {
  const g = new Game(),
    v = g.voyage;
  v.jump(g, 0);
  v.cruise = 0;
  for (let i = 0; i < 60; i++) g.step(1 / 60, 1, false);
  assert.equal(g.pos.z, 0);
  v.cruise = 2;
  for (let i = 0; i < 60; i++) g.step(1 / 60, 1, false);
  assert.ok(g.pos.z < -5);
});

import { claim, craft, purchase, settle } from "./src/career";
import { Encounter, portal } from "./src/frontier";
test("V8 profile keeps unlocks and credits once XP is added", () => {
  const old = {
    visited: 63,
    claimed: 3,
    paint: 4,
    progress: [8, 1, 0, 0, 0, 0, 6, 0],
  };
  const p = { ...newPilot(), ...old };
  assert.equal(rank(p), 2);
  assert.equal(reward(p, 1), 0);
  settle(p, Array(80).fill("amber"), 2);
  assert.equal(rank(p), 3);
  assert.equal(p.paint, 4);
  p.xp = 10000;
  assert.equal(rank(p), 50);
});
test("daily UTC gift and weekly turnover are idempotent", () => {
  const p = newPilot(),
    t = Date.UTC(2026, 11, 13, 12);
  assert.equal(claim(p, 0, t), 150);
  assert.equal(claim(p, 0, t), 0);
  for (let i = 0; i < 5; i++) settle(p, Array(10).fill("aqua"), 0, t);
  for (const id of [1, 2]) {
    assert.ok(claim(p, id, t) > 0);
    assert.equal(claim(p, id, t), 0);
  }
  const tomorrow = t + 86400000;
  assert.equal(claim(p, 0, tomorrow), 150);
  assert.equal(claim(p, 2, tomorrow), 0);
  assert.equal(p.weekly, 0);
});
test("forge and legendary purchase consume resources exactly once", () => {
  const p = newPilot();
  settle(p, ["amber", "pink", "aqua", "nova", "pink", "aqua"], 0);
  assert.equal(p.album, 15);
  assert.equal(p.oreBank, 5);
  assert.equal(purchase(p, 8, 4000), 4000);
  assert.ok(craft(p));
  assert.ok(!craft(p));
  assert.equal(purchase(p, 8, 4000), 800);
  assert.equal(p.forged, 0);
  assert.equal(purchase(p, 8, 4000), 4000);
});
test("outer mining preserves geometry, drops and flight inventory", () => {
  const g = new Game(),
    v = g.voyage;
  g.load();
  const inner = g.bodies;
  v.jump(g, 7);
  const b = g.bodies.at(-1)!;
  const n = b.cells.size;
  const c = [...b.cells.values()].find((c) => c.m === "aqua")!;
  g.breakCells(b, b.dig(c, 0));
  const drops = g.drops.length;
  v.jump(g, 8);
  v.jump(g, 1);
  assert.equal(g.bodies, inner);
  v.jump(g, 7);
  assert.equal(g.bodies.at(-1), b);
  assert.equal(b.cells.size, n - 1);
  assert.equal(g.drops.length, drops);
});
test("Neon gates must be hit in order, rewards survive warp", () => {
  const g = new Game(),
    v = g.voyage;
  v.jump(g, 10);
  for (const k of [2, 0, 1, 2, 1]) {
    g.pos.copy(portal(k));
    v.tick(g, 1 / 60);
  }
  assert.equal(g.arcade.bonus, 300);
  v.jump(g, 0);
  v.jump(g, 10);
  g.pos.copy(portal(0));
  v.tick(g, 1 / 60);
  assert.equal(g.arcade.bonus, 300);
});
test("storm charge intercepts damage and grants rapid fire", () => {
  const g = new Game(),
    e = new Encounter();
  g.pull = 2;
  e.update(g, 11, 4.01, 1 / 60);
  assert.equal(g.hp, 100);
  assert.equal(g.arcade.rapid, 7);
  e.update(g, 11, 4.04, 1 / 60);
  assert.equal(g.arcade.bonus, 90);
});
test("reverse and lift work together, auto steers back", () => {
  const g = new Game(),
    v = g.voyage;
  v.jump(g, 0);
  v.lift = 1;
  v.cruise = 3;
  for (let i = 0; i < 60; i++) g.step(1 / 60, 1, false);
  assert.ok(g.pos.z > 2);
  assert.ok(g.pos.y > 4);
  g.yaw = 1;
  v.auto = true;
  v.lift = 0;
  v.cruise = 1;
  for (let i = 0; i < 60; i++) g.step(1 / 60, 1, false);
  assert.ok(Math.abs(g.yaw) < 0.05);
});

import {
  chapters,
  freshStory,
  complete,
  actions,
  radio,
  guardian,
  unlock,
  abilities,
} from "./src/chapters";
test("ten story routes have independent geometry, instructions and all seals", () => {
  assert.equal(new Set(chapters.map((c) => c[2])).size, 10);
  const shapes = new Set();
  for (const [i, c] of chapters.entries()) {
    assert.equal(c[4].split("|").length, 3);
    assert.equal(radio[i].length, 3);
    assert.match(c[5], /^(fire|mag|boost)(,(fire|mag|boost)){2}$/);
    assert.match(actions[i], /^(fire|mag|boost),(fire|mag|boost)$/);
    const parts = guardian(i);
    assert.equal(parts.length, 3);
    assert.ok(parts.every((b) => b.cells.size > 50));
    shapes.add(parts.map((b) => b.cells.size).join(","));
  }
  assert.equal(shapes.size, 10);
});
test("campaign medals pay once and cannot be claimed out of order", () => {
  const s = freshStory();
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    assert.equal(complete(s, i + 1), 0);
    sum += complete(s, i);
    assert.equal(complete(s, i), 0);
    assert.equal(s.selected, Math.min(i + 1, 9));
    assert.equal(s.cleared, i + 1);
  }
  assert.equal(sum, 7500);
  assert.equal(unlock.filter((n) => n <= s.cleared).length, abilities.length);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  assert.equal(freshStory().cleared, 0);
});

import { Patrol } from "./src/patrol";
import { titan, Fragments, poseTitan } from "./src/rift";
test("V14 Mining breaks actual voxels, both halves pass the ship and shards expire", () => {
  const g = new Game(),
    focus = new V(),
    parts = titan(),
    debris = new Fragments();
  for (let side = 0; side < 2; side++) {
    const before = parts[side].cells.size;
    for (let i = 0; i < 12; i++) {
      poseTitan(parts, 0, side, 2, i / 12, focus, 0, false);
      debris.impact(g, parts[side], focus, "amber", i / 12);
    }
    assert.ok(parts[side].cells.size < before - 100);
  }
  poseTitan(parts, 4, 2, 2, 0, focus, 1, false);
  assert.ok(parts[0].p.z > 0 && parts[1].p.z > 0 && focus.z < 0);
  assert.ok(debris.pieces.length > 0 && debris.pieces.length <= 72);
  for (let i = 0; i < 160; i++) debris.tick(1 / 60);
  assert.equal(debris.pieces.length, 0);
});
test("V14 all thirty long-route stages can be completed with flight inputs", () => {
  const g = new Game();
  for (let id = 0; id < 10; id++)
    for (let stage = 0; stage < 3; stage++) {
      g.hp = 100;
      g.pos.set(0, 0, -125);
      const p = new Patrol(id, stage, "amber", g);
      let done = false;
      for (let i = 0; i < 11000 && !done; i++) {
        input.x = Math.sign(p.mark.x - g.pos.x);
        input.y = Math.sign(g.pos.y - p.mark.y);
        if (stage === 1 && p.warning) {
          input.x = p.danger.x < 0 ? 1 : -1;
          input.y = 0;
        }
        input.fire = stage === 1;
        if (stage === 2 && p.progress > 0.53 && !g.mag) g.activateMagnet();
        done = p.step(g, 1 / 60);
      }
      assert.ok(done, "route " + id + " stage " + stage + " count " + p.count);
    }
  input.x = input.y = 0;
  input.fire = false;
});

import {Course} from "./src/course"
test("90 objectives require hits or a command and return exactly three pickups",()=>{
 for(let id=0;id<10;id++){
 const g=new Game()
 const c=new Course(id,0,chapters[id][7],g)
 for(let n=0;n<9;n++){
 c.node=n;c.spawn(g)
 let done=false
 const a=c.objective.action
 if(a==="mag")g.activateMagnet()
 if(a==="boost")g.dash=.5
 input.fire=a==="fire"
 for(let tick=0;tick<800&&!done;tick++){
 const z=g.pos.z
 done=c.step(g,1/60,n%2===0)
 assert.ok(g.pos.z<=z)
 }
 assert.ok(done,"chapter "+id+" target "+n)
 assert.equal(g.hold.items.length,3)
 assert.equal(g.hold.sell(),36)
 assert.equal(g.drops.length,0)
 assert.ok(Math.abs(c.distance-(n+1)*60)<.001)
 }
 }
 input.fire=false
})
test("idle pilots keep their objective and cannot earn credit without hits",()=>{
 const g=new Game(),c=new Course(0,0,"aqua",g)
 for(let i=0;i<900;i++)assert.equal(c.step(g,1/60,false),false)
 assert.equal(c.hp,c.max);assert.equal(g.hold.value,0)
 assert.equal(c.distance,60)
})
test("patrol recovery keeps previous kills",()=>{
 const g=new Game(),p=new Patrol(0,1,"aqua",g)
 p.count=6;g.hp=5
 for(let i=0;i<300;i++)p.step(g,1/60)
 assert.equal(g.hp,100);assert.equal(p.count,6)
})
test("critical hit charges with mixed cubes and expires after a pause",()=>{
 const g=new Game(),fx=g.impactFX
 for(const heavy of [true,false,true])assert.equal(fx.hit(g,g.pos,heavy),false)
 assert.equal(fx.hit(g,g.pos),true)
 assert.equal(fx.chain,0)
 fx.hit(g,g.pos,true);g.elapsed+=1.3;fx.hit(g,g.pos)
 assert.equal(fx.chain,1)
})
test("first tap launches immediately and pirate lanes use the displayed axes",()=>{
 const g=new Game(),c=new Course(0,0,"aqua",g)
 g.fireQueued=true;c.step(g,1/60,false)
 assert.equal(g.shots.length,1)
 for(const [node,x,y] of [[1,2,2],[4,2,0],[7,0,1.5]]){
 c.node=node
 assert.equal(c.threatened(new V()),true)
 assert.equal(c.threatened(new V(x,y,0)),false)
 }
})
test("only a last moment dash refunds the cooldown once",()=>{
 const g=new Game(),fx=g.impactFX
 g.dash=1;g.boost=5;fx.startDash(0);g.elapsed=.55
 assert.equal(fx.evade(g),false);assert.equal(g.boost,5)
 fx.startDash(.55);g.elapsed=.8
 assert.ok(fx.evade(g));assert.equal(g.boost,0);assert.equal(fx.evade(g),false)
})
test("a pirate pulse damages idle pilots and rewards a timed dash in every lane", () => {
  for(const node of [1,4,7]){
    const g=new Game(),c=new Course(0,node,"aqua",g)
    for(let t=0;t<175;t++)c.step(g,1/60,false)
    assert.equal(g.hp,82)
    for(let t=0;t<160;t++){
      if(c.warning>0&&c.warning<.25){
        g.impactFX.startDash(g.elapsed)
        g.dash=1.6
        g.boost=6
        c.step(g,1/60,false)
        break
      }
      c.step(g,1/60,false)
    }
    for(let t=0;t<20;t++)c.step(g,1/60,false)
    assert.equal(g.hp,82)
    assert.ok(c.burst>3)
    assert.equal(g.boost,0)
  }
})
test("a perfect dodge primes only one counter and it expires in flight",()=>{
 const g=new Game(),fx=g.impactFX
 g.dash=1
 fx.startDash(g.elapsed)
 assert.ok(fx.evade(g))
 assert.equal(fx.hit(g,g.pos),true)
 assert.equal(fx.hit(g,g.pos),false)
 fx.startDash(g.elapsed)
 assert.ok(fx.evade(g))
 g.elapsed+=2.6
 assert.equal(fx.hit(g,g.pos),false)
})

import {guns, Wing, volley, arrives, Reactions} from "./src/combat"
import {lockSurface} from "./src/rift"
import {Skyway} from "./src/skyway"

test("V19 all cube loadouts reach distant and moving locks, even after switching",()=>{
 const goal=new V(0,2,-75)
 for(let id=0;id<guns.length;id++){
  const g=new Game()
  volley(g,goal,id)
  assert.equal(g.shots.length,id===2?5:1)
  g.gun=(id+1)%guns.length
  for(const shot of g.shots){
   let hit=false
   for(let i=0;i<175&&!hit;i++){
    goal.x=Math.sin(i*.05)*5
    hit=arrives(shot,goal,1/60)
   }
   assert.ok(hit)
   assert.equal(shot.gun,id)
   assert.ok(shot.life>0)
  }
 }
})
test("V19 frost shatters on three hits and loses stacks when thawed",()=>{
 const fx=new Reactions(),p=new V()
 assert.equal(fx.hit(4,p),0)
 fx.tick(1.5)
 assert.equal(fx.hit(4,p),0)
 assert.equal(fx.hit(4,p),0)
 assert.equal(fx.hit(4,p),3)
 assert.equal(fx.frost,0)
})
test("V19 Thunder arcs, gravity groups enemies, Nova clears a swarm",()=>{
 const wing=new Wing(),g=new Game(),fx=g.reactions
 wing.deploy(1,0);wing.step(g,.1,fx)
 const last=wing.units[2],hp=last.hp
 wing.hit(g,fx,3,1)
 assert.equal(fx.arcs.length,2)
 assert.ok(last.hp<hp)
 wing.hit(g,fx,6,.1)
 const dist=last.p.distanceTo(fx.point)
 wing.step(g,.04,fx)
 assert.ok(last.p.distanceTo(fx.point)<dist)
 wing.hit(g,fx,5,10)
 assert.equal(wing.units.length,0)
 assert.equal(wing.loot,24)
 wing.hit(g,fx,5,10)
 assert.equal(wing.loot,24)
})
test("V19 all seven enemy roles appear and telegraph damage",()=>{
 const roles=new Set<number>()
 for(let i=0;i<10;i++)for(let phase=0;phase<3;phase++){
   const g=new Game(),wing=new Wing()
   wing.deploy(i,phase)
   const role=wing.target.role
   roles.add(role)
   let warned=false
   for(let j=0;j<150;j++){
    wing.step(g,1/60,g.reactions)
    if(wing.warning)warned=true
    if(!warned)assert.equal(g.hp,100)
   }
   assert.ok(warned&&g.hp<100)
   if(role===5)assert.equal(wing.units.length,3)
   if(role===2){
    const hp=wing.target.hp
    wing.hit(g,g.reactions,0,1)
    assert.ok(wing.target.hp>hp-1)
    wing.hit(g,g.reactions,1,4)
    assert.ok(wing.target.hp<hp-4)
   }
 }
 assert.equal(roles.size,7)
})
test("V19 surface locks follow carved voxels and physical clusters expire",()=>{
 const g=new Game(),b=new Body(),fx=new Fragments()
 b.box(-6,-6,-6,13,13,13,"amber")
 const p=new V()
 assert.ok(lockSurface(b,p))
 const before=p.z
 fx.impact(g,b,p,"amber",.5)
 assert.ok(lockSurface(b,p)&&p.z<before)
 assert.ok(fx.clusters.length&&fx.cracks.length)
 for(let i=0;i<140;i++)fx.tick(1/60)
 assert.equal(fx.clusters.length+fx.cracks.length,0)
})
test("V19 off-axis caches pay once and never gate the route",()=>{
 const g=new Game(),sky=new Skyway()
 sky.reset(0)
 assert.equal(sky.collect(43,g),false)
 g.pos.x=4.7;g.hp=86
 assert.equal(sky.collect(43,g),true)
 assert.equal(sky.collect(43,g),false)
 assert.equal(sky.bonus,50)
 assert.equal(g.hp,96)
 sky.reset(1)
 assert.equal(sky.bonus,0)
})
test("V19 Honeycore route clears with every loadout",()=>{
 for(let id=0;id<7;id++){
 const g=new Game(),course=new Course(1,0,"amber",g)
 g.gun=id
 try{
 for(let node=0;node<9;node++){
 course.node=node;course.spawn(g)
 const a=course.objective.action
 input.fire=a==="fire"
 if(a==="mag")g.activateMagnet()
 if(a==="boost")g.dash=.5
 let done=false
 for(let j=0;j<900&&!done;j++)done=course.step(g,1/60,id===1)
 assert.ok(done,"loadout "+id+" target "+node)
 assert.equal(g.hold.sell(),36)
 }
 }finally{input.fire=false}
 }
})

import { draft, tune, record, type Hangar } from "./src/expedition";

test("V22 each gate offers three distinct unowned traits", () => {
  for (let i = 0; i < 8; i++) {
    const picks = draft([i]);
    assert.equal(new Set(picks).size, 3);
    assert.ok(!picks.includes(i));
  }
});
test("V22 refits have independent hull budgets and stop at level three", () => {
  const h: Hangar = {};
  let cash = 1600;
  for (let i = 0; i < 4; i++) cash = tune(h, 2, 1, cash);
  assert.equal(cash, 100);
  assert.equal(tune(h, 2, 1, 9999), 9999);
  assert.equal(tune(h, 1, 1, 210), 210);
  assert.equal(tune(h, 1, 1, 250), 0);
  assert.deepEqual(h.mods?.[2], [0, 3, 0, 0]);
  assert.deepEqual(h.mods?.[1], [0, 1, 0, 0]);
});
test("V22 best five flights stay sorted and the first win pays once per UTC day", () => {
  const h: Hangar = {};
  for (let i = 0; i < 8; i++)
    assert.equal(record(h, i, 1, i, 100), i ? 0 : 180);
  assert.equal(record(h, 7, 3, 9, 86400000), 180);
  assert.deepEqual(h.records?.map(r => r.points), [9, 7, 6, 5, 4]);
});
test("V22 roll and Phantom cloak expire, regen cannot revive", () => {
  const g = new Game();
  g.model = 2;
  g.kit.boost(g,-1);
  assert.ok(g.kit.roll && g.kit.cloak);
  g.kit.picks = [6, 0];
  g.hp = 25;
  g.kit.tick(g,2);
  assert.equal(g.hp,29);
  assert.equal(g.kit.rate,1.4);
  assert.equal(g.kit.roll + g.kit.cloak,0);
  g.hp = 0;
  g.kit.tick(g,1);
  assert.equal(g.hp,0);
});
test("V22 drones have a separate cooldown and cryo stacks with black hole", () => {
  const g = new Game(), p = new V(0,0,-18);
  g.kit.picks=[5,3,7];
  volley(g,p,0);
  assert.equal(g.shots.length,3);
  volley(g,p,0);
  assert.equal(g.shots.length,4);
  for(let i=0;i<6;i++)g.kit.impact(g,p,false);
  assert.ok(g.reactions.cold > 0 && g.reactions.field > 0);
  assert.deepEqual(g.reactions.point,p);
});
test("V22 relays absorb splash, medics repair, corsairs steal and hunters flank", () => {
  const g=new Game(), w=new Wing();
  w.deploy(1,2,true);
  assert.equal(w.target.role,8);
  const elite=w.units[1];
  g.kit.picks=[1,4];
  w.hit(g,g.reactions,5,9);
  assert.equal(elite.hp,elite.max);
  w.deploy(1,1,true);
  w.loot=10;
  w.target.hp-=3;
  for(let i=0;i<32;i++)w.step(g,1/60,g.reactions);
  assert.ok(w.target.hp>w.target.max-3 && w.loot<10);
  w.deploy(1,0,true);
  w.step(g,1/60,g.reactions);
  const hunter=w.units.find(u=>u.role===10)!;
  const z=hunter.p.z;
  w.step(g,1.3,g.reactions);
  assert.ok(hunter.p.z<z);
});
test("V22 close pass pays once per asteroid and clears at next spawn", () => {
  const g=new Game(), s=new Skyway();
  s.reset(1);
  g.pos.x=-5;
  assert.ok(s.flyby(99,g));
  assert.ok(!s.flyby(99,g));
  assert.equal(s.skim,35);
  s.reset(2);
  assert.equal(s.skim,0);
});
test("V22 high energy collisions chip the shell and separate clusters", () => {
  const f=new Fragments(), b=new Body();
  for(const s of [-1,1]) f.clusters.push({
    pos:new V(.35*s,0,0), v:new V(-4*s,0,0), age:0,rot:b.q.clone(),scale:.5,
    vox:[{offset:new V(),m:"deep"},{offset:new V(.5,0,0),m:"rock"}]
  });
  f.tick(1/60);
  assert.equal(f.pieces.length,1);
  assert.ok(f.clusters[1].v.x>0);
});

import { convoyShields } from "./src/patrol";
test("V23 manual gold fork, safe lane and assisted lane have distinct payouts", () => {
  for(const mode of ["gold","center","assist"]) {
    const g=new Game(), p=new Patrol(1,0,"amber",g);
    p.count=1;
    p.reset(g);
    p.assist=mode==="assist";
    p.step(g,1/60);
    const lane=mode==="gold"?p.gold:p.mark;
    g.pos.set(lane.x,lane.y,p.origin.z);
    p.progress=.99;
    p.step(g,1/60);
    assert.equal(p.count,2);
    assert.equal(p.award,mode==="gold"?125:mode==="center"?75:25);
    p.step(g,1/60);
    assert.equal(p.award,0);
  }
});
test("V23 missed rings preserve the target and reset only the multiplier",()=>{
  const g=new Game(),p=new Patrol(1,0,"amber",g);
  p.count=4;p.combo=4;p.progress=1.04;
  p.step(g,1/60);
  assert.equal(p.count,4);
  assert.equal(p.combo,0);
  assert.equal(p.award,0);
  assert.match(p.feedback,/Retry/);
});
test("V23 crate timing and capped multiplier reward a late pull only once",()=>{
  for(const start of [.2,.51]){
    const g=new Game(),p=new Patrol(1,2,"amber",g);
    p.combo=7;p.progress=start;
    g.activateMagnet();
    for(let i=0;i<360&&!p.count;i++)p.step(g,1/60);
    assert.equal(p.count,1);
    assert.equal(p.award,start>.45?150:100);
    p.step(g,1/60);
    assert.equal(p.award,0);
  }
});
test("V23 a captain remains damaged after the original approach timer",()=>{
  const g=new Game(),p=new Patrol(1,1,"amber",g);
  p.count=7;p.reset(g);p.life=7;
  for(let i=0;i<540;i++)p.step(g,1/60);
  assert.equal(p.life,7);
  assert.equal(p.count,7);
  assert.match(p.hint,/Core open|Boost/);
});
test("V23 a delivered convoy earns one extra shield at exactly 2000 points",()=>{
  assert.equal(convoyShields(false,2150),0);
  assert.equal(convoyShields(true,1999),1);
  assert.equal(convoyShields(true,2000),2);
});

import {
  colony,
  craft as fabricate,
  access,
  materials,
  tier,
  credit,
} from "./src/colony";
import { Universe } from "./src/universe";
test("V24 · crafting is atomic, ordered and unlocks Pip once", () => {
  const c = colony();
  assert.equal(fabricate(c, "build", 0), false);
  credit(c, materials(Array(8).fill("amber"), 0));
  assert.equal(fabricate(c, "build", 0), true);
  assert.equal(c.bank[0], 0);
  assert.equal(fabricate(c, "build", 0), false);
  assert.equal(fabricate(c, "gear", 0), false);
  c.bank.fill(20000);
  for (let i = 1; i < 10; i++) assert.ok(fabricate(c, "build", i));
  assert.deepEqual(c.active, [0]);
  assert.deepEqual(c.fleet, [0]);
  for (let j = 0; j < 8; j++) {
    for (let i = 0; i < 4; i++) assert.ok(fabricate(c, "gear", j));
    assert.equal(fabricate(c, "gear", j), false);
  }
  assert.equal(tier(c), 4);
});
test("V25 · returning to a wreck refunds lost resources exactly once", () => {
  const c = colony(),
    g = new Game(),
    u = new Universe(c, 3, () => {});
  g.hold.items = Array(40).fill("aqua");
  u.loss(g);
  assert.equal(g.hold.items.length, 28);
  assert.equal(c.lost.length, 12);
  u.start(g);
  const b = u.event!;
  const core = b.cells.get(key(0, 0, 0))!;
  u.break(g, b, [core]);
  assert.equal(c.lost.length, 0);
  const snapshot = c.bank.slice();
  u.break(g, b, [core]);
  assert.deepEqual(c.bank, snapshot);
  assert.ok(c.bank[2] >= 12);
});
test("V26 · drill first seam and unlock a refinery from flight drops", () => {
  const c = colony(),
    g = new Game(),
    u = new Universe(c, 0, () => {});
  u.start(g);
  input.fire = true;
  try {
    for (let j = 0; j < 350; j++) {
      g.step(1 / 60, 1, false);
      u.tick(g, 1 / 60);
    }
  } finally {
    input.fire = false;
  }
  assert.ok(c.surveyed.includes(0));
  assert.ok(g.hold.items.length >= 8);
  credit(c, materials(g.hold.items, 0));
  assert.ok(fabricate(c, "build", 0));
});
test("V27 · signals rotate and the safe belt excludes pirates", () => {
  const c = colony(),
    g = new Game(),
    u = new Universe(c, 0, () => {});
  for (let i = 0; i < 6; i++) {
    u.signal(g);
    assert.notEqual(u.eventId, 2);
  }
  const h = new Universe(c, 3, () => {});
  const kinds = new Set();
  for (let i = 0; i < 6; i++) {
    h.signal(g);
    kinds.add(h.eventId);
  }
  assert.equal(kinds.size, 6);
});
test("V28 · collector reaches beyond ship magnet", () => {
  const c = colony(),
    g = new Game(),
    u = new Universe(c, 0, () => {});
  g.add(new V(44, 0, 0), "aqua");
  g.collect(1);
  assert.equal(g.hold.items.length, 0);
  c.active = [0];
  for (let i = 0; i < 240; i++) {
    u.tick(g, 1 / 60);
    g.collect(1 / 60);
  }
  assert.deepEqual(g.hold.items, ["aqua"]);
});
test("V30 · surveys gate guardians, victory opens the next galaxy", () => {
  const c = colony();
  c.level = 8;
  for (let i = 0; i < 4; i++) {
    const id = i * 9 + 8;
    assert.ok(access(c, id));
    for (let j = 0; j < 5; j++) c.surveyed.push(i * 9 + j);
    assert.equal(access(c, id), "");
    const g = new Game(),
      u = new Universe(c, id, () => {});
    u.start(g);
    const b = u.enemy!,
      cell = b.cells.get(key(0, 0, 8))!;
    for (let j = 0; j < 90 && u.enemy; j++) u.hit(g, b, cell);
    assert.ok(c.trophies.includes(i));
    assert.equal(u.enemy, undefined);
  }
});
test("V30 · every destination generates distinct terrain, aims and surveys", () => {
  const c = colony();
  for (let id = 0; id < 36; id++) {
    const g = new Game(),
      u = new Universe(c, id, () => {});
    u.start(g);
    assert.ok(g.bodies.length >= 13);
    const target = u.target!;
    assert.ok(target.cells.size);
    if (id % 9 === 8) continue;
    const hit = g.ray(g.pos, g.forward, 36);
    assert.equal(hit?.body === target, true, "Spawn lane " + id);
    const core = target.cells.get(key(0, 0, 0))!;
    u.break(g, target, [core]);
    assert.ok(c.surveyed.includes(id));
  }
  assert.equal(c.visited.length, 36);
});
test("V25 · 4 km of deep space travel keeps nearby bodies bounded", () => {
  const g = new Game(),
    c = colony(),
    u = new Universe(c, 4, () => {});
  u.start(g);
  for (let i = 0; i < 70; i++) {
    g.pos.x += 60;
    for (let j = 0; j < 8; j++) u.tick(g, 1 / 60);
    assert.ok(g.bodies.length < 35);
    assert.ok(u.sites.size <= 28);
  }
});
test("V24-28 · unlock Pip only with material actually collected from flight", () => {
  const c = colony();
  input.fire = true;
  try {
    for (let i = 0; i < 8 && c.level < 4; i++) {
      const g = new Game(),
        u = new Universe(c, i % 3, () => {});
      u.start(g);
      for (let j = 0; j < 380; j++) {
        g.step(1 / 60, 1, false);
        u.tick(g, 1 / 60);
      }
      credit(c, materials(g.hold.items, c.level));
      c.runs++;
      while (c.level < 4 && fabricate(c, "build", c.level)) {}
    }
  } finally {
    input.fire = false;
  }
  assert.deepEqual(c.active, [0], JSON.stringify(c.bank));
});
test("V30 · coasting into Caldera stops safely even with an escort", () => {
  const c = colony(),
    g = new Game(),
    u = new Universe(c, 12, () => {});
  c.active = [0, 1];
  u.start(g);
  for (let i = 0; i < 1050; i++) {
    g.step(1 / 60, 1, false);
    u.tick(g, 1 / 60);
  }
  assert.equal(g.hp, 100);
  assert.equal(c.lost.length, 0);
  assert.ok(u.event);
});

import {
  award,
  level as shipLevel,
  stage as hullStage,
  stat,
  assemble,
  salvage,
  forge,
  district,
} from "./src/legacy";
import { act35 } from "./src/legacyUI";
test("V31 · core fault separates substantial rotating fragments and grants loot once", () => {
  const g = new Game(),
    c = colony(),
    u = new Universe(c, 1, () => {});
  const b = u.add(g, new V(0, 0, -19), 5, 35);
  g.space = u;
  g.impact(
    { body: b, cell: b.cells.get(key(0, 0, 0))!, point: b.p, t: 0 },
    true,
    2,
  );
  assert.ok(g.bodies.filter((p) => p.spin && p.cells.size > 100).length >= 2);
  assert.equal(c.legacy.sequence, 1);
  u.break(g, b, [{ x: 0, y: 0, z: 0, m: "nova" }]);
  assert.equal(c.legacy.sequence, 1);
  assert.ok(stat(c, 0) > 0);
});
test("V31 · capped loot protects equipped relics and charges a single tune", () => {
  const c = colony(),
    l = c.legacy;
  for (let i = 0; i < 60; i++) award(c, 0, 1, () => 0.53);
  assert.ok(l.shards > 0);
  assert.equal(l.relics.length, 24);
  assert.equal(salvage(c, 1), false);
  const before = l.shards,
    value = stat(c, 0);
  assert.ok(forge(c, 1));
  assert.ok(l.shards < before);
  assert.ok(stat(c, 0) > value);
  const next = award(c, 2, 7, () => 0);
  assert.equal(next.rank, 6);
  act35(c, "fit", next.id);
  assert.ok(salvage(c, 1));
  assert.equal(salvage(c, 1), false);
});
test("V32 · eight signals complete once and expire without forced travel", () => {
  for (let i = 0; i < 8; i++) {
    const g = new Game(),
      c = colony(),
      u = new Universe(c, 0, () => {});
    u.od.begin(u, g, i);
    if (i === 0) u.od.progress = 3;
    if (i === 1 || i === 5) {
      const b = u.enemy!,
        cell = [...b.cells.values()][0];
      while (u.enemy) u.hit(g, b, cell);
    }
    if (i === 2) g.hold.items = Array(12).fill("aqua");
    if (i === 3 || i === 7)
      u.break(g, u.od.objective!, [{ x: 0, y: 0, z: 0, m: "nova" }]);
    if (i === 4) {
      u.od.tick(u, g, 1 / 60);
      g.pos.copy(u.od.whale);
    }
    if (i === 6) g.pos.x = 100;
    u.od.tick(u, g, 1 / 60);
    u.od.tick(u, g, 1 / 60);
    assert.deepEqual(c.legacy.finished, [i]);
    u.od.begin(u, g, i);
    g.elapsed = u.od.expires + 1;
    u.od.tick(u, g, 1 / 60);
    assert.equal(u.od.event, -1);
    assert.equal(u.id, 0);
  }
});
test("V33 · all seven classes and capped level", () => {
  const c = colony();
  for (const [i, n] of [1, 10, 20, 35, 50, 70, 90].entries()) {
    c.legacy.xp = (n - 1) ** 2 * 3;
    assert.equal(hullStage(c), i);
  }
  c.legacy.xp = 50000;
  assert.equal(shipLevel(c), 100);
});
test("V34 · Starfall unlocks only with all five constructed phases", () => {
  const c = colony();
  c.level = 10;
  c.trophies = [0, 1, 2, 3];
  c.bank.fill(5000);
  assert.equal(assemble(c), false);
  for (let i = 0; i < 12; i++) award(c, i, 10);
  for (let i = 0; i < 5; i++) {
    assert.ok(access(c, 36));
    assert.ok(assemble(c));
  }
  assert.equal(assemble(c), false);
  assert.equal(access(c, 36), "");
  for (let id = 36; id < 45; id++) {
    const g = new Game(),
      u = new Universe(c, id, () => {});
    u.start(g);
    assert.ok(u.od.ark?.fixed);
    assert.ok(u.target?.cells.size);
    assert.ok(u.name);
  }
});
test("V35 · district and faction costs respect stock and max rank", () => {
  const c = colony();
  c.level = 2;
  assert.equal(district(c, 1), false);
  c.bank[1] = 150;
  for (let i = 0; i < 3; i++) assert.ok(district(c, 1));
  assert.equal(district(c, 1), false);
  for (let i = 0; i < 7; i++) act35(c, "aid", 0);
  assert.equal(c.legacy.rep[0], 5);
  assert.equal(c.bank[1], 0);
  assert.ok(stat(c, 3) > 0);
});

test("V38 · a fully protected inventory converts new drops to shards", () => {
  const c = colony(),
    l = c.legacy;
  for (let i = 0; i < 24; i++) award(c, 0, 1, () => 0.55);
  for (const r of l.relics) act35(c, "favorite", r.id);
  const ids = l.relics.map((r) => r.id);
  const shards = l.shards;
  const drop = award(c, 0, 10, () => 0);
  assert.equal(l.shards, shards + drop.rank + 1);
  assert.deepEqual(
    l.relics.map((r) => r.id),
    ids,
  );
  const spare = ids.find((i) => !l.loadout.includes(i))!;
  assert.equal(salvage(c, spare), false);
  act35(c, "favorite", spare);
  assert.equal(salvage(c, spare), true);
});
import { keys } from "./src/input";
test("V36 · advanced strafe, roll and lift leave the trigger off", () => {
  const g = new Game();
  new Universe(colony(), 0, () => {}).start(g);
  const from = g.pos.clone();
  try {
    input.advanced = true;
    keys.add("KeyD");
    keys.add("KeyQ");
    keys.add("Space");
    for (let i = 0; i < 8; i++) g.step(1 / 60, 1, false);
    assert.ok(g.pos.x > from.x && g.pos.y > from.y);
    assert.ok(g.roll > 0);
    assert.equal(g.firing, false);
  } finally {
    keys.clear();
    input.advanced = false;
  }
});
test("V38 · steering cancels automatic approach", () => {
  const g = new Game(),
    u = new Universe(colony(), 0, () => {});
  u.start(g);
  u.scan(g);
  u.approach = u.target;
  assert.ok(u.approach);
  try {
    input.x = 0.6;
    g.step(1 / 60, 1, false);
    assert.equal(u.approach, undefined);
  } finally {
    input.x = 0;
  }
});

import { arcadeKeys, assignKey, resolveKey } from "./src/keyboard";
test("Arcade · arrows steer and the left hand operates tools",()=>{
 const bindings={...arcadeKeys};
 const physical=["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyQ","KeyW","KeyE","KeyA","KeyS","KeyD","Space"];
 assert.deepEqual(physical.map(k=>resolveKey(bindings,k)),["KeyW","KeyS","KeyA","KeyD","KeyQ","ShiftLeft","KeyE","KeyF","KeyR","KeyV","Space"]);
 assignKey(bindings,Object.keys(bindings),"KeyR","ArrowUp");
 assert.equal(resolveKey(bindings,"ArrowUp"),"KeyR");
 assert.equal(resolveKey(bindings,"KeyS"),"KeyW");
});
test("Arcade · a tap lifts the ship once and settles while hovering",()=>{
 const g=new Game(),u=new Universe(colony(),0,()=>{});
 u.start(g);u.od.throttle=0;
 const y=g.pos.y;g.hop();
 for(let i=0;i<24;i++)g.step(1/60,1,false);
 const top=g.pos.y;assert.ok(top>y+1&&top<y+2);
 g.step(1/60,1,false);assert.equal(g.pos.y,top);
});
