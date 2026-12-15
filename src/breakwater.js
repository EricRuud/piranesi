// A jet starts on the water side of the exact face that stopped the
// current. Wide, short-lived sheets curl away first. Detached beads
// retain tangential momentum and follow independent ballistic paths.
import * as T from '../vendor/three.module.min.js'
import {materials} from './light.js'
const {min,max,sqrt,sin,cos,hypot}=Math
const gravity=9.81

function fan(){
 const g=new T.PlaneGeometry(1,1,9,7)
 const {position:p,uv}=g.attributes
 for(let i=0;i<p.count;i++){
   const u=2*uv.getX(i)-1,v=uv.getY(i)
   const ridge=1-.35*u*u+.071*sin(u*10.34)+.061*cos(u*18.7)
   p.setXYZ(i,u*(.51+.49*v),v*ridge,v*(.11+.89*v)+.18*u*u+.049*sin(u*12+v))
   // The spray material distinguishes the sheets from solid drops.
   uv.setX(i,2+uv.getX(i))
 }
 g.computeVertexNormals()
 return g
}

// The water surface itself is a height field and cannot overturn.
// Extend a short tongue over the falling face, with a ragged edge
// that runs ahead of the crest before curving back down.
function curl(){
 const g=new T.PlaneGeometry(1,1,10,8)
 const {position:p,uv}=g.attributes
 for(let i=0;i<p.count;i++){
    const u=uv.getX(i)*2-1,v=uv.getY(i)
    const edge=1-.23*u*u+.057*sin(u*12.76)+.086*sin(u*7.32)
    const advance=v*(1.64-.64*v)*edge
    const bow=sin(2.95*v)*(.19+.86*edge-.34*u*u)
    p.setXYZ(i,u*(.78+.22*v),bow-.56*v*v*v,advance)
    uv.setX(i,4+uv.getX(i))
 }
 g.computeVertexNormals()
 return g
}

