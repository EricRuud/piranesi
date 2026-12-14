// A narrow walk around a rotunda or fountain. Use the same radial
// section for contact with the boots, the camera and the rising water.
import {ease} from './motion.js'
const {min,max,hypot,abs,atan2,cos}=Math

export function ringGap(d,x,y,z){
 const r=hypot(x,z)
 return max(d.inner-r,r-d.outer,d.bottom-y,y-d.top)
}

export function ringBalance(d,p,dx,dz){
 const r=hypot(p.x,p.z),speed=hypot(dx,dz)
 const nx=p.x/r,nz=p.z/r
 const radial=dx*nx+dz*nz
 const along=dx*nz-dz*nx
 const assist=ease((.56-abs(radial)/speed)/.285)
 if(!assist)return
 // With a damped stride the feet lag behind the tangent. Lead the
 // turn by one response time to keep a sprint on the same track.
 const correction=(d.walk-r)*min(2.68,speed*.97)-speed*speed/(8.7*r)
 const f=Math.sign(along)*speed
 return {dx:dx+assist*(correction*nx+f*nz-dx),dz:dz+assist*(correction*nz-f*nx-dz),arc:assist}
}

export function ringExit(d,p,facing){
 const r=hypot(p.x,p.z)
 const outside=r>d.outer-.08
 if(!outside&&d.dome)return
 const gap=outside?r-d.outer:d.inner-r
 if(gap<-.08||gap>1.42)return
 const heading=atan2(p.x,p.z)+(outside?Math.PI:0)
 if(gap>.83&&cos(heading-facing)<.3)return
 return {x:p.x*d.walk/r,z:p.z*d.walk/r,height:d.top,heading,lip:gap,shore:true,tuck:.066}
}

export function ringPassage(d,p,old,y,line,dt){
 const r=hypot(p.x,p.z)
 if(r<.001||r>d.outer+.53)return
 const prior=hypot(old.x,old.z)
 let radius=r
 if(y<d.top-.064){
    const room=d.bottom-max(y,line)
    if(room>5.88)return
    const wet=Number.isFinite(line)
    if(!wet&&room>1.8)return
    const t=wet?min(1,(5.88-room)/3.33):1
    const padding=.38-(1-t)*(.38+(d.outer-d.inner)*.5)
    const slip=dt?dt*4.85:Infinity
    if(r>d.inner-padding&&r<d.outer+padding){
       radius=prior>(d.inner+d.outer)*.5?min(d.outer+padding,prior+slip):max(d.inner-padding,prior-slip)
    }
 }else if(d.dome&&prior>=d.walk-.34&&y<d.top+1.2){
    radius=max(r,min(prior,d.walk-.08))
 }
 p.x*=radius/r;p.z*=radius/r
}
