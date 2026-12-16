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
