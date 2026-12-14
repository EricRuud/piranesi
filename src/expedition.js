// The walker owns a world-space foot position. The lens can orbit, pull
// forwards against a column, or move to a conversation without moving it.
import * as T from '../vendor/three.module.min.js'
import {span,at,localTide,sideStair} from './atlas.js'
import {traveller} from './travellers.js'
import {batch} from './house.js'
import {materials,uniforms} from './light.js'
const {sin,cos,abs,PI,hypot,min,max,atan2}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
const target=(a,b,k)=>a+k*atan2(sin(b-a),cos(b-a))
const north={x:5.54,z:-19.62,dx:0,dz:-1,height:24,width:1.06}
const niche={x:-19.73,z:8.87,dx:-1,dz:0,height:15,width:.73}
const rooks={x:5.47,z:-19.83},beach={x:8.48,z:-15.47}
export const visitor={x:6.15,z:0}
const ledges=h=>['lake','ruin','moon','rooks'].includes(h.kind)?[]:h.kind==='tides'?[north,niche]:[north]
function gap(p,r){return (r.x-p.x)*r.dx+(r.z-p.z)*r.dz}
function side(p,r){return (r.x-p.x)*r.dz-(r.z-p.z)*r.dx}
function point(r,g,v){return {x:r.x-r.dx*g-r.dz*v,z:r.z-r.dz*g+r.dx*v}}
function rail(scene,r){
 const group=new T.Group(),{put,finish}=batch(group)
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,10,7)
 const block=(x,y,z,w,h,d,c)=>put(cube,materials.stone,x,y,z,w,h,d,c)
 const width=r.width*2+.45,H=r.height
 group.rotation.y=atan2(-r.dx,-r.dz)
 block(0,H*.5,-.54,width,H,1.06,0xc5af89)
 for(let j=0;j<H*2;j++){
    const y=.5*j+.085
    block(0,y,.027,width+.047,.09,.115,j%6?0xe0d3ba:0xdaa759)
    if(j%6===0)block(0,y-.075,.04,width+.11,.071,.216,0x977859)
    for(const s of [-1,1]){
       block(s*width*.39,y+.226,.018,.065,.355,.127,0xa3977c)
       put(ball,materials.stone,s*width*.42,y,.08,.081,.073,.041,0xe0ba78)
    }
 }
 block(0,H-.125,-.48,width+.15,.25,1.24,0xf4e9ca)
 // A landing connects the climbing face to the actual upper pavement.
 block(0,H-.15,-1.281,width,.3,1.94)
 for(const y of [.524,H-.51]){
   for(const s of [-1,1])put(cube,materials.stone,s*.107,y,.13,.352,.058,.038,0xffca62,0,0,-s*.645)
 }
 finish();scene.add(group);return group
}
export function pavement(h,x,z,feet){
 if(h.kind==='lake')return -8
 const a=abs(x)
 if(h.kind==='tides'&&feet>14.42&&x<=-19.58&&x>=-21.86&&abs(z-8.87)<.985)return 15
 const sideFlight=sideStair(h,x)&&abs(a-16)<1.89
 const y=.6*(20-z)
 if(sideFlight&&z>=-20&&z<=20&&abs(feet-y)<1.13)return y
 if(feet>=23.56&&h.kind!=='ruin'&&(a>=11.4||abs(z)>=19.9||abs(x-north.x)<1.25&&z<=-19.5))return 24
 if(h.kind==='meeting'&&feet>1.02&&abs(x-9)<1.65&&abs(z)<1.65)return 1.54
 if(h.name.includes('Vestibule')&&abs(z)<10&&(a<2.96||h.kind==='tides'&&abs(a-8)<2.96))return .4*(z-10)
 return 0
}
function local(p,h){return {x:p.x-h.x*span,z:p.z-h.z*span}}
export function expedition(scene,heads){
 const player=traveller(scene,heads[0]),guide=traveller(scene,heads[1],true)
 const walls=new Map([north,niche].map(r=>[r,rail(scene,r)]))
 const foot=new T.Vector3(),last=new T.Vector3(),lens=new T.Vector3(),aim=new T.Vector3()
 const e={foot,heading:PI,stride:0,velocity:0,speed:0,grip:null,mantle:null,swim:0,active:false,topic:'',visited:new Set(),jump:false}
 let floor=0,room,fall=0,visible=true
 function display(on){
    visible=on
    player.root.visible=on&&e.active
    guide.root.visible=on&&e.active&&room?.kind==='meeting'
    for(const [r,obj] of walls)obj.visible=on&&e.active&&ledges(room).includes(r)
 }
 function enter(h){
   room=h
   for(const [r,obj] of walls)obj.position.set(h.x*span+r.x,0,h.z*span+r.z)
   guide.root.position.set(h.x*span+visitor.x,0,h.z*span+visitor.z)
   display(visible)
 }
 function start(h,x,z,yaw,level=0){
    e.active=true;visible=true;enter(h)
    Object.assign(e,{heading:yaw+PI,stride:0,speed:0,velocity:0,grip:null,mantle:null,swim:0,jump:false,topic:''})
    floor=pavement(h,x,z,level)
    foot.set(h.x*span+x,floor,h.z*span+z)
    fall=0
 }
 function stop(){e.active=false;e.topic='';display(false);uniforms.walker.value.w=-1}
 function near(){
    const l=local(foot,room)
    if(e.grip)return 'climbing'
    if(e.mantle)return 'vault'
    if(room.kind==='meeting'&&hypot(l.x-visitor.x,l.z)<2.65&&foot.y<1)return 'talk'
    if(room.kind==='rooks'&&hypot(l.x-rooks.x,l.z-rooks.z)<3.2&&foot.y<1)return 'chalk'
    if(room.kind==='beach'&&hypot(l.x-beach.x,l.z-beach.z)<4.91&&foot.y<2)return 'pebbles'
    if(room.kind==='meeting'&&abs(l.x-9)<2.73&&abs(l.z)<2.73&&foot.y<1.1)return 'step'
    const wall=findGrip(l);if(wall)return foot.y>=wall.height-.1?'descend':'wall'
    return ''
 }
 function findGrip(l){
    return ledges(room).find(r=>abs(side(l,r))<r.width+.43&&gap(l,r)>=-1.22&&gap(l,r)<1.65&&foot.y>=-.54&&foot.y<=r.height+.22)
 }
 function pull(r,end,height,down=false){
    e.mantle={start:foot.clone(),end:new T.Vector3(room.x*span+end.x,height,room.z*span+end.z),t:0,r,down}
    e.grip=null;e.velocity=0;e.speed=0
 }
 function action(yaw){
   const l=local(foot,room),r=findGrip(l)
   if(e.mantle)return yaw
   if(e.grip){
      const a=e.grip
      foot.x-=a.dx*.43;foot.z-=a.dz*.43
      e.grip=null;e.velocity=1.46;return yaw
   }
   if(r){
     const v=clamp(side(l,r),-r.width,r.width)
     yaw=atan2(-r.dx,-r.dz)
     if(foot.y>=r.height-.1)pull(r,point(r,.39,v),r.height-1.46,true)
     else{
       const q=point(r,.39,v)
       foot.x=room.x*span+q.x;foot.z=room.z*span+q.z
       foot.y=max(.18,foot.y)
       e.grip=r;e.velocity=0
     }
     e.heading=yaw+PI
   }else if(room.kind==='meeting'&&abs(l.x-9)<2.8&&abs(l.z)<2.8&&foot.y<1.1){
     const end={x:9+.48*(l.x-9),z:.48*l.z}
     e.heading=atan2(9-l.x,-l.z)
     pull(null,end,1.54)
   }else if(foot.y<=floor+.05&&!e.swim)e.velocity=5.35
   return yaw
 }
 function constrain(l){
    for(const r of ledges(room)){
       const u=gap(l,r),v=side(l,r)
       if(foot.y>=r.height-.27||abs(v)>r.width+.46||u< -2.05||u>.37)continue
       if(u>-.39)Object.assign(l,point(r,.37,v))
       else Object.assign(l,point(r,u,Math.sign(v||1)*(r.width+.46)))
    }
    if(room.kind==='meeting'&&foot.y<1.1){
       const d=hypot(l.x-visitor.x,l.z)
       if(d<.79){l.x=visitor.x+.79*(l.x-visitor.x)/(d||1);l.z*=.79/(d||1)}
    }
 }
 function tick(dt,{yaw,forward,right,sprint,phase,collision,change}){
    let w=localTide(phase,room,foot),l=local(foot,room)
    const m=e.mantle,a=e.grip
    if(m){
      m.t=min(1,m.t+dt/.84)
      const t=m.t,f=m.down?t*(2-t):t*t
      foot.lerpVectors(m.start,m.end,f)
      foot.y=m.start.y+(m.end.y-m.start.y)*(m.down?t*t:t*(2-t))+.167*sin(t*PI)
      if(t===1){
         e.mantle=null
         if(m.down)e.grip=m.r
         else if(m.r)e.visited.add(m.r===niche?'hive':'summit')
      }
    }else if(a){
       const delta=forward*dt*(sprint?3.52:2.09)
       const sideStep=right*dt*1.28
       const v=clamp(side(l,a)+sideStep,-a.width,a.width)
       const q=point(a,.39,v)
       foot.x=q.x+room.x*span;foot.z=q.z+room.z*span
       foot.y+=delta;e.stride+=delta*6.283+sideStep*3.1
       e.speed=0;e.swim=0
       if(foot.y>=a.height-1.45)pull(a,point(a,-.87,v*.83),a.height)
       else if(foot.y<=0||foot.y<w.height-1.27){e.grip=null;foot.y=max(0,w.height-1.18)}
    }else{
       last.copy(foot)
       const mag=hypot(right,forward),scale=(sprint?7.55:3.82)*(e.swim?.68:1)/max(1,mag)
       const vx=(cos(yaw)*right-sin(yaw)*forward)*scale,vz=(-sin(yaw)*right-cos(yaw)*forward)*scale
       if(mag>.01)e.heading=target(e.heading,atan2(vx,vz),1-Math.exp(-16*dt))
       foot.x+=vx*dt;foot.z+=vz*dt
       if(mag&&collision)collision(foot,last)
       const next=at(foot.x,foot.z)
       if(next.x!==room.x||next.z!==room.z){change(next);enter(next)}
       l=local(foot,room);constrain(l)
       foot.x=l.x+room.x*span;foot.z=l.z+room.z*span
       w=localTide(phase,room,foot)
       floor=pavement(room,l.x,l.z,foot.y)
       // The open side of a sea stair can be climbed out of, but the
       // submerged masonry below the pavement is a solid wall.
       if(floor===0&&foot.y<-.48&&w.height<.6){
          const old=local(last,room)
          if(pavement(room,old.x,old.z,foot.y)<-.48){
             if(foot.y> -1.55&&mag>.01){
                const end={x:l.x+vx*.14,z:l.z+vz*.14}
                pull(null,end,0)
             }
             foot.x=last.x;foot.z=last.z;floor=pavement(room,old.x,old.z,foot.y)
          }
       }
       const swimLine=w.height-1.214
       const support=max(floor,swimLine)
       e.velocity-=14.5*dt
       foot.y+=e.velocity*dt
       if(foot.y<=support+.004||e.velocity<0&&foot.y-support<.25&&fall===0){
         foot.y=support;e.velocity=0;fall=0
       }else fall+=dt
       e.swim=+(swimLine>floor&&foot.y<=support+.01)
       e.jump=+(fall>.066)
       const travelled=hypot(foot.x-last.x,foot.z-last.z)
       e.speed+=((dt?travelled/dt:0)-e.speed)*(1-Math.exp(-dt*17))
       e.stride+=travelled*(e.speed>4.6?2.42:3.52)
    }
    return w
 }
 function pose(t,cam,yaw,pitch,clip){
    const m=e.mantle,climb=!!e.grip||!!m
    const p=player.root
    p.position.copy(foot);p.rotation.y=e.heading
    const afloat=e.swim&&!climb
    if(afloat)p.position.y+=.047*sin(4.26*t)
    player.pose({time:t,speed:e.speed,stride:afloat?t*4:e.stride,climb:climb?1:0,swim:+afloat,jump:climb?0:e.jump,reach:m?.44*sin(PI*m.t):0})
    uniforms.walker.value.set(foot.x,foot.y,foot.z,e.speed)
    const compact=cam.aspect<1
    let distance=climb?2.31:1.674+.083*min(e.speed,7),offset=compact?.23:.536
    if(guide.root.visible){
       const g=guide.root.position
       const dir=atan2(foot.x-g.x,foot.z-g.z)
       guide.root.rotation.y=dir;guide.pose({time:t,speak:+!!e.topic})
       if(e.topic){
         yaw=dir;pitch=-.066;distance=1.246;offset=compact?.22:.464
         p.rotation.y=dir+PI
       }
    }
    const tilt=clamp(pitch,-1.12,1.07)
    aim.copy(foot);aim.y+=afloat?1.71:1.612
    if(!climb&&!afloat&&e.speed>.1){
       const weight=min(1,e.speed/4.)
       aim.y+=.019*weight*cos(2*e.stride)
       offset+=.016*weight*sin(e.stride)
    }
    lens.set(sin(yaw)*cos(tilt)*distance+cos(yaw)*offset,-sin(tilt)*distance+.107,cos(yaw)*cos(tilt)*distance-sin(yaw)*offset)
    let fraction=clip?clip(aim,lens):1
    const l=local(foot,room)
    for(const r of ledges(room)){
       if(foot.y>r.height-1.46)continue
       for(let i=1;i<=12;i++){
         const q={x:l.x+lens.x*i/12,z:l.z+lens.z*i/12}
         if(abs(side(q,r))<r.width+.31&&gap(q,r)<.13&&gap(q,r)>-1.4){fraction=min(fraction,(i-1)/12);break}
       }
    }
    cam.position.copy(aim).addScaledVector(lens,fraction)
    if(fraction<=.3)cam.position.copy(aim)
    cam.position.y=max(foot.y+(afloat?1.44:.32),cam.position.y)
    cam.rotation.set(tilt,yaw,0,'YXZ')
    p.visible=fraction>.3
 }
 return Object.assign(e,{enter,start,stop,display,near,action,tick,pose})
}
