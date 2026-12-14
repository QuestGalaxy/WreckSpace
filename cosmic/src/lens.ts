import * as T from "three";
// Resolve the scene once. Coarse mip levels provide low-frequency light scatter.
export class Lens {
  rt = new T.WebGLRenderTarget(1, 1, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    samples: 2,
  });
  scene = new T.Scene();
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  size = new T.Vector2();
  material = new T.ShaderMaterial({
    uniforms: {
      frame: { value: this.rt.texture },
      velocity: { value: 0 },
      scatter: { value: 1 },
      hit: { value: 0 },
    },
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D frame;
    varying vec2 st;uniform float velocity,hit,scatter;
    vec3 glow(float level){
      vec3 c=textureLod(frame,st,level).rgb;
      float lum=dot(c,vec3(.29,.56,.15));
      return c*c*smoothstep(.34,.93,lum);
    }
    void main(){
      vec2 v=st-.5;
      float radius=dot(v,v);
      vec3 c=texture2D(frame,st).rgb;
      if(velocity>.01){
        vec2 dv=v*(velocity*radius*.021);
        c=.62*c+.23*texture2D(frame,st+dv).rgb+.15*texture2D(frame,st+dv*2.).rgb;
      }
      c=c*(1.12-.22*radius)-.055;
      vec3 light=glow(2.)*.17+glow(3.5)*.22+glow(5.)*.24;
      c+=light*scatter*(1.-clamp(c,0.,1.)*.86);
      c=mix(vec3(.034,.025,.105),c,.965);
      c*=1.-.42*radius*radius;
      c+=vec3(.95,.06,.12)*hit*radius;
      gl_FragColor=vec4(c,1.);
    }`,
  });
  constructor() {
    this.scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), this.material));
  }
  draw(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) {
    renderer.getDrawingBufferSize(this.size);
    this.rt.setSize(this.size.x, this.size.y);
    renderer.setRenderTarget(this.rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.camera);
  }
}
