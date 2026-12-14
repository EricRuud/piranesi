// A side stair rises by six tenths for every metre north. The cut through
// the gallery must fit both the walker and the camera looking up from below.
import {sideStair} from './atlas.js'
import {ease} from './motion.js'
import {galleryOpening,slot} from './grips.js'
const {abs,min,max,sign}=Math
const slotEnd=-12.25,half=2.175

// Slender uprights, square bases and cornices around the upper
// gallery. Index the actual placements as the hall is assembled,
// including the quarter turns of the four surrounding walls.
export function galleryTrim(){
 const bins=new Map()
 const bin=x=>Math.floor(x*.5)
 function add(m){
    const a=m.elements,y=a[13]
    if(y<20.1||y>26.6)return
    if(abs(a[1])+abs(a[4])+abs(a[6])+abs(a[9])>.001||min(abs(a[0]),abs(a[2]))>.001)return
    const x=a[12],z=a[14],u=(abs(a[0])+abs(a[8]))*.5,v=(abs(a[2])+abs(a[10]))*.5
    const b={x,y,z,u,v,h:abs(a[5])*.5}
    for(let i=bin(x-u-.36);i<=bin(x+u+.36);i++)for(let j=bin(z-v-.36);j<=bin(z+v+.36);j++){
       const key=i*32+j
       if(!bins.has(key))bins.set(key,[])
       bins.get(key).push(b)
    }
 }
 function gap(x,y,z){
    if(y<19.4||y>27.4)return Infinity
    const list=bins.get(bin(x)*32+bin(z))
    if(!list)return Infinity
    let d=Infinity
    for(const b of list){
       const dy=abs(b.y-y)-b.h
       if(dy<.36)d=min(d,max(dy,abs(b.x-x)-b.u,abs(b.z-z)-b.v))
    }
    return d-.055
 }
 return {add,gap}
}

export function sidePaving(h,tile,s){
 const start=sideStair(h,s)?slotEnd:-20
 tile(s*16,23.5,(start+24)/2,half*2,1,24-start)
 tile(s*16,23.5,-22,half*2,1,4)
}

export function stairOpening(h,x,z){
 return z>=-20&&z<slotEnd&&abs(abs(x)-16)<half&&sideStair(h,x)
}

export function upperFloor(h,x,z){
 if(h.kind==='ruin'||h.kind==='lake')return false
 // The world-space translation can move an exact edge a fraction
 // of a millimetre inside the opening when converted back to the hall.
 if(abs(x)<11.4-1e-8&&abs(z)<19.8-1e-8)return false
 return !stairOpening(h,x,z)&&!galleryOpening(x,z)
}

// Clearance at the lip of each cut. A ray can pass the corner of
// the slab between two samples, especially when the eye is falling.
export function upperGap(h,x,y,z){
 if(y<22.15||y>24.8||h.kind==='ruin'||h.kind==='lake')return Infinity
 const u=abs(x),v=abs(z)
 let free=min(11.4-u,19.8-v)
 if(u>slot.inner&&u<slot.outer)free=max(free,min(u-slot.inner,slot.outer-u,v-slot.first,slot.last-v))
 if(abs(u-16)<half&&sideStair(h,x))free=max(free,min(z+20,slotEnd-z,half-abs(u-16)))
 return max(free-.075,y-24.11,22.84-y)
}

