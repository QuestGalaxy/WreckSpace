// These shader snippets share the face UVs, baked corner occlusion and shadow
// atlas of the arcade renderer. The Universe camera travels in world metres.
export const atmosphere = `
    float storm=frontierLight.x;
    float dawn=frontierLight.w;
    base*=vec3(.64,.75,.95);
    base+=vec3(.43,.14,.05)*exp(-sun*5.)*port;
    base+=vec3(.24,.04,.22)*dawn*cloud;
    float curtain=h-.08-.12*sin(5.*u.x+time*.21)-.048*sin(11.*u.x+neb*2.);
    float rays=noise(vec2(u.x*81.+time*.65,h*3.))*.8+.3;
    base=mix(base,vec3(.016,.027,.18)+base*.36,storm);
    base+=vec3(.02,.94,.75)*exp(-abs(curtain)*10.)*rays*(storm+.24*dawn);
    base+=vec3(.47,.05,.96)*exp(-abs(curtain+.12)*8.)*storm;
    base+=vec3(.15,.43,.86)*storm*cloud*(.6+.4*sin(time*2.+u.x*11.));
`;
export const surface = `
 if(panoramic>.5){
   vec3 w=cameraPosition-eye;
   float dist=length(eye);
   float sunset=smoothstep(2.,3.,zone);
   float fault=frontierLight.y;
   float afterglow=frontierLight.z;
   float shadow=sunEnabled>.5?shadeAt(w,N):0.;
   float ao=smoothstep(.24,1.,shade);
   float exposure=mix(.48,1.,ao)*(1.-shadow*.46);
   float near=1.-smoothstep(.04,.17,aa);
   float bevel=near*(1.-smoothstep(.0,.065,edge));
   float top=step(a.x,a.y)*st.x+step(a.y,a.x)*st.y;
   float grit=fract(sin(dot(floor(st*42.),vec2(61.17,8.77)))*15437.)-.5;
   vec3 ref=reflect(-E,N);
   float gloss=pow(max(0.,dot(N,normalize(E+L))),25.);
   float facing=clamp(ref.y*.5+.5,0.,1.);
   vec3 env=mix(vec3(.09,.05,.3),vec3(.29,.78,1.),facing);
   float sunlit=max(0.,dot(N,normalize(vec3(.84,1.,.43))));
   vec3 albedo=col.rgb;
   vec3 paint=albedo*(vec3(.5,.41,.72)+vec3(.74,.67,.49)*sunlit+max(.0,N.y)*.13);
   paint+=albedo*vec3(.35,.25,.31)*max(0.,dot(N,normalize(vec3(-.72,.2,.8))));
   paint=paint*exposure+vec3(.04,.026,.09);
   paint+=vec3(.11,.15,.4)*rim*shade;
   paint+=bevel*(top-.42)*.29;
   if(col.w<.5){
     paint+=grit*.063*near;
     paint+=vec3(.14,.09,.17)*pow(max(0.,N.y),4.)*exposure;
     if(albedo.g>.64&&albedo.b<.26)paint*=vec3(.93,1.13,.72);
   }else if(col.w<1.5){
     float clearCoat=smoothstep(.43,.84,facing);
     paint+=albedo*(.08+.15*st.y)+(.28*clearCoat+.18*rim)*env;
     paint+=gloss*.66*exposure+bevel*.13;
     if(albedo.b>.84&&albedo.r<.08){
       paint+=vec3(.08,.47,.74)*smoothstep(.52,.88,st.y);
       paint+=vec3(.66,.9,1.)*exp(-abs(st.y-.72-.24*st.x)*24.);
     }
   }else if(col.w<2.5){
     float facet=abs(st.y-.7*st.x-.18);
     float glint=pow(max(0.,dot(ref,normalize(vec3(.39,.7,.5)))),26.);
     float caustic=.5+.5*sin(6.*st.y+2.*st.x+time*1.7+w.x*.11);
     paint=albedo*(.71+.13*N.y+.22*shade+.09*caustic+.08*step(.2,facet));
     paint+=vec3(.5,.8,1.)*(.18*rim+.5*glint);
     paint+=.19*line+.16*bevel+.08*exp(-facet*18.)*near;
   }else paint=albedo*(.88+.32*N.y+.22*N.x)*shade+rim*.17;
   paint+=vec3(.78,.25,.04)*sunset*(.22*sunlit+.14*rim);
   paint+=frontierLight.x*vec3(.02,.51,.51)*(.19+.48*rim+.19*max(N.y,.0));
   if(abs(w.z)<26.){
     float pool=length(vec3(abs(w.x)-3.8,w.y+.5,mod(w.z+1.7,3.4)-1.7));
     paint+=vec3(.91,.36,.05)*exp(-pool*.92);
     paint+=vec3(.0,.28,.46)*exp(-abs(abs(w.x)-3.2)-abs(w.y+1.3));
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
   if(abs(w.z+3000.)<120.&&dist>16.){
     float gold=step(.77,albedo.r)*step(albedo.b,.16)*step(.24,albedo.g);
     float heat=exp(-length(w.xy*vec2(.055,.067)));
     float magma=.55+.26*sin(.91*w.y+time*2.+sin(w.z))+.13*sin(w.z+w.x);
     paint=mix(paint,vec3(1.,.08+.42*magma+.22*albedo.g,.009)+bevel*.14+gloss*.34+albedo*.1,gold*.92);
     paint+=vec3(1.,.31,.024)*heat*(.19+.33*abs(N.x)+gold*.34+afterglow*.86);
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
   float haze=smoothstep(42.,270.,dist)*(col.w>2.5?.14:.51);
   paint=mix(paint,mix(vec3(.23,.32,1.),vec3(1.,.52,.55),sunset),haze);
   if(distance(w,vec3(41.,41.,-211.))<24.)paint=vec3(1.,.83+.13*N.y,.31+.12*N.y);
   gl_FragColor=vec4(paint,1.);
   return;
 }`;
