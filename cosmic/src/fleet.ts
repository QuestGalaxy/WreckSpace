import { Group, ShaderMaterial, Vector3 as V } from "three";
import { newPilot, type Pilot } from "./voyage";
import { Body, fighter, type M } from "./vox";
import { solid } from "./render";
export const fleet = [
  ["Red Falcon", "Rapid fire", "Fire rate +12%"],
  ["Viper", "Thruster", "Boost duration +25%"],
  ["Phantom", "Cloak", "Boost to vanish · Critical hit"],
  ["Nova", "Nova drive", "Splash damage · Boost −1s"],
  ["Firebird", "Rare", "Rapid fire +27%"],
  ["Wasp", "Rare", "Twin drones · Magnet +50%"],
  ["Titan", "Epic", "Armor · Heavy hits"],
  ["Icebreaker", "Epic", "Wide mining"],
  ["Echo", "Legendary", "Chain reaction"],
  ["Supernova", "Legendary", "Triple shot +35%"],
];
const glass = new ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: `varying vec3 eye,n;varying vec2 st;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  eye=-p.xyz;n=normalMatrix*normal;st=uv;
  gl_Position=projectionMatrix*p;
 }`,
  fragmentShader: `varying vec3 eye,n;varying vec2 st;
 void main(){
  vec3 N=normalize(n),E=normalize(eye);
  float rim=pow(1.-abs(dot(N,E)),2.);
  vec2 edge=min(st,1.-st);
  float glint=pow(max(0.,dot(reflect(-E,N),normalize(vec3(-.4,.7,.6)))),9.);
  float line=1.-smoothstep(.0,.05,min(edge.x,edge.y));
  gl_FragColor=vec4(vec3(.09,.61,1.)+vec3(.7,.85,1.)*(rim+.55*line+glint),.32+.38*line+.27*rim);
 }`,
});
export class Craft extends Group {
  wings: Group[] = [];
  jet: M = "aqua";
  constructor(
    public model: number,
    look: Pilot = newPilot(),
  ) {
    super();
    this.jet = (["aqua", "amber", "pink"] as M[])[look.engine];
    const hull = fighter();
    if (model >= 4) {
      const color: M = (
        ["orange", "mint", "slate", "ice", "pink", "gold"] as M[]
      )[model - 4];
      for (const a of hull.cells.values())
        if (a.m === "red" && !look.paint) a.m = color;
      for (const s of [-1, 1]) {
        if (model === 4)
          for (let n = 5; n < 18; n++)
            hull.box(n * s, 0, n - 9, 1, 2, 10, color);
        if (model === 5)
          for (let n = 0; n < 34; n++) {
            const a = (n * Math.PI) / 17;
            hull.box(
              s * (13 + Math.round(5 * Math.cos(a))),
              0,
              Math.round(9 * Math.sin(a)),
              2,
              2,
              3,
              n % 4 ? color : "jet",
            );
          }
        if (model === 6) {
          hull.box(s * 10 - 3, -2, -10, 7, 6, 22, color);
          hull.box(s * 10 - 2, 4, -7, 5, 1, 16, "gold");
        }
        if (model === 7)
          for (let n = 0; n < 8; n++)
            hull.box(s * (8 + n), 0, 5 - 3 * n, 1, 2, 16, color);
        if (model === 8)
          for (let n = 0; n < 13; n++)
            hull.box(
              s * (7 + n),
              Math.round(n * 0.48),
              3 - n,
              1,
              2,
              11,
              n % 4 ? color : "nova",
            );
        if (model === 9)
          for (let n = 0; n < 16; n++) {
            hull.box(s * (6 + n), 1, -10 + n, 1, 2, 13, color);
            hull.box(s * (6 + n), 2, -10 + n, 1, 1, 3, "white");
            if (n % 6 === 0)
              hull.box(s * (6 + n), 2, -5 + n, 1, 5, 9, "orange");
          }
        hull.box(7 * s - 1, 0, -10 - model, 3, 2, 13, color);
        hull.box(7 * s, 2, -10 - model, 1, 1, 12, "jet");
      }
    }
    if (model === 3) {
      hull.box(-2, 0, -16, 5, 2, 8, "gold");
      for (const side of [-1, 1])
        for (let i = 8; i < 19; i++) {
          hull.box(side * i, 1, -i + 8, 1, 1, i, i % 2 ? "gold" : "orange");
          hull.box(side * i, 2, -i + 8, 1, 1, 2, "jet");
        }
    }
    for (const [k, a] of hull.cells) {
      const u = Math.abs(a.x);
      if (a.m === "red")
        a.m =
          (["red", "mint", "orange", "pink", "white"] as M[])[look.paint] ??
          "red";
      if (model === 3 && a.m === "red") a.m = "gold";
      if (a.y >= 5 && u <= 3 && look.cockpit)
        a.m = look.cockpit === 1 ? "gold" : "pink";
      if (a.z >= 11 && a.m === "aqua") a.m = this.jet;
      if (model === 1 && u > 11 && a.z > 6) hull.erase(k);
      if (model === 1)
        a.m =
          a.m === "red"
            ? "white"
            : a.m === "white"
              ? "aqua"
              : a.m === "gold"
                ? "blue"
                : a.m === "ruby"
                  ? "steel"
                  : a.m;
      if (model === 2)
        a.m =
          a.m === "red"
            ? "deep"
            : a.m === "white"
              ? "gold"
              : a.m === "gold"
                ? "pink"
                : a.m === "ruby"
                  ? "night"
                  : a.m === "blue"
                    ? "nova"
                    : a.m;
    }
    if (model === 1) hull.box(-1, 0, -18, 3, 2, 8, "white");
    for (const s of [-1, 1]) {
      if (model === 1) {
        hull.box(11 * s - 1, 0, -11, 3, 2, 17, "blue");
        hull.box(11 * s, 2, -12, 1, 1, 17, "ice");
        hull.box(11 * s - 1, 1, -13, 3, 1, 3, "white");
      }
      if (model === 2)
        for (let i = 8; i < 20; i++) {
          hull.box(i * s, 0, 4, 1, 1, i - 5, "deep");
          hull.box(i * s, 1, i - 3, 1, 1, 3, "pink");
          hull.box(i * s, 1, 4, 1, 1, 2, "gold");
        }
      if (look.wings === 1) {
        hull.box(s * 15, 1, 3, 1, 5, 4, "steel");
        hull.box(s * 15, 6, 4, 1, 1, 3, this.jet);
      } else if (look.wings === 2) {
        for (let j = 0; j < 5; j++)
          hull.box(s * (14 + j), 1, 4 + j, 1, 1, 6, j % 2 ? "white" : this.jet);
      }
      if (look.engine) hull.box(6 * s - 1, -2, 12, 3, 3, 1, this.jet);
      // Wing tips hinge about their inner edge, separately from the engine pods.
      const wing = new Body(new V(), hull.s);
      for (const [k, a] of hull.cells)
        if (a.x * s >= 9) {
          wing.put(a.x - s * 9, a.y, a.z, a.m);
          hull.erase(k);
        }
      const joint = new Group();
      joint.position.x = s * 9 * hull.s;
      joint.add(solid(wing));
      this.wings.push(joint);
      this.add(joint);
      hull.box(6 * s - 2, -3, 9, 5, 1, 2, "night");
      hull.box(6 * s, 3, 5, 1, 1, 3, model === 2 ? "pink" : "aqua");
      hull.box(s * 3, 1, -7, 1, 2, 4, model === 2 ? "gold" : "white");
    }
    const canopy = new Body(new V(), hull.s);
    for (const a of hull.cells.values())
      if (a.y >= 5 && Math.abs(a.x) <= 3) canopy.put(a.x, a.y, a.z, a.m);
    const windowMesh = solid(canopy);
    windowMesh.material = glass;
    windowMesh.scale.setScalar(1.038);
    this.add(solid(hull), windowMesh);
  }
  flex(bank: number, dash: number) {
    this.wings.forEach(
      (wing, i) =>
        (wing.rotation.z = (i ? 1 : -1) * (0.055 + dash * 0.19) + bank * 0.36),
    );
  }
}
export const chosen = () =>
  Math.max(0, Math.min(9, Number(localStorage.getItem("fleet")) | 0));
