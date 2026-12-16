import * as T from "three";
import { Body, key, dirs, type M } from "../vox";
import { material } from "../render";

import { surface } from "./bevel";
const glass = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: `varying vec3 v,n;void main(){vec4 p=modelMatrix*vec4(position,1.);v=cameraPosition-p.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader: `varying vec3 v,n;void main(){vec3 N=normalize(n),E=normalize(v),R=reflect(-E,N);float edge=pow(1.-abs(dot(E,N)),2.);
 float sky=smoothstep(-.3,.8,R.y);float glare=pow(max(0.,dot(R,normalize(vec3(.3,.6,.65)))),20.);
 vec3 horizon=mix(vec3(.0,.13,.69),vec3(.02,.83,1.),sky);
 horizon+=vec3(.8,.29,.08)*exp(-abs(R.y-.16)*7.)*smoothstep(-190.,-45.,cameraPosition.z);
 gl_FragColor=vec4(horizon+edge*.44+glare,.37+.42*edge+.2*glare);}`,
});
type Tile = { x: number; y: number; z: number; m: M };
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
