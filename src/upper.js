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

// The long transverse arches are hollow underneath. A solid rectangle
// here would obscure a whole bay. Include the carved soffit and the
// projecting trim at both edges of each curved band.
export function archStone(h,x,y,z){
 if(y<16.55||y>28.65||h.kind==='ruin'||h.kind==='lake')return false
 const a=abs(x),b=abs(z)
 if(abs(b-(b>12?18:6))<1.13){
    const r=x*x+(y-16.68)**2
    if(r>10.4**2&&r<11.98**2)return true
 }
 if(abs(a-12)>1.39||b>18.12||y>22.45)return false
 const r=(b-(b>6?12:0))**2+(y-16.65)**2
 return r>4.42**2&&(abs(a-12)<1.18||r<5.15**2)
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
