// Three arrivals in the same clock as the journal's tide chart. The last
// two have a short, steep lip and a long back, like a bore in shallow water.
import {sheltered,span} from './atlas.js'
import {secondsAt} from './almanac.js'
import {boreHeight} from './motion.js'
const {min,max,hypot,sin,cos,exp,abs,round}=Math
const ramp=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
const quiet=[0,0,0,0]
const ebbSpeed=8.45
const carriesFlood=kind=>kind==='bed'||kind==='meeting'||
   !sheltered(kind)&&!['nest','lake','coral','lantern'].includes(kind)

// The moving lip in the shallow-water grid lasts only a fraction of a
// second. The water behind it keeps moving through the open doors.
// Velocities here are metres per second, added before stone collision.
// The middle stream outruns a crawl. Beside the piers it can be escaped.
export function floodPull(room,t,p,depth){
 if(depth<=.15||t<86||t>=139)return null
 const x=p.x-room.x*span,z=p.z-room.z*span
 // The central stair at the end of the channel breaks the stream.
 // Carry a swimmer clear of the sill, then leave the lower courts calm.
 const shell=room.kind==='lantern'&&room.x===-2&&room.z===-3&&room.storey===0&&t>=122&&z>12
 if(!shell&&!carriesFlood(room.kind))return null
 const load=ramp((depth-.15)/.87)
 const channel=d=>1-ramp((abs(d)-4)/11)
 const pulse=(a,b,c,d)=>ramp((t-a)/(b-a))*ramp((d-t)/(d-c))
 // Wind-driven cross current. It can take a wader off course before
 // there is enough water to swim. The foreground crest is still local.
 const west=pulse(86.2,91,93,98)*1.63
 const clash=room.kind==='meeting'?pulse(105,109,110,114):0
 const arrival=108.5+(24+z)/8.65
 // The high mark lasts ten seconds. Keep water moving through the doors
 // until the head of the flood falls and the flow reverses.
 const rush=ramp((t-arrival+.25)/1.45)*(.58*ramp((120-t)/2.8)+.42*ramp((122-t)/.65))
 const back=pulse(122,124.4,136,139)
 if(!(west||rush||back||clash))return null
 // The sleeping hall fills more slowly, but its water pours back out
 // through the same narrows. Let a cross-stroke beat the lateral pull.
 const along=(room.kind==='bed'?4.33:5.7)*rush-ebbSpeed*back
 const draw=abs(along)
 const sideways=west*channel(z)-clash*2.8
 if(room.kind==='moon')return {x:load*(-along-sideways)*channel(z),z:0}
 const scale=load*(shell?ramp((z-12)/12):1)
 return {x:scale*(sideways-clampSide(x)*draw*channel(x)*(back?.19:.41)),
    z:scale*(along*channel(x)+clash*.71*sin(x*.4+t))}
}
function clampSide(x){return Math.sign(x)*ramp((abs(x)-1)/6)}

// Follow the visitor under as the last of the ebb draws the centre
// channel out through the sea stairs. Near the piers the water slackens.
// Only count motion resolved against stone, never a clock seek.
export function sweptOut(room,t,p,previous,pull){
 if(!pull||pull.z>=-4||p.z>=previous.z||abs(p.x-room.x*span)>4.2)return false
 return t>=135.8||room.kind==='tides'&&t>=122&&p.z-room.z*span< -21
}

