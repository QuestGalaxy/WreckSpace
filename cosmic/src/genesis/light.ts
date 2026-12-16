// Sample continuous world directions. No angular seams or repeated horizon.
export const atmosphere = `
 if(panoramic>.5){
   vec3 ray=normalize(d);
   vec3 v=ray+cameraPosition*.000045;
   vec2 uv=v.xy+v.z*vec2(.43,.72);
   vec3 weights=ray*ray;
   weights*=weights;
   weights/=dot(weights,vec3(1.));
   float storm=frontierLight.x, port=smoothstep(2.,3.,zone);
   float sun=distance(ray,normalize(vec3(41.,32.,-211.)-cameraPosition));
   float field=0.;
   for(int axis=0;axis<3;axis++){
     vec2 coord=axis==0?v.zy:axis==1?v.xz:v.xy;
     float weight=axis==0?weights.x:axis==1?weights.y:weights.z;
     if(weight>.001){
       coord+=vec2(-.43,-.72);
       field+=weight*(noise(coord*3.8)*.5+noise(coord*10.)*.25+noise(coord*23.)*.15+noise(coord*64.)*.07+noise(coord*164.)*.03);
     }
   }
   float band=abs(dot(ray,vec3(-.28,.82,.12))+.29*(field-.5));
   float cloud=smoothstep(.38,.81,field)*exp(-band*4.);
   float glow=exp(-abs(ray.y+.12)*4.);
   vec3 sky=vec3(.005,.014,.103)+vec3(.0,.18,.58)*glow;
   sky+=vec3(.48,.105,.79)*cloud+vec3(.045,.13,.35)*field*field;
   sky+=vec3(.06,.28,.54)*exp(-band*18.)*field*field;
   float dusk=exp(-abs(ray.y-.04)*9.);
   vec3 west=vec3(.04,.074,.49)+vec3(.62,.18,.12)*dusk;
   west+=vec3(.54,.19,.22)*smoothstep(.43,.82,field*.6+.4*noise(uv*vec2(6.,42.)))*dusk;
   west+=vec3(1.,.63,.06)*exp(-sun*5.3);
   float filament=pow(max(0.,1.-abs(field-.57)*11.),3.);
   sky+=vec3(.29,.09,.43)*cloud*filament;
   sky+=vec3(.91,.34,.2)*exp(-length(ray-normalize(vec3(-.5,.25,.69)))*15.);
   west+=vec3(.95,.56,.14)*exp(-sun*8.)*(.48+.18*sin(atan(ray.y-.14,ray.x-.19)*32.));
   sky=mix(sky,west,port);
   // Approximate scattering along each view ray through a thin dust layer.
   if(port>.02&&sun<.75&&detail>.5){
     float mist=0.;
     for(int k=0;k<5;k++){
       vec3 point=cameraPosition+ray*(40.+float(k)*24.);
       mist+=smoothstep(.32,.85,noise(point.xz*.022+vec2(time*.012,point.y*.031)));
     }
     sky+=vec3(.14,.065,.016)*mist*port*exp(-sun*5.);
   }
   float reef=1.-smoothstep(75.,190.,abs(cameraPosition.z+1350.));
   float ember=1.-smoothstep(40.,152.,abs(cameraPosition.z+1630.));
   float ice=1.-smoothstep(40.,156.,abs(cameraPosition.z+1015.));
   float abyss=1.-smoothstep(35.,170.,abs(cameraPosition.z+2135.));
   float forest=1.-smoothstep(25.,155.,abs(cameraPosition.z+760.));
   sky*=vec3(1.-reef*.51,1.-reef*.29,1.-reef*.22);
   sky+=vec3(.03,.49,.38)*forest*cloud;
   sky=mix(sky,vec3(.11,.018,.18)+vec3(1.,.26,.02)*exp(-band*5.)*(.32+field),ember);
   sky+=vec3(.17,.45,.54)*ice*field;
   sky=mix(sky,vec3(.014,.005,.058)+cloud*vec3(.46,.02,.48),abyss);
   float curtain=ray.y-.16+.12*sin(5.*ray.x+ray.z+time*.12)+.17*(field-.5);
   float shafts=.23+noise(uv*vec2(98.,3.)+time*.23);
   sky=mix(sky,sky*.4,storm);
   sky+=vec3(.025,.91,.74)*exp(-abs(curtain)*14.)*shafts*(storm+.32*frontierLight.w+reef*.95);
   sky+=vec3(.47,.05,.96)*exp(-abs(curtain+.12)*8.)*storm;
   // Star fields on intersecting planes, faded at grazing angles.
   for(int i=0;i<3;i++){
     vec3 dir=i==0?ray.xyz:i==1?ray.yzx:ray.zxy;
     vec2 cell=dir.xy*(i==1?121.:74.)+step(0.,dir.z)*93.;
     float seed=hash(floor(cell));
     vec2 a=abs(fract(cell)-.5);
     float bright=exp(-length(a)*18.)+step(.994,seed)*(.23*exp(-length(a)*5.)+exp(-min(a.x,a.y)*45.-max(a.x,a.y)*5.));
     sky+=vec3(.85,.9,1.)*bright*step(.919,seed)*(.73+.27*sin(seed*551.+time)) *smoothstep(.36,.9,abs(dir.z))*(1.-port*.48);
   }
   gl_FragColor=vec4(sky,1.);
   return;
 }`;
