import { Body } from "../vox";
import type { Vector3 } from "three";

// A rendering cache only. The flight solver and save file always see every voxel.
export function distanceMeshes(distant?: WeakSet<Body>) {
  const cache = new WeakMap<
    Body,
    { proxy: Body; count: number; far: boolean }
  >();
  return (b: Body, camera: Vector3) => {
    if (b.cells.size < 2100) return b;
    const limit = b.s > 3 ? 310 : 153;
    const distance = b.p.distanceToSquared(camera);
    let entry = cache.get(b);
    if (distance < (limit + (entry?.far ? -12 : 12)) ** 2) {
      if (entry) entry.far = false;
      return b;
    }
    if (!entry || entry.count !== b.cells.size) {
      const proxy = new Body(b.p, b.s * 2);
      proxy.q = b.q;
      distant?.add(proxy);
      for (const c of b.cells.values())
        proxy.put(
          Math.round(c.x / 2),
          Math.round(c.y / 2),
          Math.round(c.z / 2),
          c.m,
        );
      entry = { proxy, count: b.cells.size, far: true };
      cache.set(b, entry);
    }
    entry.far = true;
    return entry.proxy;
  };
}
