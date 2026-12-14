import {throughArch} from './atlas.js'

// The scattering volume is periodic along the two horizontal axes. The lower
// bank spills into the upper galleries, with taller cumulus behind the arches.
export const vapour=`
uniform highp sampler3D cloud;
uniform float low;
vec3 vapourAlong(vec3 bg,vec3 origin,vec3 r,float endDistance,float jitter){
 float drop=23.7*low;
 if(night>.01||max(origin.y,origin.y+r.y*endDistance)+drop<18.1)return bg;
 float invY=1./(abs(r.y)<.00001?.00001:r.y);
 vec2 hit=(vec2(18.-drop,66.-drop)-origin.y)*invY;
 float a=max(0.,min(hit.x,hit.y));
 float b=min(min(endDistance,117.),max(hit.x,hit.y));
 if(a>=b)return bg;
 float len=b-a;
 float stepSize=len/28.;
 float facing=clamp(dot(r,sun),0.,1.);
 float forwardScatter=.52+.48*pow(facing,5.)+.92*pow(facing,25.);
 vec3 wind=vec3(.23*time,drop,-.11*time);
 vec3 front=vec3(0.);
 float trans=1.;
 for(int i=0;i<28;i++){
   float d=a+(float(i)+jitter)*stepSize;
   vec3 p=origin+d*r+wind;
   vec3 uv=(p.xzy-vec3(0.,0.,18.))/vec3(96.,96.,48.);
   vec4 f=texture(cloud,uv);
   if(f.r<.025&&low<.02)continue;
   vec3 drift=uv*3.91+vec3(.0027*time,-.003*time,0.);
   drift.z=fract(drift.z);
   float fine=texture(cloud,drift).r;
   float sigma=f.r*f.r*.525*(.88+fine*.56)*(1.+overcast*.39);
   sigma=mix(sigma,.008+sigma*.428,low);
   float density=1.-exp(-sigma*stepSize);
   float soft=f.b+f.a*.4;
   vec3 l=vec3(.336,.424,.511)+vec3(.314,.323,.33)*soft;
   l+=vec3(1.,.855,.627)*(f.g*forwardScatter*.69+f.a*.238)*(1.-.66*overcast);
   float foot=1.-smoothstep(20.,36.,p.y);
   l=mix(l,vec3(.818,.85,.864),.22*foot);
   l=mix(l,vec3(.79,.838,.858),.5*smoothstep(31.,103.,d));
   vec3 light=max(vec3(0.),l-.757);
   l=min(l,vec3(.757))+.242*light/(light+.242);
   l=mix(l,vec3(.804,.834,.836),.441*low);
   front+=trans*density*l;
   trans*=1.-density;
   if(trans<.02)break;
 }
 return front+trans*bg;
}`

// Broken ceilings let part of the cloud bank descend to the pavement.
// In the sleeping hall the mist rolls through intermittently.
function air(h,t,winter){
 if(winter&&!['moon','coral','lake'].includes(h.kind)){
    const front=.5+.5*Math.cos(t*.093+h.x*1.31)
    return {low:.43+.461*front,overcast:.65+.32*front,cold:1}
 }
 const broken=h.kind==='ruin'&&h.z<=-20
 const passing=h.kind==='bed'?.5+.5*Math.cos(.043*t-.72):0
 const sheltered=h.kind==='flock'
 const low=broken?1:passing*.942
 const overcast=broken?.94:sheltered?.43:h.kind==='bulls'||h.kind==='lake'||h.kind==='ruin'?.65:passing*.46
 return {low,overcast,cold:0}
}

const reach=()=>7
export function weather(h,t,winter=false,foot){
 const here=air(h,t,winter)
 const opening=foot&&throughArch(h,foot,reach)
 if(opening){
    const {next,f}=opening,there=air(next,t,winter)
    here.low+=f*(there.low-here.low)
    here.overcast+=f*(there.overcast-here.overcast)
 }
 return here
}
