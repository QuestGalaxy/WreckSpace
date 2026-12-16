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
