// Water displaced by a landing. The surface ring stays at the entry
// point. A fan of drops retains some of the walker's forward momentum.
import * as T from '../vendor/three.module.min.js'
import {materials,uniforms} from './light.js'
import {ease} from './motion.js'
const {sin,cos,min,max,hypot}=Math

export function entry(speed,depth){
 if(depth<=.06||speed<3.6)return 0
 return min(1,Math.sqrt((speed-3.6)/19.4))*min(1,Math.sqrt(depth/1.75))
}

// An off-centre impact throws a sheet first. Its edge breaks into
// smaller drops, each of which travels until it meets the water again.
export function spray(scene){
 const count=418
 const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),materials.spray,count)
 drops.visible=false
 const bead=new T.Object3D(),direction=new T.Vector3(),up=new T.Vector3(0,1,0)
 drops.frustumCulled=false
 drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(drops)
 let seed=8136
 const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const samples=Array.from({length:count},(_,i)=>{
    const sheet=i<154
    const colour=new T.Color(.64,.82,.91).lerp(new T.Color(1,.99,.95),rand())
    drops.setColorAt(i,colour)
    const angle=i*2.39996+.32*rand()
    // Break the sheet into uneven lobes. The jet behind a moving
    // swimmer is lower and fans farther out on the surface.
    const lobe=.83+.18*sin(5*angle+.65)+.14*cos(3*angle)+.113*sin(9*angle)
    return {angle,delay:rand()*(sheet?.068:.153),
      speed:sheet?1.39+rand()*1.63:1.16+rand()*2.85,
      width:sheet?.011+.021*rand():.003+.009*rand(),
      radius:.126+.176*rand(),
      rise:lobe*(sheet?1.84+rand()*2.55:2.48+rand()*3.6),sheet}
 })
 let splash=null
 function reset(){
    splash=null;drops.visible=false
    uniforms.plunge.value.w=0
 }
 function hit(t,foot,level,vx,vz,power){
    splash={t,x:foot.x,z:foot.z,level,vx:vx*.28,vz:vz*.28,power}
    uniforms.plunge.value.set(foot.x,foot.z,t,power)
 }
 function draw(t,water,show){
    drops.visible=false
    if(!show||!splash)return
    const {x,z,level,vx,vz,power}=splash
    const age=t-splash.t
    if(age<0||age>1.13)return
    drops.position.set(x,level,z)
    let active=0
    for(const b of samples){
       const a=age-b.delay
       if(a<=0)continue
       const theta=b.angle+splash.t*4.57
       const kick=.38+.62*power
       const dx=sin(theta),dz=cos(theta)
       const behind=max(0,-vx*dx-vz*dz)
       const spread=b.speed*kick+.33*behind
       const ux=spread*dx+vx,uz=spread*dz+vz
       const vy=b.rise*kick/(1+.11*behind)
       const y=a*(vy-7.25*a)
       if(y<-.09||level+y<water-.18)continue
       const w=b.width*kick*(1-ease(a/(b.sheet?.413:1.11)))
       if(w<.001)continue
       const speed=vy-14.5*a
       const length=w*(1+(b.sheet?.853:.57)*hypot(speed,ux,uz))
       bead.position.set(b.radius*dx+ux*a,y,b.radius*dz+uz*a)
       bead.scale.set(w,length,w)
       direction.set(ux,speed,uz).normalize()
       bead.quaternion.setFromUnitVectors(up,direction)
       bead.updateMatrix()
       drops.setMatrixAt(active++,bead.matrix)
    }
    drops.count=active
    drops.instanceMatrix.needsUpdate=true
    drops.visible=active>0
 }
 function dip(t,depth){
    if(!splash)return 0
    const a=t-splash.t
    if(a<=0||a>=.79)return 0
    const amount=min(splash.power,max(0,depth-.22))
    return amount*1.53*sin(a*7.96)*Math.exp(-3.6*a)
 }
 return {reset,hit,draw,dip,hide(){drops.visible=false}}
}