export function breakwater(scene){
 const root=new T.Group()
 root.name='Breaking water';root.visible=false
 scene.add(root)
 function batch(geometry,count){
    const m=new T.InstancedMesh(geometry,materials.spray,count)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.frustumCulled=false
    m.count=0
    root.add(m)
    return m
 }
 const drops=batch(new T.IcosahedronGeometry(1,0),4608)
 const sheets=batch(fan(),384)
 // Eleven 32 Hz generations can overlap. Dropping the last occupied
 // slots here would swap whole tongues when the history wraps around.
 const curls=batch(curl(),11*32)
 const colour=new T.Color(),up=new T.Vector3(0,1,0)
 const mark=new T.Object3D(),dir=new T.Vector3()
 const write=(m,r,g,b,fall=0)=>{
    mark.updateMatrix()
    // Shear along the local direction of travel. The far end rejoins
    // the descending face even when the slope varies across the lip.
    mark.matrix.elements[9]-=fall
    m.setMatrixAt(m.count,mark.matrix)
    m.setColorAt(m.count++,colour.setRGB(r,g,b))
 }
 let field,level,seed,revision
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 // Spray can travel several metres in a single arc. Sample its
 // horizontal path at less than half-cell spacing to catch thin piers.
 function crossed(x,z,dx,dz){
    const steps=Math.ceil(max(Math.abs(dx),Math.abs(dz))*4.75)
    for(let i=steps;i>0;i--)if(field.blocked(x+dx*i/steps,z+dz*i/steps))return true
    return false
 }
 function launch(x,y,z,nx,nz,power,slip,age,id){
    if(power<.32||y<level-2.2)return
    seed=Math.imul(id^id>>>14,0x7feb352d)
    const normal=1/hypot(nx,nz)
    nx*=normal;nz*=normal
    const energy=min(4.6,power-.23)
    const speed=sqrt(energy*10.7),height=age*(speed-.5*gravity*age)
    const scatter=min(1,.43*energy)
    const lip=level+field.height(x,z)
    if(y+height+speed*.38*age<lip-.16)return
    if(age>0&&age<.39&&energy>.34&&sheets.count<sheets.instanceMatrix.count){
       // Stretch between the local waterline and the falling lip.
       const length=min(1.67*energy,y+height-lip)
       if(length>.052){
          const drift=slip*age*.25
          mark.position.set(x+nz*drift,lip-.115,z-nx*drift)
          mark.rotation.set(0,Math.atan2(nx,nz),.09*slip)
          mark.scale.set(.162+.09*rand()+.211*age,.116+length,.052+age*(.47+rand()*.81))
          write(sheets,rand(),min(1,energy),max(0,1-age/.39))
       }
    }
    // Independent streams keep the drops on their paths when the
    // sheet disappears or a different portion of it is submerged.
    seed=Math.imul(id^id>>>16,0x846ca68b)
    const count=min(24,Math.floor(.65+energy*4.84+rand()))
    for(let j=0;j<count&&drops.count<drops.instanceMatrix.count;j++){
       const t=age-.035*rand(),across=(rand()-.5)*.417
       const side=.48*slip+(rand()-.5)*(.91+scatter*2.12)
       const away=(.051+.49*rand())*speed
       const vy=speed*(.68+rand()*.68)
       const thickness=(.006+.019*rand()**2)*(.67+.62*scatter)
       const light=rand()
       const a=across+t*side,d=t*away
       const px=x+nx*d+nz*a,pz=z+nz*d-nx*a,py=y+t*(vy-.5*gravity*t)
       if(t<=0||py<level-1.28||py<level+field.height(px,pz)-.017)continue
       if(crossed(x,z,px-x,pz-z))continue
       dir.set(nx*away+nz*side,vy-gravity*t,nz*away-nx*side)
       const radius=thickness*min(1,(1.43-t)*6)
       mark.scale.set(radius,radius*(1.13+.58*dir.length()),radius)
       mark.quaternion.setFromUnitVectors(up,dir.normalize())
       mark.position.set(px,py,pz)
       write(drops,.64+.31*light,.79+.193*light,.92+.07*light)
    }
 }
 // A whitecap moving with the wave sheds a low, forward-reaching
 // sheet, then breaks apart into silver streaks. Include the rate of
 // rise of the whole tide in the launch velocity.
 function peel(x,y,z,vx,vz,power,rise,age,id){
    if(power<.145||age<=0||age>=.56)return
    seed=Math.imul(id^id>>>11,0x846ca68b)
    const strength=min(1,sqrt((power-.13)*.41))
    const speed=hypot(vx,vz),nx=vx/speed,nz=vz/speed
    const forward=.87+.24*rand()
    const lift=.54+(1.21+rand()*1.36)*strength
    const t=age,px=x+vx*t*forward,pz=z+vz*t*forward
    const py=y+t*(rise+lift-.5*gravity*t)
    if(crossed(x,z,px-x,pz-z))return
    const lip=level+field.height(px,pz)
    // Attach each lip at the local crest, with its free end on the
    // downhill side. Suppress tongues that would pass through stone.
    if(strength>.32&&t<.339&&curls.count<curls.instanceMatrix.count){
       const reach=(.26+1.86*t)*strength
       const gx=px+reach*nx,gz=pz+reach*nz
       const drop=lip-level-field.height(gx,gz)
       if(drop>.04&&lip>level+.29&&!crossed(px,pz,reach*nx,reach*nz)){
          const fade=sin(t*9.26)*min(1,drop*3.9)
          const size=strength*(.51+.75*fade)
          mark.position.set(px,lip-.049,pz)
          mark.rotation.set(0,Math.atan2(nx,nz),.136*(rand()-.5))
          mark.scale.set((.224+.232*rand())*size,(.146+.174*rand())*size,reach)
          write(curls,rand(),strength,fade,drop)
       }
    }
    if(py<lip-.34)return
    if(py>lip+.026&&age<.259&&rand()>.25&&sheets.count<sheets.instanceMatrix.count){
       const curl=t*(.49+1.68*strength)
       const length=min(.18+.64*strength,py-lip)
       mark.position.set(px-nx*curl,py-length-.06,pz-nz*curl)
       mark.rotation.set(0,Math.atan2(nx,nz),.21*(rand()-.5))
       mark.scale.set(.11+.14*rand()+.061*strength,length+.073,.073+curl)
       write(sheets,rand(),strength,1-age/.278)
    }
    seed=Math.imul(id^id>>>16,0x7feb352d)
    const count=Math.floor(1.13+strength*3.7+rand())
    for(let j=0;j<count&&drops.count<drops.instanceMatrix.count;j++){
       const s=t-rand()*.034,lon=(.83+.39*rand())*speed
       const lat=(rand()-.5)*(.75+1.61*strength)
       const vy=rise+lift*(.68+.93*rand())
       const a=(rand()-.5)*.438+s*lat
       const dx=nx*s*lon+nz*a,dz=nz*s*lon-nx*a,high=y+s*(vy-.5*gravity*s)
       const radius=(.006+.015*rand()**2)*min(1,(.56-t)*8)*(.67+.57*strength)
       const light=rand()
       if(s<=0||high<level+field.height(x+dx,z+dz)-.02||crossed(x,z,dx,dz))continue
       dir.set(nx*lon+nz*lat,vy-gravity*s,nz*lon-nx*lat)
       mark.scale.set(radius,radius*(1+.24*speed),radius)
       mark.quaternion.setFromUnitVectors(up,dir.normalize())
       mark.position.set(x+dx,high,z+dz)
       write(drops,.69+.3*light,.84+.16*light,.95+.05*light)
    }
 }
 function update(next,waterline){
   if(!next?.ready){root.visible=false;field=null;return}
   if(field!==next||revision!==next.revision||waterline!==level){
      field=next;revision=field.revision;level=waterline
      drops.count=sheets.count=curls.count=0
      field.impacts(launch)
      field.rollers(peel)
      for(const m of [drops,sheets,curls]){
         m.visible=m.count>0
         if(!m.visible)continue
         for(const attr of [m.instanceMatrix,m.instanceColor]){
            attr.clearUpdateRanges()
            attr.addUpdateRange(0,m.count*attr.itemSize)
            attr.needsUpdate=true
         }
      }
   }
   root.visible=drops.visible||sheets.visible||curls.visible
 }
 return {root,update}
}