// Follow the visitor along the same northward channel through the
// Second Western and Second North-Western Halls to the central sea
// stair in the Ninth Vestibule. Solve in seconds so entering a different
// hall or turning the tide chart never starts a new copy of the journey.
export function visitorFlood(t){
 if(!(t>=106.5&&t<154))return null
 const cross=ramp((t-106.5)/5.5),rush=ramp((t-111)/6.7)
 const elapsed=max(0,secondsAt(t)-secondsAt(122))
 // Accelerate for two seconds, run at the speed of the ebb, ease
 // under the surface at the stair. The plinth stays empty at low water.
 const travel=3*span+19.3,duration=travel/ebbSpeed+2
 const left=max(0,duration-elapsed)
 const distance=elapsed<2?ebbSpeed*elapsed**2/4:
    left<2?travel-ebbSpeed*left**2/4:ebbSpeed*(elapsed-1)
 const sink=ramp((elapsed-duration+1)/3)
 return {x:-6.4*cross+1.46*sin(6*rush)+.55*sin(elapsed*.84),z:19.3*rush-distance,
   turn:cross*1.4-3.1*ramp(elapsed/2),sink,hidden:sink===1}
}
export function arrivalFront(h,t){
 if(!h||sheltered(h.kind)||['coral','lake','nest'].includes(h.kind))return quiet
 const packet=(x,z,start,speed,end,power)=>[h.kind==='moon'?-1:x,h.kind==='moon'?0:z,(t-start)*speed,power*ramp((t-start+1)/1.6)*ramp((end-t)/2.4)]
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

// Pressure under the body is spatially broader than a single whitecap.
// Sample in hall coordinates even when the actor is on the doorway sill.
export function pressure(field,front,p,level){
 if(!field)return frontAt(front,p.x,p.z,level)
 const {x,z}=p
 const {rise,air}=field.sample(x,z)
 const near=(field.sample(x+.55,z).rise+field.sample(x-.55,z).rise+
             field.sample(x,z+.55).rise+field.sample(x,z-.55).rise)*.25
 return {rise,lift:.38*rise+.62*near,foam:air,clearance:max(rise,near)}
}
export function current(front,p,level,field){
 if(field){
    const {x,z}=field.sample(p.x,p.z)
    const scale=.82/(1+.13*hypot(x,z))
    return {x:x*scale,z:z*scale}
 }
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
export function swell(front,p,bearing,phase,w,field){
 const fx=sin(bearing),fz=cos(bearing)
 function sample(a,b){
   const x=p.x+fx*a+fz*b,z=p.z+fz*a-fx*b
   if(field){
      const {rise}=field.sample(x,z)
      return {slope:rise,water:rise}
   }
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

// One loss of balance per breaking front. Sample the head drop along
// the local current so reflected bores can hit from the side or behind.
// Height on its own cannot trigger a hit, even at the top of the tide.
export function waveImpact(){
 const state={update,reset}
 function reset(){
    Object.assign(state,{age:2,x:0,z:0,power:0,sweep:0,stagger:0,lean:0,flinch:0,hit:false})
 }
 function update(field,p,level,dt,advancing,swimming,braced){
    state.hit=false
    if(!dt||braced){reset();return state}
    state.age+=dt
    if(advancing&&field?.ready&&(state.age>1.16||state.age<.215)){
       const {rise,x,z}=field.sample(p.x,p.z)
       const speed=hypot(x,z),depth=level+rise-p.y
       if(speed>.38&&rise>.24&&depth>.26){
          const nx=x/speed,nz=z/speed
          const front=field.sample(p.x+nx*.55,p.z+nz*.55).rise
          const tail=field.sample(p.x-nx*.55,p.z-nz*.55).rise
          const steep=max(0,tail-front)
          const wet=ramp((depth-.26)/.57)*ramp((rise-.24)/.55)
          const force=wet*ramp((speed-.38)/.93)*ramp((steep-.083)/.52)
          if(force>.11&&state.age>1.16){
             state.hit=true
             state.age=0;state.power=0
             state.wading=!swimming
          }
          if(state.age<.215&&force>state.power){
             state.x=nx;state.z=nz;state.power=force
          }
       }
    }
    const a=state.age,power=state.power
    // Keep the physical impulse separate from deliberate travel. A
    // swimmer cannot enter a stroke just by being carried backwards.
    state.sweep=power*(state.wading?1.92:.91)*ramp(a/.119)*(1-ramp((a-.15)/.423))
    state.stagger=power*ramp(a/.137)*(1-ramp((a-.24)/.56))
    state.lean=state.stagger-.29*power*ramp((a-.38)/.28)*(1-ramp((a-.68)/.36))
    state.flinch=power*ramp(a/.094)*(1-ramp((a-.12)/.31))
    return state
 }
 reset()
 return state
}
