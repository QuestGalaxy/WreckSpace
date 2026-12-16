import { cube, surface as cutTiles } from "./genesis/bevel";
import { atmosphere, surface } from "./genesis/light";
import { sparks } from "./sparks";
import { Lens } from "./lens";
import * as T from "three";
import { Body, dirs, palette, M } from "./vox";

export const frontierLight = { value: new T.Vector4() };
export const panoramic = { value: 0 };
export const zone = { value: 0 },
  time = { value: 0 };
export const blast = { value: new T.Vector4(0, 0, 0, 0) };
export const fissure = { value: new T.Vector4() };
export const planetSize = { value: 3200 };
export const biome = { value: 0 },
  ember = { value: new T.Vector4() };
const sunDepth = { value: null as T.DepthTexture | null },
  sunSpace = { value: new T.Matrix4() },
  sunEnabled = { value: 0 };
const detail = { value: 0 };
// xyzw stores world position and signed intensity (cool or rose).
export const emitters = {
  value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 0)),
};
export const bounceMap = { value: null as T.Data3DTexture | null };
export const volume = { value: new T.Vector4(0, 0, 0, 0) };
const uniforms = {
  bounceMap,
  volume,
  emitters,
  frontierLight,
  panoramic,
  detail,
  sunDepth,
  sunSpace,
  sunEnabled,
  zone,
  time,
  blast,
  fissure,
  biome,
  planetSize,
  ember,
};
const sky = new T.ShaderMaterial({
  uniforms,
  depthWrite: false,
  side: T.BackSide,
  vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 d;uniform vec4 frontierLight;uniform float planetSize,zone,time,biome,detail,panoramic;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 ${atmosphere}
 vec3 r=normalize(d);vec2 u=vec2(atan(r.x,-r.z),asin(r.y));float h=u.y;
 float port=smoothstep(2.,3.,zone),reef=max(0.,1.-abs(zone-2.));
 vec3 base=mix(vec3(.015,.035,.34),vec3(.0,.37,1.),exp(-abs(h+.055)*3.5));
 float neb=noise(u*4.2+vec2(2.,5.))*.56+noise(u*11.)*.26+noise(u*24.)*.12+noise(u*72.)*.06;
 if(detail>.5)neb+=.035*(noise(u*147.+2.)-.5)+.016*(noise(u*291.)-.5);
 float cloud=smoothstep(.35,.81,neb+.07*sin(9.*u.x+14.*h));
 base+=vec3(.34,.07,.41)*cloud*cloud;
 base+=vec3(.015,.21,.4)*pow(1.-abs(sin(u.x*1.9+h*4.+neb*2.4)),5.)*cloud;
 base=mix(base,vec3(.11,.035,.46),smoothstep(.10,.49,abs(h))*.44);
 
 float honey=max(0.,1.-abs(zone-1.));
 base=mix(base,base*vec3(.34,.64,.76),reef);
 base+=honey*vec3(.23,.075,.0)*exp(-abs(h+.2)*8.)*cloud;
 base*=1.-.24*honey*smoothstep(.05,.39,h);
 float waves=.205+.12*sin(u.x*4.+time*.1)+.05*sin(u.x*11.)+.05*noise(u*24.);
 base+=reef*vec3(.05,.98,.72)*exp(-abs(h-waves)*17.)*(.42+.6*noise(u*vec2(96.,3.)+time*.23));
 vec3 dusk=mix(vec3(.015,.06,.73),vec3(1.,.34,.58),exp(-abs(h-.025)*7.2));
 float sun=distance(u,vec2(.18,.17));dusk+=vec3(1.,.54,-.14)*(exp(-sun*6.)+(1.-panoramic)*(.58+.06*sin(h*450.))*(1.-smoothstep(.091,.093,sun)));
 dusk+=vec3(.94,.26,.11)*smoothstep(.49,.76,noise(u*vec2(6.,38.))*.4+neb*.6)*exp(-abs(h-.12)*4.);
 dusk+=vec3(.26,.06,.005)*exp(-sun*4.);
 base=mix(base,dusk,port);
 float earth=h+.21+.22*u.x*u.x;
 base=mix(base,vec3(.025,.44,.98)+.3*noise(u*18.)*noise(u*40.),(1.-smoothstep(-.005,.0,earth))*(1.-smoothstep(0.,1.,zone)));
 base+=max(0.,1.-zone)*vec3(.3,.8,1.)*exp(-abs(earth)*44.);
 base+=vec3(.14,.05,.28)*smoothstep(.54,.79,neb)*pow(1.-abs(sin(u.x*2.6+u.y*5.+neb)),3.);
 if(biome>4.5){
 base=base*vec3(.59,1.18,1.09)+vec3(.11,.22,.4)*cloud;
 }else if(biome>3.5){
 base=vec3(.13,.014,.17)+vec3(.95,.19,.03)*exp(-abs(h+.06)*6.)*(.51+cloud)+vec3(.51,.07,.22)*neb*neb;
 }else if(biome>2.5){
 float r=length(u-vec2(.0,.045)),ang=atan(h-.045,u.x);
 float swirl=noise(vec2(r*17.+time*.22,3.*sin(ang+6.*r)+r*9.));
 base=vec3(.027,.006,.115)+vec3(.42,.018,.39)*cloud*swirl+vec3(.3,.04,.61)*exp(-abs(r-.34-.05*swirl)*13.);
 base+=vec3(.95,.09,.24)*exp(-abs(h-.065+.19*u.x)*28.)*(.16+swirl);
 }else if(biome>1.5){
 base*=vec3(.64,.76,.98);
 base+=vec3(.0,.66,.56)*exp(-abs(h+.27+.06*sin(8.*u.x+neb*3.))*15.)*(.32+noise(u*vec2(67.,4.)));
 }else if(biome>.5){
 base*=vec3(.69,.93,1.15);
 float veil=h-.33+.062*sin(6.*u.x+time*.16)+.035*sin(11.*u.x+neb*2.);
 base+=vec3(.04,.48,.37)*exp(-abs(veil)*19.)*(.32+noise(vec2(65.*u.x+time*.42,h*4.)));
 vec2 tile=floor(u*65.)/65.;
 float bank=tile.y+.37-.26*abs(tile.x)-.078*noise(tile*13.);
 float band=1.-smoothstep(.0,.125,abs(bank));
 base=mix(base,vec3(.88,.46,1.)+vec3(.1,.13,.0)*noise(tile*35.),band*.6);
 if(bank<0.)base=mix(base,vec3(.55,.22,.96)+.26*noise(tile*18.),.48);
 
 }
 for(int i=0;i<2;i++){
 vec2 p=u*(i==0?48.:117.);float n=hash(floor(p));vec2 f=abs(fract(p)-.5);
 if(n>.87)base+=(1.-port*.67)*(.6+.4*sin(n*500.+time*1.3))*vec3(.82,.88,1.)*(exp(-length(f)*22.)*2.+step(.988,n)*(.4*exp(-length(f)*4.)+exp(-min(f.x,f.y)*55.-max(f.x,f.y)*4.)));
 }
 if(biome>1.5){
   vec2 rel=(u-vec2(zone>2.5?-.42:.39,.20))/.123;
   float rad=length(rel);
   vec3 moonTint=biome>4.5?vec3(.22,.82,1.):biome>3.5?vec3(1.,.54,.28):vec3(.34,.67,1.);
   base+=moonTint*.35*exp(-abs(rad-1.)*7.);
   if(rad<1.){
     vec3 normal=vec3(rel,sqrt(1.-rad*rad));
     float lambert=max(0.,dot(normal,normalize(vec3(-.7,.55,.25))));
     base=mix(base,moonTint*(.16+lambert*(.74+.25*noise(rel*11.)))+vec3(.09,.04,.18)+.44*pow(rad,9.),.86);
   }
 }
 gl_FragColor=vec4(base,1.);}`,
});
export const material = new T.ShaderMaterial({
  uniforms,
  vertexShader: `uniform float panoramic,time; attribute vec4 tint; attribute float ao;varying vec2 st;varying vec4 col;varying vec3 n;varying vec3 eye;varying float shade;
 void main(){st=uv;col=tint;shade=ao;n=mat3(modelMatrix)*normal;
 vec4 p=modelMatrix*vec4(position,1.);
 if(panoramic>.5&&tint.w<.5&&tint.g>.59&&tint.r<.42&&tint.b<.8){
   p.x+=.032*sin(time*1.65+p.y*.6+p.z*.37);
 }
 eye=cameraPosition-p.xyz;
 gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader: `varying vec2 st;varying vec4 col;varying vec3 n,eye;varying float shade;uniform vec4 frontierLight;uniform float planetSize,time,zone,biome,panoramic;uniform vec4 blast,fissure,ember;
 uniform vec4 emitters[6];uniform highp sampler3D bounceMap;uniform vec4 volume;
 uniform highp sampler2D sunDepth;
 uniform mat4 sunSpace;
 uniform float sunEnabled,detail;
 float shadeAt(vec3 p,vec3 n){
   vec3 tex=(sunSpace*vec4(p+n*.065,1.)).xyz*.5+.5;
   float margin=max(abs(tex.x-.5),abs(tex.y-.5));
   if(margin>.49||tex.z<0.||tex.z>1.)return 0.;
   if(panoramic>.5){
     // Bilinear PCF with a second wider kernel on high settings.
     vec2 pixel=tex.xy*768.-.5;
     vec2 base=(floor(pixel)+.5)/768.;
     vec2 f=fract(pixel);
     float occ=0.;
     for(int k=0;k<4;k++){
       vec2 o=vec2(float(k%2),float(k/2));
       vec2 weights=mix(1.-f,f,o);
       occ+=weights.x*weights.y*step(texture2D(sunDepth,base+o/768.).r+.0007,tex.z);
       if(detail>.5)occ+=.15*step(texture2D(sunDepth,tex.xy+(o-.5)*2.8/768.).r+.00095,tex.z);
     }
     return occ/(1.+.6*detail)*(1.-smoothstep(.37,.49,margin));
   }
   float value=0.;
   for(int i=0;i<4;i++){
    vec2 off=(vec2(float(i%2),float(i/2))-.5)/768.;
    value+=step(texture2D(sunDepth,tex.xy+off).r+.00075,tex.z);
   }
   return value*.25*(1.-smoothstep(.37,.49,margin));
 }
 void main(){
 vec3 N=normalize(n),L=normalize(vec3(.65+zone*.12,1.,.44-zone*.18)),E=normalize(eye);
 float l=max(dot(N,L),0.),rim=pow(1.-abs(dot(N,E)),3.);
 vec3 c=col.rgb*(vec3(.61,.55,.74)+l*vec3(.85,.82,.59)+max(N.y,0.)*.13)*shade;
 c+=vec3(.09,.04,.21)*(.45-l*.4)+rim*vec3(.16,.12,.24);
 vec2 a=min(st,1.-st);float edge=min(a.x,a.y);
 float aa=max(fwidth(edge),.005);
 float line=(1.-smoothstep(.0,.04+aa*.4,edge))*min(1.,.065/aa);
 ${surface}
 c+=line*(.037+st.y*.125)-.08*(1.-smoothstep(.0,.012,edge));
 if(col.w>.5)c+=pow(max(0.,dot(normalize(E+L),N)),24.)*.66;
 if(col.w>2.5){
 c=col.rgb*(.88+.32*N.y+.22*N.x)*shade+vec3(.24,.07,.16)*smoothstep(2.,3.,zone)+rim*.17;
 }else if(col.w>1.5){
 c=mix(c,col.rgb*1.06,.63)+line*.44+rim*.21+pow(abs(st.x-st.y),4.)*.22;
 c+=.12*step(st.x,st.y);
 c+=.16*pow(1.-abs(st.x-st.y),12.);
 c+=vec3(.12,.2,.18)*(1.-smoothstep(0.,.34,length(st-.74)));
 c*=.85+.22*st.y;
 
 }
 if(col.w<1.5){
 c+=pow(max(0.,1.-abs(dot(N,E))),4.)*vec3(.2,.17,.21);
 c*=.945+.085*st.y;
 }
 float sparkle=fract(sin(dot(floor(st*19.),vec2(15.76,34.112)))*518.94);
 c+=(sparkle-.5)*.037;
 c+=.11*vec3(.76,.23,.17)*max(0.,zone-2.)*max(.0,N.y+N.z*.5);
 vec3 w=cameraPosition-eye;
 vec3 toHit=blast.xyz-w;
 float light=blast.w*exp(-.19*length(toHit))*(.38+.95*max(0.,dot(N,normalize(toHit+vec3(.0001)))));
 c+=vec3(1.,.47,.04)*light*(biome>.5?.53:1.);
 c*=.92+.08*shade;
 if(col.w<.5){
   float relief=smoothstep(.47,.95,shade);
   c*=.78+.24*relief;
   float grain=fract(sin(dot(floor(st*42.),vec2(61.17,8.77)))*15437.);
   c+=(grain-.5)*.048*min(1.,.036/aa);
   c+=vec3(.115,.054,.025)*pow(max(0.,dot(N,normalize(vec3(-1.,.68,-.24)))),2.)*shade;
 }
 if(biome>.5&&w.z< -6.){
   vec3 accent=biome>4.5?vec3(.04,.72,1.):biome>3.5?vec3(1.,.19,.01):biome>2.5?vec3(1.,.055,.31):biome>1.5?vec3(.0,.88,.98):vec3(1.,.42,.018);
   vec3 toCore=vec3(0.,2.65,-26.)-w;
   float radial=length(toCore);
   float bounced=max(.0,dot(N,normalize(toCore+vec3(.0,.0,4.))));
   if(w.z< -8. && col.w>1.5 && col.w<2.5){
     c*=biome>1.5?vec3(.72,.78,.83):vec3(.89,.74,.61);
     c*=.75+.24*shade;
   }
   c+=accent*(.1+bounced*.52)*exp(-abs(radial-5.)*.23);
   c+=vec3(1.,.38,.07)*max(0.,dot(N,normalize(ember.xyz-w+vec3(.001))))*exp(-length(ember.xyz-w)*.18)*ember.w*.48;
   c+=accent*ember.w*exp(-length(ember.xyz-w)*.49)*(.29+.19*N.z);
   c+=rim*vec3(.21,.075,.12);
   if(biome>2.5&&biome<3.5&&radial<4.55)c*=.18;
   if(biome>1.5&&biome<2.5&&radial<6.)c*=vec3(.67,.62,.79);
   vec3 delta=ember.xyz-w;
   float crack=abs(sin(delta.x*1.3+delta.y*2.+sin(delta.z*1.5)+floor(delta.x*3.)*.39));
   c+=accent*(.58*exp(-crack*10.)*exp(-length(delta)*.22))*ember.w;
   if(biome>2.5&&biome<3.5&&radial<4.65)c+=pow(1.-abs(dot(N,E)),2.2)*vec3(.77,.02,.27);
   if(radial<21.){
     vec3 contact=w-blast.xyz;
     float extent=length(contact);
     vec2 plane=vec2(abs(contact.x),contact.y+.17*contact.z);
     float ridge=plane.y+.24*sin(floor(plane.x*3.)*.81);
     float fault=min(abs(ridge),min(abs(ridge+.56*plane.x-.34),abs(ridge-.41*plane.x)));
     float wave=1.-smoothstep(1.2,2.9,abs(extent-(1.-clamp(blast.w,0.,1.))*6.));
     c+=accent*min(1.,blast.w)*wave*(exp(-fault*16.)+.2*exp(-fault*2.));
     float diffuse=max(0.,dot(N,normalize(vec3(-.42,.78,.56))));
     float nearVein=exp(-abs(w.y-2.65)*.48-abs(w.x)*.09);
     c*=vec3(.90,.89,.98)+diffuse*vec3(.31,.32,.15);
     c+=accent*nearVein*(.48+.82*bounced);
     if(biome<1.5){
       float ore=step(.8,col.r)*step(col.b,.22)*step(.25,col.g);
       float coreRim=exp(-abs(w.x)*.135-abs(w.y-2.75)*.19);
       float cavity=1.-smoothstep(.44,.94,shade);
       c*=mix(vec3(1.),vec3(.68,.58,.81),cavity*(1.-ore));
       c+=ore*vec3(.33,.068,.009)*shade;
       c+=vec3(1.,.32,.012)*coreRim*(.16+1.15*bounced+ore*.35);
       c+=vec3(.12,.18,.36)*rim*max(0.,N.y+.33);
       c+=vec3(1.,.55,.04)*exp(-.19*abs(w.x)-.4*abs(w.y-2.6))*.4;
       c+=vec3(.04,.18,.025)*step(.58,col.g)*step(col.b,.18);
     }
     c+=vec3(.27,.28,.39)*pow(max(0.,dot(N,normalize(vec3(-.8,.29,-.6)))),3.)*shade;
     if(col.w>1.5&&col.w<2.5){
       c+=line*.37+accent*.12;
       c+=pow(max(0.,dot(reflect(-E,N),normalize(vec3(-.3,.8,.5)))),12.)*.58;
     }
   }
   if(radial<18.&&col.w<.5){
     float grains=sin(2.7*w.y+.76*w.x+.8*sin(1.6*w.z));
     c*=.91+.085*grains;
   }
 }
 if(sunEnabled>.5&&col.w<1.5){
   float occlusion=shadeAt(w,N);
   c*=mix(vec3(1.),vec3(.63,.62,.81),occlusion);
   c+=vec3(.15,.11,.05)*max(dot(N,L),0.)*(1.-occlusion)*shade;
   c+=vec3(.03,.075,.16)*rim;
 }
 if(detail>.5){
 c*=.95+.05*shade;
 c+=vec3(.065,.115,.19)*pow(1.-abs(dot(N,E)),4.)*shade;
 if(col.w>1.5&&col.w<2.5){
 float glint=pow(max(0.,dot(reflect(-E,N),normalize(vec3(.28,.87,.45)))),30.);
 c+=vec3(.44,.76,1.)*glint+.085*line;
 }
 }
 float fog=smoothstep(53.,137.+detail*28.,length(eye));
 vec2 border=smoothstep(vec2(.0),vec2(.067),a);
 float bevel=(1.-border.x*border.y)*min(1.,.091/aa);
 c+=vec3(1.,.91,.86)*bevel*(.24*st.y+.09*st.x-.118);
 c+=vec3(.28,.17,.34)*pow(1.-max(0.,dot(N,E)),5.)*.68;
 if(col.w>.5&&col.w<1.5){
   c+=.18*smoothstep(.36,.88,st.y)*col.rgb;
   c+=.19*pow(max(dot(normalize(E+vec3(-.35,1.,.8)),N),0.),15.);
 }
 if(col.w>1.5&&col.w<2.5){
   c=mix(c,col.rgb*vec3(.48,.65,.74),.27*(1.-st.y));
   c+=.26*pow(max(0.,1.-abs(st.x+st.y-1.)),18.);
 }
 
 if(blast.w>.03&&col.w<2.5&&length(toHit)<9.){
   vec2 path=toHit.xy+toHit.z*vec2(.35,.19);
   float radius=length(path),angle=atan(path.y,path.x);
   float branches=abs(sin(4.*angle+sin(8.*radius)*.39+sin(angle*9.+radius*3.)*.51))*radius;
   float front=1.-smoothstep(.0,2.,radius-(1.-min(1.,blast.w)) * 5.);
   c+=vec3(1.5,.57,.09)*exp(-branches*7.)*front*blast.w;
 }
 if(col.w>1.5&&col.w<2.5){
    vec3 ref=reflect(-E,N);
    vec3 skyTint=mix(vec3(.18,.11,.54),vec3(.45,.96,1.),smoothstep(-.18,.4,ref.y));
    c+=skyTint*(.13+.32*rim)+.32*pow(max(0.,dot(ref,normalize(vec3(.5,.75,.4)))),24.);
 }
 if(biome<.5&&abs(w.z+150.)<12. && length(w.xy)<22.){
   float hot=1.-smoothstep(1.,8.,length(vec2(abs(w.x)-2.,w.y-2.)));
   vec3 local=w-fissure.xyz;
   float heat=fissure.w*(1.-smoothstep(.5,11.,length(local)));
   if(heat>.002){
     vec2 coord=vec2(abs(local.x),local.y)+local.z*vec2(.12,.22);
     float n=floor(coord.x*3.)*.61;
     float axis=coord.y+sin(n)*.22+sin(n*.33)*.52;
     float crack=min(abs(axis),min(abs(axis+coord.x*.59-.56),abs(axis-coord.x*.51)));
     float streak=exp(-crack*15.)+.34*exp(-crack*3.);
     c+=vec3(1.75,.78,.055)*heat*streak+heat*vec3(.37,.069,.0);
   }
   c*=vec3(.97,.88,.97)+.09*max(0.,N.y);
   c+=vec3(.27,.069,.0)*hot*hot;
   float coreHeat=1.-smoothstep(1.,4.2,abs(w.y-2.));
   c+=vec3(.24,.074,.0)*coreHeat*(1.-smoothstep(4.,12.,abs(w.x)));
   if(col.r<.4&&col.g>.5)c.g+=.12;
   c+=vec3(.21,.06,.0)*hot;
 }
 if(w.z < -396. && abs(w.x)<23.){
   float floorGlow=1.-smoothstep(.0,2.,abs(abs(w.x)-4.65));
   float warm=1.-smoothstep(1.,5.,length(vec2(abs(w.x)-4.,w.y)));
   c+=vec3(.0,.08,.09)*floorGlow*(1.-smoothstep(-1.5,.7,w.y));
   c+=vec3(.23,.10,.01)*warm;
 }
 if(biome>.5&&biome<1.5&&w.z< -4.){
 vec3 dist=ember.xyz-w;
 float warmth=exp(-length(dist)*.24);
 float bounce=max(0.,dot(N,normalize(dist+vec3(0.,0.,2.))));
 float rim=pow(1.-abs(dot(E,N)),3.);
 c*=mix(vec3(.73,.69,.86),vec3(1.1,1.04,1.1),smoothstep(.33,1.,shade));
 c+=rim*vec3(.15,.16,.27)*shade+vec3(1.,.28,.03)*warmth*(bounce+.17)*ember.w;
 if(col.r>.74&&col.b<.28&&col.g>.24){
   float sheen=pow(max(0.,dot(reflect(-E,N),normalize(vec3(.2,.76,.65)))),14.);
   c.g=min(c.g,.37+.40*col.g+.15*N.y+.05*shade+.16*line+.16*sheen);
   c.b=min(c.b,.034+.16*line+.32*sheen+.07*N.y);
   c+=vec3(.1,.07,.05)*sheen;
 }
 if(col.g>.62&&col.r<.74&&col.b<.32)c*=vec3(.8,1.16,.84);
 vec3 f=w-blast.xyz;
 float branch=abs(f.y+.46*f.x+.32*sin(f.x*2.)+.21*cos(f.z*3.));
 c+=vec3(1.,.43,.03)*blast.w*exp(-length(f)*.32)*exp(-branch*7.);
 }
 if(col.w>2.5)fog*=.25;
 
 gl_FragColor=vec4(mix(c,mix(vec3(.29,.32,1.),vec3(.98,.58,.72),smoothstep(2.,3.,zone)),fog*.5),1.);
 }`,
});
// Cut only terrain between the chase camera and the hull. Keep ship materials intact.
export const chase = { value: new T.Vector4() };
const terrain = new T.ShaderMaterial({
  uniforms: { ...uniforms, chase },
  vertexShader: material.vertexShader,
  fragmentShader:
    "uniform vec4 chase;\n" +
    material.fragmentShader.replace(
      "vec3 N=normalize(n)",
      `
 if(chase.w>0.){
 vec3 v=chase.xyz-cameraPosition;
 float k=dot(-eye,v)/max(.001,dot(v,v));
 if(k<1.02 && length(eye+v*k)<3.25)discard;
 }
 vec3 N=normalize(n)`,
    ),
});
// Transmission is restricted to the free-standing jewel clusters. The solid
// world retains depth writes, including mineral veins embedded in rock.
const crystalGlass = terrain.clone();
crystalGlass.uniforms = terrain.uniforms;
crystalGlass.fragmentShader = terrain.fragmentShader.replace(
  "gl_FragColor=vec4(paint,1.);",
  "gl_FragColor=vec4(paint,.52+.4*rim+.2*bevel);",
);
crystalGlass.transparent = true;
crystalGlass.depthWrite = false;
export const translucentBodies = new WeakSet<Body>();
const axes = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
export const distant = new WeakSet<Body>();
export function geometry(b: Body, keys: Iterable<number>) {
  // Count exposed faces once, including occlusion from adjacent chunks.
  const visible: number[] = [];
  const chamfered: number[] = [];
  const mineral = panoramic.value > 0 && b.s === 4 && !distant.has(b);
  let faces = 0;
  for (const k of keys) {
    let mask = 0;
    for (let d = 0; d < 6; d++) {
      if (!b.cells.has(k + dirs[d])) {
        mask |= 1 << d;
        faces++;
      }
    }
    // Keep occluded faces culled on large planes. Only salient corners
    // of the full-resolution rock use the cut-cube mesh.
    if (
      mask &&
      mineral &&
      mask & 3 &&
      mask & 12 &&
      mask & 48 &&
      chamfered.length < 26
    ) {
      chamfered.push(k);
    } else if (mask) visible.push(k, mask);
  }
  // Only coalesce faces on distance proxies. Near geometry retains per-corner AO.
  const greedy = distant.has(b);
  const masks = greedy ? new Map<number, number>() : undefined;
  if (masks)
    for (let h = 0; h < visible.length; h += 2)
      masks.set(visible[h], visible[h + 1]);
  const extra = (chamfered.length * cube.vertices.length) / 3;
  const pos = new Float32Array(faces * 12 + extra * 3),
    norm = new Float32Array(faces * 12 + extra * 3),
    uv = new Float32Array(faces * 8 + extra * 2),
    col = new Float32Array(faces * 16 + extra * 4),
    ao = new Float32Array(faces * 4 + extra),
    idx =
      faces * 4 + extra >= 65536
        ? new Uint32Array(faces * 6 + extra)
        : new Uint16Array(faces * 6 + extra);
  let vertex = 0,
    index = 0;
  for (let h = 0; h < visible.length; h += 2) {
    const k = visible[h];
    const { x, y, z, m } = b.cells.get(k)!,
      rgb = palette[m],
      scale = (0.88 + (0.235 * (((k * 17371) >>> 0) % 101)) / 100) / 255,
      shine = ["haze", "cloud", "dusk"].includes(m)
        ? 3
        : ["jet", "ice", "aqua", "pink", "amber", "hot", "nova"].includes(m)
          ? 2
          : ["red", "white", "steel", "blue", "gold"].includes(m)
            ? 1
            : 0;
    for (let d = 0; d < 6; d++) {
      const j = k + dirs[d];
      if (!((masks?.get(k) ?? visible[h + 1]) & (1 << d))) continue;
      let width = 1,
        height = 1;
      if (masks) {
        const u = dirs[2 * (((d >> 1) + 1) % 3)],
          v = dirs[2 * (((d >> 1) + 2) % 3)];
        const matches = (i: number) =>
          (masks.get(i) ?? 0) & (1 << d) && b.cells.get(i)?.m === m;
        while (matches(k + u * width)) width++;
        rows: while (height < 16) {
          for (let i = 0; i < width; i++)
            if (!matches(k + v * height + u * i)) break rows;
          height++;
        }
        for (let i = 0; i < width; i++)
          for (let j = 0; j < height; j++) {
            const q = k + u * i + v * j;
            masks.set(q, masks.get(q)! & ~(1 << d));
          }
      }
      const shadow =
        b.cells.has(j + 512 + 1) ||
        b.cells.has(j + 1024 + 2) ||
        b.cells.has(j + 1536 + 2)
          ? 0.78
          : 1;
      const axis = d >> 1,
        sg = d % 2 ? -1 : 1,
        u = (axis + 1) % 3,
        v = (axis + 2) % 3,
        N = axes[axis],
        U = axes[u],
        W = axes[v],
        i = vertex;
      for (const a of [-1, 1])
        for (const e of [-1, 1]) {
          const du = dirs[u * 2] * a,
            dv = dirs[v * 2] * e;
          const dark =
            Number(b.cells.has(j + du)) +
            Number(b.cells.has(j + dv)) +
            Number(b.cells.has(j + du + dv));
          ao[vertex] = (1 - 0.175 * dark) * shadow;
          for (let f = 0; f < 3; f++) {
            const coord = f === 0 ? x : f === 1 ? y : z;
            pos[vertex * 3 + f] =
              (coord +
                0.5 *
                  (sg * N[f] +
                    (a < 0 ? -1 : 2 * width - 1) * U[f] +
                    (e < 0 ? -1 : 2 * height - 1) * W[f])) *
              b.s;
            norm[vertex * 3 + f] = sg * N[f];
          }
          uv[vertex * 2] = (a + 1) * 0.5;
          uv[vertex * 2 + 1] = (e + 1) * 0.5;
          col[vertex * 4] = (rgb >> 16) * scale;
          col[vertex * 4 + 1] = ((rgb >> 8) & 255) * scale;
          col[vertex * 4 + 2] = (rgb & 255) * scale;
          col[vertex * 4 + 3] = shine;
          vertex++;
        }
      idx[index++] = i;
      idx[index++] = i + (sg > 0 ? 2 : 1);
      idx[index++] = i + (sg > 0 ? 1 : 2);
      idx[index++] = i + 1;
      idx[index++] = i + (sg > 0 ? 2 : 3);
      idx[index++] = i + (sg > 0 ? 3 : 2);
    }
  }
  for (const k of chamfered) {
    const { x, y, z, m } = b.cells.get(k)!,
      rgb = palette[m];
    norm.set(cube.normals, 3 * vertex);
    uv.set(cube.uv, 2 * vertex);
    for (let j = 0; j < cube.vertices.length; j += 3) {
      pos[vertex * 3] = (cube.vertices[j] + x) * b.s;
      pos[vertex * 3 + 1] = (cube.vertices[j + 1] + y) * b.s;
      pos[vertex * 3 + 2] = (cube.vertices[j + 2] + z) * b.s;
      col[vertex * 4] = (rgb >> 16) / 255;
      col[vertex * 4 + 1] = ((rgb >> 8) & 255) / 255;
      col[vertex * 4 + 2] = (rgb & 255) / 255;
      col[vertex * 4 + 3] =
        m === "amber" || m === "aqua" || m === "ice" ? 2 : m === "gold" ? 1 : 0;
      ao[vertex] = 0.94;
      idx[index++] = vertex++;
    }
  }
  const g = new T.BufferGeometry();
  for (const [name, arr, size] of [
    ["position", pos, 3],
    ["normal", norm, 3],
    ["tint", col, 4],
    ["uv", uv, 2],
    ["ao", ao, 1],
  ] as const)
    g.setAttribute(
      name,
      new T.BufferAttribute(arr.subarray(0, vertex * size), size),
    );
  g.setIndex(new T.BufferAttribute(idx.subarray(0, index), 1));
  return g;
}
export function solid(b: Body) {
  return new T.Mesh(geometry(b, b.cells.keys()), material);
}
const aura = new T.ShaderMaterial({
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  vertexShader: `varying vec2 st;varying vec3 c;void main(){st=uv-.5;c=instanceColor;vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);p.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec2 st;varying vec3 c;void main(){float d=length(st);gl_FragColor=vec4(c,max(0.,exp(-d*8.)-.02)+.45*exp(-d*d*170.));}`,
});
const gem = new T.ShaderMaterial({
  transparent: true,
  depthWrite: true,
  vertexShader: `varying vec2 st;varying vec3 c;void main(){st=uv;c=instanceColor*(.9+.31*(mat3(instanceMatrix)*normal).y/length(instanceMatrix[0].xyz));gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 st;varying vec3 c;void main(){vec2 a=abs(st-.5);gl_FragColor=vec4(c+.65*smoothstep(.4,.5,max(a.x,a.y))+.15*step(st.x,st.y)+.15*pow(1.-abs(st.x-st.y),8.),.83+.17*smoothstep(.32,.5,max(a.x,a.y)));}`,
});
const rubble = new T.ShaderMaterial({
  vertexShader: `varying vec2 st;varying vec3 c;
 void main(){st=uv;vec3 n=normalize(mat3(instanceMatrix)*normal);
 c=instanceColor*(vec3(.36,.24,.53)+max(0.,dot(n,vec3(.46,.78,.39)))*.98)+vec3(1.,.29,.015)*max(0.,-n.z)*.45;
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 st;varying vec3 c;void main(){vec2 a=abs(st-.5);gl_FragColor=vec4(c+.1*smoothstep(.41,.5,max(a.x,a.y)),1.);}`,
});
const swatches = Object.fromEntries(
  Object.entries(palette).map(([m, c]) => [
    m,
    new T.Color(c).convertLinearToSRGB(),
  ]),
);
export class Batch extends T.InstancedMesh {
  obj = new T.Object3D();
  private tint = new T.Color();
  constructor(glow = false, stone = false) {
    super(
      glow ? new T.PlaneGeometry() : new T.BoxGeometry(),
      glow ? aura : stone ? rubble : gem,
      4608,
    );
    this.frustumCulled = false;
    this.count = 0;
    this.setColorAt(0, new T.Color());
  }
  addOne(
    p: T.Vector3,
    m: M,
    size: number,
    angle = 0,
    brightness = 1,
    height = size,
  ) {
    if (this.count >= 4608) return;
    const a = this.obj;
    a.position.copy(p);
    a.scale.set(size, height, size);
    a.rotation.set(angle * 0.7, angle, angle * 0.4);
    a.updateMatrix();
    this.setMatrixAt(this.count, a.matrix);
    this.setColorAt(
      this.count++,
      this.tint.copy(swatches[m]).multiplyScalar(brightness),
    );
  }
  flush() {
    if (!this.count) return;
    this.instanceMatrix.clearUpdateRanges();
    this.instanceMatrix.addUpdateRange(0, this.count * 16);
    this.instanceColor!.clearUpdateRanges();
    this.instanceColor!.addUpdateRange(0, this.count * 3);
    this.instanceMatrix.needsUpdate = true;
    this.instanceColor!.needsUpdate = true;
  }
}
export class View {
  // Depth-only pass for nearby terrain. Other layers (sky, particles, HUD) never cast.
  private sun = new T.OrthographicCamera(-32, 32, 32, -32, 1, 135);
  private depth = new T.WebGLRenderTarget(768, 768, {
    depthTexture: new T.DepthTexture(768, 768),
  });
  private caster = new T.MeshDepthMaterial({ side: T.DoubleSide });
  private shadowFrame = 0;
  private shadowCenter = new T.Vector3();
  private shade() {
    sunEnabled.value = Number(this.quality < 2);
    if (!sunEnabled.value) return;
    const p = this.camera
      .getWorldDirection(new T.Vector3())
      .multiplyScalar(31)
      .add(this.camera.position)
      .round();
    if (
      sunDepth.value &&
      ++this.shadowFrame % 3 !== 0 &&
      p.distanceToSquared(this.shadowCenter) < 16
    )
      return;
    this.shadowCenter.copy(p);
    const honey = panoramic.value > 0.5 && biome.value > 9.5;
    const dir = honey
      ? new T.Vector3(
          0.45,
          Math.max(0.14, Math.sin(0.026 * time.value + 0.28)),
          -0.8,
        ).setLength(69)
      : new T.Vector3(38, 51, 21);
    const span = honey ? 57 : 32;
    if (this.sun.right !== span) {
      this.sun.left = this.sun.bottom = -span;
      this.sun.right = this.sun.top = span;
      this.sun.updateProjectionMatrix();
    }
    this.sun.position.copy(p).add(dir);
    this.sun.lookAt(p);
    this.sun.layers.set(1);
    this.sun.updateMatrixWorld();
    sunSpace.value.multiplyMatrices(
      this.sun.projectionMatrix,
      this.sun.matrixWorldInverse,
    );
    this.scene.overrideMaterial = this.caster;
    this.renderer.setRenderTarget(this.depth);
    this.renderer.render(this.scene, this.sun);
    this.renderer.setRenderTarget(null);
    this.scene.overrideMaterial = null;
    sunDepth.value = this.depth.depthTexture;
  }
  sparks = sparks();
  lens = new Lens();
  quality = 0;
  ultra = false;
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(46, 1, 0.06, 600);
  renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
  bg = new T.Mesh(new T.SphereGeometry(465, 32, 24), sky);
  cubes = new Batch();
  lights = new Batch(true);
  stones = new Batch(false, true);
  meshes = new Map<Body, Map<number, T.Mesh>>();
  constructor() {
    this.renderer.info.autoReset = false;
    this.scene.add(this.sparks, this.bg, this.cubes, this.lights, this.stones);
    this.bg.renderOrder = -9;
  }
  sync(bodies: Body[], deadline = Infinity) {
    let spare = 4;
    for (const [b, map] of this.meshes)
      if (!bodies.includes(b)) {
        for (const [k, m] of map) {
          this.scene.remove(m);
          m.geometry.dispose();
          b.dirty.add(k);
        }
        this.meshes.delete(b);
      }
    for (const b of bodies) {
      if (!this.meshes.has(b)) this.meshes.set(b, new Map());
      const map = this.meshes.get(b)!;
      let budget =
        b.p.distanceToSquared(this.camera.position) > 72 ** 2 ? 2 : Infinity;
      for (const k of b.dirty) {
        if (deadline !== Infinity && performance.now() >= deadline)
          return false;
        if (--budget < 0 || (b.preparing && --spare < 0)) break;
        b.dirty.delete(k);
        const old = map.get(k);
        if (old) {
          this.scene.remove(old);
          old.geometry.dispose();
          map.delete(k);
        }
        const keys = b.chunks.get(k);
        if (!keys?.size) continue;
        const g =
          translucentBodies.has(b) ||
          (panoramic.value > 0 && b.s < 1 && b.cells.size < 96 && b.spin !== 0)
            ? cutTiles(
                Array.from(keys, (k) => b.cells.get(k)!),
                b.s,
              )
            : geometry(b, keys);
        if (!(g.index?.count ?? g.getAttribute("position")?.count)) {
          g.dispose();
          continue;
        }
        const mesh = new T.Mesh(
          g,
          translucentBodies.has(b) ? crystalGlass : terrain,
        );
        mesh.layers.enable(1);
        this.scene.add(mesh);
        map.set(k, mesh);
      }

      for (const m of map.values()) {
        m.visible = !b.preparing;
        m.position.copy(b.p);
        m.quaternion.copy(b.q);
      }
    }
    return true;
  }
  draw() {
    this.bg.position.copy(this.camera.position);
    this.lights.flush();
    this.cubes.flush();
    this.stones.flush();
    this.renderer.info.reset();
    this.shade();
    detail.value = Number(this.ultra);
    this.lens.material.uniforms.scatter.value = this.ultra ? 1.1 : 1;
    if (this.quality < 2)
      this.lens.draw(this.renderer, this.scene, this.camera);
    else this.renderer.render(this.scene, this.camera);
    this.stones.count = this.lights.count = this.cubes.count = 0;
  }
}
