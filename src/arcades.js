// Walkable galleries below the great upper pavement. Each pier knows
// which edge it carries. The same edge is used for a descent.
import {ease} from './motion.js'
import {ringGap,ringFloor,ringBalance,ringExit,ringPassage} from './rounds.js'
const {abs,hypot,min,max,sign,atan2,sin,cos,sqrt}=Math

export function landing(pier,deck,x,z,dx,dz,depth=.82){
 pier.climb=deck.top
 pier.landing={deck,x,z,dx,dz,end:{x:x+dx*depth,z:z+dz*depth}}
}

export function deckGap(deck,x,y,z){
 if(deck.walk)return ringGap(deck,x,y,z)
 const across=abs(x-deck.x)-deck.w
 const along=abs(z-deck.z)-deck.d
 const slab=max(across,along,deck.bottom-y,y-deck.top)
 if(!deck.rail||slab<=0)return slab
 const side=abs(z-deck.z)
 const end=max(abs(abs(x)-deck.stop)-.1675,side-1.305)
 const edge=max(abs(x)-12,abs(side-1.182)-.1675)
 const rail=max(min(edge,end),deck.top-y,y-deck.top-deck.rail)
 const arch=max(abs(x)-12.12,side-1.1335,soffit(deck,x)-y,y-deck.bottom)
 return min(slab,rail,arch)
}

// Each bridge is supported by three arches, with a wide central bay.
// The rise of the wave reaches the narrow side bays first.
function soffit(deck,x){
 const central=abs(x)<6.32
 const u=central?x:abs(x)-9.22,r=central?5.63:2.43
 return deck.spring+sqrt(max(0,r*r-u*u))
}

export function deckFloor(decks,x,y,z){
 let level=-Infinity
 for(const deck of decks){
    if(y<deck.top-.064||deck.top<level)continue
    if(deck.walk){
       level=max(level,ringFloor(deck,hypot(x,z),y))
       continue
    }
    if(deck.rail){
       const d=abs(z-deck.z),lip=deck.top+deck.rail
       const end=abs(abs(x)-deck.stop)<.26&&d<1.49
       const side=abs(x)<12.13&&abs(d-1.182)<.26
       if((end||side)&&y>=lip-.064){level=lip;continue}
       if(d>1.182||abs(x)>deck.stop)continue
    }
    if(deckGap(deck,x,deck.top,z)<.087)level=deck.top
 }
 return level
}

// A crest between the swimmer and the lens can lift the eye above
// the original sightline and into the underside of an arch.
export function deckReach(decks,p,y,ray,limit,minimum){
 if(y<3.2)return limit
 for(let i=1;i<=18&&(i-1)/18<limit;i++){
    const t=i/18,x=p.x+t*ray.x,z=p.z+t*ray.z
    const high=minimum(x,z)
    if(y+t*ray.y>=high)continue
    for(const d of decks){
       const gap=deckGap(d,x,high,z)-.118
       if(gap<.32)limit=min(limit,(i-1)/18+max(0,gap)/.32)
    }
 }
 return limit
}

// Follow the coping when walking roughly parallel to it. A sidestep,
// jump or turn away from the path still takes the player off the edge.
export function deckBalance(decks,p,y,dx,dz){
 for(const d of decks){
   if(d.w>.8&&!d.rail)continue
   const high=d.dome&&abs(y-d.peak)<.006
   if(!high&&abs(y-d.top)>.006||deckGap(d,p.x,y,p.z)>.087)continue
   const speed=hypot(dx,dz)
   if(speed<.01)return
   if(d.walk)return ringBalance(d,p,dx,dz,high?d.oculus:d.walk)
   if(d.rail){
      const assist=ease((.5-abs(dz)/speed)/.245)
      const centre=(d.z-p.z)*min(2.9,speed*1.16)
      return {dx:dx+(sign(dx)*speed-dx)*assist,dz:dz+(centre-dz)*assist}
   }
   const assist=ease((.5-abs(dx)/speed)/.245)
   const correction=(d.x-p.x)*min(2.1,speed*.72)
   return {dx:dx+(correction-dx)*assist,dz:dz+(sign(dz)*speed-dz)*assist}
 }
}

