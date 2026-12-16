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
   float dusk=exp(-abs(ray.y-.04)*10.);
   vec3 west=vec3(.02,.065,.56)+vec3(.57,.12,.07)*dusk;
   west+=vec3(.54,.19,.22)*smoothstep(.43,.82,field*.6+.4*noise(uv*vec2(6.,42.)))*dusk;
   west+=vec3(1.,.63,.06)*exp(-sun*5.3);
   float filament=pow(max(0.,1.-abs(field-.57)*11.),3.);
   sky+=vec3(.29,.09,.43)*cloud*filament;
   sky+=vec3(.91,.34,.2)*exp(-length(ray-normalize(vec3(-.5,.25,.69)))*15.);
   west+=vec3(.95,.56,.14)*exp(-sun*8.)*(.48+.12*noise(uv*42.));
   float fringe=noise(uv*vec2(13.,61.)+time*.009);
   float billows=smoothstep(.42,.7,field*.65+fringe*.35)*exp(-abs(ray.y+.17)*6.);
   west+=vec3(.78,.28,.23)*billows;
   sky+=vec3(.51,.17,.5)*billows;
   sky+=vec3(.025,.038,.25)*smoothstep(.03,.45,-ray.y);
   west=mix(west,sky+.1*billows,smoothstep(.0,.45,-ray.y));
   float streak=noise(uv*vec2(13.,64.)+field*.46+vec2(.0,time*.003));
   west+=vec3(.95,.42,.21)*smoothstep(.61,.88,streak)*exp(-abs(ray.y-.17)*6.);
   west*=1.-.41*smoothstep(.09,.39,ray.y);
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
   float dustBelt=exp(-abs(ray.y+.19+.12*sin(ray.x*4.8)+.28*(field-.5))*14.);
   sky+=vec3(.44,.19,.52)*dustBelt*smoothstep(.21,.74,field);
   float neon=1.-smoothstep(20.,159.,abs(cameraPosition.z+1880.));
   float ancient=1.-smoothstep(28.,147.,abs(cameraPosition.z+2460.));
   sky+=vec3(.62,.02,.43)*neon*(cloud+.39*shafts);
   sky+=vec3(.56,.31,.09)*ancient*filament*glow;
   float hive=1.-smoothstep(100.,420.,length(cameraPosition-vec3(0.,0.,-3000.)));
   sky=mix(sky,sky*vec3(.51,.71,1.08)+vec3(.04,.06,.34)*glow,hive);
   sky=mix(sky,sky*.4,storm);
   if(biome>.5&&biome<9.5){
     vec3 tint=biome<1.5?vec3(1.,.35,.04):biome<2.5?vec3(.11,.93,.52):biome<3.5?vec3(.31,.68,1.):biome<4.5?vec3(.04,1.,.86):biome<5.5?vec3(1.,.14,.02):biome<6.5?vec3(1.,.07,.62):biome<7.5?vec3(.21,.06,.66):vec3(1.,.7,.15);
     sky=sky*(.45+.66*tint)+tint*(cloud*.8+glow*.21);
   }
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
   float orbitBlend=1.-smoothstep(1580.,2140.,distance(cameraPosition,vec3(1450.,-468.,-3060.)));
   sky=mix(sky,sky*vec3(.31,.46,.68)+vec3(.008,.045,.18),orbitBlend);
   float air=1.-smoothstep(460.,930.,distance(cameraPosition,vec3(1450.,-468.,-3060.)));
   if(air>.0){
     vec3 solar=normalize(vec3(.45,sin(.026*time+.28),-.8));
     float sunsetGlow=max(0.,1.-abs(solar.y)*3.);
     float day=smoothstep(-.18,.35,solar.y);
     float sd=distance(ray,solar);
     float vapor=smoothstep(.37,.69,field)*exp(-abs(ray.y-.04)*6.);
     vec3 clouds=mix(vec3(.32,.06,.6),vec3(1.,.44,.65),day)*vapor;
     vec3 airlight=vec3(.006,.025,.17)+sky*vec3(.085,.17,.32)+clouds*.43+vec3(.006,.13,.62)*day+vec3(.77,.23,.08)*sunsetGlow*glow;
     airlight+=vec3(.09,.28,.54)*exp(-abs(ray.y+.13)*18.)*field;
     sky=mix(sky,airlight+vec3(1.,.69,.24)*(exp(-sd*6.)+1.-smoothstep(.061,.064,sd))*day,air);
   }
   if(biome>9.5){
     vec3 aurora=biome==19.?vec3(.36,.045,.82):biome==18.?vec3(.91,.15,.016):biome==11.?vec3(1.,.42,.06):biome==12.?vec3(.04,.87,.92):biome==15.?vec3(.45,.7,1.):vec3(.47,.2,.9);
     float ribbon=exp(-abs(ray.y-.18+.13*sin(ray.x*4.+ray.z*3.+time*.15)+.25*(field-.54))*12.);
     sky=mix(sky,sky*.5+aurora*(.09+.54*ribbon+.24*cloud),.63);
     vec2 curtain=vec2(atan(ray.z,ray.x),ray.y);
     float wave=.23+.08*sin(4.*curtain.x+time*.19)+.04*cos(9.*curtain.x+field*3.);
     float silk=exp(-abs(ray.y-wave)*23.)*(.55+.45*noise(vec2(curtain.x*90.,time*.43)));
     sky+=vec3(.02,.79,.67)*silk*(.62-.3*sin(.026*time+.28));
     sky+=vec3(.23,.15,.47)*exp(-abs(ray.y+.09)*13.);
     if(biome==19.)sky*=vec3(.66,.54,.85);
     if(biome==20.){
       vec3 loc=cameraPosition-vec3(1450.,-320.-planetSize,-3060.);
       float alt=length(loc)-planetSize;
       float band=dot(normalize(loc),ray)+sqrt(max(0.,1.-pow(planetSize/max(planetSize,length(loc)),2.)));
       float halo=exp(-abs(band)*21.);
       float high=smoothstep(280.,850.,alt);
       sky=mix(sky,sky*vec3(.21,.27,.55),high);
       sky+=vec3(.04,.61,1.)*(halo*.9+.29*exp(-abs(band)*6.));
       float sdist=length(ray-normalize(vec3(.05,.029,-1.)));
       sky+=vec3(1.,.57,.21)*(exp(-sdist*9.)+1.-smoothstep(.045,.048,sdist))*(1.-high*.76);
     }
     if(biome==11.){
 float dawn=distance(ray,normalize(vec3(-.83,.15,-.5)));
 float sunbeam=exp(-dawn*3.);
 sky=mix(vec3(1.,.72,.56),vec3(.15,.49,1.),smoothstep(-.03,.39,ray.y)) +vec3(1.,.42,.07)*(sunbeam+1.-smoothstep(.05,.055,dawn));
 sky+=vec3(.7,.52,.51)*smoothstep(.48,.77,field)*.45;sky*=mix(vec3(.09,.15,.41),vec3(1.),smoothstep(-.18,.35,sin(.026*time+.28)));
 }
     if(biome==12.)sky=sky*vec3(.44,.59,.97)+vec3(.06,.1,.2);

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
   float exposure=mix(.105,1.,ao)*(1.-shadow*.61);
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
   float climate=1.-smoothstep(670.,1010.,distance(w,vec3(1450.,-468.,-3060.)));
   vec3 solar=normalize(vec3(.45,sin(.026*time+.28),-.8));
   float day=smoothstep(-.18,.35,solar.y);
   float sunlit=max(0.,dot(N,mix(normalize(vec3(.745,1.,.412)),solar,climate)));
   vec3 albedo=col.rgb;
   vec3 paint=albedo*(vec3(.29,.24,.48)+vec3(.98,.88,.64)*sunlit+max(.0,N.y)*.13);
   paint+=albedo*vec3(.28,.20,.31)*max(0.,dot(N,normalize(vec3(-.72,.2,.8))));
   paint=paint*exposure+vec3(.03,.015,.069);
   paint+=vec3(.11,.15,.4)*rim*shade;
   paint+=bevel*(top-.42)*.29;
   if(col.w<.5){
     float stratum=sin(3.*w.y+.68*w.x+.54*sin(w.z*1.5));
     float sediment=sin(dot(w,vec3(.72,2.7,.54))+1.4*sin(.87*w.x+.32*w.z)+.37*sin(w.y*9.));
     paint*=.955+.05*stratum+.043*sediment;
     if(albedo.r>.79&&albedo.g<.55&&albedo.b<.2){
       float crust=smoothstep(.18,.85,sediment+.27*sin(w.z+time*2.));
       paint=mix(vec3(1.4,.34+.16*stratum,.012),paint*.44,crust*.77);
     }
     float cleft=abs(fract(st.x*.67+st.y*.49+.055*sin(st.y*13.)+.03*sin(st.x*23.)+floor(w.z)*.04)-.5);
     float mineral=pow(max(0.,1.-cleft*23.),2.)*near;
     paint+=grit*.036*near;
     if(albedo.b>.43&&albedo.r>.23){
       paint*=1.-.37*mineral;
       paint+=vec3(.16,.105,.12)*near*smoothstep(.94,1.,sediment)*ao;
       paint+=vec3(.23,.14,.25)*near*bevel*shade;
       paint+=vec3(.068,.047,.094)*step(.42,grit)*near*shade;
       paint+=env*gloss*(.23+damp*.66);
     }
     paint+=vec3(.19,.08,.27)*max(0.,dot(N,normalize(vec3(-.9,.25,-.55))))*exposure;
     paint+=vec3(.14,.09,.17)*pow(max(0.,N.y),4.)*exposure;
     if(albedo.g>.64&&albedo.b<.26){
       float blades=sin(w.x*6.+sin(w.z*4.+time*1.3)+w.z*5.+w.y*3.);
       paint*=vec3(.98,1.09,.66)*(.97+.034*blades*near);
       paint+=vec3(.19,.14,.01)*max(0.,N.y)*ao;
     }
   }else if(col.w<1.5){
     float clearCoat=smoothstep(.43,.84,facing);
     paint+=albedo*(.02+.095*st.y)+(.28*clearCoat+.18*rim)*env;
     paint+=gloss*.43*exposure+bevel*.13;
     paint*=1.-.11*line;
     paint+=near*grit*.034+bevel*near*step(.29,grit)*.21;
     if(albedo.r>.8&&albedo.g>.55&&albedo.b<.17){
       float stripe=pow(max(0.,1.-abs(ref.y-.42)),8.);
       paint=albedo*(.4+.68*sunlit+.34*stripe)+vec3(1.,.78,.24)*(gloss+.4*rim+.3*bevel);
     }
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
     float cut=abs(fract(.74*st.x+.54*st.y+.22*ref.y)-.5);
     float internal=pow(max(0.,1.-cut*2.),6.);
     paint*=.74+.22*ao+.15*internal;
     vec3 through=refract(-E,N,.68);
     vec3 facetSky=mix(vec3(.05,.18,.65),vec3(.3,.97,1.),smoothstep(-.8,.3,through.y+.25*st.x));
     paint=mix(paint,facetSky*albedo,.31*near);
     paint+=vec3(.36,.61,.71)*internal*(.15+.26*near);
     if(albedo.b>.83&&albedo.r>.29&&albedo.r<.55)
       paint+=.22*near*exp(-48.*abs(st.x-st.y*.43-.25+.04*sin(19.*st.y)));
     paint+=.16*line+.18*bevel+.105*exp(-shard*35.)+.08*exp(-facet*18.)*near;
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
     paint+=vec3(.01,.12,.18)*max(0.,-N.y)*ao;
     if(abs(w.z+1375.84)<.24&&abs(abs(w.x)-11.)<1.21&&albedo.r<.38&&albedo.g>.7){
        float stream=sin(4.*w.y+time*12.+sin(w.x*8.));
        paint=vec3(.06,.76,.99)+stream*vec3(.03,.12,.15)+.12*bevel;
     }
     paint+=vec3(.11,.52,.49)*rim*shade;
   }
   if(w.z< -2780. && w.z> -2870.){
     float lane=mod(w.z+2816.,28.)-14.;
     float ledge=11.9+(w.x>0.?3.*clamp(floor((-w.z-2788.)/28.),0.,2.):0.);
     bool lava=w.x<0.&&abs(w.z+2830.)<6.;
     vec3 tint=lava?vec3(1.,.25,.006):vec3(.0,.66,1.);
     float fall=length(vec2(abs(w.x)-ledge,lane));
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
      paint+=hotEdge*afterglow*(.33+abs(N.x))*(1.-.84*step(.66,albedo.b));
   }
   if(abs(w.z+3100.)<220.&&abs(w.x)<240.&&dist>16.){
     float gold=step(.77,albedo.r)*step(albedo.b,.16)*step(.24,albedo.g);
     float heat=exp(-length(w.xy*vec2(.044,.058)));
     float magma=.55+.26*sin(.91*w.y+time*2.+sin(w.z))+.13*sin(w.z+w.x);
     paint=mix(paint,vec3(1.,.08+.42*magma+.22*albedo.g,.009)+bevel*.14+gloss*.34+albedo*.1,gold*.92);
     paint+=vec3(1.,.31,.024)*heat*(.05+.12*abs(N.x)+gold*.27+afterglow*.33)*(1.-.73*step(.64,albedo.b));
     float pulse=.75+.25*sin(time*3.+w.x*.81+w.y);
     paint+=gold*(.23*line+.115*rim+.18*max(0.,N.y)+.1*gloss);
     paint+=gold*vec3(.51,.37,.065)*pulse*(.48+fault+.6*afterglow);
     paint+=vec3(.94,.34,.015)*afterglow*max(0.,-sign(w.x)*N.x)*exp(-abs(w.x)*.017);
     float honey=clamp(.27+.36*st.y+.17*st.x+.2*step(st.x,st.y)+.13*N.y,0.,1.);
     paint.gb*=1.-gold*(.12+.08*sin(w.z*.63+w.x*.26));
     paint+=gold*vec3(1.,.69,.12)*(.24*honey+.41*gloss+.21*fault);
     paint*=1.-.14*gold*(1.-honey);
     paint*=1.-gold*(.33*(1.-ao)+.24*shadow+.12*max(-N.y,0.));
     paint+=gold*vec3(.55,.34,.09)*pow(max(0.,dot(ref,normalize(vec3(.2,.49,.87)))),11.);
     if(fault>0.){
       float lineX=abs(w.x+1.8*sin(floor(w.y*.5))+.48*sin(2.*w.z));
       float branch=abs(abs(w.x)-.41*abs(w.y)-1.3*sin(w.y));
       float front=1.-smoothstep(fault*98.,fault*98.+13.,length(w.yz+vec2(.0,3000.)));
       paint+=front*vec3(2.1,.79,.085)*(exp(-.87*min(lineX,branch))+.17*heat);
     }
   }
   // Two engines and four nearby, surviving ore deposits. Bound work to their radii.
   if(dist<(biome>9.5?125.:75.)){
     for(int j=0;j<6;j++){
       vec4 source=emitters[j];
       vec3 toLight=source.xyz-w;
       float r2=dot(toLight,toLight)*(j<2?1.6:(biome>9.5?.003:.012));
       if(r2<1.&&source.w!=0.){
         vec3 hue=j<2?vec3(.0,.74,1.):source.w<0.?vec3(1.,.09,.55):vec3(.02,1.,.93);
         float diffuse=max(0.,dot(N,normalize(toLight+vec3(.0001))));
         paint+=hue*abs(source.w)*(.22+.72*diffuse)*(1.-r2)*(1.-r2);
       }
     }
   }
   if(volume.w>0.){
     vec3 cell=(w-volume.xyz)/volume.w+N*.88;
     float fade=1.-smoothstep(11.,15.,max(abs(cell.x),max(abs(cell.y),abs(cell.z))));
     if(fade>0.){
       vec3 flux=texture(bounceMap,(cell+16.5)/32.).rgb;
       vec3 bounced=flux.x*vec3(.98,.41,.045)+flux.y*vec3(.015,.76,1.)+flux.z*vec3(.89,.09,.63);
       paint+=bounced*fade*(.245+.23*(1.-ao))*(col.w>1.5?.13:1.);
     }
   }
   float heatRange=length((w-vec3(0.,0.,-2976.))*vec3(.014,.014,.010));
   float hot=1.-smoothstep(.12,1.4,heatRange);
   paint+=warm*hot*(.035+.09*abs(N.x)+fault*.31+afterglow*.26)*(.56+.44*ao)*(1.-.85*step(.7,albedo.b));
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
   float haze=(1.-exp(-max(0.,dist-23.)*.0047))*(col.w>2.5?.48:.77);
   if(col.w>2.5){
     paint=albedo*(.47+.36*exposure+.28*N.y)+vec3(.15,.09,.22)*rim;
     paint+=vec3(.19,.12,.08)*sunlit;
     paint=mix(paint,vec3(.22,.12,.72),.23*(1.-N.y));
   }
   paint=pow(max(paint,vec3(0.)),vec3(1.08,1.045,1.03));
   if(dist>500.)haze=.46+.25*smoothstep(4000.,28000.,dist);
   if(abs(w.z+3100.)<225.&&abs(w.x)<230.)haze*=.58;
   if(climate>0.){
      float ore=step(.71,albedo.r)*step(albedo.b,.26);
      float warmth=exp(-length((w-vec3(1450.,0.,-3060.))*vec3(.018,.07,.053)));
      paint*=mix(vec3(1.),vec3(.35,.37,.68)+vec3(.65,.52,.28)*day,climate);
      if(ore>.5&&abs(w.x-1450.)<54.&&abs(w.z+3060.)<35.){
       float seams=.5+.22*sin(w.y*2.+time*1.7)+.17*sin(w.x*1.5-w.z)+.19*st.y;
       paint=vec3(.94,.12+.43*seams,.008)+vec3(.71,.39,.02)*(bevel+gloss+.36*line)+.18*rim;
      }
      if(dist>180.)paint*=.79+.26*max(dot(normalize(w-vec3(1450.,-468.,-3060.)),normalize(vec3(.68,.5,.37))),0.);

      paint+=climate*(vec3(1.,.37,.018)*(.33*ore+warmth*(.28+.21*rim)) + vec3(.34,.54,1.)*rim*.18);
      haze*=1.-climate*.68;
   }
   paint=mix(paint,mix(vec3(.24,.33,.91),vec3(1.,.52,.55),sunset),haze);
   if(distance(w,vec3(41.,32.,-211.))<24.)paint=vec3(1.,.83+.13*N.y,.31+.12*N.y);
   if(biome>9.5&&dist>15.){
     float dark=biome==19.?1.:0.;
     float strand=sin(w.y*.22+w.x*.33+.6*sin(w.z*.7+time*.28));
     float flora=step(albedo.b,.16)*step(.31,albedo.g)*step(albedo.r,.64);
     float water=step(.54,albedo.g)*step(.6,albedo.b)*step(albedo.r,.28);
     float vein=step(.8,albedo.r)*step(albedo.b,.2);
     float shimmer=sin(.53*w.x+.4*w.z+time*1.5+sin(w.x*.9-time));
     // Cooler indirect skylight in occluded crevices, warm directional highlights.
     float shadeMix=clamp(.47*(1.-ao)+.48*shadow+.36*max(0.,-N.y),0.,.86);
     paint*=mix(vec3(.91,.94,.99),vec3(.37,.33,.72),shadeMix);
     paint+=vec3(1.,.63,.21)*sunlit*day*exposure*(.07+.18*bevel);
     paint+=vec3(.14,.18,.45)*rim*(.26+.65*ao);
     float moss=step(.26,albedo.g)*step(albedo.b,.14)*step(albedo.r,.68);
     paint+=moss*vec3(.055,.61,.48)*(1.-day)*(.54+.41*strand);
     if(biome==10.){
       vec3 local=w-vec3(1450.,0.,-3060.);
       float core=exp(-length(vec3(max(abs(local.x)-18.,0.),local.y,local.z))*.089);
       paint+=vec3(1.,.30,.018)*core*(.63+.32*sin(time*2.4+local.x*.32))*(.6+.52*rim);
       paint+=vec3(.015,.23,.48)*exp(-abs(local.y+29.)*.1)*max(0.,-N.y);
     }
     paint+=flora*vec3(.16,.19,.012)*(.28+.28*strand+.48*max(0.,N.y));
     paint+=water*vec3(.02,.27,.38)*(.22+.22*shimmer+.49*gloss);
     if(biome==13.||biome==18.){
       paint=mix(paint,vec3(.97,.19+.17*shimmer,.018)+vec3(.39,.37,.009)*pow(.5+.5*strand,4.)+gloss*.48,vein*.8);
       paint+=vec3(.86,.18,.03)*exp(-dist*.024)*(.28+.32*rim);
     }
     if(biome==11.)paint+=vec3(.42,.16,.0)*flora;
     paint*=mix(vec3(1.),vec3(.5,.34,.84),dark);
     paint+=vec3(.12,.76,.87)*dark*rim;
     if(biome==10.&&vein>.5){
       float glint=pow(max(0.,dot(ref,normalize(vec3(.35,.39,.65)))),18.);
       paint+=vec3(1.,.76,.13)*(.53*glint+.26*bevel+.1*shimmer);
     }
     vec3 r=normalize(-eye);
     float lightBeam=pow(.5+.5*sin((r.x+.34*r.y)*36.+sin(r.y*2.+time*.1)*.55),6.);
     float scatter=smoothstep(21.,108.,dist)*(.38+.51*lightBeam);
     float shaft=lightBeam*day*max(0.,dot(r,solar))*smoothstep(22.,132.,dist);
     paint+=vec3(.19,.12,.021)*shaft*(.36+.64*ao);
     float mist=smoothstep(80.,340.,dist);
     paint=mix(paint,vec3(.19,.24,.86),.39*mist);
     if(biome==20.&&dist>175.){
       vec3 radial=normalize(w-vec3(1450.,-320.-planetSize,-3060.));
       float horizon=pow(1.-clamp(dot(radial,E),0.,1.),4.)*(1.-smoothstep(planetSize+120.,planetSize+260.,distance(w,vec3(1450.,-320.-planetSize,-3060.))));
       vec3 land=albedo*(.48+.54*max(0.,N.y)+.32*sunlit)*(.47+.53*ao)+.075*env;
       float coast=step(.24,albedo.g)*step(.15,albedo.b)*step(albedo.r,.16);
       land+=coast*vec3(.03,.22,.26)*(.55+.35*shimmer);
       paint=mix(paint,land,smoothstep(175.,520.,dist)*.84*(1.-smoothstep(planetSize+160.,planetSize+350.,distance(w,vec3(1450.,-320.-planetSize,-3060.)))));
       paint=mix(paint,vec3(.35,.77,1.),.6*horizon);
       paint+=vec3(.08,.25,.37)*horizon;
     }
     if(biome==11.){
       paint=mix(paint,vec3(.61,.26,.07)*(.38+exposure)+vec3(.32,.16,.036)*bevel,step(.19,albedo.r)*step(albedo.g,.12)*step(albedo.b,.05));
       paint=mix(paint,vec3(.42,.62,.055)*(.45+.66*exposure)+vec3(.61,.39,.017)*max(0.,N.y),flora*.68);
       paint+=vec3(.17,.123,.048)*(.5+ao)*day;
       paint=mix(paint,vec3(.91,.63,.58),.52*smoothstep(50.,188.,dist));
     }
     if(biome==12.||biome==11.){
       float pool=step(albedo.r,.07)*step(.36,albedo.g)*step(.21,albedo.b)*step(.67,N.y);
       vec2 ripple=vec2(sin(w.z*4.5+time*2.4+w.x*.81),cos(w.x*2.6-w.z*1.2-time*2.));
       vec3 reflection=reflect(-E,normalize(N+vec3(ripple.x,0.,ripple.y)*.065));
       float sheen=pow(max(0.,dot(reflection,normalize(vec3(.12,.28,-1.)))),26.);
       vec3 lake=mix(vec3(.005,.19,.32),vec3(.03,.87,.89),.31+.29*rim+.14*shimmer);
       lake+=vec3(.2,.65,.89)*(.55*sheen+.15*rim)+vec3(.28,.17,.36)*pow(.5+.5*ripple.x,8.);
       paint=mix(paint,lake,pool*.94);
       float glass=step(.67,albedo.b)*step(.48,albedo.g)*step(albedo.r,.29);
       vec3 facetEnv=mix(vec3(.01,.24,.59),vec3(.24,1.,.95),.42+.3*N.x+.19*shimmer+.15*N.y);
       paint=mix(paint,facetEnv+vec3(.68,1.,1.)*(.45*bevel+.22*line+.9*gloss+.28*rim),glass*(1.-pool)*.68);
       paint+=vec3(.11,.24,.29)*water*exp(-.036*abs(w.y-cameraPosition.y+14.));
     }
     paint+=mix(vec3(.13,.09,.27),vec3(.71,.39,.17),vein*.7)*scatter*.58;
   }
   if(biome>=10.&&dist<15.){
     vec3 reflection=mix(vec3(.07,.51,.88),vec3(1.,.47,.14),smoothstep(-.35,.54,ref.y));
     paint+=reflection*(.21*rim+.15*bevel+.24*gloss);
   }
   if(planetSize>10000.&&biome==12.&&dist>14.){
     float pool=step(albedo.r,.075)*step(.38,albedo.g)*step(.23,albedo.b)*step(.72,N.y);
     float wave=.55*sin(w.x*1.6+w.z*3.2+time*2.+sin(w.x*3.+time))+.45*cos(w.z*2.9-w.x*1.7+time);
     vec3 waterColor=mix(vec3(.014,.14,.29),vec3(.09,.83,.87),.27+.29*rim+.12*wave);
     waterColor+=vec3(.14,.29,.43)*pow(.5+.5*wave,8.);
     float across=dot(w-vec3(1806.,-146.,-2890.),vec3(.43,0.,-.903));
     waterColor+=mix(vec3(.04,.34,.46),vec3(.36,.074,.31),smoothstep(-3.,3.,across))*(.45+wave*.3);
     paint=mix(paint*.88,waterColor,pool);
     paint=mix(paint,vec3(.16,.33,.67),.74*smoothstep(58.,185.,dist));
   }
   if(biome==11. && dist>15.){
 float leaf=step(.31,albedo.g)*step(albedo.b,.14)*step(albedo.r,.68);
 float bark=step(.19,albedo.r)*step(albedo.g,.12)*step(albedo.b,.05);
 float wave=sin(w.z*.39+w.x*.22)+.44*sin(w.x*2.+w.y*2.);
 float key=max(0.,dot(N,normalize(vec3(-.69,.82,.32))));
 float lit=clamp(.32+.41*key+.24*ao+.10*wave-.19*shadow,0.,1.);
 vec3 autumn=mix(vec3(.32,.14,.12),vec3(.99,.58,.028),smoothstep(.05,.69,lit));
 autumn=mix(autumn,vec3(1.3,1.,.16),smoothstep(.56,.94,lit));
 paint=mix(paint,autumn*(.62+.46*ao),leaf);
 if(albedo.b>.83&&albedo.r<.08&&albedo.g<.5)paint=albedo*.87+vec3(.09,.22,.25)*ao;
 float grain=sin(3.2*w.x+2.8*w.z+sin(w.y*.48));
 paint=mix(paint,mix(vec3(.12,.048,.13),vec3(.84,.38,.085),lit*lit)*(.96+.12*grain),bark);
 float hazeG=smoothstep(55.,198.,dist);
 if(dist>140.)paint=mix(paint,vec3(.45,.54,.85),.6);
 if(w.y< -159.&&albedo.b>.22&&albedo.g>.4&&albedo.r<.08)paint=vec3(.04,.58,.69)+.09*wave+vec3(.16,.24,.16)*pow(.5+.5*sin(w.z*2.+sin(w.x*1.4+time)+time*2.),5.);

 float sunG=exp(-length(normalize(-eye)-normalize(vec3(-.83,.15,-.5)))*2.7);
 paint+=vec3(1.,.5,.072)*sunG*(.32+key*.62);
 paint=mix(paint,mix(vec3(.49,.69,1.),vec3(1.,.72,.52),sunG),hazeG);
 vec3 rayG=normalize(-eye);
 float beam=pow(.5+.5*sin(rayG.x*52.-rayG.y*38.+sin(rayG.x*13.+time*.1)),8.);
 paint+=vec3(.9,.49,.08)*beam*sunG*.4*smoothstep(29.,96.,dist);
 paint*=mix(vec3(.48,.48,.76),vec3(1.),day);

 }
 if(blast.w>.08&&planetSize>10000.&&radius<10.&&dist>16.){
    float crack=abs(sin(6.*atan(delta.z+.001,delta.x+.001)+.89*sin(radius*2.4)+delta.y));
    paint+=vec3(1.,.47,.04)*blast.w*exp(-radius*.34)*exp(-crack*15.);
 }
 gl_FragColor=vec4(paint,1.);
   return;
 }`;
