import {aboveLake} from './gash.js'
import {span,throughArch} from './atlas.js'

// The scattering volume is periodic along the two horizontal axes. The lower
// bank spills into the upper galleries, with taller cumulus behind the arches.
// One moving cloud shadow for light on the floor, wave crests and suspended
// droplets. Project every point to the same plane along the solar direction.
export const sunlight=`
uniform float bank;
// The long waves carry the bank westward. The second wave shears
// the lower edge so the cloud can hide a capital before its plinth.
vec2 mistWind(vec3 p){return p.xz+time*vec2(1.14,-.31);}
float seaMist(vec2 wind,float height){
 float front=sin(dot(wind,vec2(.065,.021))-1.32)
             +.28*sin(dot(wind,vec2(.041,-.063))+.17*height);
 return smoothstep(.22,.94,front)*(1.-lake);
}
float cloudSun(vec3 p){
 vec2 q=p.xz+(47.-p.y)*sun.xz/sun.y+vec2(.47,-.16)*time;
 float sail=sin(.219*q.x+.114*q.y)+.66*cos(.389*q.y-.118*q.x)+.36*sin(.46*q.x+.34*q.y);
 float mist=seaMist(mistWind(p),p.y);
 return (1.-.46*smoothstep(.16,1.69,sail))*(1.-.76*bank)*(1.-.54*mist);
}
// Light through the east end of the break in the ceiling. A chipped
// lintel and two surviving ribs divide the luminous pool below.
float lancets(vec3 p){
 vec2 q=p.xz+sun.xz/sun.y*(32.-p.y);
 q=mod(q+24.,48.)-24.;
 float u=q.x+.26*q.y-.22*sin(.74*q.y);
 float w=1.-smoothstep(6.2,9.4,abs(q.y-1.));
 float arch=1.-smoothstep(.77,1.62,abs(u-7.91));
 float slit=1.-smoothstep(.19,.71,abs(u-4.48));
 float cord=1.-smoothstep(.14,.47,abs(u-11.31));
 return w*(arch+.84*slit+.63*cord);

}`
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
 // Shorten the interval inside the opaque bank. Otherwise the first
 // step changes too much at silhouettes of very distant stone.
 len=mix(len,min(len,20.),bank*smoothstep(29.,32.,origin.y)*(1.-smoothstep(39.,43.,origin.y)));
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
   if(f.r<.025&&low<.02&&bank<.001)continue;
   vec3 drift=uv*3.91+vec3(.0027*time,-.003*time,0.);
   drift.z=fract(drift.z);
   float fine=texture(cloud,drift).r;
   float sigma=f.r*f.r*.525*(.88+fine*.56)*(1.+overcast*.39);
   sigma=mix(sigma,.008+sigma*.428,low);
   // Near the lake the wind tears open the bank from the east.
   // Fold a second, finer field through the first to form ragged veils.
   float curtain=0.,swirl=0.;
   if(bank>.001){
     vec3 curl=vec3((p.xz+vec2(.42,-.05)*time)/29.,.48+.19*sin((p.y+fine)*.48));
     float tuft=texture(cloud,curl).r;
     swirl=tuft+fine*.66;
     float mass=smoothstep(23.,30.,p.y)*(1.-smoothstep(43.,54.,p.y));
     float edge=bank+.012*(${19*span}.-p.x)+.21*(tuft+fine-.27);
     curtain=mass*smoothstep(.0,.88,edge)*smoothstep(.0,.15,bank);
     sigma+=curtain*(.186+.92*tuft+.43*fine+.17*f.r)*smoothstep(.45,2.5,d);
   }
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
   vec3 pearl=mix(vec3(.51,.581,.617),vec3(.964,.97,.963),clamp(.35+.34*soft+.38*r.y+.6*swirl,0.,1.));
   l=mix(l,pearl,curtain);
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
 // A long still interval, a short clearing, then the cloud rolls back.
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 const phase=(t%52+52)%52
 here.bank=aboveLake(h)?1-smooth((phase-15)/10)+smooth((phase-35)/12):0
 const opening=foot&&throughArch(h,foot,reach)
 if(opening){
    const {next,f}=opening,there=air(next,t,winter)
    here.low+=f*(there.low-here.low)
    here.overcast+=f*(there.overcast-here.overcast)
 }
 return here
}
