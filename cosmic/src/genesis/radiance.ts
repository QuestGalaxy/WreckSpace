import { Data3DTexture, LinearFilter, Vector3 } from "three";
import type { Body } from "../vox";

// Warm, cyan and violet channels propagate through adjacent empty voxels.
// Each channel tracks the brightest path. Solid rock blocks transmission.
const size = 32,
  area = size ** 2,
  count = size ** 3;
const steps = [1, -1, size, -size, area, -area];
export function spread(voxels: Uint8Array, queue: Uint32Array, tail: number) {
  for (let head = 0; head < tail; head++) {
    const i = queue[head],
      offset = i >> 2;
    if (
      (offset & 31) === 0 ||
      (offset & 31) === 31 ||
      ((offset >> 5) & 31) === 0 ||
      ((offset >> 5) & 31) === 31 ||
      offset < area ||
      offset >= count - area
    )
      continue;
    const light = voxels[i] - 35;
    if (light <= 0) continue;
    for (const stride of steps) {
      const j = i + 4 * stride;
      if (voxels[j | 3] || voxels[j] >= light) continue;
      voxels[j] = light;
      queue[tail++] = j;
    }
  }
}
export function makeLightGrid() {
  const data = new Uint8Array(count * 4),
    queue = new Uint32Array(count * 3);
  const map = new Data3DTexture(data, size, size, size);
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  const origin = new Vector3();
  let last = -1,
    stamp = -1;
  const v = new Vector3();
  function update(p: Vector3, t: number, nearby: Body[]) {
    const honey = p.z < -2880 && p.z > -3110;
    const spacing = honey ? 4 : 1.25;
    const x = Math.round(p.x / spacing),
      y = Math.round(p.y / spacing),
      z = Math.round(p.z / spacing) - 5;
    let revision = 0;
    for (const b of nearby) revision += b.cells.size;
    if (t >= last && t - last < 0.1) return;
    if (
      t >= last &&
      t - last < 0.5 &&
      stamp === revision &&
      origin.x === x * spacing &&
      origin.y === y * spacing &&
      origin.z === z * spacing
    )
      return;
    last = t;
    stamp = revision;
    origin.set(x * spacing, y * spacing, z * spacing);
    data.fill(0);
    for (const b of nearby) {
      if (b.p.distanceToSquared(origin) > (spacing * 29 + b.s * 52) ** 2)
        continue;
      if (b.s < 0.3 || b.s > 4) continue;
      const local = b.local(origin),
        r = (29 * spacing) / b.s + 1;
      for (const c of b.cells.values()) {
        if (
          Math.abs(c.x - local.x) > r ||
          Math.abs(c.y - local.y) > r ||
          Math.abs(c.z - local.z) > r
        )
          continue;
        v.set(c.x, c.y, c.z)
          .multiplyScalar(b.s)
          .applyQuaternion(b.q)
          .add(b.p)
          .sub(origin);
        const a = Math.round(v.x / spacing) + 16,
          d = Math.round(v.y / spacing) + 16,
          e = Math.round(v.z / spacing) + 16;
        if (a < 0 || a > 31 || d < 0 || d > 31 || e < 0 || e > 31) continue;
        const index = 4 * (a + size * d + area * e);
        data[index + 3] = 255;
        if (
          c.m === "amber" ||
          c.m === "hot" ||
          c.m === "orange" ||
          c.m === "gold"
        )
          data[index] = 255;
        else if (c.m === "aqua" || c.m === "jet" || c.m === "ice")
          data[index + 1] = 255;
        else if (c.m === "pink" || c.m === "nova") data[index + 2] = 255;
      }
    }
    let tail = 0;
    for (let i = 0; i < data.length; i += 4)
      if (data[i + 3])
        for (let j = 0; j < 3; j++) if (data[i + j]) queue[tail++] = i + j;
    spread(data, queue, tail);
    map.needsUpdate = true;
    return spacing;
  }
  return { map, origin, update };
}