// The edge itself is a handhold as soon as the water lifts the
// swimmer within reach. Take it before reaching through to a column.
export function deckExit(decks,blocks,p,y,facing){
 for(const d of decks){
    if(d.top+(d.rail||0)-y>2.63||d.top-y<.08)continue
    if(d.walk)return ringExit(d,p,facing)
    const x=p.x-d.x,z=p.z-d.z
    const u=abs(x)-d.w,v=abs(z)-d.d
    const gap=max(u,v)
    if(gap<-.08||gap>1.42)continue
    const dx=u>v?-sign(x):0,dz=u>v?0:-sign(z)
    if(gap>.83&&dx*sin(facing)+dz*cos(facing)<.3)continue
    const tx=d.x+sign(x)*min(abs(x),max(0,(d.stop??d.w)-.62))
    if(d.rail&&abs(tx-p.x)>1.92)continue
    const tz=d.rail?d.z:d.z+sign(z)*min(abs(z),max(0,d.d-.62))
    if(blocks.some(b=>b.min<=d.top&&b.max>d.top&&hypot(tx-b.x,tz-b.z)<b.r+.19))continue
    return {x:tx,z:tz,height:d.top,rail:d.rail,heading:atan2(tx-p.x,tz-p.z),lip:gap,shore:true,tuck:.066}
 }
}

// A rising tide runs out from under the soffit. Guide a swimmer to
// the closest edge while there is still headroom. At the waterline the
// last few inches of the edge are a solid stop, even on a slow frame.
export function deckPassage(decks,p,old,y,line,dt){
 for(const deck of decks){
    if(deck.walk){ringPassage(deck,p,old,y,line,dt);continue}
    if(y>=deck.top-.064){
       if(deck.rail&&y<deck.top+deck.rail&&abs(p.x)<deck.w+.35&&abs(p.z-deck.z)<1.69){
          const u=old.z-deck.z,v=p.z-deck.z
          const drift=dt?2.68*dt:Infinity
          if(abs(old.x)>=deck.stop){
             p.x=sign(old.x)*max(abs(p.x),min(deck.w+.24,abs(old.x)+drift))
             continue
          }
          if(abs(old.x)<deck.stop&&abs(u)<1.182){
             p.x=sign(p.x)*min(abs(p.x),max(deck.stop-.416,abs(old.x)))
          }
          // As the tide ebbs, ease clear of the thin outer moulding
          // before gravity takes over from buoyancy.
          if(abs(u)<1.182)p.z=deck.z+sign(v)*min(abs(v),max(.772,abs(u)-drift))
          else p.z=deck.z+sign(u)*max(abs(v),min(1.724,abs(u)+drift))
       }
       continue
    }
    const room=(deck.rail?soffit(deck,p.x):deck.bottom)-max(y,line)
    if(room>5.88)continue
    const wet=Number.isFinite(line)
    if(!wet&&room>1.8)continue
    const gap=wet?min(1,(5.88-room)/3.33):1
    const margin=.38-(1-gap)*(min(deck.w,deck.d)+.38)
    const u=p.x-deck.x,v=p.z-deck.z
    if(abs(u)>=deck.w+margin||abs(v)>=deck.d+margin)continue
    const x=old.x-deck.x,z=old.z-deck.z
    const slip=dt?dt*4.85:Infinity
    if(abs(x)-deck.w>abs(z)-deck.d){
       const side=sign(x||u||1)
       p.x=deck.x+side*min(deck.w+margin,abs(x)+slip)
    }else{
       const side=sign(z||v||1)
       p.z=deck.z+side*min(deck.d+margin,abs(z)+slip)
    }
 }
}

export function arcadeHold(b,dx,dz){
 const {deck}=b.landing
 let {end}=b.landing
 // A bridge pier may be climbed from either bank. Mirror the hold
 // on the side of approach so the route never crosses the bridge.
 const direction=deck.rail&&dz>0?-1:1
 if(direction<0)end={x:end.x,z:2*b.z-end.z}
 // A brief view down the gallery makes the new route legible.
 const yaw=deck.walk?atan2(-end.z,end.x):deck.d>deck.w?(end.z>deck.z?0:Math.PI):sign(end.x)*Math.PI/2
 return {block:b,angle:atan2(dx,dz),direction,base:max(0,b.min),width:.12,height:b.climb,end,outlook:{yaw,pitch:deck.walk?-.345:-.18}}
}

