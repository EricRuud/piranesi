// Project the actual transformed triangles once, as the room is assembled.
// Keep the underside as well as the top of fallen stone. A whole
// person can sometimes pass beneath the high end of a tilted shaft.
import {surfaceIndex} from './surfaces.js'
import {radiusAt} from './grips.js'
import {ease} from './motion.js'
import * as T from '../vendor/three.module.min.js'
const {min,max,floor,ceil,hypot,cos,sin}=Math
const cells=12,edge=24*cells,N=2*edge+1
export function rubbleField(blocks=[]){
 const shapes=surfaceIndex()
 const map=new Float32Array(N*N).fill(-Infinity)
 const underside=new Float32Array(N*N).fill(Infinity)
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
       const y=a.y+u*(b.y-a.y)+v*(c.y-a.y)
       map[index]=max(map[index],y)
       underside[index]=min(underside[index],y)
     }
   }
 }
 function add(g,m,x,y,z,w,h,d,color,ry=0,rx=0,rz=0){
   transform.position.set(x,y,z);transform.rotation.set(rx,ry,rz,'YXZ');transform.scale.set(w,h,d)
   transform.updateMatrix()
   shapes.add(g,transform.matrix)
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
 // Widen the overhead check to the shoulders, a little further
 // than the shoe. A step from the crown never switches to the floor
 // below unless the whole body is below the lower face.
 function ceiling(x,z){
   const i=edge+Math.round(x*cells),j=edge+Math.round(z*cells)
   if(i<3||j<3||i>=N-3||j>=N-3)return Infinity
   const centre=j*N+i
   let bottom=Infinity
   for(let n=-2;n<=2;n++){
      const k=centre+N*n
      bottom=min(bottom,underside[k-2],underside[k-1],underside[k],underside[k+1],underside[k+2])
   }
   return bottom
 }
 function height(x,z,feet=Infinity){
   const i=edge+Math.round(x*cells),j=edge+Math.round(z*cells)
   if(i<2||j<2||i>=N-2||j>=N-2)return -Infinity
   const k=j*N+i
   const brow=max(0,feet)+1.912
   if(underside[k]>brow&&ceiling(x,z)>brow)return -Infinity
   return max(map[k],map[k+1],map[k-1],map[k+N],map[k-N],map[k+N+1],map[k-N-1],map[k+N-1],map[k-N+1])
 }
 // Distance to the same shoe-wide cells, including their vertical
 // faces. Looking past a chipped edge should shorten the camera arm
 // progressively, even if the next cell is several metres higher.
 function lensGap(x,y,z){
   const u=x*cells+edge,v=z*cells+edge
   const i=Math.round(u),j=Math.round(v)
   if(i< -4||j< -4||i>=N+4||j>=N+4)return Infinity
   const lo=max(0,i-4),hi=min(N-1,i+4)
   let gap=.24
   for(let row=max(0,j-4);row<=min(N-1,j+4);row++){
     const dz=(Math.abs(row-v)-1.5)/cells
     if(dz>=gap)continue
     for(let col=lo;col<=hi;col++){
       const k=row*N+col
       const dy=max(y-.1-map[k],underside[k]-y-.1)
       if(dy>=gap)continue
       gap=min(gap,max(dz,dy,(Math.abs(col-u)-1.5)/cells))
       if(gap<=0)return 0
     }
   }
   return gap
 }
 // The collision field above is widened by a shoe. For individual
 // ankles use the original slope instead. Ignore a different shelf far
 // above or below the sole, and interpolate across the sample grid.
 function sole(x,z,y){
   const u=x*cells+edge,v=z*cells+edge,i=floor(u),j=floor(v)
   if(i<0||j<0||i>=N-1||j>=N-1)return y
   const k=j*N+i
   function sample(n){
      const delta=map[n]-y,d=Math.abs(delta)
      return d>=.4?y:y+delta*ease((.4-d)/.2)
   }
   const a=sample(k)*(1-u+i)+sample(k+1)*(u-i)
   const b=sample(k+N)*(1-u+i)+sample(k+N+1)*(u-i)
   return a*(1-v+j)+b*(v-j)
 }
 // Traverse each crossed cell, including a corner cut shorter than a
 // shoe. Sampling at equal distances can miss it on the way to a grab.
 function summit(p,q,rise=0,profile,feet=Infinity){
    const x=p.x*cells,z=p.z*cells,dx=q.x*cells-x,dz=q.z*cells-z
    let i=Math.round(x),j=Math.round(z)
    const endX=Math.round(x+dx),endZ=Math.round(z+dz)
    const sx=Math.sign(dx),sz=Math.sign(dz)
    let peak=height(p.x,p.z,feet)
    const crossings=Math.abs(endX-i)+Math.abs(endZ-j)
    for(let n=0;n<crossings&&(i!==endX||j!==endZ);n++){
       const a=i===endX?Infinity:(i+.5*sx-x)/dx
       const b=j===endZ?Infinity:(j+.5*sz-z)/dz
       if(a<=b)i+=sx
       if(b<=a)j+=sz
       const t=min(a,b),y=height(i/cells,j/cells,feet)-rise*t
       if(profile&&y>peak)profile.push({at:t,height:y})
       peak=max(peak,y)
    }
    return peak
 }
 function clear(p,x,z,y){
    return summit(p,{x,z},.65,null,y+.65)<=y+.35
 }
 function move(p,prev,feet,step=.34){
    const dx=p.x-prev.x,dz=p.z-prev.z
    const n=max(1,ceil(hypot(dx,dz)*cells))
    let x=prev.x,z=prev.z
    for(let j=0;j<n;j++){
      const a=x+dx/n,b=z+dz/n
      const limit=max(feet+step,height(x,z,feet)+.001)
      if(height(a,b,feet)<=limit){x=a;z=b}
      else if(height(a,z,feet)<=limit)x=a
      else if(height(x,b,feet)<=limit)z=b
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
   // If the walker is reaching towards a broken arch, favour steps
   // that keep its pier within reach. A side approach or an ordinary
   // sprint across the rubble keeps its original line.
   if(height(p.x,p.z)>y+.34&&ceiling(p.x,p.z)>max(0,y)+1.912)return null
   const jumping=climb&&y>=0
   const pier=jumping&&blocks.find(b=>b.arch)
   if(pier&&pier.max>y+.5){
      const x=pier.x-p.x,z=pier.z-p.z,d=hypot(x,z)
      const ahead=sin(facing)*x+cos(facing)*z
      const bias=ease((ahead/max(.001,d)-.34)/.16)*ease((8.6-d)/1.15)
      facing+=.35*bias*Math.atan2(cos(facing)*x-sin(facing)*z,ahead)
   }
   // Find a landing beyond the obstruction, biased towards the line
   // of travel. Never vault over a higher intervening block.
   let best=null,score=Infinity
   for(const angle of climb?[0,-.22,.22,-.48,.48,-.8,.8]:[0,-.24,.24,-.49,.49]){
     const heading=facing+angle,dx=sin(heading),dz=cos(heading)
     let lip=0,peak=-Infinity
     for(let i=1;i<=(jumping?27:24);i++){
        const d=i/cells,x=p.x+dx*d,z=p.z+dz*d
        const h=height(x,z)
        peak=max(peak,h)
        if((!climb&&peak-y>2.6)||Math.abs(x)>21.2||Math.abs(z)>21.2)break
        if(peak<y+.34)continue
        if(!lip)lip=d
        if(lip>(jumping?1.95:climb?1.64:1.18))break
        if(d-lip<(climb?.15:.21)||h<peak-.23||h<y+.34)continue
        if(height(x+.16*dz,z-.16*dx)>h+.27||height(x-.16*dz,z+.16*dx)>h+.27)continue
        const rank=Math.abs(angle)*1.25+d-.23*min(h-y,2.6)
        if(rank>=score||summit(p,{x,z})>h+.23)continue
        // A clear landing can still put a shaft across the path of
        // the swing. Test the nearest point as well as the final step.
        if(blocks.some(b=>{
           if(h<b.min||h>=b.max)return false
           const a=b.x-p.x,c=b.z-p.z
           const reach=radiusAt(b,h)+.31
           const t=max(0,min(d,a*dx+c*dz))
           return (a-d*dx)**2+(c-d*dz)**2<reach**2||
             (a-t*dx)**2+(c-t*dz)**2<min(reach**2,a*a+c*c)-.0001
        }))continue
        score=rank;best={x,z,height:h,heading,lip}
     }
   }
   return best
 }
 return {add,height,ceiling,lensGap,sight:shapes.sight,sole,move,ledge,clear,summit,reach}
}
