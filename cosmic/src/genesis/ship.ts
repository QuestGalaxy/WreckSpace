import * as T from "three";
import { Body, key, dirs, palette, type M } from "../vox";
import { material } from "../render";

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
const cube = cutCube();
const glass = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: `varying vec3 v,n;void main(){vec4 p=modelMatrix*vec4(position,1.);v=cameraPosition-p.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader: `varying vec3 v,n;void main(){vec3 N=normalize(n),E=normalize(v),R=reflect(-E,N);float edge=pow(1.-abs(dot(E,N)),2.);
 float sky=smoothstep(-.3,.8,R.y);float glare=pow(max(0.,dot(R,normalize(vec3(.3,.6,.65)))),20.);
 gl_FragColor=vec4(mix(vec3(.0,.18,.8),vec3(.02,.91,1.),sky)+edge*.52+glare,.45+.38*edge+.2*glare);}`,
});
type Tile = { x: number; y: number; z: number; m: M };
function surface(cells: Tile[], size: number) {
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
export function airframe(b: Body) {
  const group = new T.Group();
  const sets: Tile[][] = Array.from({ length: 9 }, () => []);
  for (const [k, c] of b.cells) {
    const { x, y, z } = c,
      side = x > 0 ? 1 : 0;
    if (y >= 5 && Math.abs(x) <= 3) {
      if (dirs.some((d) => !b.cells.has(k + d))) sets[1].push(c);
      continue;
    }
    if (y !== 4 && dirs.every((d) => b.cells.has(k + d))) continue;
    let layer = 0;
    if (Math.abs(x) >= 14) layer = 2 + side;
    else if (z >= 10 && Math.abs(x) >= 4) layer = 4 + side;
    else if (Math.abs(x) === 10 && z < 1) layer = 6 + side;
    sets[layer].push(c);
  }
  // Pilot and seat at half-cell resolution.
  if (b.cells.has(key(0, 4, -2))) {
    for (let x = -2; x <= 2; x++)
      for (let y = 9; y <= 13; y++)
        for (let z = -6; z <= -2; z++) {
          if (Math.abs(x) === 2 && y === 13) continue;
          sets[8].push({
            x,
            y,
            z,
            m:
              y === 9
                ? "night"
                : y === 11 && Math.abs(x) < 2
                  ? "blue"
                  : y === 12
                    ? "orange"
                    : "gold",
          });
        }
  }
  const parts = sets.map((cells, i) => {
    const mesh = new T.Mesh(
      surface(cells, i === 8 ? b.s * 0.5 : b.s),
      i === 1 ? glass : material,
    );
    if (i !== 1) mesh.layers.enable(1);
    group.add(mesh);
    return mesh;
  });
  let charge = 0,
    kick = 0,
    gun = 0;
  return {
    group,
    dispose: () => parts.forEach((m) => m.geometry.dispose()),
    animate(dt: number, boost: boolean, bank: number, fire: number) {
      charge += (Number(boost) - charge) * (1 - Math.exp(-dt * 11));
      if (fire !== gun) {
        kick = 1;
        gun = fire;
      }
      kick *= Math.exp(-dt * 19);
      for (let j = 0; j < 2; j++) {
        const side = j ? 1 : -1,
          wing = parts[2 + j];
        wing.rotation.z =
          side * (charge * 0.19 + Math.max(0, -bank * side) * 0.35);
        wing.position.y = -Math.sin(wing.rotation.z) * 1.75 * side;
        parts[4 + j].position.z = charge * 0.12;
        parts[4 + j].scale.y = 1 + 0.22 * charge;
        parts[6 + j].position.z = (gun % 2 === j ? kick : 0) * 0.24;
      }
    },
  };
}