// After missing the edge the body has to clear the soffit before
// moving back under the floor. Preserve the component along the edge.
export function clearOpening(h,old,p,y,dt){
 if(y>=23.935||y<=12.86||h.kind==='ruin'||h.kind==='lake')return
 const x=abs(old.x),z=abs(old.z)
 // The side of the nave is deeper than the floor. Do not drift
 // under the spring of the next arch until the head fits below it.
 const side=x<11.4&&x>9&&z<18.12
 if(y<=20.28){
    // When the boots pass the square capital the head is still
    // level with it. Clear the projecting leaves before drifting
    // back towards the narrower shaft in the last part of the fall.
    const pier=abs(z-(z>12?18:6))<2.08&&x>9&&x<11.4
    const arch=side&&y+1.94>=16.65+Math.sqrt(max(0,4.39**2-(z-(z>6?12:0))**2))
    if(!arch&&!pier)return
    const edge=pier?9.72+.51*ease((y-17.42)/1.7)+1.11*ease((14.12-y)/1.26):10.23
    p.x=sign(old.x)*min(abs(p.x),max(edge,x-dt*2.82))
    return
 }
 const sq=galleryOpening(old.x,old.z)
 const stair=stairOpening(h,old.x,old.z)
 if(stair&&y<=.6*(20-old.z)+.16)return
 if(!stair&&!sq&&(x>=11.4||z>=19.8))return
 // Ease away from the lip, including when dropping almost vertically.
 function tuck(u,v,lo,hi,depth=.784){
    const step=dt*3.14
    const distance=.32+depth*ease((23.95-y)/1.37)
    return max(min(lo+distance,u+step),min(max(hi-distance,u-step),v))
 }
 if(stair){
    p.x=sign(old.x)*tuck(x,abs(p.x),16-half,16+half)
    p.z=tuck(old.z,p.z,-20,slotEnd)
 }else if(sq){
    p.x=sign(old.x)*tuck(x,abs(p.x),slot.inner,slot.outer)
    p.z=sign(old.z)*tuck(z,abs(p.z),slot.first,slot.last)
 }else{
    p.x=tuck(old.x,p.x,-11.4,11.4,side?1.17:.784)
    p.z=tuck(old.z,p.z,-19.8,19.8)
 }
}

export function stairHeight(h,x,z,y){
 if(abs(abs(x)-16)>(z<slotEnd?half:2)||abs(z)>20||!sideStair(h,x))return null
 const height=.6*(20-z)
 // A foot can find a tread from above the open stairwell, never from
 // the pavement below. The margin permits running down at a low frame rate.
 if(y<height-.44||y>height+.55&&z>=slotEnd)return null
 return height
}

// Returning to walking mode by a flight can put the chosen point in
// the last few steps, or inside the rail. Set down on the nearer side.
export function stairLanding(h,p,y){
 const across=abs(p.x)-16,rise=.6*(20-p.z)
 if(abs(across)>2.47||p.z< -20||p.z>20.66||!sideStair(h,p.x)||rise-y>2.84||y-rise>1.24)return y
 if(p.z>20){
    roundNewel(p,across)
    return y
 }
 if(abs(across)>2.05){
    p.x=sign(p.x)*(16+sign(across)*2.47)
    return y
 }
 p.x=sign(p.x)*(16+max(-1.64,min(1.64,across)))
 return rise
}

function roundNewel(p,prior){
 const a=abs(p.x)-16,w=ease((20.66-p.z)/.66)
 const distance=abs(prior)<2.035?min(abs(a),2.035-.395*w):max(abs(a),2.035+.435*w)
 p.x=sign(p.x)*(16+sign(a)*distance)
}

// The base of the post faces a handrail. Reach around to the nearest
// exposed flute instead of putting both feet inside the rail.
export function stairGrip(h,r){
 const b=r.block
 if(!b?.column||b.z!==18||abs(b.x)!==12||!sideStair(h,b.x))return
 const lateral=sign(b.x)*Math.sin(r.angle)
 if(lateral<-.77)r.angle=Math.atan2(-sign(b.x)*.77,-r.exit*Math.sqrt(1-.77**2))
}

// In the shallows, a bore can reach eye height underneath a low tread
// before the feet actually float. Back out under the rising soffit while
// the swimmer moves towards a clear side of the stair.
export function stairWash(h,p,from,y,water,dt){
 if(abs(abs(p.x)-16)>2.26||abs(p.z)>20||!sideStair(h,p.x))return
 const rise=.6*(20-p.z)
 if(rise-y<2.09||rise>water+1.83)return
 p.z=min(p.z,max(from.z-dt*4.2,20-(water+1.83)/.6))
}

// The person and the lens use the same sloping soffit. There is room to
// walk under the middle of a flight, but not through its last few treads.
export function stairGap(h,x,y,z){
 const across=abs(abs(x)-16)
 if(across>2.94||abs(z)>20.6||!sideStair(h,x))return Infinity
 const above=y-.6*(20-z)
 const rail=max(1.78-across,across-2.34,-.36-above,above-1.22)
 const flight=max(across-2.12,-1.08-above,above-.09)
 return max(abs(z)-20,min(rail,flight))
}
export function stairStone(h,x,y,z){return stairGap(h,x,y,z)<=0}

