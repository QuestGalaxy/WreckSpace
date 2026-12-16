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
      depthImage: { value: null as T.DepthTexture | null },
      sunUV: { value: new T.Vector3() },
      velocity: { value: 0 },
      scatter: { value: 1 },
      hit: { value: 0 },
      grade: { value: 0 },
    },
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D frame;uniform highp sampler2D depthImage;uniform vec3 sunUV;
    varying vec2 st;uniform float velocity,hit,scatter,grade;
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
      if(grade>.5){
        // Short-range screen-space occlusion. Opposite samples avoid shading
        // a flat ramp. Reject discontinuities across the sky and hull silhouette.
        if(grade>1.5){
          float z=texture2D(depthImage,st).x;
          float occ=0.;
          vec2 pixel=1./vec2(textureSize(frame,0));
          float range=max(.000008,(1.-z)*.15);
          for(int k=0;k<4;k++){
            float angle=.785398*float(k);
            vec2 d=vec2(cos(angle),sin(angle))*pixel*(k%2==0?5.:9.);
            vec2 dz=(z-vec2(texture2D(depthImage,st+d).x,texture2D(depthImage,st-d).x))/range;
            occ+=clamp(dz.x+dz.y-.035,0.,.8)*(1.-smoothstep(.8,2.,max(abs(dz.x),abs(dz.y))));
          }
          c*=1.-.098*occ;
          c+=clamp(c-textureLod(frame,st,1.).rgb,vec3(-.09),vec3(.09))*.17;
        }
        vec3 glowLight=glow(1.)*.06+glow(2.)*.14+glow(3.5)*.18+glow(5.)*.19;
        c=max(vec3(0.),(c-.05)*1.075);
        c+=min(glowLight,vec3(.36))*(1.-clamp(c,0.,1.)*.88);
        // Sample the resolved image toward the projected sun. Buildings
        // interrupt the bright samples, casting soft radial shafts.
        if(sunUV.z>0.){
          vec2 path=sunUV.xy-st;
          float beam=0.;
          for(int k=0;k<8;k++){
            float t=(float(k)+.5)/8.;
            vec3 source=textureLod(frame,st+path*(.88*t),2.).rgb;
            beam+=smoothstep(.64,.95,min(source.r,source.g))*(1.-.74*source.b)*t;
          }
          c+=vec3(.075,.045,.014)*beam*sunUV.z*exp(-3.2*length(path));
        }
        // Soft shoulder above diffuse white, preserving specular colour.
        c=min(c,vec3(.77))+.23*(1.-exp(-max(c-.77,vec3(0.))*4.45));
        vec3 shadow=vec3(.016,.018,.07);
        c+=shadow*(1.-smoothstep(.01,.45,c.b));
        c*=1.-.32*radius*radius;
        c+=vec3(.95,.06,.12)*hit*radius;
        gl_FragColor=vec4(c,1.);
        return;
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
  configure(renderer: T.WebGLRenderer, mode: number) {
    this.material.uniforms.grade.value = mode + 1;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const hdr = mode > 0 && renderer.extensions.has("EXT_color_buffer_float");
    const samples: number[] = Array.from(
      gl.getInternalformatParameter(
        gl.RENDERBUFFER,
        hdr ? gl.RGBA16F : gl.RGBA8,
        gl.SAMPLES,
      ) ?? [],
    );
    const aa = Math.max(0, ...samples.filter((n) => n <= (mode === 2 ? 4 : 2)));
    this.rt.dispose();
    this.rt = new T.WebGLRenderTarget(1, 1, {
      type: hdr ? T.HalfFloatType : T.UnsignedByteType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      samples: aa || (!hdr ? 2 : 0),
    });
    if (mode > 0)
      this.rt.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
    this.material.uniforms.depthImage.value = this.rt.depthTexture;
    this.material.uniforms.frame.value = this.rt.texture;
  }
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
