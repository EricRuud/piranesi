// Three arrivals in the same clock as the journal's tide chart. The last
// two have a short, steep lip and a long back, like a bore in shallow water.
import {sheltered} from './atlas.js'
import {boreHeight} from './motion.js'
const {min,max,hypot,sin,cos,exp,abs,round}=Math
const ramp=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
const quiet=[0,0,0,0]
export function arrivalFront(h,t){
 if(!h||sheltered(h.kind)||['coral','lake','nest'].includes(h.kind))return quiet
 const packet=(x,z,start,speed,end,power)=>[x,z,(t-start)*speed,power*ramp((t-start+1)/1.6)*ramp((end-t)/2.4)]
 if(t>53&&t<70)return packet(-1,0,54,4.54,70,.32)
 if(t>83&&t<98)return packet(1,0,84,5.84,98,1.19)
 if(t>107.5&&t<119)return packet(0,1,108.5,8.65,119,2.27)
 return quiet
}
export function frontAt([dx,dz,reach,strength],x,z,level){
 if(!strength)return {rise:0,lift:0,clearance:0,foam:0,push:0}
 x-=48*round(x/48);z-=48*round(z/48)
 const side=x*dz-z*dx
 const dist=hypot(24+x*dx+z*dz,max(0,abs(side)-4.2))
 const d=reach-dist+.43*sin(.87*side+.21*reach)+.19*cos(1.74*side-.35*reach)
 const edge=ramp((24-max(abs(x),abs(z)))/2.4)
 const sharp=max(0,-d)*1.18+max(0,d)*.36
 const crest=exp(-sharp*sharp)
 const wake=ramp(d/1.7)*exp(-max(d,0)*.135)
 const teeth=.93+.106*sin(1.37*side+.38*reach)+.057*sin(3.27*side-reach)+.034*sin(6.74*side+reach*1.21)
 const rollers=wake*(.36+.21*sin(d*1.95-side*.21))
 let rise=strength*(crest*teeth+rollers)
 // Pressure acts on a body-length patch of water. Broaden the narrow
 // face of the bore and attenuate the teeth. The skin of the wave can
 // wash over a shoulder without throwing the swimmer straight upwards.
 const width=d<0?.61:.302
 const heave=exp(-d*d*width*width)*(.803+.051*sin(1.37*side+.38*reach))
 let lift=strength*(heave+.75*rollers)
 if(dx<0){
    const f=ramp((d+1.1)/2.7)
    rise+=strength/.32*((.142-level)*f+min(-.133-level,0)*(1-f))
    lift=rise
 }
 // Allow the camera to rise before crossing the face of a wave. The
 // envelope includes the foam and is smoother than the individual teeth.
 const clearance=dx<0?rise:max(rise,strength*1.153*exp(-d*d*(d<0?.123:.064)))
 // Brief horizontal entrainment in the moving front, then a weaker tail.
 // The cross-hall velocity fades at a doorway like the wave above it.
 const push=edge*strength*(.71*heave+.082*wake)
 return {rise:edge*rise,lift:edge*lift,clearance:edge*clearance,foam:edge*min(1,strength*1.74)*(crest+.46*wake),push}
}

export function current(front,p,level){
 const push=frontAt(front,p.x,p.z,level).push
 const [dx,dz]=front
 // The front spreads from the nearest point on the open arch.
 const x=p.x-48*round(p.x/48),z=p.z-48*round(p.z/48)
 const side=x*dz-z*dx,across=side-min(4.2,max(-4.2,side))
 const along=24+x*dx+z*dz
 const speed=push/max(.01,hypot(along,across))
 return {x:speed*(dx*along+dz*across),z:speed*(dz*along-dx*across)}
}

// Fit the swimmer to the water under the shoulders, hips and kicking feet.
// Pressure anticipates the steep front. Shorter waves pass underneath;
// the stroke follows their slope instead of lifting both feet at once.
export function swell(front,p,bearing,phase,w){
 const fx=sin(bearing),fz=cos(bearing)
 function sample(a,b){
   const x=p.x+fx*a+fz*b,z=p.z+fz*a-fx*b
   const {rise,lift}=frontAt(front,x,z,w.height)
   const long=boreHeight(x,z,phase,w.surge)
   return {slope:long+.54*rise+.46*lift,water:long+rise}
 }
 const head=sample(.57,0),tail=sample(-.83,0)
 const left=sample(.16,-.34),right=sample(.16,.34)
 return {
   pitch:min(.68,max(-.29,Math.atan((head.slope-tail.slope)/1.4))),
   roll:.26*Math.atan((right.slope-left.slope)/.68),
   height:w.height+.42*head.water+.29*(left.water+right.water)
 }
}

// Only a handful of scalar parameters change per frame. The rest is
// evaluated in metres at each ray crossing. Keep in sync with frontAt.
export const frontGLSL=`
uniform vec4 front;
vec2 influx(vec2 q){
 if(front.w<=0.)return vec2(0.);
 vec2 p=mod(q+24.,48.)-24.;
 float side=p.x*front.y-p.y*front.x;
 float distanceIn=length(vec2(24.+dot(p,front.xy),max(0.,abs(side)-4.2)));
 float d=front.z-distanceIn+.43*sin(.87*side+.21*front.z)+.19*cos(1.74*side-.35*front.z);
 float edge=1.-smoothstep(21.6,24.,max(abs(p.x),abs(p.y)));
 float sharp=max(0.,-d)*1.18+max(0.,d)*.36;
 float crest=exp(-sharp*sharp);
 float wake=smoothstep(0.,1.7,d)*exp(-max(d,0.)*.135);
 float teeth=.93+.106*sin(1.37*side+.38*front.z)+.057*sin(3.27*side-front.z)+.034*sin(6.74*side+front.z*1.21);
 float rise=front.w*(crest*teeth+wake*(.36+.21*sin(d*1.95-side*.21)));
 if(front.x<0.)rise+=front.w/.32*mix(min(-.133-level,0.),.142-level,smoothstep(-1.1,1.6,d));
 return edge*vec2(rise,min(1.,front.w*1.74)*(crest+.46*wake));
}
`