// Turn to the open side of the pier before the arch begins. Climb
// beside the spandrel and bring both hands onto the projecting slab.
export function arcadeFace(r,y){
 const b=r.block,{dx,x,deck}=b.landing
 const dz=b.landing.dz*r.direction,z=b.z+(b.landing.z-b.z)*r.direction
 const arc=atan2(dx,dz)-r.angle
 const from=max(b.min+.11,r.from??0)
 const turn=ease((y-from)/max(1.75,min(3.44,b.max-from-2.31)))
 const angle=r.angle+atan2(sin(arc),cos(arc))*turn
 r.dx=sin(angle);r.dz=cos(angle)
 const across=deck.rail?ease((y-b.max-.19)/3.71):ease((y-b.max+1.14)/1.37)
 const edge=ease((y-b.max+1.96)/(b.climb-b.max+.22))
 const offset=(x-b.x)*dz-(z-b.z)*dx
 let radius=b.r+((b.x-x)*dx+(b.z-z)*dz-b.r)*edge
 if(deck.rail){
    // The two square supports flare at the foot and at the spring.
    const flare=ease((1.29-y)/.84)
    const square=min((.78+.26*flare)/abs(r.dx),(1.165+.275*flare)/abs(r.dz))
    if(b.square)radius=max(radius,square-.065)
    radius=max(radius,1.16*ease((y-b.max+3.61)/1.82))
 }
 r.x=b.x-r.dx*radius+r.dz*offset*across
 r.z=b.z-r.dz*radius-r.dx*offset*across
}

export function arcadeReturn(b,p,y){
 if(abs(y-b.climb)>.084)return null
 const {dx,dz,end,above,below,deck}=b.landing
 if(deck.rail){
    if(abs(p.x-end.x)>.83||abs(p.z-b.z)>1.14)return null
    const r=arcadeHold(b,0,-sign(p.z-b.z||1))
    arcadeFace(r,b.climb+deck.rail-1.51)
    return r
 }
 if(hypot(p.x-end.x,p.z-end.z)>.97)return null
 const r=below?arcadeHold(b,b.x-below.x,b.z-below.z):arcadeHold(b,dx,dz)
 if(above&&hypot(p.x-above.x,p.z-above.z)<1.68){
    r.next=arcadeHold(above,above.x-p.x,above.z-p.z)
    arcadeFace(r.next,y)
 }
 arcadeFace(r,b.climb-1.51)
 return r
}

// A bridge spans east to west. The adjoining piers give the limits
// of a hand traverse and a way to continue climbing down at either end.
export function bridgeRail(blocks,p,y,heading){
 let low,high,deck
 for(const b of blocks){
    const d=b.landing?.deck
    if(!d?.rail||abs(y-d.top)>.084||abs(p.z-d.z)>1.14)continue
    deck=d
    const x=b.landing.end.x
    if(x<p.x&&(!low||low.landing.end.x<x))low=b
    if(x>p.x&&(!high||high.landing.end.x>x))high=b
 }
 if(!low||!high)return
 // The shorter bays have a figure standing in one balustrade. Use
 // the uninterrupted side so the hands can reach either end.
 const side=sign(abs(p.z-deck.z)>.08?p.z-deck.z:cos(heading))||1
 const direction=low.x*high.x>0?-sign(low.x):side
 const pier=b=>{
    const r=arcadeHold(b,0,-direction)
    arcadeFace(r,b.climb+deck.rail-1.51)
    return r
 }
 const a=pier(low),b=pier(high)
 return {dx:0,dz:-direction,x:p.x,z:a.z,width:0,height:deck.top,end:{x:p.x,z:deck.z},
    rail:{low:a,high:b,centre:(a.x+b.x)/2,start:p.x,rate:0,lateral:0,lip:deck.rail}}
}

// The outer side of a fluted shaft is clear of the low nave galleries.
// Stay there until the boots clear the cornice, then resume the turn
// around the capital towards the upper pavement.
export function outsideDeck(b,angle,exit,y,from=0){
 // On an approach from the gallery itself, the statues on the nave
 // side stand between the hands and the shaft. Catch the exposed
 // flutes beside the console, already above the projecting cornice.
 if(from>=b.deckTop){
    const direction=sign(b.x)*sign(cos(exit))
    return exit+direction*min(.414,direction*(angle-exit))
 }
 // Choose the side of the shaft from the fixed exit, so a sideways
 // step across the opposite flute cannot reverse a turn in progress.
 const delta=-sign(b.x)*Math.PI/2-exit
 const outside=exit+atan2(sin(delta),cos(delta))
 const amount=ease((y-max(1.86,from))/2.35)*ease((b.deckTop+3.44-y)/3.44)
 return angle+(outside-angle)*amount
}
