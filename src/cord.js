// One mesh for a paid-out coil or a fishing line. The first point is
// fixed to the marble (or floats with the local water). The other end
// is measured on the animated skeleton after the pose transition.
import * as T from '../vendor/three.module.min.js'
import {materials} from './light.js'
import {span} from './atlas.js'
import {stone} from './vertical.js'
const {sin,cos,min,max}=Math
const pieces=32
const tube=new T.CylinderGeometry(1,1,1,10)
const up=new T.Vector3(0,1,0)
export function cord(scene,body){
 const mesh=new T.InstancedMesh(tube,materials.plain,pieces+8)
 mesh.name='Line'
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false
 mesh.visible=false
 scene.add(mesh)
 const a=new T.Vector3(),b=a.clone(),v=a.clone(),q=new T.Object3D(),tint=new T.Color()
 const points=Array.from({length:pieces+1},()=>a.clone())
 function add(colour){
    q.updateMatrix()
    mesh.setMatrixAt(mesh.count,q.matrix)
    mesh.setColorAt(mesh.count++,tint.setHex(colour))
 }
 function disc(y,r,h,c){
    q.position.copy(a);q.position.y+=y
    q.scale.set(r,h,r)
    add(c)
 }
 function draw(t,h,walker,pack,water,field){
    const anchor=pack.anchor||(walker.mantle?.line&&walker.mantle.end)
    const cast=pack.fishing
    mesh.visible=!!(walker.active&&pack.enabled&&(cast||anchor))
    if(!mesh.visible)return
    mesh.count=0
    q.quaternion.identity()
    if(cast){
       body.sides[0].fore.localToWorld(b.set(0,-.335,.015))
       const {x,z,angle}=pack.float
       const reach=2.8+.15*sin(2*t)
       a.set(x+reach*sin(angle),water,z+reach*cos(angle))
       a.y+=(field?.sample(a.x,a.z).rise||0)+.035*sin(5.4*t)+.016*cos(9.3*t)
       if(pack.remaining<1)a.y-=.103*sin(10*pack.remaining)**2
       disc(0,.073,.16,0xbd4520);disc(.113,.061,.071,0xffedc5)
       disc(.173,.04,.053,0xbd4520);disc(.23,.014,.09,0x36271c)
       a.y+=.234
    }else{
       body.hip.localToWorld(b.set(-.159,.068,-.085))
       a.copy(anchor)
       disc(.026,.152,.048,0x3c463e);disc(.057,.12,.022,0xd19a4e)
       disc(.108,.052,.082,0x342a17);disc(.161,.086,.045,0xc38b3d)
       a.y+=.112
    }
    const sag=cast?.11:walker.mantle?.line?.018:min(.36,.14*a.distanceTo(b))
    for(let i=0;i<=pieces;i++){
       const u=i/pieces,p=points[i].lerpVectors(a,b,u)
       p.y-=4*sag*u*(1-u)
       if(!cast&&i&&i<pieces&&p.y<anchor.y+.06){
          const y=stone(h,p.x-h.x*span,p.z-h.z*span,anchor.y).floor
          p.y=max(y+.032,p.y)
       }
    }
    // Pull slack across the lip. Preserve the short free tail hanging
    // down the face as the wearer falls or is hauled back to the coping.
    if(!cast&&b.y<a.y){
       let j=pieces-1
       while(j>0&&points[j].y<a.y-.1)j--
       for(let i=j+1;i<pieces;i++)points[i].lerpVectors(points[j],b,(i-j)/(pieces-j))
    }
    for(let i=0;i<pieces;i++){
       const from=points[i],to=points[i+1]
       v.subVectors(to,from)
       const length=v.length(),r=cast?.0065:.023
       if(length<.0001)continue
       q.position.lerpVectors(from,to,.5)
       q.scale.set(r,length+.003,r)
       q.quaternion.setFromUnitVectors(up,v.multiplyScalar(1/length))
       add(cast?0xefe1be:i%4?0xab5927:0xf3bb68)
    }
    mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true
 }
 return {draw,hide(){mesh.visible=false}}
}
