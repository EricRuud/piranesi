// All queries are in hall coordinates. Keep a single triangle index for
// each carving regardless of how many times the hall repeats the figure.
// Geometry and instance data are read-only, including during a mirror pass.
import {Box3,Matrix3,Matrix4,Ray,Triangle,Vector3} from '../vendor/three.module.min.js'

const {abs,min,max,floor}=Math
const shapes=new WeakMap()
const A=new Vector3(),B=new Vector3(),C=new Vector3(),point=new Vector3()
const ray=new Ray(),normal=new Vector3(),triangle=new Triangle(A,B,C)
const box=new Box3(),bounds=new Box3()
const cellSize=3

// Order the triangles along a Morton curve without modifying Three's
// drawing index. A counting pass groups nearby cuts of the same drapery.
// This runs only once, even for a sculpture repeated across many halls.
function spread(x){
 x=(x|x<<8)&0x0f00f
 x=(x|x<<4)&0xc30c3
 return (x|x<<2)&0x49249
}
function mortonOrder(geometry,count,read){
 const order=new Uint32Array(count)
 if(count<160){
    for(let i=0;i<count;i++)order[i]=i
    return order
 }
 const {min:lo,max:hi}=geometry.boundingBox
 const bits=count>32000?6:4,size=1<<bits
 const kx=(size-.001)/(3*(hi.x-lo.x)||1),ky=(size-.001)/(3*(hi.y-lo.y)||1),kz=(size-.001)/(3*(hi.z-lo.z)||1)
 const bins=new Uint32Array(size**3),keys=new Uint32Array(count)
 for(let i=0;i<count;i++){
    read(i)
    const x=(A.x+B.x+C.x-3*lo.x)*kx|0,y=(A.y+B.y+C.y-3*lo.y)*ky|0,z=(A.z+B.z+C.z-3*lo.z)*kz|0
    const key=spread(x)|spread(y)<<1|spread(z)<<2
    bins[key]++
    keys[i]=key
 }
 let offset=0
 for(let i=0;i<bins.length;i++){
    const n=bins[i];bins[i]=offset;offset+=n
 }
 for(let i=0;i<count;i++)order[bins[keys[i]]++]=i
 return order
}
function geometryIndex(g){
 let entry=shapes.get(g)
 if(entry)return entry
 const position=g.attributes.position,faces=g.index?.array
 const count=(faces?faces.length:position.count)/3
 function read(k){
    const a=3*k
    A.fromBufferAttribute(position,faces?faces[a]:a)
    B.fromBufferAttribute(position,faces?faces[a+1]:a+1)
    C.fromBufferAttribute(position,faces?faces[a+2]:a+2)
 }
 const indices=mortonOrder(g,count,read)
 // Store the binary tree in traversal order. A miss skips both
 // children without a stack. Each leaf has at most twelve faces.
 const leaves=Math.ceil(count/12)
 const nodes=new Float64Array(8*(2*leaves-1))
 let next=0
 function split(start,end){
    const k=next
    next+=8
    if(end-start>1){
       const middle=(start+end)>>>1
       const l=split(start,middle),r=split(middle,end)
       for(let a=0;a<3;a++){
          nodes[k+a]=min(nodes[l+a],nodes[r+a])
          nodes[k+a+3]=max(nodes[l+a+3],nodes[r+a+3])
       }
       nodes[k+6]=-1
    }else{
       let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
       for(let i=start*12;i<min(end*12,count);i++){
          read(indices[i])
          x0=min(x0,A.x,B.x,C.x);y0=min(y0,A.y,B.y,C.y);z0=min(z0,A.z,B.z,C.z)
          x1=max(x1,A.x,B.x,C.x);y1=max(y1,A.y,B.y,C.y);z1=max(z1,A.z,B.z,C.z)
       }
       nodes[k]=x0;nodes[k+1]=y0;nodes[k+2]=z0
       nodes[k+3]=x1;nodes[k+4]=y1;nodes[k+5]=z1
       nodes[k+6]=start*12
    }
    nodes[k+7]=next
    return k
 }
 if(leaves)split(0,leaves)
 entry={read,nodes,indices}
 shapes.set(g,entry)
 return entry
}