export const surface = `
 if(panoramic>.5){
   vec3 w=cameraPosition-eye;
   float dist=length(eye);
   float sunset=smoothstep(2.,3.,zone);
   float fault=frontierLight.y;
   float afterglow=frontierLight.z;
   float shadow=sunEnabled>.5?shadeAt(w,N):0.;
   float ao=smoothstep(.24,1.,shade);
   float exposure=mix(.31,1.,ao)*(1.-shadow*.54);
   vec3 warm=vec3(1.,.42,.086);
   vec3 bounce=vec3(.056,.135,.36)*(1.-ao)*(.5+.5*N.y);
   float damp=1.-smoothstep(3.,14.,abs(abs(w.x)-11.)+max(0.,abs(w.z+2830.)-32.));
   float near=1.-smoothstep(.04,.17,aa);
   float bevel=near*(1.-smoothstep(.0,.065,edge));
   float top=a.x<a.y?st.x:st.y;
   vec3 dx=dFdx(w),dy=dFdy(w);
   vec2 sx=dFdx(st),sy=dFdy(st);
   float handed=sign(sx.x*sy.y-sy.x*sx.y);
   vec3 tangent=normalize((dx*sy.y-dy*sx.y)*handed+vec3(.000001));
   vec3 bitangent=normalize((dy*sx.x-dx*sy.x)*handed+vec3(.000001));
   vec2 slope=(st-.5)*(1.-smoothstep(vec2(0.),vec2(.065),a))*near;
   N=normalize(N+(tangent*slope.x+bitangent*slope.y)*.88);
   rim=pow(1.-abs(dot(N,E)),3.);
   float grit=fract(sin(dot(floor(st*42.),vec2(61.17,8.77)))*15437.)-.5;
   vec3 ref=reflect(-E,N);
   float gloss=pow(max(0.,dot(N,normalize(E+L))),25.);
   float facing=clamp(ref.y*.5+.5,0.,1.);
   vec3 env=mix(vec3(.09,.05,.3),vec3(.29,.78,1.),facing);
   float sunlit=max(0.,dot(N,normalize(vec3(.84,1.,.43))));
   vec3 albedo=col.rgb;
   vec3 paint=albedo*(vec3(.42,.34,.62)+vec3(.89,.82,.63)*sunlit+max(.0,N.y)*.13);
   paint+=albedo*vec3(.35,.25,.31)*max(0.,dot(N,normalize(vec3(-.72,.2,.8))));
   paint=paint*exposure+vec3(.03,.015,.069);
   paint+=vec3(.11,.15,.4)*rim*shade;
   paint+=bevel*(top-.42)*.29;
   if(col.w<.5){
     float stratum=sin(3.*w.y+.68*w.x+.54*sin(w.z*1.5));
     paint*=.97+.046*stratum;
     float cleft=abs(fract(st.x*.67+st.y*.49+.055*sin(st.y*13.)+.03*sin(st.x*23.)+floor(w.z)*.04)-.5);
     float mineral=pow(max(0.,1.-cleft*23.),2.)*near;
     paint+=grit*.054*near;
     if(albedo.b>.43&&albedo.r>.23){
       paint*=1.-.22*mineral;
       paint+=vec3(.068,.047,.094)*step(.42,grit)*near*shade;
       paint+=env*gloss*(.23+damp*.66);
     }
     paint+=vec3(.19,.08,.27)*max(0.,dot(N,normalize(vec3(-.9,.25,-.55))))*exposure;
     paint+=vec3(.14,.09,.17)*pow(max(0.,N.y),4.)*exposure;
     if(albedo.g>.64&&albedo.b<.26)paint*=vec3(.93,1.13,.72);
   }else if(col.w<1.5){
     float clearCoat=smoothstep(.43,.84,facing);
     paint+=albedo*(.02+.095*st.y)+(.28*clearCoat+.18*rim)*env;
     paint+=gloss*.43*exposure+bevel*.13;
     if(albedo.b>.84&&albedo.r<.08){
       paint+=vec3(.08,.47,.74)*smoothstep(.52,.88,st.y);
       paint+=vec3(.66,.9,1.)*exp(-abs(st.y-.72-.24*st.x)*24.);
     }
   }else if(col.w<2.5){
     float facet=abs(st.y-.7*st.x-.18);
     float glint=pow(max(0.,dot(ref,normalize(vec3(.39,.7,.5)))),26.);
     float caustic=.5+.5*sin(6.*st.y+2.*st.x+time*1.7+w.x*.11);
     paint=albedo*(.63+.13*N.y+.18*shade+.09*caustic+.08*step(.2,facet));
     paint+=vec3(.5,.8,1.)*(.18*rim+.5*glint);
     float shard=abs(st.x+.68*st.y-.73);
     paint+=albedo*.115+env*.28*pow(1.-abs(dot(E,N)),2.);
     paint+=env*(.14*step(st.x,st.y)+.24*pow(facing,5.));
     paint+=.27*line+.25*bevel+.105*exp(-shard*35.)+.08*exp(-facet*18.)*near;
   }else paint=albedo*(.88+.32*N.y+.22*N.x)*shade+rim*.17;
   paint+=vec3(.78,.25,.04)*sunset*(.22*sunlit+.14*rim);
   paint+=frontierLight.x*vec3(.02,.51,.51)*(.19+.48*rim+.19*max(N.y,.0));
   paint+=bounce;
   if(w.z> -95.&&w.z<0.){
     vec3 lightPos=vec3(abs(w.x)-5.8,w.y+2.6,mod(w.z+40.+2.88,5.76)-2.88);
     paint+=warm*exp(-.72*length(lightPos))*.75;
     paint+=vec3(.035,.31,.34)*exp(-abs(abs(w.x)-4.5)-abs(w.y+4.));
   }
   if(abs(w.z)<26.){
     float pool=length(vec3(abs(w.x)-3.8,w.y+.5,mod(w.z+1.7,3.4)-1.7));
     paint+=vec3(.91,.36,.05)*exp(-pool*.92);
     paint+=vec3(.0,.28,.46)*exp(-abs(abs(w.x)-3.2)-abs(w.y+1.3));
   }
   if(abs(w.z+1350.)<83.){
     float blue=exp(-.13*abs(abs(w.x)-11.)-.14*abs(w.z+1376.));
     paint+=vec3(.01,.51,.8)*blue;
     if(abs(w.z+1375.84)<.24&&abs(abs(w.x)-11.)<1.21&&albedo.r<.38&&albedo.g>.7){
        float stream=sin(4.*w.y+time*12.+sin(w.x*8.));
        paint=vec3(.06,.76,.99)+stream*vec3(.03,.12,.15)+.12*bevel;
     }
     paint+=vec3(.11,.52,.49)*rim*shade;
   }
   if(w.z< -2780. && w.z> -2870.){
     float lane=mod(w.z+2816.,28.)-14.;
     bool lava=w.x<0.&&abs(w.z+2830.)<6.;
     vec3 tint=lava?vec3(1.,.25,.006):vec3(.0,.66,1.);
     float fall=length(vec2(abs(w.x)-10.9,lane));
     paint+=tint*.52*exp(-.35*fall);
     if(fall<1.92 && (col.w==2. || (lava&&albedo.r>.8&&albedo.g<.5))){
       float stripe=sin(8.*lane+w.y*.6);
       float flow=sin(w.y*1.8+time*(lava?4.:13.)+stripe+lane*6.);
       paint=tint*(.78+.22*flow+.19*stripe)+vec3(.22,.25,.19)*pow(.5+.5*flow,5.);
       paint+=vec3(.12,.21,.18)*bevel+rim*.26;
     }
   }
   if(w.z< -2900.&&w.z> -3100.&&dist>19.){
      vec3 hotEdge=vec3(1.0,.27,.015)*exp(-abs(w.x)*.046-abs(w.y)*.055);
      paint+=hotEdge*afterglow*(.55+abs(N.x));
   }
   if(abs(w.z+3000.)<120.&&dist>16.){
     float gold=step(.77,albedo.r)*step(albedo.b,.16)*step(.24,albedo.g);
     float heat=exp(-length(w.xy*vec2(.044,.058)));
     float magma=.55+.26*sin(.91*w.y+time*2.+sin(w.z))+.13*sin(w.z+w.x);
     paint=mix(paint,vec3(1.,.08+.42*magma+.22*albedo.g,.009)+bevel*.14+gloss*.34+albedo*.1,gold*.92);
     paint+=vec3(1.,.31,.024)*heat*(.19+.33*abs(N.x)+gold*.31+afterglow*.63);
     if(fault>0.){
       float lineX=abs(w.x+1.8*sin(floor(w.y*.5))+.48*sin(2.*w.z));
       float branch=abs(abs(w.x)-.41*abs(w.y)-1.3*sin(w.y));
       float front=1.-smoothstep(fault*98.,fault*98.+13.,length(w.yz+vec2(.0,3000.)));
       paint+=front*vec3(2.1,.79,.085)*(exp(-.87*min(lineX,branch))+.17*heat);
     }
   }
   vec3 delta=blast.xyz-w;
   float radius=length(delta);
   if(blast.w>.01&&radius<32.){
     float branch=abs(sin(5.*atan(delta.y,delta.x+.001)+sin(radius*7.)*.48))*radius;
     float bounced=max(0.,dot(N,normalize(delta+vec3(.0001))));
     paint+=vec3(1.,.43,.032)*blast.w*exp(-radius*.17)*(.44+.66*bounced+exp(-branch*5.));
   }

   // Keep lacquer darker than its highlights.
   paint+=vec3(.025,.27,.36)*damp*pow(1.-abs(dot(E,N)),3.);
   if(col.w<1.5&&dist<18.)paint+=vec3(.008,.11,.17)*exp(-abs(dist-10.)*1.4)*max(0.,-N.y);
   if(col.w<1.5){
     vec3 over=max(paint-.71,vec3(0.));
     paint=min(paint,vec3(.71))+.28*(1.-exp(-over*3.4));
     paint*=.88+.13*ao;
     if(albedo.r>.78&&albedo.g<.13)paint.gb*=.64;
   }
   float haze=smoothstep(38.,330.,dist)*(col.w>2.5?.37:.63);
   if(col.w>2.5){
     paint=albedo*(.47+.36*exposure+.28*N.y)+vec3(.15,.09,.22)*rim;
     paint+=vec3(.19,.12,.08)*sunlit;
     paint=mix(paint,vec3(.22,.12,.72),.23*(1.-N.y));
   }
   paint=pow(max(paint,vec3(0.)),vec3(1.08,1.045,1.03));
   paint=mix(paint,mix(vec3(.23,.32,1.),vec3(1.,.52,.55),sunset),haze);
   if(distance(w,vec3(41.,32.,-211.))<24.)paint=vec3(1.,.83+.13*N.y,.31+.12*N.y);
   gl_FragColor=vec4(paint,1.);
   return;
 }`;
