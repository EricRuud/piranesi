import {cataract} from './cataract.js'
// The sea charges the cistern through a submerged culvert. It can drain
// back through that opening or spill over the higher cut in the front.
// Solve a whole tide once. Seeking the chart and streaming the receiving
// room in either direction then give exactly the same head and discharge.
import {cycle,tide,span} from './atlas.js'
import * as T from '../vendor/three.module.min.js'
import {materials,uniforms} from './light.js'
import {tank} from './vertical.js'
const {min,max,sign,sqrt,sin,cos,floor,abs}=Math
export {flux} from './river.js'
import {flux} from './river.js'
const rate=32,head=new Float64Array(rate*cycle+1)
let filled=false
export function cistern(t){
 const {area,bed,sill,width}=tank
 if(!filled){
    let water=bed
    for(let cycleIndex=0;cycleIndex<2;cycleIndex++)for(let i=0;i<head.length;i++){
       head[i]=water
       const sea=tide(i/rate).height
       const inlet=flux(sea,water,bed,bed+.37,.83)
       const overflow=flux(water,sea,sill,3.18,width)
       // The rim is drowned during the spring tide. Until it clears
       // there is a single free surface on both sides of the parapet.
       const rim=flux(sea,water,3.18,Infinity,22-width)
       water=max(bed,min(3.18,water+(inlet+rim-overflow)/(area*rate)))
    }
    filled=true
 }
 const u=((t%cycle+cycle)%cycle)*rate,i=floor(u),sea=tide(t).height
 const y=max(sea,head[i]+(head[i+1]-head[i])*(u-i))
 return {y,flow:max(0,flux(y,sea,sill,3.18,width)),sea}
}
const drop=new T.IcosahedronGeometry(1,0)
export function cascade(scene){
 const root=new T.Group(),holder=new T.Object3D()
 root.position.set(-span,0,-3*span)
 const stream=cataract(uniforms,16),water=stream.mesh
 const pool=new T.Vector4(0,0,-1,0)
 const foam=new T.InstancedMesh(drop,materials.spray,360)
 for(let i=0;i<foam.count;i++)foam.setColorAt(i,new T.Color(.86,.97,1))
 root.add(water,foam);root.visible=false;scene.add(root)
 water.frustumCulled=foam.frustumCulled=false
 let last
 function update(h,t,time,field){
    pool.z=-1
    root.visible=h?.kind==='lantern'&&abs(h.storey)<4&&abs(h.x+1)<4&&abs(h.z+3)<4
    if(!root.visible){last=undefined;return}
    const {x,z,lip,width,run,count,sill,bed}=tank
    const {y,flow,sea}=cistern(t)
    const dt=t-last
    last=t
    root.visible=y>sea+.008&&y>bed+.008
    if(!root.visible)return
    water.count=foam.count=0
    function instance(mesh,u,v,w,a,b,c,angle=0){
       holder.position.set(u,v,w)
       holder.rotation.x=angle;holder.scale.set(a,b,c);holder.updateMatrix()
       mesh.setMatrixAt(mesh.count++,holder.matrix)
    }
    pool.set(root.position.x+x,root.position.z+z,y,min(1,flow*.33))
    if(flow>.001){
       const f=min(1,sqrt(flow/3)),wide=width*(.16+.84*f)
       let start=y,end=lip
       for(let j=1;j<=count+1;j++){
          const top=max(sea,j<=count?sill*(1-j/count)+.06*f:sea)
          if(start<=sea)break
          const height=start-top
          const length=j<=count?run:.48*sqrt(height)
          stream.span(x,end-.025,start,end+length+.025,top,wide,wide,(j-1)*.137,.137)
          for(let k=0;k<26;k++){
             const a=(time*(1.9+.17*cos(k))+.618*k+.23*j)%1
             const v=.019+.042*f*(1-a),s=sin(k*2.4+3*j)
             instance(foam,x+wide*s*.49+.17*a*s,top+.035+a*(1-a)*(.32+.47*f),end+length+.25*a,v,v*(1+a),v)
          }
          start=top;end+=length
       }
       if(dt>0&&dt<.15&&field?.ready)field.disturb(root.position.x+x,root.position.z+end,dt*f*.82,0,dt*f)
    }
    stream.finish();foam.visible=foam.count>0
    foam.instanceMatrix.needsUpdate=true
 }
 return {root,update,pool}
}
