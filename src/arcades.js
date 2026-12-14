// Walkable galleries below the great upper pavement. Each pier knows
// which edge it carries. The same edge is used for a descent.
import {ease} from './motion.js'
const {abs,hypot,min,max,sign,atan2,sin,cos}=Math

export function landing(pier,deck,x,z,dx,dz,depth=.82){
 pier.climb=deck.top
 pier.landing={deck,x,z,dx,dz,end:{x:x+dx*depth,z:z+dz*depth}}
}

export function deckGap(deck,x,y,z){
 const across=abs(x-deck.x)-deck.w
 const along=abs(z-deck.z)-deck.d
 return max(across,along,deck.bottom-y,y-deck.top)
}

export function deckFloor(decks,x,y,z){
 let level=-Infinity
 for(const deck of decks){
    if(y<deck.top-.064||deck.top<level)continue
    if(deckGap(deck,x,deck.top,z)<.087)level=deck.top
 }
 return level
}

// Follow the coping when walking roughly parallel to it. A sidestep,
// jump or turn away from the path still takes the player off the edge.
export function deckBalance(decks,p,y,dx,dz){
 for(const d of decks){
   if(d.w>.8||abs(y-d.top)>.006||deckGap(d,p.x,y,p.z)>.087)continue
   const speed=hypot(dx,dz)
   if(speed<.01)return
   const assist=ease((.5-abs(dx)/speed)/.245)
   const correction=(d.x-p.x)*min(2.1,speed*.72)
   return {dx:dx+(correction-dx)*assist,dz:dz+(sign(dz)*speed-dz)*assist}
 }
}

// The edge itself is a handhold as soon as the water lifts the
// swimmer within reach. Take it before reaching through to a column.
export function deckExit(decks,blocks,p,y,facing){
 for(const d of decks){
    if(d.top-y>2.63||d.top-y<.08)continue
    const x=p.x-d.x,z=p.z-d.z
    const u=abs(x)-d.w,v=abs(z)-d.d
    const gap=max(u,v)
    if(gap<-.08||gap>1.42)continue
    const dx=u>v?-sign(x):0,dz=u>v?0:-sign(z)
    if(gap>.83&&dx*sin(facing)+dz*cos(facing)<.3)continue
    const tx=d.x+sign(x)*min(abs(x),max(0,d.w-.62))
    const tz=d.z+sign(z)*min(abs(z),max(0,d.d-.62))
    if(blocks.some(b=>b.min<=d.top&&b.max>d.top&&hypot(tx-b.x,tz-b.z)<b.r+.19))continue
    return {x:tx,z:tz,height:d.top,heading:atan2(tx-p.x,tz-p.z),lip:gap,shore:true,tuck:.066}
 }
}

// A rising tide runs out from under the soffit. Guide a swimmer to
// the closest edge while there is still headroom. At the waterline the
// last few inches of the edge are a solid stop, even on a slow frame.
export function deckPassage(decks,p,old,y,line,dt){
 for(const deck of decks){
    if(y>=deck.top-.064)continue
    const room=deck.bottom-max(y,line)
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
 const {end,deck}=b.landing
 // A brief view down the gallery makes the new route legible.
 const yaw=deck.d>deck.w?(end.z>deck.z?0:Math.PI):sign(end.x)*Math.PI/2
 return {block:b,angle:atan2(dx,dz),base:max(0,b.min),width:.12,height:b.climb,end,outlook:{yaw,pitch:-.18}}
}

// Turn to the open side of the pier before the arch begins. Climb
// beside the spandrel and bring both hands onto the projecting slab.
export function arcadeFace(r,y){
 const b=r.block,{dx,dz,x,z}=b.landing
 const arc=atan2(dx,dz)-r.angle
 const from=max(b.min+.11,r.from??0)
 const turn=ease((y-from)/max(1.75,min(3.44,b.max-from-2.31)))
 const angle=r.angle+atan2(sin(arc),cos(arc))*turn
 r.dx=sin(angle);r.dz=cos(angle)
 const across=ease((y-b.max+1.14)/1.37)
 const edge=ease((y-b.max+1.96)/(b.climb-b.max+.22))
 const offset=(x-b.x)*dz-(z-b.z)*dx
 const radius=b.r+((b.x-x)*dx+(b.z-z)*dz-b.r)*edge
 r.x=b.x-r.dx*radius+r.dz*offset*across
 r.z=b.z-r.dz*radius-r.dx*offset*across
}

export function arcadeReturn(b,p,y){
 if(abs(y-b.climb)>.084)return null
 const {dx,dz,end,above,below}=b.landing
 if(hypot(p.x-end.x,p.z-end.z)>.97)return null
 const r=below?arcadeHold(b,b.x-below.x,b.z-below.z):arcadeHold(b,dx,dz)
 if(above&&hypot(p.x-above.x,p.z-above.z)<1.68){
    r.next=arcadeHold(above,above.x-p.x,above.z-p.z)
    arcadeFace(r.next,y)
 }
 arcadeFace(r,b.climb-1.51)
 return r
}

// The outer side of a fluted shaft is clear of the low nave galleries.
// Stay there until the boots clear the cornice, then resume the turn
// around the capital towards the upper pavement.
export function outsideDeck(b,angle,y,from=0){
 const delta=-sign(b.x)*Math.PI/2-angle
 const amount=ease((y-max(1.86,from))/2.35)*ease((b.deckTop+3.44-y)/3.44)
 return angle+atan2(sin(delta),cos(delta))*amount
}
