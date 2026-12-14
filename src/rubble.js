// Project the actual transformed triangles once, as the room is assembled.
// Only fallen masonry is solid all the way down. Exclude the suspended
// arches, ceilings and their decoration so you can still pass beneath them.
import {radiusAt} from './grips.js'
import * as T from '../vendor/three.module.min.js'
const {min,max,floor,ceil,hypot,cos,sin}=Math
const cells=12,edge=24*cells,N=2*edge+1
export function rubbleField(blocks=[]){
 const map=new Float32Array(N*N).fill(-Infinity)
 const transform=new T.Object3D()
 const a=new T.Vector3(),b=a.clone(),c=a.clone()
 function triangle(){
   const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z
   const area=ux*vz-uz*vx
   if(Math.abs(area)<1e-10)return
   const left=max(-edge,ceil(min(a.x,b.x,c.x)*cells)),right=min(edge,floor(max(a.x,b.x,c.x)*cells))
   const lo=max(-edge,ceil(min(a.z,b.z,c.z)*cells)),hi=min(edge,floor(max(a.z,b.z,c.z)*cells))
   for(let j=lo;j<=hi;j++){
     const z=j/cells-a.z
     for(let i=left;i<=right;i++){
       const x=i/cells-a.x
       const u=(x*vz-z*vx)/area,v=(z*ux-x*uz)/area
       if(u<-.0001||v<-.0001||u+v>1.0001)continue
       const index=(j+edge)*N+i+edge
       map[index]=max(map[index],a.y+u*(b.y-a.y)+v*(c.y-a.y))
     }
   }
 }
 function add(g,m,x,y,z,w,h,d,color,ry=0,rx=0,rz=0){
   transform.position.set(x,y,z);transform.rotation.set(rx,ry,rz,'YXZ');transform.scale.set(w,h,d)
   transform.updateMatrix()
   const p=g.attributes.position,idx=g.index?.array
   const length=idx?.length??p.count
   for(let i=0;i<length;i+=3){
     a.fromBufferAttribute(p,idx?idx[i]:i).applyMatrix4(transform.matrix)
     b.fromBufferAttribute(p,idx?idx[i+1]:i+1).applyMatrix4(transform.matrix)
     c.fromBufferAttribute(p,idx?idx[i+2]:i+2).applyMatrix4(transform.matrix)
     triangle()
   }
 }
 // Give the walker the width of a shoe. Close single-sample cracks
 // between faces without flattening the slope of a fallen shaft.
 function height(x,z){
   const i=edge+Math.round(x*cells),j=edge+Math.round(z*cells)
   if(i<2||j<2||i>=N-2||j>=N-2)return -Infinity
   const k=j*N+i
   return max(map[k],map[k+1],map[k-1],map[k+N],map[k-N],map[k+N+1],map[k-N-1],map[k+N-1],map[k-N+1])
 }
 // Traverse each crossed cell, including a corner cut shorter than a
 // shoe. Sampling at equal distances can miss it on the way to a grab.
 function summit(p,q,rise=0){
    const x=p.x*cells,z=p.z*cells,dx=q.x*cells-x,dz=q.z*cells-z
    let i=Math.round(x),j=Math.round(z)
    const endX=Math.round(x+dx),endZ=Math.round(z+dz)
    const sx=Math.sign(dx),sz=Math.sign(dz)
    let peak=height(p.x,p.z)
    const crossings=Math.abs(endX-i)+Math.abs(endZ-j)
    for(let n=0;n<crossings&&(i!==endX||j!==endZ);n++){
       const a=i===endX?Infinity:(i+.5*sx-x)/dx
       const b=j===endZ?Infinity:(j+.5*sz-z)/dz
       if(a<=b)i+=sx
       if(b<=a)j+=sz
       peak=max(peak,height(i/cells,j/cells)-rise*min(a,b))
    }
    return peak
 }
 function clear(p,x,z,y){
    return summit(p,{x,z},.65)<=y+.35
 }
 function move(p,prev,feet,step=.34){
    const dx=p.x-prev.x,dz=p.z-prev.z
    const n=max(1,ceil(hypot(dx,dz)*cells))
    let x=prev.x,z=prev.z
    for(let j=0;j<n;j++){
      const a=x+dx/n,b=z+dz/n
      const limit=max(feet+step,height(x,z)+.001)
      if(height(a,b)<=limit){x=a;z=b}
      else if(height(a,z)<=limit)x=a
      else if(height(x,b)<=limit)z=b
    }
    p.x=x;p.z=z
 }
 function reach(p,prev,feet,distance,landing){
    const f=min(1,distance/max(.0001,hypot(p.x-prev.x,p.z-prev.z)))
    p.x=prev.x+(p.x-prev.x)*f;p.z=prev.z+(p.z-prev.z)*f
    move(p,prev,feet,.014)
    // Sliding the shoulders around a corner can put a taller broken
    // edge between the hips and the chosen foothold. Stay on this face.
    if(landing&&summit(p,landing)>landing.height+.23){
       p.x=prev.x;p.z=prev.z
    }
 }
 function ledge(p,y,facing,climb=false){
   // Find a landing beyond the obstruction, biased towards the line
   // of travel. Never vault over a higher intervening block.
   let best=null,score=Infinity
   for(const angle of climb?[0,-.22,.22,-.48,.48,-.8,.8]:[0,-.24,.24,-.49,.49]){
     const heading=facing+angle,dx=sin(heading),dz=cos(heading)
     let lip=0,peak=-Infinity
     for(let i=1;i<=24;i++){
        const d=i/cells,x=p.x+dx*d,z=p.z+dz*d
        const h=height(x,z)
        peak=max(peak,h)
        if((!climb&&peak-y>2.6)||Math.abs(x)>21.2||Math.abs(z)>21.2)break
        if(peak<y+.34)continue
        if(!lip)lip=d
        if(lip>(climb?1.64:1.18))break
        if(d-lip<(climb?.15:.21)||h<peak-.23||h<y+.34)continue
        if(height(x+.16*dz,z-.16*dx)>h+.27||height(x-.16*dz,z+.16*dx)>h+.27)continue
        // A stone buried in the foot of a pier can look like a flat
        // landing in the height field. Leave space for both shoulders.
        if(blocks.some(b=>h>=b.min&&h<b.max&&(x-b.x)**2+(z-b.z)**2<(radiusAt(b,h)+.31)**2))continue
        const rank=Math.abs(angle)*1.25+d-.23*min(h-y,2.6)
        if(rank<score&&summit(p,{x,z})<=h+.23){score=rank;best={x,z,height:h,heading,lip}}
     }
   }
   return best
 }
 return {add,height,move,ledge,clear,summit,reach}
}
