import * as T from "three";
import { palette, type M } from "../vox";
// A cut cube has six planes, twelve bevels and eight corner triangles.
// Merge visible hull cells by moving part, keeping the collision grid untouched.
function cutCube() {
  const vertices: number[] = [],
    normals: number[] = [],
    uv: number[] = [];
  const face = (points: T.Vector3[]) => {
    const normal = points
      .reduce((v, p) => v.add(p), new T.Vector3())
      .normalize();
    if (
      points[1]
        .clone()
        .sub(points[0])
        .cross(points[2].clone().sub(points[0]))
        .dot(normal) < 0
    )
      points.reverse();
    for (const i of points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) {
      vertices.push(...points[i].toArray());
      normals.push(...normal.toArray());
      uv.push(i === 0 || i === 3 ? 0 : 1, i < 2 ? 0 : 1);
    }
  };
  const a = 0.427;
  for (let i = 0; i < 3; i++)
    for (const sign of [-1, 1]) {
      const vec = (x: number, y: number, z: number) =>
        new T.Vector3(...[x, y, z].map((_, j) => [x, y, z][(j + 3 - i) % 3]));
      face([
        vec(0.5 * sign, a, a),
        vec(0.5 * sign, -a, a),
        vec(0.5 * sign, -a, -a),
        vec(0.5 * sign, a, -a),
      ]);
      for (const t of [-1, 1])
        face([
          vec(0.5 * sign, a * t, a),
          vec(a * sign, 0.5 * t, a),
          vec(a * sign, 0.5 * t, -a),
          vec(0.5 * sign, a * t, -a),
        ]);
    }
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1])
        face([
          new T.Vector3(0.5 * x, a * y, a * z),
          new T.Vector3(a * x, 0.5 * y, a * z),
          new T.Vector3(a * x, a * y, 0.5 * z),
        ]);
  return { vertices, normals, uv };
}
export const cube = cutCube();
type Tile = { x: number; y: number; z: number; m: M };
export function surface(cells: Tile[], size: number) {
  const count = (cells.length * cube.vertices.length) / 3;
  const pos = new Float32Array(count * 3),
    normal = new Float32Array(count * 3),
    uv = new Float32Array(count * 2),
    tint = new Float32Array(count * 4),
    ao = new Float32Array(count).fill(1);
  let v = 0;
  for (const { x, y, z, m } of cells) {
    const rgb = palette[m],
      shine = ["ice", "hot", "jet", "aqua", "amber"].includes(m) ? 2 : 1;
    normal.set(cube.normals, 3 * v);
    uv.set(cube.uv, 2 * v);
    for (let k = 0; k < cube.vertices.length; k += 3) {
      pos[3 * v] = (cube.vertices[k] + x) * size;
      pos[3 * v + 1] = (cube.vertices[k + 1] + y) * size;
      pos[3 * v + 2] = (cube.vertices[k + 2] + z) * size;
      tint[4 * v] = (rgb >> 16) / 255;
      tint[4 * v + 1] = ((rgb >> 8) & 255) / 255;
      tint[4 * v + 2] = (rgb & 255) / 255;
      tint[4 * v + 3] = shine;
      v++;
    }
  }
  const g = new T.BufferGeometry();
  for (const [name, buffer, n] of [
    ["position", pos, 3],
    ["normal", normal, 3],
    ["uv", uv, 2],
    ["tint", tint, 4],
    ["ao", ao, 1],
  ] as const)
    g.setAttribute(name, new T.BufferAttribute(buffer, n));
  return g;
}