// As the gap under a stair gets shallower, a swimmer can still turn
// toward either bank. Clear the soffit before the tide reaches head
// height. Coming from above, stay on the clear side of the handrail.
export function stairPassage(h,p,y,crest=y,from=p,dt=0){
 const x=abs(p.x)-16
 if(abs(x)>=2.51||abs(p.z)>20||!sideStair(h,p.x))return
 const gap=.6*(20-p.z)-y
 if(gap<=-2.12)return
 let offset=abs(x)
 if(gap>.44){
    const headroom=.6*(20-p.z)-max(y,crest)
    const desired=2.51*min(1,(5.1-headroom)/2.31)
    // Measure the previous position on this side of the centreline.
    // A stroke across the middle must not double the distance travelled.
    const allowance=dt?(sign(x)||1)*(abs(from.x)-16)+4.75*dt:2.51
    offset=max(offset,min(allowance,desired))
 }else if(offset>1.64){
    // On the ebb, move clear of the submerged parapet on whichever
    // side the swimmer approached from. Widen its margin gradually.
    const margin=min(1,(gap+2.12)/.8)
    const inside=abs(abs(from.x)-16)<2.035
    offset=inside?min(offset,2.035-.395*margin):max(offset,2.035+.475*margin)
 }
 p.x=sign(p.x)*(16+(sign(x)||1)*offset)
}

// Horizontal travel starts after push-off and ends as the hands
// take the weight. Invert the smooth step to time each rail edge.
const railFlight=.62
function railTime(fraction){
 const x=min(1,max(0,fraction))
 return .5-railFlight*Math.sin(Math.asin(1-2*x)/3)
}
export function stairCoping(h,start,end,y,landing){
 const a=abs(start.x)-16,b=abs(end.x)-16
 if(abs(a)>1.8||abs(b)<2.2||abs(start.z)>20||!sideStair(h,start.x))return null
 const t=(sign(b)*2.06-a)/(b-a)
 const z=start.z+t*(end.z-start.z),height=.6*(20-z)
 if(abs(z)>20||y<.6*(20-start.z)-.44||y>height+1.33)return null
 // A diagonal crosses the sloping rail at two different heights.
 // The arc must clear both, even when starting beside the newel.
 const span=.28/abs(b-a)
 const takeoff=railTime(t-span),catchAt=railTime(t+span)
 const crest=(takeoff+catchAt)/2
 const top=height+1.31+.6*abs(end.z-start.z)*span
 const high=max(y+.24,landing+.21,y+(top-y)/rise(takeoff/crest),
    landing+(top-landing)/rise((1-catchAt)/(1-crest)))
 return {crest,high}
}

function rise(t){
 return 1-(1-t)**2*(1+.42*t)
}

export function overRail(p,start,end,{crest,high},t){
 p.lerpVectors(start,end,ease(.5+(t-.5)/railFlight))
 const base=t<crest?start.y:end.y
 const u=t<crest?t/crest:(1-t)/(1-crest)
 p.y=base+(high-base)*rise(u)
}

// Even when the walker or swimmer is clear, the shoulder may overhang
// the flight. Tuck in parallel to the rail.
export function stairLens(h,p,ray,y){
 const side=sign(p.x),bank=abs(p.x)-16
 if(abs(bank)<2.29||abs(bank)>3.7||!sideStair(h,p.x))return
 const z=p.z+ray.z
 const height=abs(y-.6*(20-z))
 if(abs(p.z)>21.6||height>4.5)return
 const normal=side*sign(bank)
 const push=2.42-abs(bank)-ray.x*normal
 if(push>0&&push<1.15){
    const bankWeight=ease((abs(bank)-2.29)/.17)*ease((3.7-abs(bank))/.52)
    const blend=ease((4.5-height)/2.1)*ease((21.6-abs(p.z))/1.38)
    ray.x+=normal*push*min(1,(1.15-push)/.55)*blend*bankWeight
 }
}

// A retracted lens still has to clear the local waterline. Its path
// through a rising crest is curved, even with a straight camera boom.
// Leave a gradually shrinking margin below the soffit and above the rail.
export function stairReach(h,p,y,ray,limit,minimum){
 if(abs(abs(p.x)-16)>2.85+abs(ray.x)||abs(p.z)>20.46+abs(ray.z)||!sideStair(h,p.x))return limit
 if(abs(y-.6*(20-p.z))>6+abs(ray.y)+.6*abs(ray.z))return limit
 for(let i=1;i<=18;i++){
   const t=i/18
   if(t-1/18>=limit)break
   const x=p.x+t*ray.x,z=p.z+t*ray.z
   if(abs(abs(x)-16)>=2.85||abs(z)>20.46)continue
   const high=max(y+t*ray.y,minimum(x,z))
   const gap=max(0,abs(z)-20,stairGap(h,x,high,z)-.05)
   limit=min(limit,(i-1)/18+gap/.46)
 }
 return limit
}

