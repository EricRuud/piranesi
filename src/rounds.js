// A narrow walk around a rotunda or fountain. Use the same radial
// section for contact with the boots, the camera and the rising water.
import {ease} from './motion.js'
const {min,max,hypot,abs,atan2,cos,sin,sqrt}=Math

// The coffers lie on an oblate spheroid. Leave the central eye open
// through the shell, including the collar around its upper edge.
const spring=11.49,scale=.721,outer=9.421,inner=8.86
const section=(y,r)=>sqrt(max(0,r*r-((max(y,spring)-spring)/scale)**2))

// Each arch occupies a chord, not a circular strip. Rotate the point
// into the nearest bay to keep the space beneath the curve open.
function archGap(a,x,y,z){
 const angle=a.angle*Math.round(atan2(x,z)/a.angle)
 const c=cos(angle),s=sin(angle)
 const u=abs(x*c-z*s),v=x*s+z*c
 const h=y-a.base,r=hypot(u,h)
 const arch=max(abs(v-a.chord)-.556,-h,a.radius-r,r-a.radius-.522)
 const keystone=max(abs(v-a.chord)-.603,u-.21,abs(h-a.radius-.279)-.345)
 const pier=max(abs(u-a.half)-.44,abs(v-a.chord)-.44,-h)
 return min(arch,keystone,pier)
}

export function ringGap(d,x,y,z){
 const r=hypot(x,z)
 let rim=max(d.inner-r,r-d.outer,d.bottom-y,y-d.top)
 if(d.arch&&y>d.arch.base-.6&&y<d.bottom+.37&&r>7.44&&r<10.48){
    rim=min(rim,archGap(d.arch,x,y,z))
 }
 if(!d.dome||y<d.top-.62||r>d.outer+.44)return rim
 const rho=hypot(r,(y-spring)/scale)
 const shell=max((inner-rho)*scale,(rho-outer)*scale,3.13-r,spring-y)
 const lip=max(3.12-r,r-d.crown,17.34-y,y-d.peak)
 return min(rim,shell,lip)
}

export function ringFloor(d,r,y){
 if(r>d.outer+.087||r<3.12)return -Infinity
 if(d.dome&&r<d.crown+.075&&y>=d.peak-.064)return d.peak
 if(d.dome&&r<outer&&y>d.top){
    const roof=spring+scale*sqrt(outer*outer-r*r)
    if(y>=roof-.053)return max(roof,d.top)
 }
 return r>=d.inner-.087&&y>=d.top-.064?d.top:-Infinity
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
 if(r<.001||r>d.outer+1.24)return
 const prior=hypot(old.x,old.z)
 let radius=r
 if(y<d.top-.064){
    const room=(d.arch?.base??d.bottom)-max(y,line)
    if(room>5.88)return
    const wet=Number.isFinite(line)
    if(!wet&&room>1.8)return
    const t=wet?min(1,(5.88-room)/3.33):1
    const margin=wet?1.23:.38
    const padding=margin-(1-t)*(margin+(d.outer-d.inner)*.5)
    const slip=dt?dt*4.85:Infinity
    if(r>d.inner-padding&&r<d.outer+padding){
       radius=prior>(d.inner+d.outer)*.5?min(d.outer+padding,prior+slip):max(d.inner-padding,prior-slip)
    }
 }else if(d.dome&&y<d.peak-.064){
    const outside=hypot(prior,(y-spring)/scale)>(outer+inner)/2&&prior>=3.12
    const slip=dt?5.71*dt:Infinity
    if(outside){
       const room=Number.isFinite(line)?.89:.274
       const wall=max(section(y,outer)+room,y>15.51?d.crown+.23:0)
       radius=max(r,min(prior+slip,wall))
    }else{
       // As the tide rises, follow the narrowing air space towards
       // the eye. Allow for the swimmer's head and the next crest.
       const head=max(y,min(y+.66,line))+2.26
       const drift=7.05-1.33*max(0,y-11.1)
       const wall=max(1.74,min(drift,section(head,inner)-.399))
       radius=min(r,max(prior-slip,wall))
    }
 }
 p.x*=radius/r;p.z*=radius/r
}