// Slab tests include segments starting inside the box. Treat parallel
// axes explicitly to keep casts along a cut edge well defined.
function overlaps(o,d,b,t){
 const l=b.min,h=b.max
 let a=0
 if(abs(d.x)<1e-12){if(o.x<l.x||o.x>h.x)return false}
 else{
    const i=(l.x-o.x)/d.x,j=(h.x-o.x)/d.x
    a=max(a,min(i,j));t=min(t,max(i,j))
    if(t<a)return false
 }
 if(abs(d.y)<1e-12){if(o.y<l.y||o.y>h.y)return false}
 else{
    const i=(l.y-o.y)/d.y,j=(h.y-o.y)/d.y
    a=max(a,min(i,j));t=min(t,max(i,j))
    if(t<a)return false
 }
 if(abs(d.z)<1e-12)return o.z>=l.z&&o.z<=h.z
 const i=(l.z-o.z)/d.z,j=(h.z-o.z)/d.z
 return max(a,min(i,j))<=min(t,max(i,j))
}

export function surfaceIndex(){
 const cells=new Map(),large=[]
 const start=new Vector3(),dir=new Vector3(),end=new Vector3()
 let serial=0
 // Cell keys never alias within a hall, including its underground
 // flights and the apron around each of the open doors.
 function visitCells(a,b,visit){
    const x0=floor(min(a.x,b.x)/cellSize),x1=floor(max(a.x,b.x)/cellSize)
    const y0=floor(min(a.y,b.y)/cellSize),y1=floor(max(a.y,b.y)/cellSize)
    const z0=floor(min(a.z,b.z)/cellSize),z1=floor(max(a.z,b.z)/cellSize)
    for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)visit(x+128*z+16384*y)
 }
 function add(geometry,matrix,owner){
    if(!geometry.boundingBox)geometry.computeBoundingBox()
    if(!geometry.attributes.position.count||geometry.index?.count===0||geometry.boundingBox.isEmpty()||abs(matrix.determinant())<1e-12)return
    box.copy(geometry.boundingBox).applyMatrix4(matrix)
    const shape={geometry,matrix:matrix.clone(),bounds:box.clone(),owner,stamp:0}
    // Broad planes and vaults live in a small common list.
    if((box.max.x-box.min.x)*(box.max.y-box.min.y)*(box.max.z-box.min.z)>2300)large.push(shape)
    else visitCells(box.min,box.max,k=>{
       const bucket=cells.get(k)
       if(bucket)bucket.push(shape)
       else cells.set(k,[shape])
    })
    return shape
 }
 function addInstances(group,accept=()=>true,base=new Matrix4(),owner){
    const m=new Matrix4()
    for(const obj of group.children){
       if(!obj.isInstancedMesh||!accept(obj))continue
       for(let i=0;i<obj.count;i++){
          obj.getMatrixAt(i,m)
          add(obj.geometry,m.premultiply(base),owner??obj)
       }
    }
 }
 let distance,found,keep
 function prepare(shape){
    if(!shape.inverse){
       shape.inverse=shape.matrix.clone().invert()
       shape.axes=new Matrix3().setFromMatrix4(shape.inverse)
       shape.normal=shape.axes.clone().transpose()
       shape.index=geometryIndex(shape.geometry)
       const e=shape.axes.elements
       shape.stretch=new Vector3(Math.hypot(e[0],e[3],e[6]),Math.hypot(e[1],e[4],e[7]),Math.hypot(e[2],e[5],e[8]))
    }
    return shape.index
 }
 function intersect(shape){
    if(shape.stamp===serial)return
    shape.stamp=serial
    if(!overlaps(start,dir,shape.bounds,distance)||keep&&!keep(shape.owner))return
    const {indices,read,nodes}=prepare(shape)
    ray.origin.copy(start).applyMatrix4(shape.inverse)
    // Leave the local direction unnormalised. The parameter of this
    // ray is still measured in hall metres under a nonuniform scale.
    ray.direction.copy(dir).applyMatrix3(shape.axes)
    const inv=1/ray.direction.lengthSq()
    for(let i=0;i<nodes.length;){
       bounds.min.fromArray(nodes,i)
       bounds.max.fromArray(nodes,i+3)
       if(!overlaps(ray.origin,ray.direction,bounds,distance)){i=nodes[i+7];continue}
       const first=nodes[i+6]
       i+=8
       if(first<0)continue
       for(let k=first;k<min(first+12,indices.length);k++){
          read(indices[k])
          if(!ray.intersectTriangle(A,B,C,false,point))continue
          const t=point.sub(ray.origin).dot(ray.direction)*inv
          if(t<1e-6||t>distance)continue
          distance=t
          if(!found)found={normal:new Vector3()}
          normal.crossVectors(B.sub(A),C.sub(A)).applyMatrix3(shape.normal).normalize()
          if(normal.dot(dir)>0)normal.negate()
          found.normal.copy(normal)
          found.shape=shape;found.triangle=indices[k]
       }
    }
 }
 function scan(k){
    const bucket=cells.get(k)
    if(bucket)for(const obj of bucket)intersect(obj)
 }
 function cast(x,y,z,dx,dy,dz,range,filter){
    if(!(range>0&&range<100)||!(dx||dy||dz))return null
    start.set(x,y,z);dir.set(dx,dy,dz).normalize()
    end.copy(start).addScaledVector(dir,range)
    serial++;distance=range;keep=filter;found=null
    visitCells(start,end,scan)
    for(const shape of large)intersect(shape)
    if(found){
       found.distance=distance
       found.x=x+dir.x*distance;found.y=y+dir.y*distance;found.z=z+dir.z*distance
    }
    return found
 }
 // A fingertip can be represented by a ray. For shoulders and knees
 // use the closest point on the triangle, including its edges. Test the
 // inverse ellipsoid bounds first, then measure in hall metres.
 const lo=new Vector3(),hi=new Vector3(),centre=new Vector3(),local=new Vector3()
 function proximity(shape){
    if(shape.stamp===serial)return
    shape.stamp=serial
    if(keep&&!keep(shape.owner)||shape.bounds.distanceToPoint(centre)>distance)return
    const {indices,read,nodes}=prepare(shape)
    local.copy(centre).applyMatrix4(shape.inverse)
    lo.copy(local).addScaledVector(shape.stretch,-distance)
    hi.copy(local).addScaledVector(shape.stretch,distance)
    for(let i=0;i<nodes.length;){
       if(hi.x<nodes[i]||hi.y<nodes[i+1]||hi.z<nodes[i+2]||
          lo.x>nodes[i+3]||lo.y>nodes[i+4]||lo.z>nodes[i+5]){
          i=nodes[i+7];continue
       }
       const first=nodes[i+6];i+=8
       if(first<0)continue
       for(let k=first;k<min(first+12,indices.length);k++){
          read(indices[k])
          A.applyMatrix4(shape.matrix);B.applyMatrix4(shape.matrix);C.applyMatrix4(shape.matrix)
          triangle.closestPointToPoint(centre,point)
          const d=point.distanceToSquared(centre)
          if(!(d<distance*distance))continue
          distance=Math.sqrt(d)
          lo.copy(local).addScaledVector(shape.stretch,-distance)
          hi.copy(local).addScaledVector(shape.stretch,distance)
          if(!found)found={normal:new Vector3()}
          found.x=point.x;found.y=point.y;found.z=point.z
          found.normal.subVectors(centre,point).normalize()
          found.shape=shape;found.triangle=indices[k]
       }
    }
 }
 function nearby(k){
    const bucket=cells.get(k)
    if(bucket)for(const shape of bucket)proximity(shape)
 }
 function nearest(x,y,z,radius,filter){
    if(!(radius>0&&radius<16))return null
    centre.set(x,y,z)
    start.copy(centre).addScalar(-radius);end.copy(centre).addScalar(radius)
    serial++;distance=radius;keep=filter;found=null
    visitCells(start,end,nearby)
    for(const shape of large)proximity(shape)
    if(found)found.distance=distance
    return found
 }
 // The shoe grid is deliberately wider than the stone. In a tight
 // cleft it can hide a clear view from the side. Trace the optical
 // axis and the two edges of the near plane through the actual mesh.
 function sight(x,y,z,delta,filter){
    const length=delta.length()
    if(length<.001)return 1
    const k=.069/max(.001,Math.hypot(delta.x,delta.z))
    let distance=length+.161
    for(const side of [0,-1,1]){
       const q=cast(x+side*delta.z*k,y,z-side*delta.x*k,delta.x,delta.y,delta.z,distance,filter)
       if(q)distance=q.distance
    }
    return min(1,max(0,(distance-.157)/length))
 }
 return {add,addInstances,cast,nearest,sight}
}
