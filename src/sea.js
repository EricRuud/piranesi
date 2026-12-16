import {circuit} from './rays.js'
import {temporal} from './temporal.js'
import {poolLight} from './highwater.js'
import {roseLight} from './rose.js'
import {prismAir} from './prism.js'
import {shoalPath} from './ribcage.js'
import {rise} from './vertical.js'
import {inView} from './frame.js'
import {wetStone} from './squall.js'
import {lucent} from './medusa.js'
import {aqueduct} from './aqueduct.js'
import {waterAt} from './river.js'
import {cascade} from './cistern.js'
import {breakwater} from './breakwater.js'
import {size,floodGLSL} from './basin.js'
import {impression,runningInk,elevation} from './etching.js'
import {span,sheltered} from './atlas.js'
import {vapour,sunlight} from './vapour.js'
import {moonDirection} from './moon.js'
import * as T from '../vendor/three.module.min.js'
import {uniforms as U,materials} from './light.js'

// Reconstruct world-space depth, intersect the view ray with the moving sea,
// then blend the submerged scene with the view from below the waterline.
const frag=`
${shoalPath}
${circuit}
varying vec2 uv0;
uniform highp sampler2D viewTex,depthTex,reflected,shade;
uniform highp sampler3D swell;
uniform mat4 inverseView,lightMatrix;
uniform vec3 eye,sun;
uniform vec4 walker,ripples[5],plunge;
uniform float time,level,surge,lake,night,phase,overcast,poolDepth,lamp;
${elevation}
const mat2 ROT=mat2(.8,.6,-.6,.8);
${sunlight}
${vapour}
${moonDirection}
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
${floodGLSL}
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
float bore(vec2 q){return flood(q).r;}
float sunlit(vec3 p){
 vec3 sc=(lightMatrix*vec4(p,1.)).xyz*.5+.5;
 vec2 edge=abs(sc.xy-.5);
 float edgeFade=smoothstep(.4,.497,max(edge.x,edge.y));
 float f=0.;
 for(int i=0;i<4;i++){
   vec2 o=vec2(float(i%2),float(i/2))-.5;
   f+=step(sc.z-.00045,texture2D(shade,sc.xy+o*.00079).r);
 }
 return cloudSun(p)*mix(f*.25,.53,edgeFade)*(1.-night)*(1.-overcast*.81);
}
// Integrate the illuminated length of air in front of the first visible
// surface. The same shadow map cuts the shafts off at lintels and statues.
// The lower layer gathers along the surface, thinning with height and wind.
vec3 hallAir(vec3 base,vec3 ray,float end){
 if(night>.5||end<.08)return base;
 float reach=min(end,47.);
 float stepSize=reach/16.;
 vec3 start=(lightMatrix*vec4(eye,1.)).xyz*.5+.5;
 vec3 advance=mat3(lightMatrix)*ray*.5;
 float haze=0.,bands=0.,glow=0.,windowLight=0.;
 float slant=pow(max(0.,dot(ray,sun)),4.);
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.0058388))));
 for(int i=0;i<16;i++){
    float d=stepSize*(float(i)+jitter);
    vec3 p=eye+d*ray;
    vec3 sc=start+advance*d;
    float edge=max(abs(sc.x-.5),abs(sc.y-.5));
    float beam=step(sc.z-.00019,texture2D(shade,sc.xy).r)*(1.-smoothstep(.423,.494,edge));
    float bright=beam>0.?beam*cloudSun(p):0.;
    if(lake>.5&&bright>0.&&p.y<32.)windowLight+=bright*lancets(p);
    float high=p.y-level;
    float wisp=0.;
    if(level>-.81&&high<4.6&&high>-.5){
       vec2 q=p.xz+time*vec2(.31,-.115);
       float veil=texture(cloud,vec3(q*vec2(.023,.052),.41+.12*high)).r;
       float sheet=1.-smoothstep(.16,1.29+veil*3.36+lake*1.54,high);
       wisp=(.14+1.65*veil+.23*lake)*sheet*smoothstep(1.6,8.,d);
    }
    haze+=wisp;
    glow+=bright*wisp;
    bands+=bright*(1.-smoothstep(18.,47.,d));
 }
 // A slow front can occupy the next hall while the near arch is
 // still clear. Integrate in world space so passing through a doorway
 // or turning on the spot never resets the weather.
 float path=min(end,96.);
 float vapourDepth=0.;
 // Fixed intervals keep the part in front of a silhouette identical
 // to that in front of the wall behind it. Only the last is partial.
 for(int i=0;i<12;i++){
    float a=float(i)*8.;
    float lengthInAir=min(8.,path-a);
    if(lengthInAir<=0.||lake>.5)break;
    float d=a+.5*lengthInAir;
    vec3 p=eye+d*ray;
    vec2 wind=mistWind(p);
    float mass=seaMist(wind,p.y);
    if(mass>.0){
       float tuft=texture(cloud,vec3(wind*.026,.49+.18*sin(.33*p.y+.019*wind.x))).r;
       vapourDepth+=lengthInAir*mass*(.56+2.4*tuft)*smoothstep(1.,15.,d);
    }
 }
 float rolling=vapourDepth*.075*(1.-.92*lantern);
 float clear=pow(path*(.0046+.0022*overcast+.008*low+.007*smoothstep(16.,30.,eye.y)),1.64);
 // Lose the outermost bay gently in the horizon. Leave the sky
 // above the vaults clear even on very long rays.
 float horizon=1.-smoothstep(.095,.55,ray.y);
 clear*=1.-smoothstep(112.,182.,end)*(1.-horizon);
 clear+=2.3*smoothstep(68.,115.,end)*horizon;
 float highSun=sunlightAtHeight(eye);
 if(lantern>.5){
    clear=pow(path*(.0047+.006*overcast),1.64)+1.94*smoothstep(72.,125.,end)*horizon;
    base+=.139*solarWhite()*(1.-highSun)*smoothstep(59.,83.,eye.y)*smoothstep(.33,.92,base.r);
 }
 vec3 distanceLight=mix(vec3(.892,.907,.91),vec3(.73,.818,.85),smoothstep(.08,2.2,rolling));
 // Keep the azure openings distinct from the white arcade. The actual
 // cloud belt is drawn over both by vapourAlong.
 distanceLight=mix(distanceLight,vec3(.215,.57,.86),highSun*(1.-.82*overcast));
 clear*=1.-.96*highSun*smoothstep(150.,177.,end);
 // Long views in the western courts need a continuous depth cue. The
 // sky itself has clear depth, so distant stone can fade independently.
 if(lantern>.5&&eye.x< -339.){
    float west=smoothstep(339.,407.,-eye.x);
    float stone=1.-step(.999999,texture2D(depthTex,uv0).r);
    float range=pow(end*(.0037+.003*overcast),1.66);
    float fade=smoothstep(166.,238.,end);
    clear=mix(clear,stone*(range+.96*fade)+.08*horizon,west);
    distanceLight=mix(distanceLight,mix(vec3(.308,.544,.812),vec3(.931,.953,.987),slant),west*highSun);
 }
 distanceLight=mix(distanceLight,mix(vec3(.55,.56,.701),vec3(1.,.713,.49),slant),dusk()*highSun);
 float recess=1.-exp(-clear-rolling);
 base=mix(base,distanceLight,recess);
 float density=1.-exp(-stepSize*haze*(.017+.043*lake+.019*low));
 vec3 fog=mix(vec3(.764,.844,.876),vec3(.515,.649,.681),lake);
 base=mix(base,fog,density);
 float sunPath=stepSize*(bands+glow*2.1)*(.011+.014*slant)*(1.-.77*overcast);
 // Above the bank there are fewer suspended droplets. Preserve the
 // silhouette of the far colonnade, except when looking into the sun.
 sunPath*=mix(1.,.28+.43*slant+.18*dusk(),highSun);
 sunPath+=stepSize*(.036*windowLight+lake*.008*bands);
 vec3 light=solarWhite()*(1.-exp(-sunPath*1.22));
 return base+(1.-.84*base)*light;
}
${roseLight}
${prismAir}
vec3 airTo(vec3 base,vec3 ray,float end,float grain){
 if(poolDepth>0.){
    float path=min(end,poolDepth/max(.001,ray.y));
    return mix(base*vec3(.47,.95,1.),vec3(.036,.31,.41),1.-exp(-.17*path));
 }
 vec3 air=lanternAir(hallAir(base,ray,end),ray,end,grain);
 air=prismDust(air,ray,end);
 return vapourAlong(air,eye,ray,end,.29+.42*grain);
}
vec3 relativePoint(vec2 uv,float z){
 vec4 p=inverseView*vec4(vec3(uv,z)*2.-1.,1.);
 return p.xyz/p.w;
}
vec3 pos(vec2 uv,float z){return eye+relativePoint(uv,z);}
// Project a direction relative to the eye using the orthogonal
// columns of the inverse perspective transform. The mirror is a
// reflected eye, so reverse world Y before projection and image Y
// afterwards. A flat surface lands at the original pixel exactly.
vec2 screenRay(vec3 d){
 vec3 x=inverseView[0].xyz,y=inverseView[1].xyz;
 float z=max(.001,dot(d,normalize(cross(y,x))));
 vec3 lateral=d/z-inverseView[3].xyz;
 return .5+.5*vec2(dot(lateral,x)/dot(x,x),dot(lateral,y)/dot(y,y));
}
// Dispersion in water. The middle wavelength already found the bed.
// Trace the other two with their own indices and the refined path length.
// Suppress splitting where a tap would jump across a dry silhouette.
vec3 throughWater(vec2 glass,vec3 hit,vec3 ray,vec3 n,float travel,float mip){
 vec3 mid=textureLod(viewTex,glass,mip).rgb;
 vec3 incident=hit-eye;
 vec2 ref=screenRay(incident+refract(ray,n,.7502)*travel);
 vec2 red=screenRay(incident+refract(ray,n,.7522)*travel)-ref;
 vec2 blue=screenRay(incident+refract(ray,n,.7463)*travel)-ref;
 vec2 screen=vec2(textureSize(viewTex,0));
 float scale=min(1.,1.52/max(.001,length(screen*blue)));
 vec2 a=glass+red*scale,b=glass+blue*scale;
 float z=textureLod(depthTex,glass,0.).r;
 float change=max(abs(z-textureLod(depthTex,a,0.).r),abs(z-textureLod(depthTex,b,0.).r));
 float split=1.-smoothstep(.025,.105,change/max(1.e-6,1.-z));
 vec3 rgb=vec3(textureLod(viewTex,a,mip).r,mid.g,textureLod(viewTex,b,mip).b);
 return mix(mid,rgb,split);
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
${wetStone}
// Short-range obscurance complements the coarser baked light fields.
// Neighbour samples come from the original opaque pass.
float contact(vec3 p,vec3 n,vec2 uv,float dist){
 vec2 size=vec2(textureSize(depthTex,0));
 vec2 r=vec2(.496,.868);
 float radius=clamp(dist*.075,.27,1.35+lantern*1.42);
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
 return (1.-shade*(1.-smoothstep(17.+lantern*23.,39.+lantern*37.,dist)))*grounding(p,n,uv,dist);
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
// Follow a particle upstream through a locally affine current. The
// Jacobian supplies the curvature where the two sides of a pier part.
// Bound the second-order term near a breaking lip, where a long trace
// could otherwise cross through the dry face of a jamb.
vec2 backtrace(vec2 q,vec2 v,vec2 turn,float t){
 vec2 curve=t*turn;
 return q-t*(v-.5*curve/(1.+length(curve)));
}
float bubbles(vec2 p,float clock,float width){
 vec2 shift=water(p*1.19,clock*.23).yz-.5;
 vec2 cell=p+shift*.144;
 float cluster=noise(cell*3.13+clock*.16);
 float bead=noise(cell*15.47-clock*.28);
 float tear=noise(ROT*cell*vec2(6.2,2.73)+vec2(-.226,.311)*clock);
 float drain=abs(.63*cluster+.37*tear-.49);
 float web=1.-smoothstep(.014,.086+.032*bead,drain);
 float mask=.39*bead+.29*cluster+.17*tear+.15*web;
 return mix(mask,.478,smoothstep(.58,2.35,width));
}
float luma(vec3 c){return dot(c,vec3(.257,.655,.088));}
// A narrow source reflected in a moving facet. Integrate the highlight
// over an approximate pixel footprint, spreading its energy at distance.
float glimmer(vec3 n,vec3 ray,vec3 source,float width,float variance){
 vec3 h=normalize(source-ray);
 vec3 miss=h-n;
 float spread=width+variance;
 return exp2(-dot(miss,miss)/spread)*(width/spread);
}
vec3 glitter(vec3 sea,vec3 ray,vec2 slope,vec3 broad,vec3 ref,float lit,float clock,
             float foot,float amplitude,float foam){
 // The short ripples ride on the same motion as the blue engraved lines.
 // Sample them in metres so a turning camera never carries the flecks.
 vec2 q=sea.xz;
 vec4 orbit=textureLod(drift,vec3(q,clock)/9.6+vec3(.5/128.,.5/128.,.5/96.),0.);
 float resolve=1.-smoothstep(.008,.083,foot);
 vec2 carried=q-.12814*(orbit.xy-.50196);
 vec2 ripple=water(ROT*carried*6.73,clock*2.09).gb-.502;
 float closeUp=1.-smoothstep(.002,.019,foot);
 vec2 fine=water((carried*ROT)*18.7,clock*2.73).gb-.502;
 float wind=.25+.42*smoothstep(.25,.72,orbit.z);
 vec2 facets=ripple*ROT+.67*closeUp*(ROT*fine);
 vec2 s=slope+resolve*wind*facets*min(1.,amplitude+.32);
 vec3 n=normalize(vec3(-s.x,1.,-s.y));
 float variance=min(.004,.53*foot*foot);
 vec3 sunFlash=solarWhite()*lit*(
     3.4*glimmer(n,ray,sun,.00054,variance)+.31*glimmer(n,ray,sun,.009,variance));
 // Daylight from the centre of the next arch catches a different
 // strip of water in each bay. The mirror supplies the local exposure.
 vec2 local=mod(q+24.,48.)-24.;
 vec2 axis=abs(ray.x)>abs(ray.z)?vec2(sign(ray.x),0.):vec2(0.,sign(ray.z));
 vec2 gap=axis*24.-local;
 vec3 opening=normalize(vec3(gap.x,max(4.8,8.6-sea.y),gap.y));
 vec3 light=mix(opening,moonDir,night);
 float spark=glimmer(n,ray,light,.00024,variance);
 float halo=glimmer(n,ray,light,.0058,variance);
 float sky=smoothstep(.17,.76,luma(ref));
 float extent=abs(ray.x*ray.x-ray.z*ray.z);
 float gate=smoothstep(.03,.36,extent)*(1.-smoothstep(18.,24.,max(abs(local.x),abs(local.y))));
 float energy=mix(gate*(.18+.88*sky+.38*lit)*(1.-.73*overcast),1.,night);
 vec3 gleam=mix(solarWhite(),vec3(.57,.79,1.),night)*energy;
 // Small facets also catch bright stone and strips of sky beside
 // the arch. A tilted facet can flash where the long swell stays dark.
 vec3 bounced=reflect(ray,n);
 // Compare each fine facet with the underlying wave. The broad
 // slope itself should never trigger an entire panel of glitter.
 float rise=bounced.y-reflect(ray,broad).y;
 float fleck=smoothstep(.21,.43,rise)*smoothstep(.15,.47,bounced.y);
 float crest=smoothstep(.26,.7,orbit.z+.48*dot(facets,facets));
 float glints=fleck*resolve*(.6*sky+.72*lit)*(.25+1.76*sky)*crest;
 // Break up large white patches on steep wave faces at arm's length.
 glints*=mix(1.,.13+.84*smoothstep(.04,.48,length(facets)),closeUp);
 return (sunFlash+gleam*(3.3*spark+.16*halo)+
         vec3(.89,.984,1.)*glints*(1.-night))*(1.-foam);
}
// Reconstruct narrow high-contrast edges along the local tangent.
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
 return mix(base,y<lo||y>hi?narrow:wide,.71);
}
${poolLight}
// The tag is written only for carved marble above the last ink line.
// Diffuse a small fraction of incident light beneath the stone. Collect
// two scales in one spiral and reject taps across gaps between fingers,
// over the edge of a plinth or on the other side of a doorway.
vec3 marbleScatter(vec3 base,vec2 uv,float z,float footprint){
 float reach=min(5.,.065/max(.0001,footprint));
 if(reach<.5)return base;
 vec2 delta=vec2(.892,.452);
 vec2 pixel=1./vec2(textureSize(viewTex,0));
 float weight=1.;
 vec3 field=base;
 for(int j=0;j<8;j++){
    delta=mat2(-.73737,.67549,-.67549,-.73737)*delta;
    float t=(float(j)+.5)/8.;
    vec2 q=uv+pixel*delta*(.75+reach*t*t);
    vec4 tap=textureLod(viewTex,q,0.);
    float gap=abs(textureLod(depthTex,q,0.).r-z)/max(1.e-6,1.-z);
    float w=(1.-.71*t)*(1.-smoothstep(.004,.041,gap));
    w*=1.-smoothstep(.0007,.0028,abs(tap.a-2./255.));
    field+=tap.rgb*w;weight+=w;
 }
 return mix(base,field/weight,.32*smoothstep(.5,2.2,reach));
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
 vec3 delta=relativePoint(uv,sceneZ);
 vec3 p=eye+delta;
 vec3 r=normalize(delta);
 vec4 plate=textureLod(viewTex,uv,0.);
 vec3 scene=softEdge(plate.rgb,uv),color=scene;
 float distToScene=length(delta),airDistance=distToScene;
 float clock=time*(1.-.57*lake);
 vec3 right=normalize(dFdx(r)),up=normalize(dFdy(r));
 float pixelAngle=length(dFdy(r));
 if(abs(plate.a-2./255.)<.001)color=marbleScatter(scene,uv,sceneZ,distToScene*pixelAngle);
 vec4 raised;
 float top=highPoolHit(r,distToScene,raised);
 if(top>0.){
    vec3 film=highSurface(raised,r,top,distToScene,uv);
    if(eye.y>=raised.z)film=airTo(film,r,top,hash(gl_FragCoord.xy));
    gl_FragColor=vec4(film,.16);
    return;
 }
 float depth=level-p.y;
 float amplitude=mix(.94+surge*1.24,.23,lake);
 float cameraHeight=level<=-8.?99.:eye.y-level;
 float localHeight=cameraHeight-bore(eye.xz);
 vec3 dx=dFdx(delta),dy=dFdy(delta);
 vec3 plane=cross(dx,dy);
 if(distToScene<39.+lantern*37.&&p.y>level-.015){
   // A 2x2 derivative spanning a silhouette points at the background.
   // Reconstruct from the nearer side at those boundaries only.
   vec2 px=1./vec2(textureSize(depthTex,0));
   float threshold=4.*distToScene*pixelAngle;
   if(dot(dx,dx)>threshold*threshold){
      vec2 s=vec2(px.x,0.);
      vec3 a=delta-relativePoint(uv-s,textureLod(depthTex,uv-s,0.).r);
      vec3 b=relativePoint(uv+s,textureLod(depthTex,uv+s,0.).r)-delta;
      dx=dot(a,a)<dot(b,b)?a:b;
   }
   if(dot(dy,dy)>threshold*threshold){
      vec2 s=vec2(0.,px.y);
      vec3 a=delta-relativePoint(uv-s,textureLod(depthTex,uv-s,0.).r);
      vec3 b=relativePoint(uv+s,textureLod(depthTex,uv+s,0.).r)-delta;
      dy=dot(a,a)<dot(b,b)?a:b;
   }
   plane=cross(dx,dy);
   if(dot(plane,plane)>1.e-15)color*=contact(p,normalize(plane),uv,distToScene);
 }
 if(damp>.001&&distToScene<37.&&r.y<0.){
    float tag=texelFetch(viewTex,ivec2(gl_FragCoord.xy),0).a;
    if(abs(tag-4./255.)<.001)color=wetMarble(color,p,r,distToScene);
 }
 float wet=depth;
 bool waterInk=false;
 float upper=basinBounds.z,lower=basinBounds.w;
 bool moving=upper+lower>.001;
 if(abs(depth)<.28+max(upper,lower)&&level>-8.){
   wet+=water(p.xz,clock).r*amplitude*.138-.069*amplitude;
   if(moving)wet+=bore(p.xz);
 }
 // The first wave can hide still-dry paving behind it. Search for
 // the first hit before masking by the water depth at the back of the ray.
 float first=-1.;
 if(moving&&level>-8.){
    // Invert the signed clearance when the eye is underwater. A
    // downward-looking ray can still emerge from the face of a bore.
    float side=localHeight<0.?-1.:1.;
    float dy=r.y*side,alt=cameraHeight*side;
    float bound=(side>0.?upper:lower)+.035;
    float trough=side>0.?lower:upper;
    // A tall crest may be above the viewer. Include rays on either
    // side of the horizon, bounded by the maximum possible crest.
    float start=dy<-.0001?max(.012,(alt-bound)/-dy):.012;
    float limit=dy<-.0001?(alt+trough+.035)/-dy:(bound-alt)/max(dy,.0001);
    float end=min(min(distToScene,limit),start+49.);
    if(end>start){
       // Use the same near-biased spacing regardless of the distance
       // to the backdrop. A pier behind a wave cannot change its outline.
       float a=start,previous=start;
       float gap=alt+dy*a-side*bore(eye.xz+r.xz*a),lastGap=gap;
       for(int i=1;i<=36;i++){
          float k=float(i)/36.;
          float b=min(end,start+min(limit-start,49.)*(k*(.41+.59*k)));
          float nextGap=alt+dy*b-side*bore(eye.xz+r.xz*b);
          // A grazing ray can enter and leave a crest between samples.
          // Interpolate the vertex of a local trough in ray clearance,
          // then check it against the height field before accepting a hit.
          if(gap<lastGap&&gap<nextGap&&gap<.74&&b>a&&a>previous){
             float l=a-previous,h=b-a;
             float down=(lastGap-gap)/l,up=(nextGap-gap)/h;
             float tip=a+.5*(down*h-up*l)/(up+down);
             if(alt+dy*tip<=side*bore(eye.xz+r.xz*tip)){
                b=tip;a=previous;nextGap=0.;
             }
          }
          if(nextGap<=0.){
             for(int j=0;j<9;j++){
                float mid=.5*(a+b);
                if(alt+dy*mid>side*bore(eye.xz+r.xz*mid))a=mid;else b=mid;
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
 if(localHeight<0.){
   float exitDist=first>0.?first:(r.y>.0001?-cameraHeight/r.y:1.e5);
   if(exitDist<.0)exitDist=1.e5;
   float d=min(distToScene,exitDist);
   vec3 surface=eye+r*d;
   // A passing crest can put the eye in water while the unperturbed
   // mirror remains far below it. Only integrate air beyond the exit.
   airDistance=0.;
   vec3 fog=mix(vec3(.062,.259,.293),vec3(.052,.206,.24),lake);
   fog*=(.43+.57*exp(-abs(localHeight)*.139))*(.87+.28*max(0.,r.y));
   vec3 absorb=exp(-vec3(.216,.091,.073)*d);
   vec3 bent=scene*vec3(.77,1.04,.974);
   if(engraved>.5&&plate.a>.018&&exitDist>=distToScene){
     vec3 ink=printPlate(uv,scene,plate.a,sceneZ,distToScene,hash(gl_FragCoord.xy));
     float legible=1.-smoothstep(1.2,16.,d);
     bent=mix(textureLod(viewTex,uv,1.32).rgb,ink,.35+.59*legible);
   }
   vec2 waterCoord=surface.xz;
   if(exitDist<distToScene){
     vec2 ripple=train(waterCoord,clock).yz*amplitude;
     vec2 e=vec2(.217,0.);
     ripple+=vec2(bore(waterCoord+e.xy)-bore(waterCoord-e.xy),
                 bore(waterCoord+e.yx)-bore(waterCoord-e.yx))/(2.*e.x);
     vec3 inward=normalize(vec3(ripple.x,-1.,ripple.y));
     float cosIn=dot(-r,inward);
     // Snell's window. Outside the captured frame use diffuse light
     // through the surface instead of stretching a dry silhouette.
     float escape=smoothstep(.6615,.729,cosIn);
     vec3 above=refract(r,inward,1.333);
     vec2 glass=screenRay(surface-eye+above*6.);
     vec3 aperture=mix(vec3(.217,.419,.474),vec3(.767,.897,.916),smoothstep(-.19,.61,above.y));
     float border=max(abs(glass.x-.5),abs(glass.y-.5));
     if(escape>0.&&border<.499){
        vec3 there=pos(glass,texture2D(depthTex,glass).r);
        float dry=smoothstep(-.04,.22,there.y-level-bore(there.xz));
        float beyond=smoothstep(0.,.27,dot(there-surface,above));
        float valid=dry*beyond*(1.-smoothstep(.443,.499,border));
        aperture=mix(aperture,textureLod(viewTex,glass,.51).rgb,valid);
     }
     // Near the critical angle the underside reflects the deep hall.
     vec3 reflectedBed=fog*1.13+vec3(.062,.164,.194)*water(waterCoord,clock).a;
     vec3 internal=reflect(r,inward);
     vec2 seabed=screenRay(surface-eye+internal*5.);
     if(all(greaterThan(seabed,vec2(.001)))&&all(lessThan(seabed,vec2(.999)))){
        vec3 rock=pos(seabed,texture2D(depthTex,seabed).r);
        if(rock.y<level+bore(rock.xz))
           reflectedBed=mix(reflectedBed,textureLod(viewTex,seabed,1.).rgb,.47*exp(-length(rock-surface)*.113));
     }
     bent=mix(reflectedBed,aperture,escape);
     vec4 endCell=flood(waterCoord);
     float skin=spume(waterCoord-.3*endCell.gb,clock,d*.37);
     bent=mix(bent,vec3(.63,.796,.781),endCell.a*(.17+.62*skin));
   }
   color=mix(fog,bent,absorb);
   // Air trapped in the top of a breaker hangs in bands below the
   // surface. Integrate it in water coordinates, so it wraps around
   // pillars and disperses in the lee along with the foam above.
   float rays=0.,aeration=0.,pearls=0.;
   float lengthInWater=min(d,13.);
   float offset=.411+.169*hash(gl_FragCoord.xy);
   vec3 dir=-refract(-sun,vec3(0.,1.,0.),.75188);
   for(int i=0;i<6;i++){
     vec3 sampleP=eye+r*lengthInWater*(float(i)+offset)/6.;
     vec4 cell=flood(sampleP.xz);
     float head=max(0.,level+cell.r-sampleP.y);
     vec2 footprint=sampleP.xz+dir.xz/dir.y*head;
     float beam=water(footprint,clock).a;
     float access=sunlit(vec3(footprint.x,level+cell.r,footprint.y));
     if(cell.a>.003&&head<3.6){
        vec3 at=sampleP.xzy-vec3(.39*cell.gb,.34*clock);
        vec3 bubbles=textureLod(swell,at*.31,0.).rgb-.5;
        float cloudiness=smoothstep(-.19,.13,bubbles.r-.23*bubbles.b);
        float column=cell.a*exp(-.98*head)*(.36+.96*cloudiness);
        aeration+=column;
        float bead=textureLod(swell,at*1.94+bubbles*.86,0.).r;
        pearls+=column*smoothstep(.78,.916,bead);
     }
     rays+=beam*beam*(.19+.81*access);
   }
   float bubbles=1.-exp(-aeration*lengthInWater*.182);
   color=mix(color,vec3(.367,.619,.635),bubbles*.814);
   color+=vec3(.41,.64,.672)*min(.47,pearls*.73);
   rays*=1.-exp(-.63*d);
   color+=vec3(.105,.254,.231)*rays*.17*(.48+.78*r.y*r.y);
   color+=vec3(.32,.61,.49)*pow(max(dot(r,dir),0.),15.)*exp(.077*cameraHeight);
   color*=1.-.7*night;
   // The last light travels farther straight down the open shaft.
   // Preserve the silhouette of the swimmer within arm's reach.
   float abyss=smoothstep(23.,75.,-eye.y)*lantern;
   color*=1.-abyss*mix(.58,.974,smoothstep(1.,8.,d));
   // The glass lamp follows the eye. Use the actual engraved marble
   // behind the water, with raking light on the planes facing the flame.
   // A faint blue afterglow gives a dark-adapted swimmer a way out.
   if(lantern>.5&&eye.y< -10.){
      float edge=length((uv-.5)*vec2(1.24,1.));
      float spot=1.-smoothstep(.08,.62,edge);
      // The lens is behind the lamp. A submerged swimmer is lit
      // mostly from the sides, not by the forward cone.
      float coat=1.-step(.001,abs(plate.a-7./255.));
      float shine=lamp*spot*exp(-.052*d)*(1.-.94*coat);
      float facing=abs(dot(r,plane*inversesqrt(max(1.e-20,dot(plane,plane)))));
      float glow=.14+.06*sin(p.y*.65+time*.75+.19*p.z);
      vec3 pearl=mix(vec3(.07,.32,.38),vec3(.12,.57,.62),glow);
      vec3 surfaceLight=pearl*exp(-.061*d)*abyss*(1.-.54*coat);
      // Three broad pools of scattered light travel with the school.
      // Near the bones their filigree remains visible with the lamp out.
      vec3 local=p-vec3(-864.,-276.,-288.);
      if(dot(local,local)<840.){
         float gleam=0.;
         for(int j=0;j<3;j++){
            vec3 q=local-swarm(.224*time+.79+float(j)*1.58);
            gleam+=1./(1.+.068*dot(q,q));
         }
         surfaceLight+=vec3(.047,.44,.49)*gleam*exp(-.056*d)*(1.-.7*coat);
      }
      // A fleck of moving blue light climbs each angel. Only the
      // nearest swimmer and its two neighbours contribute here.
      vec3 arc=p-vec3(-2208.,-408.,-288.);
      if(dot(arc,arc)<1260.){
         float slot=floor((atan(arc.x,arc.z+.000001)-.184*time)/.8975979+.5);
         vec3 glitter=vec3(0.);
         for(int j=-1;j<=1;j++){
            float id=mod(slot+float(j),7.);
            vec3 q=arc-rayCourse(.184*time+id*.8975979,id);
            vec3 hue=mix(vec3(.06,.76,1.),vec3(1.,.57,.18),step(5.5,id));
            glitter+=hue/(1.+.047*dot(q,q));
         }
         surfaceLight+=glitter*.44*exp(-.041*d)*(1.-.69*coat);
      }
      surfaceLight+=vec3(1.,.86,.57)*shine*(.33+.86*facing);
      if(plate.a>.018&&exitDist>=distToScene)
         color+=surfaceLight*(.17+1.28*bent);
      color+=shine*vec3(.054,.108,.103);
   }
   ${lucent}
   if(engraved>1.5&&plate.a>.018){
      float gloom=clamp(luma(color),0.,1.);
      color=mix(vec3(.069,.062,.058),vec3(.958,.935,.86),gloom);
      color+=.067*(hash(gl_FragCoord.xy)-.5);
      waterInk=true;
   }
 }else if(first>0.||(r.y<-.0001&&wet>0.&&level>-8.)){
   float dist=first>0.?first:cameraHeight/-r.y;
   // A shallow tongue of water can reach the paving before the mean
   // plane does. Stop at its visible bed, never behind opaque geometry.
   dist=min(dist,distToScene);
   vec3 sea=eye+r*dist;
   airDistance=dist;
   vec2 q=sea.xz;
   vec4 surgeCell=flood(q);
   vec2 velocity=surgeCell.gb;
   vec2 direction=velocity*inversesqrt(.025+dot(velocity,velocity));
   float breaker=surgeCell.a;
   vec2 sweep=.44*velocity+direction*breaker*.37;
   vec3 w=train(q-sweep*.48,clock)*amplitude;
   float chop=surgeCell.r;
   vec2 grade=vec2(0.),slope=w.yz;
   vec2 advect=vec2(0.),turn=vec2(0.);
   float shear=0.;
   if(moving){
      vec2 e=vec2(.215,0.);
      vec3 dx=(flood(q+e.xy).rgb-flood(q-e.xy).rgb)/(2.*e.x);
      vec3 dz=(flood(q+e.yx).rgb-flood(q-e.yx).rgb)/(2.*e.x);
      grade=vec2(dx.r,dz.r);
      // Staggered face flux is expressed in head units. Convert it
      // to metres per second using the propagation speed in shallow.js.
      float gravityScale=9.81/(phase<76.?4.54:5.84+2.81*smoothstep(105.,108.,phase));
      advect=velocity*gravityScale;
      turn=mat2(dx.gb,dz.gb)*advect*gravityScale;
      shear=abs(dx.b-dz.g)*gravityScale;
   }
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
   // Filter only the capillary ripples. A steep breaker at the
   // horizon may face the eye directly, even though the tide plane
   // is grazing the eye. Flattening its normal leaves a pale seam.
   vec3 broad=normalize(vec3(-grade.x,1.,-grade.y));
   float incidence=max(abs(dot(r,broad)),breaker*.31);
   float footprint=dist/(max(.052,incidence)*22.);
   slope=grade+slope/(1.+.59*footprint);
   vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
   float cosV=clamp(dot(-r,n),0.,1.);
   float fresnel=.021+.979*pow(1.-cosV,5.);
   // Follow a refracted ray towards the visible floor. Correct the
   // travel distance once with the first depth lookup. Reject dry
   // stone, foreground silhouettes and samples outside the viewport.
   vec3 bent=refract(r,n,.7502);
   vec3 bed=p;
   vec2 glass=uv;
   float reach=min(9.,max(.0,sea.y-bed.y)/max(.19,-bent.y));
   float allowed=smoothstep(.0,.15,min(distToScene-dist,wet));
   for(int j=0;j<2;j++){
      vec2 hit=screenRay(sea-eye+bent*reach);
      vec2 delta=hit-uv;
      vec2 trial=uv+allowed*delta/(1.+3.6*length(delta));
      if(any(lessThan(trial,vec2(.001)))||any(greaterThan(trial,vec2(.999))))break;
      vec3 candidate=pos(trial,texture2D(depthTex,trial).r);
      float boundary=level+bore(candidate.xz);
      if(dist<2.5&&abs(candidate.y-boundary)<.083)
         boundary+=min(0.,amplitude*.138*(water(candidate.xz,clock).r-.5)-.003);
      if(candidate.y>boundary||dot(candidate-sea,r)<-.05)break;
      glass=trial;bed=candidate;
      float refined=clamp((sea.y-candidate.y)/max(.19,-bent.y),0.,9.);
      if(abs(refined-reach)<.125||dist>24.)break;
      reach=refined;
   }
   vec3 submerged=throughWater(glass,sea,r,n,reach*allowed,.19);
   float column=clamp(length(bed-sea),0.,20.);
   // At a crest the unrefracted ray may end in air. Never transmit
   // the pale sky or a dry statue through the front of the breaker.
   if(first>0.&&bed.y>level+bore(bed.xz)+.035)column=20.;
   float lit=sunlit(sea);
   if(lake>.5)lit*=1.+1.44*lancets(sea);
   vec3 blue=mix(vec3(.047,.349,.36),vec3(.019,.107,.124),lake);
   float north=smoothstep(107.,112.,phase);
   float pewter=(1.-north)*surge;
   float wash=smoothstep(46.,67.,phase)*(1.-smoothstep(80.,92.,phase))*(1.-night)*(1.-lake);
   blue=mix(blue,vec3(.146,.265,.284),pewter);
   blue*=.73+.54*lit;
   blue*=1.-.74*night;
   vec3 absorb=exp(-vec3(.67,.239,.193)*column);
   vec3 through=mix(blue,submerged*vec3(.72,.97,.942),absorb);
   through+=vec3(.13,.227,.196)*lake*lit;
   through=mix(through,vec3(luma(through))*.92+vec3(.013,.039,.056),
      .53*pewter+.48*wash*(1.-smoothstep(.35,1.34,column)));
   // Planar geometry comes from a second render pass. Reflect the
   // view vector off the local wave normal and correct the projected
   // origin by the height of the crest above the mirror plane.
   vec3 reflectedDir=reflect(r,n);
   vec3 projected=reflectedDir*vec3(1.,-1.,1.);
   projected.y-=2.*(sea.y-level)/max(11.,dist+7.);
   vec2 change=screenRay(projected)-uv;
   vec2 shift=uv+change/(1.+1.52*length(change));
   shift.y=1.-shift.y;
   vec2 off=abs(shift-.5);
   float border=smoothstep(.415,.532,max(off.x,off.y));
   vec3 ref=textureLod(reflected,clamp(shift,.002,.998),0.).rgb;
   vec3 skylight=mix(vec3(.327,.436,.481),vec3(.739,.817,.877),
          smoothstep(.08,.92,reflectedDir.y))*(1.-.83*night);
   ref=mix(ref,skylight,border);
   float specular=mix(.205,.37,lake)+.072*wash;
   ref*=1.-.137*lake;
   if(engraved<1.5){
     float clear=(1.-night)*(1.-lake);
     through*=mix(vec3(1.),vec3(.8,1.01,1.235),clear);
     ref*=mix(vec3(1.),vec3(.89,1.,1.115),clear);
   }
   color=mix(through,ref,specular+(1.-specular)*fresnel);
   if(engraved>1.5){
     float glint=max(0.,dot(n,normalize(sun-r)));
     color+=vec3(1.,.874,.63)*lit*(1.37*pow(glint,480.)+.137*pow(glint,42.));
   }
   float whiteWater=0.,spray=0.;
   if(lake<.5){
     float shore=1.-smoothstep(.0,.125+surge*.35,wet);
     float speed=length(velocity);
     float pitch=length(grade);
     float lip=smoothstep(.21,1.1,speed)*smoothstep(.065,.65,chop);
     float steep=smoothstep(.164,1.03,pitch);
     float crest=smoothstep(.065,.52,chop+1.74*w.x)*(.28*surge+.27*steep+.18*lip);
     float foam=spume(q-.39*sweep,clock,footprint);
     float band=.56+.44*cos(wet*47.+w.x*69.+clock*.85);
     float rim=smoothstep(.11,.87,shore)*(.087+.33*band+.42*foam);
     float fringe=.5+.5*noise(7.2*q+clock*.43);
     float air=crest*(.061+foam*1.14)*fringe+rim*fringe;
     air+=.18*foam*foam*(1.-smoothstep(.0,.27,wet))*fringe;
     if((surge+wash)>.01&&footprint<3.6){
       float filaments=lace(q,clock,footprint,north);
       air+=filaments*(.377*wash+surge*(.19+.25*north+crest*.74))*(.51+foam*1.11);
     }
     air+=surge*foam*foam*(.22+.28*north)*fringe;
     if(breaker+lip>.001){
        // Two overlapping lifetimes, offset by half a period. A
        // patch has zero weight whenever its coordinates reset.
        float life=fract(phase*1.62+.24*noise(q*.51));
        float other=fract(life+.5);
        vec2 p0=backtrace(q,advect,turn,(life-.41)*.617);
        vec2 p1=backtrace(q,advect,turn,(other-.41)*.617);
        float mixAge=smoothstep(0.,1.,abs(life*2.-1.));
        float frothMask=mix(bubbles(p0,clock,footprint),bubbles(p1,clock,footprint),mixAge);
        float fray=smoothstep(.21,.76,frothMask);
        float spin=smoothstep(.38,2.14,shear);
        float whitecap=smoothstep(.427,.79,frothMask+.17*foam+.151*steep+.046*spin);
        air+=spin*breaker*whitecap*(.46-.35*fray);
        // Clear windows between patches of aerated water are as
        // important as the white rim. Preserve the shadowed throat.
        air+=breaker*(.07+whitecap*(.31+.41*foam+.32*fray));
        air+=lip*(.29+.46*steep)*whitecap*(.08+.85*foam);
        crest=max(crest,breaker);
     }
     vec3 pearl=mix(vec3(.61,.738,.719),vec3(1.,.976,.86),lit);
     pearl=mix(pearl,vec3(.944,1.,1.),.47*surge*north);
     whiteWater=clamp(air,0.,1.);spray=crest;
     float scatter=lip*(.1+.18*steep)*(.42+.58*lit);
     color=mix(color,vec3(.098,.547,.628)*(1.-.71*night),scatter);
     color=mix(color,pearl*(1.-night*.74),clamp(air,0.,.91));
   }
   color+=vec3(.165,.188,.18)*trail*(1.-.7*night);
   whiteWater=max(whiteWater,min(1.,froth));
   color=mix(color,vec3(.88,.963,1.)*(1.-.67*night),min(.93,froth));
   color=mix(color,ref,smoothstep(37.,102.,dist));
   float foot=dist*pixelAngle/max(.069,incidence);
   if(engraved>1.5){
     color=inkSea(color,q-sweep*.48,slope,clock,chop,spray,whiteWater,trail,amplitude,foot,hash(gl_FragCoord.xy));
     waterInk=true;
   }else{
     color+=glitter(sea,r,slope,broad,ref,lit,clock,foot,amplitude,whiteWater);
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
   gl_FragColor=vec4(airTo(color,r,airDistance,grain),.11);return;
 }
 if(lamp>.0&&localHeight>=0.&&plate.a>.018){
    float falloff=lamp*exp(-.22*distToScene)*(1.-smoothstep(.14,.56,length(uv-.5)));
    color+=vec3(.317,.347,.389)*falloff*(.5+color);
 }
 float ink=0.;
 vec3 printed=vec3(0.);
 if(engraved>.5&&plate.a>.018&&localHeight>=0.&&first<0.&&!(r.y<-.0001&&wet>0.&&level>-8.)){
   ink=1.-sunlightAtHeight(p);
   printed=printPlate(uv,color,plate.a,sceneZ,distToScene,grain);
   if(ink>=1.){
     gl_FragColor=vec4(airTo(printed,r,airDistance,grain),.53);return;
   }
 }
 vec3 gleam=diffusion(uv);
 color+=gleam*(1.-color*.84)*.124*smoothstep(-.07,.32,cameraHeight);
 float deep=lantern*smoothstep(23.,75.,-eye.y);
 color=mix((color-.42)*1.114+.43,color+vec3(.004,.012,.02),deep);
 color*=1.-.29*pow(length(uv-.5)*1.39,2.8);
 color=mix(color,printed,ink);
 // Fog keeps the same colour against sky, water and cut stone.
 if(localHeight>=0.)color=airTo(color,r,airDistance,grain);
 bool liquid=localHeight<0.||first>0.||(r.y<-.0001&&wet>0.&&level>-8.);
 gl_FragColor=vec4(color+(grain-.5)*.012,liquid?.12:1.-.53*rain);
}
`
// Avoid redrawing the House upside down when the view is fully above
// the horizon, or when an unbroken stretch of paving hides the sea.
export function needsReflection(cam,tide,h,field){
 const local=tide.height+(field?.sample(cam.position.x,cam.position.z).rise||0)
 if(cam.position.y<=local||tide.height<=-8)return false
 // Even the most steeply tilted far corner must reach the water.
 // At great heights the mirror can be retired entirely.
 const slope=Math.tan(cam.fov*Math.PI/360)/cam.zoom
 if(cam.position.y-tide.height>cam.far*Math.sqrt(1+slope*slope*(1+cam.aspect**2))+4)return false
 if(cam.rotation.order==='YXZ'&&cam.rotation.x>cam.fov*Math.PI/360+.02)return false
 if(h&&sheltered(h.kind)&&cam.position.y>=.47&&cam.position.y<3.1&&tide.height<-.82){
   const r=Math.max(Math.abs(cam.position.x-span*h.x),Math.abs(cam.position.z-span*h.z))
   // The sleeping hall has continuous paving all the way to the
   // walls. Leave a margin at the doorways for the adjoining flood.
   if(r<(h.kind==='bed'?21.5:14.12))return false
 }
 return true
}
// Long, thin groups like panels and stair planting have very loose bounding
// spheres. Cull against their boxes too, and reject entirely submerged
// groups in the mirror. This leaves the normal and shadow passes intact.
const box=new T.Box3()
export function outsidePass(m,frustum,mirrorLevel=null){
 if(mirrorLevel!==null&&(m.material===materials.fish||m.material===materials.medusa||m.material===materials.ray||m.material===materials.lanternfish||m.material===materials.rain))return true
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
export function sea(renderer,scene,cam,space){
 cam.layers.enable(1)
 const wallSpray=space&&breakwater(scene),falls=space&&cascade(scene),river=space&&aqueduct(scene)
 function texture(){
    const map=new T.DataTexture(new Uint16Array(size*size*4),size,size,T.RGBAFormat,T.HalfFloatType)
    map.magFilter=map.minFilter=T.LinearFilter
    map.needsUpdate=true
    return map
 }
 function upload(map,pixels){
    const samples=map.image.data
    for(let i=0;i<samples.length;i++)samples[i]=T.DataUtils.toHalfFloat(pixels[i])
    map.needsUpdate=true
 }
 const bounds=new T.Vector4(0,0,0,0),arch=new T.Vector4(0,0,0,0)
 const surface=texture(),neighbor=texture()
 if(space){
    U.basinBounds.value=bounds
    U.basinMap.value=surface
    U.farBasin.value=neighbor
    U.archLink.value=arch
 }
 let lastField,lastRevision
 const view=new T.WebGLRenderTarget(10,10,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 view.depthTexture=new T.DepthTexture(10,10,T.UnsignedIntType)
 const mirror=new T.WebGLRenderTarget(10,10)
 const reflection=cam.clone(),inv=new T.Matrix4()
 const uniforms={...U,highPools:{value:river?[...river.pools,falls.pool]:Array.from({length:4},()=>new T.Vector4(0,0,-1,0))},farBasin:{value:neighbor},archLink:{value:arch},basinMap:{value:surface},basinBounds:{value:bounds},viewTex:{value:view.texture},depthTex:{value:view.depthTexture},reflected:{value:mirror.texture},
    inverseView:{value:inv},eye:{value:cam.position},surge:{value:0}}
 const screen=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,
   vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:frag})))
 const history=space&&temporal(renderer,view.depthTexture,camera)
 let accumulate=false
 function resize(w,h,still=false){
    view.setSize(w,h);mirror.setSize(Math.ceil(w*.56),Math.ceil(h*.56))
    accumulate=!!history&&!still
    if(accumulate)history.resize(w,h)
    else history?.reset()
 }
 const mirrored=[],original=[],hidden=[],frustum=new T.Frustum(),clip=new T.Matrix4()
 function pass(target,camera,waterline=null){
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   try{
     scene.traverseVisible(m=>{
       if(outsidePass(m,frustum,waterline)){m.visible=false;hidden.push(m);return}
       if(waterline===null)return
       const proxy=m.userData.mirrorGeometry
       if(proxy&&proxy!==m.geometry){
          mirrored.push(m);original.push(m.geometry);m.geometry=proxy
       }
     })
     renderer.setRenderTarget(target)
     renderer.render(scene,camera)
   }finally{
     for(const m of hidden)m.visible=true
     for(let i=0;i<mirrored.length;i++)mirrored[i].geometry=original[i]
     original.length=mirrored.length=hidden.length=0
   }
 }
 function draw(tide,h,plate=null){
   const phase=U.phase.value,field=space?.flood(phase)
   falls?.update(h,phase,U.time.value,field)
   river?.update(h,phase,U.time.value,field)
   const pool=h&&waterAt(phase,h,cam.position)
   U.poolDepth.value=pool?.sea?Math.max(0,pool.height-cam.position.y):0
   if(field!==lastField||field?.revision!==lastRevision){
      if(field){
         upload(surface,field.pixels())
         bounds.fromArray(field.envelope)
         if(field.far)upload(neighbor,field.far.pixels())
      }else bounds.set(0,0,0,0)
      if(field?.link)arch.fromArray(field.link)
      else arch.set(0,0,0,0)
      lastField=field;lastRevision=field?.revision
   }
   wallSpray?.update(field,tide.height)
   U.level.value=tide.height;uniforms.surge.value=tide.surge
   const reflect=needsReflection(cam,tide,h,field)
   const centre=h?new T.Vector3(h.x*span,8+h.storey*rise,h.z*span):cam.position
   inView(scene,centre,cam,U,bounds,()=>{
     // A film exposure collects independent subframes into its own
     // target. Never feed those back into the gameplay history.
     if(accumulate&&!plate)history.expose(cam,U,target=>expose(tide,reflect,target))
     else expose(tide,reflect,plate)
   })
 }
 function expose(tide,reflect,target){
   const auto=scene.matrixWorldAutoUpdate
   scene.updateMatrixWorld()
   // Both passes share the same transforms, even when the eye is
   // reflected. Three would otherwise rebuild the graph twice more.
   scene.matrixWorldAutoUpdate=false
   try{
     if(reflect){
       reflection.copy(cam)
       reflection.position.y=2*tide.height-cam.position.y
       reflection.rotation.set(-cam.rotation.x,cam.rotation.y,0,'YXZ')
       U.mirror.value=1
       pass(mirror,reflection,tide.height-bounds.w)
       U.mirror.value=0
     }
     pass(view,cam)
     inv.copy(cam.matrixWorld).setPosition(0,0,0).multiply(cam.projectionMatrixInverse)
     renderer.setRenderTarget(target);renderer.render(screen,camera)
   }finally{
      U.mirror.value=0
      scene.matrixWorldAutoUpdate=auto
      if(wallSpray)wallSpray.root.visible=false
      if(falls)falls.root.visible=false
      if(river)river.root.visible=false
   }
 }
 return {resize,draw,reset:()=>history?.reset()}
}