// The long transverse arches are hollow underneath. A solid rectangle
// here would obscure a whole bay. Include the carved soffit and the
// projecting trim at both edges of each curved band.
export function archGap(h,x,y,z){
 if(y<15.9||y>29.3||h.kind==='ruin'||h.kind==='lake')return Infinity
 const a=abs(x),b=abs(z)
 const cross=Math.sqrt(x*x+(y-16.68)**2)
 const band=max(abs(b-(b>12?18:6))-1.13,10.4-cross,cross-11.98)
 const r=Math.sqrt((b-(b>6?12:0))**2+(y-16.65)**2)
 const along=max(abs(a-12)-1.39,b-18.12,y-22.45,4.42-r,min(abs(a-12)-1.18,r-5.15))
 return max(16.55-y,y-28.65,min(band,along))
}
export function archStone(h,x,y,z){
 return archGap(h,x,y,z)<0
}

export function upperBounds(h,old,p,y){
 if(h.kind==='ruin'||h.kind==='lake')return
 const s=sign(p.x)
 // A short return of the parapet remains even in the Moon Hall.
 // Round its projecting cap as the walker steps from the side aisle
 // onto the gallery over a door. Leave the inside face free to climb.
 if(y>=23.65&&y<25.62&&abs(p.z)>18.5&&abs(p.z)<20.38&&abs(abs(p.x)-11.59)<.58){
    const x=abs(p.x)-11.59,z=abs(p.z)
    const centre=max(19.18,min(19.8,z))
    const distance=Math.hypot(x,z-centre)
    if(distance>0&&distance<.56){
       p.x=s*(11.59+x*.56/distance)
       p.z=sign(p.z)*(centre+(z-centre)*.56/distance)
    }
 }
 if(h.kind!=='moon'&&y>=23.65&&y<25.62&&abs(p.z)<17.87&&abs(old.x)>=11.59&&abs(p.x)<12.1){
    p.x=s*min(abs(old.x),12.1)
 }
 if(abs(abs(p.x)-16)>2.67||abs(p.z)>20.66||!sideStair(h,p.x))return
 const prior=abs(old.x)-16
 // Round the foot of either rail as the walker enters the first
 // tread from the south. A straight approach must clear the newel too.
 if(old.z>=20&&p.z<old.z&&y<1.24)roundNewel(p,prior)
 if(abs(p.z)>20)return
 const here=abs(p.x)-16
 const rise=.6*(20-p.z),margin=rise-y
 if(margin< -1.24||margin>2.84)return
 if(abs(prior)<=1.84||old.z>=20&&abs(here)<1.84||p.z<slotEnd&&abs(prior)<half&&margin<.49){
    // Keep feet on the stairs unless deliberately clearing the rail.
    if(margin<.49){
       // When stepping in from the open upper side, allow the next
       // stride to carry the player clear of the rail without a snap.
       const bound=max(1.64,abs(prior))
       p.x=s*(16+min(bound,max(-bound,here)))
    }else if(y<.6*(20-old.z)-.45){
       // From beneath, stop where the underside would touch the head.
       p.z=min(p.z,max(old.z,20-(y+2.84)/.6))
    }
 }else if(abs(here)<2.47){
    p.x=s*(16+sign(prior)*max(sign(prior)*here,min(abs(prior),2.47)))
    if(margin>.49&&abs(prior)<2.47)p.z=min(p.z,max(old.z,20-(y+2.84)/.6))
 }
}

// At the foot of a flight, a deliberate vault can cross the low railing.
// The tread on the far side determines how far the body settles.
export function stairVault(h,p,y,heading){
 const from=abs(p.x)-16,d=abs(from)
 if(d<2.12||d>3.28||p.z>19.84||p.z< -19.2||!sideStair(h,p.x))return null
 const height=.6*(20-p.z),dx=-sign(p.x)*sign(from)
 if(height-y<-.07||height-y>1.28||Math.sin(heading)*dx<.53)return null
 return {height,x:sign(p.x)*(16+1.17*sign(from)),z:p.z,lip:d-2.06,heading:dx*Math.PI/2,rail:1.17}
}
