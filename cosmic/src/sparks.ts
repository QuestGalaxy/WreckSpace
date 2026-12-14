import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
  Vector3,
} from "three";
// One static velocity buffer. The vertex shader integrates each spark from impact time.
export function sparks() {
  const geo = new BufferGeometry(),
    data = [];
  for (let i = 0; i < 576; i++) {
    const z = (2 * ((i % 288) + 0.5)) / 288 - 1,
      r = Math.sqrt(1 - z * z),
      a = i * 2.399963;
    const speed = 3 + ((i * 47) % 101) * 0.123;
    data.push(Math.cos(a) * r * speed, Math.sin(a) * r * speed, z * speed);
  }
  geo.setAttribute("position", new Float32BufferAttribute(data, 3));
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      age: { value: 0 },
      origin: { value: new Vector3() },
      power: { value: 1 },
    },
    vertexShader: `uniform float age,power;uniform vec3 origin;varying float heat;
    void main(){
      float life=.42+fract(position.x*37.)*.56;
      float t=min(age,life);
      vec3 p=origin+position*t*power;
      p.y-=t*t*4.;
      vec4 eye=modelViewMatrix*vec4(p,1.);
      heat=max(0.,1.-age/life);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp((32.+60.*heat)*power/max(1.,-eye.z),1.,9.);
    }`,
    fragmentShader: `varying float heat;
    void main(){vec2 q=abs(gl_PointCoord-.5);
    gl_FragColor=vec4(1.,.24+.68*heat,.1+.4*heat,heat*(1.-smoothstep(.23,.5,max(q.x,q.y))));}`,
  });
  const cloud = new Points(geo, mat);
  cloud.frustumCulled = false;
  cloud.visible = false;
  return cloud;
}
