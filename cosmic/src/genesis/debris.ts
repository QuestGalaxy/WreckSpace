import { Vector3 as V } from "three";
import { Body, type Cell, dirs } from "../vox";

const bounds = new WeakMap<
  Body,
  { count: number; mid: V; r: number; extremes: Cell[] }
>();
function shape(b: Body) {
  const saved = bounds.get(b);
  if (saved?.count === b.cells.size) return saved;
  const lo = new V(Infinity, Infinity, Infinity),
    hi = new V(-Infinity, -Infinity, -Infinity);
  const extremes: Cell[] = [];
  const scores = dirs.map(() => -Infinity);
  for (const c of b.cells.values()) {
    lo.min(c);
    hi.max(c);
    const values = [c.x, -c.x, c.y, -c.y, c.z, -c.z];
    for (let i = 0; i < 6; i++)
      if (values[i] > scores[i]) {
        scores[i] = values[i];
        extremes[i] = c;
      }
  }
  const box = {
    count: b.cells.size,
    mid: lo.clone().lerp(hi, 0.5),
    r: (hi.distanceTo(lo) * 0.5 + 0.87) * b.s,
    extremes,
  };
  bounds.set(b, box);
  return box;
}
// Resolve one impulse per pair. Sweep the leading points against actual target
// voxels so hollow caves do not repel fragments at the outer bounds.
export function collide(piece: Body, nearby: Body[], dt: number) {
  if (!piece.cells.size || piece.v.lengthSq() < 0.01) return;
  const hull = shape(piece),
    center = piece.world(hull.mid);
  for (const other of nearby) {
    if (other === piece || !other.cells.size) continue;
    const target = shape(other);
    const normal = center.clone().sub(other.world(target.mid));
    if (normal.lengthSq() > (target.r + hull.r + dt * piece.v.length()) ** 2)
      continue;
    normal.normalize();
    const velocity = piece.v.clone().sub(other.v);
    const closing = -velocity.dot(normal);
    if (closing <= 0) continue;
    const direction = velocity.normalize();
    const reach = 0.51 * piece.s + dt * closing;
    let contact: ReturnType<Body["ray"]>;
    for (const c of hull.extremes) {
      contact = other.ray(piece.world(c), direction, reach);
      if (contact) break;
    }
    if (!contact) continue;
    const ratio =
      other.v.lengthSq() > 0
        ? (piece.cells.size * piece.s ** 3) / (other.cells.size * other.s ** 3)
        : 0;
    const impulse = (1.45 * closing) / (1 + ratio);
    piece.v.addScaledVector(normal, impulse);
    if (ratio) other.v.addScaledVector(normal, -ratio * impulse);
    piece.spin *= -0.72;
    if (closing > 4.5 && piece.cells.size < 1600 && other.cells.size < 3200)
      return contact;
  }
}

// Subdivide one excavated cell into coarse Voronoi shards. Only the source
// cell pays out ore. Every shard retains its own smaller collision lattice.
export function cleave(parent: Body, cell: Cell) {
  const seeds = [
    new V(-1, -1, 0),
    new V(1, 1, 1),
    new V(1, -1, -1),
    new V(-1, 1, -1),
  ];
  const pieces = seeds.map((seed, i) => {
    const b = new Body(parent.world(cell), parent.s / 5);
    b.q.copy(parent.q);
    b.v
      .copy(seed)
      .normalize()
      .applyQuaternion(parent.q)
      .multiplyScalar(5 + i);
    b.v.z += 8;
    b.spin = (i % 2 ? 1 : -1) * (0.64 + 0.23 * i);
    return b;
  });
  const pos = new V();
  for (let x = -2; x <= 2; x++)
    for (let y = -2; y <= 2; y++)
      for (let z = -2; z <= 2; z++) {
        pos.set(x, y, z);
        let best = 0;
        for (let j = 1; j < seeds.length; j++)
          if (
            pos.distanceToSquared(seeds[j]) < pos.distanceToSquared(seeds[best])
          )
            best = j;
        const shard = pieces[best];
        shard.put(x, y, z, cell.m);
        shard.pivot.add(pos);
      }
  for (const b of pieces) b.pivot.multiplyScalar(b.s / b.cells.size);
  return pieces;
}
