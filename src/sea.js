import {arrivalFront,frontGLSL} from './breaker.js'
import {impression,runningInk} from './etching.js'
import {span,sheltered} from './atlas.js'
import {vapour} from './vapour.js'
import * as T from '../vendor/three.module.min.js'
import {uniforms as U,materials} from './light.js'

// Reconstruct world-space depth, intersect the view ray with the moving sea,
// then blend the submerged scene with the view from below the waterline.
const frag=`
varying vec2 uv0;
uniform sampler2D viewTex,depthTex,reflected,shade;
uniform highp sampler3D swell;
uniform mat4 inverseView,lightMatrix;
uniform vec3 eye,sun;
uniform vec4 walker,ripples[5],plunge;
uniform float time,level,surge,lake,night,phase,overcast;
const mat2 ROT=mat2(.8,.6,-.6,.8);
${vapour}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
${impression}
${runningInk}
${frontGLSL}
// Gravity waves. The caustic patterns in the stone shader are ray traced
// from this same height field. The shorter wave train travels obliquely.
vec4 water(vec2 q,float clock){
 return texture(swell,vec3(q,clock)/9.6+vec3(.5/128.,.5/128.,.5/96.));
}
vec3 train(vec2 q,float clock){
 vec3 a=water(q,clock).rgb-.501961;
 // Let capillary waves bunch in moving patches and flatten in the
 // lee. The longer wave train is still the one that casts caustics.
 vec2 flow=water(q*.341+vec2(.32,-.11)*clock,clock*.61).gb-.5;
 vec3 b=water(ROT*q*3.27+vec2(.14,-.056)*clock+.72*flow,clock*1.81).rgb-.501961;
 float patchiness=smoothstep(-.18,.26,flow.x+.62*flow.y);
 vec2 n=a.yz+(.33+.52*patchiness)*(b.yz*ROT)+.126*flow;
 return vec3(.138*(a.x+.174*b.x),n*.659);
}
float bore(vec2 q){
 if(surge<=.01)return influx(q).x;
 float west=sin((q.x-3.9*phase+1.2*sin(.47*q.y))*.72);
 float north=sin((q.y-6.4*phase+sin(.33*q.x))*.58);
 float crossing=smoothstep(107.,112.,phase);
 float peak=mix(west,north,crossing);
 float packet=sin(.37*q.x-.29*q.y-1.19*phase)+.57*cos(.53*q.y+.78*phase);
 peak*=.85+.145*packet;
 peak+=.15*sin(.46*q.x+.71*q.y+2.76*phase+packet);
 float chop=sin(dot(q,vec2(1.82,.61))-phase*5.4);
 return surge*(.165+.235*smoothstep(108.,115.,phase))*(peak+.41*peak*peak+.14*chop)+influx(q).x;
}
float sunlit(vec3 p){
 vec3 sc=(lightMatrix*vec4(p,1.)).xyz*.5+.5;
 vec2 edge=abs(sc.xy-.5);
 float edgeFade=smoothstep(.4,.497,max(edge.x,edge.y));
 float f=0.;
 for(int i=0;i<4;i++){
   vec2 o=vec2(float(i%2),float(i/2))-.5;
   f+=step(sc.z-.00045,texture2D(shade,sc.xy+o*.00079).r);
 }
 return mix(f*.25,.53,edgeFade)*(1.-night)*(1.-overcast*.81);
}
vec3 pos(vec2 uv,float z){
 vec4 p=inverseView*vec4(vec3(uv,z)*2.-1.,1.);
 return eye+p.xyz/p.w;
}
// Trace a short ray towards the opening over each nearby ledge. This
// grounds very small objects such as a shell or an individual chessman
// which the full-hall shadow map cannot resolve.
float grounding(vec3 p,vec3 n,vec2 uv,float dist){
 if(dist>6.8||n.y<.44)return 1.;
 vec3 axisX=inverseView[0].xyz,axisY=inverseView[1].xyz;
 vec3 forward=normalize(cross(axisY,axisX));
 float z=dot(p-eye,forward);
 float exposed=1.-smoothstep(-8.17,-6.18,level);
 vec3 light=normalize(mix(sun,vec3(.37,.54,-.87),exposed));
 vec3 delta=vec3(dot(light,axisX)/dot(axisX,axisX),dot(light,axisY)/dot(axisY,axisY),dot(light,forward));
 vec3 start=vec3((uv*2.-1.)*z,z);
 float obstruction=0.;
 float penumbra=.0021+.0029*z;
 for(int j=0;j<12;j++){
   float t=(.63+float(j))/12.;
   vec3 samplePt=start+delta*(.008+.221*t*t);
   vec2 hit=samplePt.xy/samplePt.z*.5+.5;
   if(any(lessThan(hit,vec2(0.)))||any(greaterThan(hit,vec2(1.))))break;
   float sceneZ=texture2D(depthTex,hit).r;
   float w=inverseView[3].w+(2.*sceneZ-1.)*inverseView[2].w;
   float gap=samplePt.z-1./w;
   float weight=smoothstep(penumbra,penumbra+.009,gap)*(1.-smoothstep(.09,.29,gap));
   // An isolated crossing can be a single thin antenna or net strand.
   // A penumbra forms only where consecutive samples agree.
   obstruction+=weight*(1.-t*t);
 }
 float occluded=smoothstep(.58,4.62,obstruction);
 return 1.-occluded*.373*smoothstep(.44,.88,n.y)*(1.-smoothstep(2.91,6.8,dist));
}
// Short-range obscurance complements the coarser baked light fields.
// Neighbour samples come from the original opaque pass.
float contact(vec3 p,vec3 n,vec2 uv,float dist){
 vec2 size=vec2(textureSize(depthTex,0));
 vec2 r=vec2(.496,.868);
 float radius=clamp(dist*.075,.27,1.35);
 float stride=clamp(size.y*.6*radius/dist,4.,47.);
 float ao=0.;
 for(int j=0;j<10;j++){
   float t=(float(j)+1.)*.1;
   r=mat2(-.73737,.67549,-.67549,-.73737)*r;
   vec2 q=uv+r*(1.+t*t*stride)/size;
   if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))continue;
   vec3 d=pos(q,texture2D(depthTex,q).r)-p;
   float len=length(d);
   float align=clamp((dot(d,n)-.012)/max(.025,len)-.055,0.,1.);
   ao+=align*(1.-smoothstep(.05*radius,radius,len));
 }
 float proximity=(1.-smoothstep(2.47,5.93,dist));
 float shade=min(.31+proximity*.17,ao*(.113+proximity*.082));
 return (1.-shade*(1.-smoothstep(17.,39.,dist)))*grounding(p,n,uv,dist);
}
float spume(vec2 q,float clock,float gradient){
 vec3 dis=water(q*1.52,clock*.53).rgb;
 vec2 p=q*4.7+dis.yz*1.73;
 float t=noise(p+clock*.34);
 float c=noise(ROT*p*3.16+clock*.52);
 float v=noise(p*9.38-vec2(1.,.7)*clock);
 float cells=abs(t*.87+c*.42+v*.21-.78);
 float lacy=1.-smoothstep(.012,.099+.045*v,cells);
 return mix(lacy*.73+v*.27,.49,smoothstep(1.,4.,gradient));
}
// Ribbons of entrained air. Stretch the advection field along the flood,
// then tear its edges with capillary ripples at two different scales.
float lace(vec2 q,float clock,float footprint,float north){
 vec2 axis=normalize(vec2(north-1.,north));
 vec2 p=vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x)));
 p.x-=clock*.64;
 vec2 d=water(p*.486,clock*.27).yz-.5;
 p.y+=.73*d.x+.34*sin(p.x*.86+.83*d.y);
 float trail=noise(p*vec2(.491,1.59)+d*.68);
 float torn=noise(p*vec2(2.21,5.97)+3.*d);
 float vein=abs(trail+.115*torn-.57);
 float streak=1.-smoothstep(.016,.095,vein);
 return streak*smoothstep(.21,.69,torn)*(1.-smoothstep(.73,3.6,footprint));
}
// Reconstruct narrow high-contrast edges along the local tangent.
float luma(vec3 c){return dot(c,vec3(.257,.655,.088));}
vec3 softEdge(vec3 base,vec2 uv){
 vec2 pixel=1./vec2(textureSize(viewTex,0));
 vec2 q=pixel*.72;
 float nw=luma(textureLod(viewTex,uv-q,0.).rgb);
 float ne=luma(textureLod(viewTex,uv+vec2(q.x,-q.y),0.).rgb);
 float sw=luma(textureLod(viewTex,uv+vec2(-q.x,q.y),0.).rgb);
 float se=luma(textureLod(viewTex,uv+q,0.).rgb);
 float m=luma(base);
 float lo=min(min(min(nw,ne),min(sw,se)),m),hi=max(max(max(nw,ne),max(sw,se)),m);
 if(hi-lo<max(.077,.161*hi))return base;
 vec2 d=vec2(nw+ne-sw-se,sw+nw-se-ne)*vec2(-1.,1.);
 float minor=min(abs(d.x),abs(d.y));
 d=clamp(d/(minor+.025*(nw+ne+sw+se)+.005),-5.,5.)*pixel;
 vec3 narrow=.5*(textureLod(viewTex,uv+d*.167,0.).rgb+textureLod(viewTex,uv-d*.167,0.).rgb);
 vec3 wide=(textureLod(viewTex,uv+d*.5,0.).rgb+textureLod(viewTex,uv-d*.5,0.).rgb)*.25+.5*narrow;
 float y=luma(wide);
 return mix(base,y<lo||y>hi?narrow:wide,.82);
}
vec3 diffusion(vec2 uv){
 // Two broad kernels in the same mip pyramid approximate light scattered
 // inside the eye. Keep the very dark passages of the House dark.
 float lod=log2(max(24.,float(textureSize(viewTex,0).y)*.044));
 vec2 r=vec2(.0065,.0116);
 vec3 soft=textureLod(viewTex,uv,lod-1.67).rgb*.32;
 soft+=(textureLod(viewTex,uv+vec2(r.x,0.),lod).rgb+
        textureLod(viewTex,uv-vec2(r.x,0.),lod).rgb+
        textureLod(viewTex,uv+vec2(0.,r.y),lod).rgb+
        textureLod(viewTex,uv-vec2(0.,r.y),lod).rgb)*.119;
 soft+=textureLod(viewTex,uv,lod+1.27).rgb*.204;
 return soft*smoothstep(.467,.91,luma(soft));
}
void main(){
 vec2 uv=uv0;
 float sceneZ=texture2D(depthTex,uv).r;
 vec3 p=pos(uv,sceneZ);
 vec3 r=normalize(p-eye);
 vec4 plate=textureLod(viewTex,uv,0.);
 vec3 scene=softEdge(plate.rgb,uv),color=scene;
 float distToScene=length(p-eye);
 float clock=time*(1.-.57*lake);
 vec3 right=normalize(dFdx(r)),up=normalize(dFdy(r));
 float pixelAngle=length(dFdy(r));
 float depth=level-p.y;
 float amplitude=mix(.94+surge*1.24,.23,lake);
 float cameraHeight=level<=-8.?99.:eye.y-level;
 vec3 plane=cross(dFdx(p),dFdy(p));
 if(distToScene<39.&&dot(plane,plane)>1.e-15&&p.y>level-.015){
   color*=contact(p,normalize(plane),uv,distToScene);
 }
 float wet=depth;
 bool waterInk=false;
 if(abs(depth)<.97+front.w+.84*step(.001,front.w)&&level>-8.){
   wet+=water(p.xz,clock).r*amplitude*.138-.069*amplitude;
   if(surge>.01||front.w>0.)wet+=bore(p.xz);
 }
 // The first wave can hide still-dry paving behind it. Search for
 // the first hit before masking by the water depth at the back of the ray.
 float first=-1.;
 if(front.w>0.&&cameraHeight>0.&&level>-8.){
    float bound=1.21*front.w+(front.x<0.?max(.0,.16-level):.0)+.93*surge+.035;
    // A tall crest may be above the viewer. Include rays on either
    // side of the horizon, bounded by the maximum possible crest.
    float start=r.y<-.0001?max(.035,(cameraHeight-bound)/-r.y):.035;
    float limit=r.y<-.0001?(cameraHeight+.93*surge+.41)/-r.y:(bound-cameraHeight)/max(r.y,.0001);
    float end=min(min(distToScene,limit),start+49.);
    if(end>start){
       // Use the same near-biased spacing regardless of the distance
       // to the backdrop. A pier behind a wave cannot change its outline.
       float a=start,previous=start;
       float gap=cameraHeight+r.y*a-bore(eye.xz+r.xz*a),lastGap=gap;
       for(int i=1;i<=36;i++){
          float k=float(i)/36.;
          float b=min(end,start+min(limit-start,49.)*(k*k));
          float nextGap=cameraHeight+r.y*b-bore(eye.xz+r.xz*b);
          // A grazing ray can enter and leave a crest between samples.
          // Interpolate the vertex of a local trough in ray clearance,
          // then check it against the height field before accepting a hit.
          if(gap<lastGap&&gap<nextGap&&gap<.74){
             float l=a-previous,h=b-a;
             float down=(lastGap-gap)/l,up=(nextGap-gap)/h;
             float tip=a+.5*(down*h-up*l)/(up+down);
             if(cameraHeight+r.y*tip<=bore(eye.xz+r.xz*tip)){
                b=tip;a=previous;nextGap=0.;
             }
          }
          if(nextGap<=0.){
             for(int j=0;j<9;j++){
                float mid=.5*(a+b);
                if(cameraHeight+r.y*mid>bore(eye.xz+r.xz*mid))a=mid;else b=mid;
             }
             first=.5*(a+b);
             wet=max(wet,min(distToScene-first,.31));
             break;
          }
          if(b>=end)break;
          previous=a;a=b;lastGap=gap;gap=nextGap;
       }
    }
 }
 if(cameraHeight<0.){
   float d=min(distToScene,-cameraHeight/max(.0001,r.y));
   vec3 surface=eye+r*d;
   vec3 fog=mix(vec3(.041,.295,.313),vec3(.052,.206,.24),lake);
   fog*=.38+.62*exp(-abs(cameraHeight)*.13);
   vec3 absorb=exp(-vec3(.234,.079,.061)*d);
   vec3 bent=scene*vec3(.77,1.04,.974);
   if(engraved>.5&&plate.a>.018&&p.y<level)
     bent=printPlate(uv,scene,plate.a,sceneZ,distToScene,hash(gl_FragCoord.xy));
   vec2 waterCoord=surface.xz;
   if(p.y>level&&r.y>0.){
     vec2 ripple=train(waterCoord,clock).yz*amplitude;
     vec2 bend=vec2(dot(right.xz,ripple),dot(up.xz,ripple));
     vec2 glass=clamp(uv+bend*.36,.001,.999);
     if(pos(glass,texture2D(depthTex,glass).r).y>level)bent=textureLod(viewTex,glass,0.).rgb;
     float escape=smoothstep(.56,.694,r.y+dot(r.xz,ripple)*.91);
     bent=mix(fog*1.45+vec3(.09,.19,.16)*water(waterCoord,clock).a,bent,escape);
   }
   color=mix(fog,bent,absorb);
   float rays=0.;
   vec3 dir=normalize(vec3(.36,1.,-.264));
   for(int i=0;i<6;i++){
     vec3 sampleP=eye+r*min(d,13.)*(float(i)+.42)/6.;
     vec2 footprint=sampleP.xz+dir.xz*(level-sampleP.y);
     float beam=water(footprint,clock).a;
     rays+=beam*beam;
   }
   color+=vec3(.074,.184,.147)*rays*.17*(.48+.78*r.y*r.y);
   color+=vec3(.32,.61,.49)*pow(max(dot(r,dir),0.),15.)*exp(.077*cameraHeight);
   color*=1.-.7*night;
   if(engraved>1.5&&plate.a>.018){
      float gloom=clamp(luma(color),0.,1.);
      color=mix(vec3(.069,.062,.058),vec3(.958,.935,.86),gloom);
      color+=.067*(hash(gl_FragCoord.xy)-.5);
      waterInk=true;
   }
 }else if(first>0.||(r.y<-.0001&&wet>0.&&level>-8.)){
   float dist=first>0.?first:cameraHeight/-r.y;
   vec3 sea=eye+r*dist;
   // Start at the crest bound and search towards the first crossing.
   if(first<0.&&surge>.01){
     float top=surge*.89;
     float nearD=max(.025,(cameraHeight-top)/-r.y);
     float farD=(cameraHeight+top)/-r.y;
     float stepD=(farD-nearD)*.11111111;
     float a=nearD,b=farD;
     for(int i=0;i<9;i++){
        float x=nearD+(1.+float(i))*stepD;
        if(cameraHeight+r.y*x<=bore(eye.xz+r.xz*x)){a=x-stepD;b=x;break;}
     }
     for(int i=0;i<4;i++){
       float x=.5*(a+b);
       if(cameraHeight+r.y*x>bore(eye.xz+r.xz*x))a=x;else b=x;
     }
     dist=.5*(a+b);
     sea=eye+r*dist;
   }
   vec2 q=sea.xz;
   float breaker=influx(q).y;
   vec2 sweep=front.xy*breaker;
   vec3 w=train(q-sweep*.48,clock)*amplitude;
   float chop=bore(q);
   vec2 slope=w.yz;
   if(surge>.01||front.w>0.)slope+=vec2(bore(q+vec2(.078,0.))-chop,bore(q+vec2(0.,.078))-chop)/.078;
   // A footprint stays where the foot landed. Its expanding wave
   // changes reflection and refraction, then dies away independently.
   float trail=0.,froth=0.;
   if(walker.w>=0.&&dist<14.){
     for(int j=0;j<5;j++){
        vec4 stepInfo=ripples[j];
        float age=time-stepInfo.z;
        if(age<0.||age>1.48||stepInfo.w==0.)continue;
        vec2 dir=q-stepInfo.xy;
        float radius=length(dir);
        float broken=.039*sin(4.1*dir.x+3.47*dir.y+clock)+.058*noise(q*4.6);
        float front=radius-.08-age*(1.81-.29*age)+broken;
        float amp=stepInfo.w*exp(-12.*front*front-1.98*age)*smoothstep(0.,.068,age);
        float ring=front*27.+.83*sin(6.*dir.x+3.*dir.y);
        slope+=.167*amp*cos(ring)*dir/max(radius,.01);
        trail+=amp*smoothstep(.38,1.,sin(ring));
     }
     // The cavity closes behind a swimmer. A wider broken crest
     // travels ahead while patches of air drift apart at the centre.
     float age=time-plunge.z;
     if(plunge.w>0.&&age>=0.&&age<2.15){
        vec2 dir=q-plunge.xy;
        float d=length(dir);
        float cells=noise(dir*5.3+vec2(.43,-.29)*age);
        float edge=d-.25-age*(2.74-.54*age)+.34*(cells-.5);
        float strength=plunge.w*exp(-1.49*age);
        float front=exp(-9.*edge*edge);
        slope+=dir/max(.03,d)*strength*front*(.72*cos(14.*edge)+.38*cells);
        float bubbles=noise(dir*18.43+cells+age);
        float pool=1.-smoothstep(.31,.91+age*.94,d+.28*cells);
        froth=strength*(.72*front+pool*1.16)*smoothstep(.23,.91,.62*bubbles+.7*cells);
        trail+=.55*front*strength*bubbles;
     }
   }
   float incidence=max(abs(r.y),breaker*.65);
   float footprint=dist/(max(.036,incidence)*22.);
   slope*=1./(1.+.59*footprint);
   vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
   vec2 offset=-vec2(dot(right,n-vec3(0,1,0)),dot(up,n-vec3(0,1,0)));
   float cosV=clamp(dot(-r,n),0.,1.);
   float fresnel=.043+.957*pow(1.-cosV,4.36);
   vec2 glass=clamp(uv+offset*.32*smoothstep(0.,.44,wet),.002,.998);
   vec3 bed=pos(glass,texture2D(depthTex,glass).r);
   // Close to the surface a floating object can lie in a trough below
   // mean sea level. Check its own waterline before refracting it.
   float boundary=level+chop;
   if(dist<2.5&&abs(bed.y-boundary)<.083)
      boundary+=min(0.,amplitude*.138*(water(bed.xz,clock).r-.5)-.003);
   if(bed.y>boundary||length(bed-eye)<dist-.08){glass=uv;bed=p;}
   vec3 submerged=textureLod(viewTex,glass,0.).rgb;
   float column=clamp(length(bed-sea),0.,20.);
   float lit=sunlit(sea);
   vec3 blue=mix(vec3(.047,.349,.36),vec3(.019,.107,.124),lake);
   float north=smoothstep(107.,112.,phase);
   float pewter=(1.-north)*surge;
   float wash=smoothstep(46.,67.,phase)*(1.-smoothstep(80.,92.,phase))*(1.-night)*(1.-lake);
   blue=mix(blue,vec3(.146,.265,.284),pewter);
   blue*=.73+.54*lit;
   blue*=1.-.74*night;
   vec3 absorb=exp(-vec3(.67,.239,.193)*column);
   vec3 through=mix(blue,submerged*vec3(.72,.97,.942),absorb);
   through=mix(through,vec3(luma(through))*.92+vec3(.013,.039,.056),
      .53*pewter+.48*wash*(1.-smoothstep(.35,1.34,column)));
   vec2 shift=vec2(uv.x,1.-uv.y)+offset*vec2(-.31,.61);
   vec3 ref=texture2D(reflected,clamp(shift,.002,.998)).rgb;
   float specular=mix(.236,.37,lake)+.064*wash;
   ref*=1.-.137*lake;
   color=mix(through,ref,specular+(1.-specular)*fresnel);
   vec3 h=normalize(sun-r);
   float glint=max(0.,dot(n,h));
   color+=vec3(1.,.874,.63)*lit*(1.37*pow(glint,480.)+.137*pow(glint,42.));
   float whiteWater=0.,spray=0.;
   if(lake<.5){
     float shore=1.-smoothstep(.0,.125+surge*.35,wet);
     float crest=smoothstep(.064,.44,chop+1.74*w.x)*surge;
     float foam=spume(q,clock,footprint);
     float band=.56+.44*cos(wet*47.+w.x*69.+clock*.85);
     float rim=smoothstep(.11,.87,shore)*(.087+.33*band+.42*foam);
     float fringe=.5+.5*noise(7.2*q+clock*.43);
     float air=crest*(.23+foam*1.33)+rim*fringe;
     air+=.18*foam*foam*(1.-smoothstep(.0,.27,wet))*fringe;
     if((surge+wash)>.01&&footprint<3.6){
       float filaments=lace(q,clock,footprint,north);
       air+=filaments*(.377*wash+surge*(.19+.25*north+crest*.74))*(.51+foam*1.11);
     }
     air+=surge*foam*foam*(.22+.28*north)*fringe;
     if(breaker>.001){
        float laceEdge=noise(q*3.41-sweep*1.91+clock*.71);
        float fray=noise(q*14.79-front.xy*phase*6.);
        float roll=noise(vec2(dot(q,front.xy)*3.1-phase*4.,dot(q,front.yx)*1.89+clock));
       air+=breaker*(.076+.71*foam+.37*fray+.29*laceEdge+.72*roll*roll);
       air+=smoothstep(.67,.93,breaker)*smoothstep(.4,.91,fray+.21*roll)*.65;
        crest=max(crest,breaker);
     }
     vec3 pearl=mix(vec3(.61,.738,.719),vec3(1.,.976,.86),lit);
     pearl=mix(pearl,vec3(.944,1.,1.),.47*surge*north);
     whiteWater=clamp(air,0.,1.);spray=crest;
     color=mix(color,pearl*(1.-night*.74),clamp(air,0.,.93));
   }
   color+=vec3(.165,.188,.18)*trail*(1.-.7*night);
   whiteWater=max(whiteWater,min(1.,froth));
   color=mix(color,vec3(.88,.963,1.)*(1.-.67*night),min(.93,froth));
   color=mix(color,ref,smoothstep(37.,102.,dist));
   if(engraved>1.5){
     float foot=dist*pixelAngle/max(.069,incidence);
     color=inkSea(color,q-sweep*.48,slope,clock,chop,spray,whiteWater,trail,amplitude,foot,hash(gl_FragCoord.xy));
     waterInk=true;
   }
 }
 // A contact shadow belongs on the paving. Submerged knees and shoes
 // are depth samples behind the water and must not darken the foam.
 if(walker.w>=0.&&walker.y>=level-.14){
    vec3 local=p-walker.xyz;
    float spot=dot(local.xz,local.xz);
    if(abs(local.y)<.14)color*=1.-.51*exp(-spot*6.4);
 }
 float grain=hash(gl_FragCoord.xy);
 if(waterInk){
   gl_FragColor=vec4(vapourAlong(color,eye,r,distToScene,.29+.42*grain),1.);return;
 }
 if(engraved>.5&&plate.a>.018&&cameraHeight>=0.&&!(r.y<-.0001&&wet>0.&&level>-8.)){
   color=printPlate(uv,color,plate.a,sceneZ,distToScene,grain);
   color=vapourAlong(color,eye,r,distToScene,.29+.42*grain);
   gl_FragColor=vec4(color,1.);return;
 }
 if(cameraHeight>0.)color=vapourAlong(color,eye,r,distToScene,.29+.42*grain);
 vec3 gleam=diffusion(uv);
 color+=gleam*(1.-color*.84)*vec3(.161,.147,.116)*smoothstep(-.07,.32,cameraHeight);
 color=(color-.42)*1.114+.43;
 color+=vec3(.027,.014,-.008)*max(0.,color.r-.45);
 color*=1.-.29*pow(length(uv-.5)*1.39,2.8);
 gl_FragColor=vec4(color+(grain-.5)*.018,1.);
}
`
// Avoid redrawing the House upside down when the view is fully above
// the horizon, or when an unbroken stretch of paving hides the sea.
export function needsReflection(cam,tide,h){
 if(cam.position.y<=tide.height||tide.height<=-8)return false
 if(cam.rotation.order==='YXZ'&&cam.rotation.x>cam.fov*Math.PI/360+.02)return false
 if(h&&sheltered(h.kind)&&cam.position.y>=.47&&cam.position.y<3.1&&tide.height<-.82){
   const r=Math.max(Math.abs(cam.position.x-span*h.x),Math.abs(cam.position.z-span*h.z))
   if(r<14.12)return false
 }
 return true
}
// Long, thin groups like panels and stair planting have very loose bounding
// spheres. Cull against their boxes too, and reject entirely submerged
// groups in the mirror. This leaves the normal and shadow passes intact.
const box=new T.Box3()
export function outsidePass(m,frustum,mirrorLevel=null){
 if(m.material===materials.fish)return mirrorLevel!==null
 // A wing joint can be off-screen while the attached primaries are visible.
 if(!m.frustumCulled||!m.isMesh||m.children.length)return false
 const source=m.isInstancedMesh?m:m.geometry
 if(!source.boundingBox)source.computeBoundingBox()
 box.copy(source.boundingBox).applyMatrix4(m.matrixWorld)
 if(m.material===materials.kelp)box.expandByVector(plantMotion)
 else if(m.material===materials.botany)box.expandByScalar(.32)
 if(mirrorLevel!==null&&box.max.y<mirrorLevel-.04)return true
 return !frustum.intersectsBox(box)
}
const plantMotion=new T.Vector3(1.82,.91,1.82)
export function sea(renderer,scene,cam){
 const view=new T.WebGLRenderTarget(10,10,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 view.depthTexture=new T.DepthTexture(10,10,T.UnsignedIntType)
 const mirror=new T.WebGLRenderTarget(10,10)
 const reflection=cam.clone(),inv=new T.Matrix4()
 const uniforms={...U,viewTex:{value:view.texture},depthTex:{value:view.depthTexture},reflected:{value:mirror.texture},
    inverseView:{value:inv},eye:{value:cam.position},surge:{value:0}}
 const screen=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,
   vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:frag})))
 function resize(w,h){view.setSize(w,h);mirror.setSize(Math.ceil(w*.56),Math.ceil(h*.56))}
 const hidden=[],frustum=new T.Frustum(),clip=new T.Matrix4()
 function pass(target,camera,waterline=null){
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   scene.traverseVisible(m=>{
     if(outsidePass(m,frustum,waterline)){m.visible=false;hidden.push(m)}
   })
   renderer.setRenderTarget(target)
   renderer.render(scene,camera)
   for(const m of hidden)m.visible=true
   hidden.length=0
 }
 function draw(tide,h){
   U.front.value.fromArray(arrivalFront(h,U.phase.value))
   U.level.value=tide.height;uniforms.surge.value=tide.surge
   scene.updateMatrixWorld()
   if(needsReflection(cam,tide,h)){
     reflection.copy(cam)
     reflection.position.y=2*tide.height-cam.position.y
     reflection.rotation.set(-cam.rotation.x,cam.rotation.y,0,'YXZ')
     U.mirror.value=1
     pass(mirror,reflection,tide.height)
     U.mirror.value=0
   }
   pass(view,cam)
   inv.copy(cam.matrixWorld).setPosition(0,0,0).multiply(cam.projectionMatrixInverse)
   renderer.setRenderTarget(null);renderer.render(screen,camera)
 }
 return {resize,draw}
}
