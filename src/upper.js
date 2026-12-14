// A side stair rises by six tenths for every metre north. The cut through
// the gallery must fit both the walker and the camera looking up from below.
import {sideStair} from './atlas.js'
import {galleryOpening} from './grips.js'
const {abs,min,max,sign}=Math
const slotEnd=-12.25,half=2.175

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
 if(abs(x)<11.4&&abs(z)<19.8)return false
 return !stairOpening(h,x,z)&&!galleryOpening(x,z)
}

export function stairHeight(h,x,z,y){
 if(abs(abs(x)-16)>(z<slotEnd?half:2)||abs(z)>20||!sideStair(h,x))return null
 const height=.6*(20-z)
 // A foot can find a tread from above the open stairwell, never from
 // the pavement below. The margin permits running down at a low frame rate.
 if(y<height-.44||y>height+.55&&z>=slotEnd)return null
 return height
}

// The person and the lens use the same sloping soffit. There is room to
// walk under the middle of a flight, but not through its last few treads.
export function stairStone(h,x,y,z){
 const across=abs(abs(x)-16)
 if(across>2.34||abs(z)>20||!sideStair(h,x))return false
 const above=y-.6*(20-z)
 if(across>1.78&&above>-.36&&above<1.22)return true
 return across<2.12&&above> -1.08&&above<.09
}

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
    // A fall can splash down inside the approach margin. Leave it
    // gradually, unless the stone itself has already reached the swimmer.
    const allowance=dt&&gap>2.79?abs(abs(from.x)-16)+4.75*dt:2.51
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

// Crossing out from a tread is a vault, not a straight leap through
// the balustrade. Measure the height where the path meets the rail.
export function stairCoping(h,start,end,y){
 const a=abs(start.x)-16,b=abs(end.x)-16
 if(abs(a)>1.8||abs(b)<2.2||abs(start.z)>20||!sideStair(h,start.x))return null
 const t=(sign(b)*2.06-a)/(b-a)
 const z=start.z+t*(end.z-start.z),height=.6*(20-z)
 if(abs(z)>20||y<.6*(20-start.z)-.44||y>height+1.33)return null
 return height+1.38
}

// When looking along a flight from the water, the shoulder can be just
// over the stone while the swimmer is clear. Tuck in parallel to the rail.
export function stairLens(h,p,ray,y){
 const side=sign(p.x),bank=abs(p.x)-16
 if(abs(bank)<2.37||abs(bank)>3.5||!sideStair(h,p.x))return
 const z=p.z+ray.z
 if(abs(z)>20.4||abs(y-.6*(20-z))>4.5)return
 const normal=side*sign(bank)
 const push=2.42-abs(bank)-ray.x*normal
 if(push>0&&push<1.15)ray.x+=normal*push*min(1,(1.15-push)/.55)
}

// A retracted lens still has to clear the local waterline. Its path
// through a rising crest is curved, even with a straight camera boom.
// Leave a gradually shrinking margin below the soffit and above the rail.
export function stairReach(h,p,y,ray,limit,minimum){
 if(abs(abs(p.x)-16)>2.5+abs(ray.x)||abs(p.z)>20+abs(ray.z)||!sideStair(h,p.x))return limit
 if(abs(y-.6*(20-p.z))>6+abs(ray.y)+.6*abs(ray.z))return limit
 for(let i=1;i<=18;i++){
   const t=i/18
   if(t-1/18>=limit)break
   const x=p.x+t*ray.x,z=p.z+t*ray.z,across=abs(abs(x)-16)
   if(across>=2.39||abs(z)>20)continue
   const high=max(y+t*ray.y,minimum(x,z))
   const above=high-.6*(20-z)
   const lo=across>2.17?-.41:-1.13,hi=across>1.73?1.27:.14
   const gap=max(0,lo-above,above-hi)
   limit=min(limit,(i-1)/18+gap*.8)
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
 if(h.kind!=='moon'&&y>=23.65&&y<25.62&&abs(p.z)<17.87&&abs(old.x)>=11.59&&abs(p.x)<12.1){
    p.x=s*min(abs(old.x),12.1)
 }
 if(abs(abs(p.x)-16)>2.67||abs(p.z)>20||!sideStair(h,p.x))return
 const here=abs(p.x)-16,prior=abs(old.x)-16
 const rise=.6*(20-p.z),margin=rise-y
 if(margin< -1.24||margin>2.84)return
 if(abs(prior)<=1.84||p.z<slotEnd&&abs(prior)<half&&margin<.49){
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
    p.x=s*(16+sign(prior)*min(abs(prior),2.47))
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
