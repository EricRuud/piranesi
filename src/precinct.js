import {grandBay} from './grand.js'
import {pendulum} from './clockwell.js'
// The long nave and four cloisters. Keep the far prospect cheap by
// batching several storeys together and sharing the same arc dies.
import * as T from '../vendor/three.module.min.js'
import {heart,suspended,hand,highRoad} from './district.js'
import {rise,plan,neighbour,court,stair,steps} from './vertical.js'
import {materials as M} from './light.js'
import {models} from './load.js'
import {span} from './atlas.js'
import {foliage} from './orders.js'
import {western,reach,principal} from './reaches.js'
import {cathedral} from './orrery.js'
import {inlet} from './soundings.js'
import {ribbon} from './wrack.js'
const {sin,cos,abs,PI,floor,max,min}=Math
const ashlar=new T.BoxGeometry(),drum=new T.CylinderGeometry(1,1,1,12)
const orb=new T.SphereGeometry(1,24,16),wheel=new T.TorusGeometry(1,.042,7,48)
const chain=new T.CylinderGeometry(1,1,1,5),finial=new T.ConeGeometry(1,1,8)
const weed=ribbon(2)
const pearl=0xfff6df,slate=0x55545a,iron=0x453730,gold=0xcf9748,blue=0x518085
let bearer
function sundial(){
 // Lower the extended forearm at the elbow until its upper surface
 // meets the inlaid walkway. Never deform the original casting.
 if(bearer)return bearer
 const g=bearer=models.outstretched[1].clone(),p=g.attributes.position
 for(let i=0;i<p.count;i++){
    const x=p.getX(i)*25,y=p.getY(i)*24,z=p.getZ(i)*24
    const t=min(1,max(0,(x-5.3)/3.4))*min(1,max(0,(y-28)/7))
    p.setXYZ(i,x,y-t*(.77*(x-5)+.72),z)
    const normal=g.attributes.normal
    const v=new T.Vector3().fromBufferAttribute(normal,i)
    v.x+=.77*t*v.y
    v.normalize()
    normal.setXYZ(i,v.x,v.y,v.z)
 }
 g.computeBoundingBox();g.computeBoundingSphere()
 return g
}
function draw(h,detail,group,put,arc,column,tread,lip,base,bodies,batch){
 const n=h.storey,{slabs,piers,spiral,flight}=plan(h),dy=n*rise-base
 const beyond=western(h.x,h.z),west=beyond&&reach(h.x,h.z,n)
 const full=detail===2,close=detail>0,side=beyond?west.u:h.x+5,row=beyond?west.v:h.z+5
 const cold=n<0,upper=n>5,major=beyond?principal(n):highRoad(n)
 const stone=cold?0x829082:upper?0xf7e7c9:0xd8c6ab
 const vein=cold?0x456263:row===2?0x984d35:side===-2?blue:0x857266
 const box=(x,y,z,w,b,d,c=stone,a=0)=>put(ashlar,M.stone,x,y+dy,z,w,b,d,c,a)
 const round=(x,y,z,r,l,c=vein)=>put(drum,M.stone,x,y+dy,z,r,l,r,c)
 function arch(x,y,z,r,w,d,a=0,c=stone){
    put(arc(r,w,detail<0&&r<7?7:20),M.stone,x,y+dy,z,1,1,d,c,a)
 }
 function ring(x,y,z,r,c=gold,a=0,b=0){put(wheel,M.stone,x,dy+y,z,r,r,r,c,a,b)}
 function figure(g,x,y,z,r,a=0,c=pearl){
    bodies.add(g)
    put(g,M.statue,x,y+dy,z,r,r,r,c,a)
 }
 for(const b of slabs){
    const {x,z,width:w,depth:d,angle:a,top:y,thickness:t}=b
    put(ashlar,M.pavement,x,dy+y-t/2,z,w,t,d,stone,a)
    if(full&&cold&&w>6&&d>=3&&d<9){
       // Root the fronds in the outermost joint, clear of the walking line.
       const k=h.seed%17+x+z
       for(let j=0;j<11;j++){
          const u=w*.39*sin(k)+.85*sin(4.8*j),v=(d*.5-.28+.18*cos(j))*Math.sign(cos(k))
          const size=.29+.13*sin(j+k)
          put(weed,M.kelp,x+u*cos(a)+v*sin(a),dy+y-.02,z-u*sin(a)+v*cos(a),
             size,1.3+.91*cos(2.7*j+k),size,j%2?0x668948:0x967b38,k+j)
       }
    }
    if(!close||w<6||d>7)continue
    for(const s of [-1,1]){
       const v=s*(d*.5-.15)
       box(x+v*sin(a),y+.002,z+v*cos(a),w,.017,.13,vein,a)
       if(full)box(x+v*sin(a),y-.105,z+v*cos(a),w,.067,.38,gold,a)
    }
    if(!spiral&&w>26){
       // The truss and the walk belong to the same span.
       box(x,y-t-.16,z,w,.38,d*.62,vein,a)
       if(close)for(const u of [-.25,.25]){
          const v=u*w
          box(x+v*cos(a),y-t-.51,z-v*sin(a),.84,1.33,d*.84,slate,a)
       }
    }
 }
 for(const {x,z,r,height:l,tree} of piers){
    if(tree||beyond&&!spiral)continue
    put(full?column:drum,M.stone,x,dy+l/2,z,r,l,r,stone)
    if(close||major)round(x,l-.36,z,1.28*r,.72,vein)
    if(full){
       round(x,.29,z,1.29*r,.58,vein)
       round(x,l-.78,z,1.19*r,.14,gold)
       put(foliage,M.statue,x,dy+l-1.4,z,r*.9,r*.78,r*.9)
    }
 }
 if(beyond){
    cathedral(h,{layer:group,M,piers,dy,put,box,round,arch,figure,full,close,batch})
    if(!spiral)return
 }
 if(h.x===-7&&h.z===-6&&n===5){
    // A scalloped bronze mouth over the first basin. The rings are
    // set into the north breast-wall, just above the highest water.
    box(-11,5.18,-17,2.38,1.36,.55,slate)
    arch(-11,5.28,-16.79,1.06,.24,.44,0,pearl)
    put(drum,M.stone,-11,5.35+dy,-16.66,.53,.53,.56,iron,0,PI/2)
    for(const radius of [.47,.53,.63])ring(-11,5.35,-16.36,radius,gold)
    for(let j=0;j<9;j++){
       const a=j*PI/8
       put(orb,M.stone,-11+.72*cos(a),5.38+.72*sin(a)+dy,-16.53,.091,.17,.1,gold,0,0,a-PI/2)
    }
 }
 if(flight){
    const {dir,z}=flight
    for(let j=0;j<60;j++){
       const x=(j*.5-14.75)*dir,y=(j+1)*.2
       box(x,y-.285,z,.51,.57,3,j%5?pearl:stone)
       if(close)box(x,y-.031,z,.53,.066,3.12,j%5?stone:gold)
       if(j%10===4)for(const s of [-1,1]){
          const w=z+s*1.54
          if(n<9){
             const length=(13-n)*rise-y
             put(chain,M.stone,x,dy+y+length/2-.18,w,.052,length+.62,.052,iron)
          }
          box(x,y-.48,w,.52,.37,.47,vein)
          box(x,y+.13,w,.18,.26,.18,gold)
       }
    }
    for(const s of [-1,1])put(ashlar,M.stone,0,dy+5.47,z+s*1.24,32.32,.35,.48,vein,0,0,dir*.380506)
 }
 if(suspended(h)&&n===12){
    // The hangers run through the same eye on every other flight.
    for(const s of [-1,1]){
       box(0,12,s*1.54+side*8,37,.64,.59,iron)
       box(0,12,s*1.54+side*13,37,.64,.59,iron)
       box(s*13,12,side*11.4,.82,.92,14.3,vein)
    }
 }
 if(spiral){
    if(!beyond&&side===-2&&row>=-1&&row<=1&&n===3-2*row){
       // Carry the raised channel over the gallery walk.
       for(const z of [3,11,19]){
          for(const s of [-1,1])round(-11+s*1.63,1.31,z,.26,2.62,vein)
          arch(-11,1,z,1.38,.32,.52)
       }
    }
    // Sixteen independent flights. Even the distant helix is cut at
    // the right height. Only the lip and the cantilevers are retired.
    if(close){
       for(let j=0;j<steps;j++){
          const a=j*2*PI/steps,y=rise*j/steps
          put(tread,M.stone,stair.x,dy+y,stair.z,1,.43,1,stone,a)
          if(full||j%5===0)put(lip,M.stone,stair.x,dy+y+.006,stair.z,1,.086,1,j%5?pearl:gold,a)
          if(j%5===0)box(10+3*sin(a),y-.47,14+3*cos(a),.53,.48,4.19,vein,a)
       }
    }else if(major||detail===0){
       for(let j=0;j<12;j++){
          const a=(j+.4)*PI/6
          box(10+4.3*sin(a),j-.11,14+4.3*cos(a),2.44,.81,4.1,stone,a)
       }
    }
    if(n%2===0){
       box(-18.62,5.7,12,1.1,11.4,1.94,vein)
       if(close)for(let i=0;i<45;i++)box(-18.06,i*.25+.18,12,.24,.113,1.88,i%4?stone:gold)
    }
    for(const [dx,dz,a] of [[0,1,0],[1,0,PI/2],[0,-1,PI],[-1,0,-PI/2]]){
       if(court(h.x+dx,h.z+dz))continue
       const wall=(u,y,w,l,c)=>box(u*cos(a)+23.65*dx,y,23.65*dz-u*sin(a),w,l,1.1,c,a)
       if(beyond&&dz&&n===-1){
          // The sea can reach the House even with both doorsteps dry.
          // Keep the grilles closed to a swimmer. Model the clear area
          // between bars in the very same aperture as the pressure solve.
          const {width,bed,lintel,bars,bar}=inlet
          const centre=10.8,edge=centre+width/2
          const gap=lintel-bed,mid=rise+(bed+lintel)/2
          wall(0,(rise+bed)/2,48,rise+bed,vein)
          wall(0,rise+lintel/2,48,-lintel,vein)
          wall(0,mid,2*centre-width,gap,stone)
          for(const s of [-1,1]){
             wall(s*(24+edge)/2,mid,24-edge,gap,stone)
             for(let j=1;j<=bars;j++)wall(s*centre+width*(j/(bars+1)-.5),mid,bar,gap,iron)
             if(close)for(const level of [bed,lintel])wall(s*centre,rise+level,width+.78,.11,gold)
          }
          continue
       }
       if(n>=0&&n<=2){
          for(const s of [-1,1])wall(s*(12+inlet.jamb/4),6,24-inlet.jamb/2,12,vein)
          if(n===1)arch(dx*23.65,2,dz*23.65,7.1,1.1,1.56,a)
       }else{
          if(cold||n%5===3)wall(0,6,48,12,vein)
          for(let i=-2;i<=2;i++)wall(i*12,2.9,2,5.8,stone)
          for(let i=-18;i<=18;i+=12)arch(dx*23.65+i*cos(a),5.8,dz*23.65-i*sin(a),4.94,1.04,1.52,a)
          wall(0,11.67,48,.66,vein)
       }
    }
    if(major&&abs(row)===(beyond?3:2)&&abs(side)===(beyond?3:2)){
       // The floor sign of a refuge, beside the foot of the spiral.
       ring(10,.04,21.65,1.32,gold,0,PI/2)
       round(10,.03,21.65,.44,.042,gold)
       for(let i=0;i<12;i++){
          const a=i*PI/6
          box(10+.84*sin(a),.034,21.65+.84*cos(a),.094,.046,.53,gold,a)
       }
    }
    if(beyond)return
    if(major){
       for(const s of [-1,1]){
          // Double-height transverse vaults leave the return path open.
          arch(0,12,s*17.8,16.6,1.14,2.04)
          arch(s*17.8,12,0,16.6,1.14,2.04,PI/2)
       }
       if(close){
          const key=(h.seed%3)
          for(const s of [-1,1]){
             if(s<0&&(h.x===-7||h.x===-3&&h.z===-7&&n===22))continue
             round(s*13,1,-13,1.66,2,vein)
             figure(models[['faun','pruning','cymbals'][key]][1],s*13,2,-13,2.33,-s*.62)
          }
       }
    }
    if(upper&&major&&side!==-2&&!(h.x===-5&&h.z===-7&&n===17)&&!(h.x===-3&&h.z===-7&&n===22)){
       // A lantern of open ribs and a finial marks each skyline.
       for(let j=0;j<4;j++)arch(-10,17,-9,6.2,.36,.54,j*PI/4,pearl)
       for(const s of [-1,1])round(-10+s*6.38,8.5,-9,.39,17,vein)
       put(finial,M.stone,-10,dy+25,-9,.53,4,.53,gold)
       ring(-10,17,-9,6.4,gold,0,PI/2)
    }
 }else if(major&&(side||row)){
    // Two ranks of piers frame the 144 metre void. The broad arch only
    // springs once per stack, leaving the intermediate bridges exposed.
    if(side)arch(side*18.14,23,0,11.38,1.94,3.42,PI/2)
    if(row)arch(0,23,row*18.14,11.38,1.94,3.42)
    for(const {x,z} of piers){
       round(x,2.1,z,2.11,4.2,vein)
       round(x,4.32,z,2.19,.31,gold)
       if(upper&&close)put(chain,M.stone,x*.77,dy+30,z*.77,.07,60,.07,iron)
    }
 }
 if(heart(h)&&n===7){
    figure(sundial(),0,0,-10,1)
    // Every third ray on the dial projects further into the light.
    ring(0,43,-10,10,gold)
    for(let j=0;j<24;j++){
       const a=j*PI/12,l=j%3?1.15:2.23,r=10+l*.5
       put(finial,M.stone,r*sin(a),dy+43+r*cos(a),-10,.32,l,.32,gold,0,0,-a)
    }
 }
 if(heart(h)&&n===12){
    for(const s of [-1,1]){
       arch(0,3.28,-9.6+s*2.73,2.63,.78,.91,0,gold)
    }
    for(let j=0;j<12;j++){
       const a=j*PI/6
       put(finial,M.stone,7.34*cos(a),dy+2.2,-9.6+2.6*sin(a),.39,4.4,.39,gold)
    }
 }
 if(heart(h))for(const r of hand)if(n*rise===r.base){
    for(let i=0;i<47;i++)box(r.x,i*.25+.18,r.z+.05,1.85,.11,.21,i%4?pearl:gold)
 }
 if(heart(h)&&n===-8){
    for(let j=0;j<7;j++){
       const a=(j+.5)*2*PI/8
       const x=15.2*sin(a),z=15.2*cos(a)
       round(x,1.2,z,3.64,2.4,blue)
       figure(models.trumpet[1],x,2.4,z,5.25,a+PI,0x9fbba9)
    }
    ring(0,15.2,0,18.18,blue,0,PI/2)
    for(let j=0;j<8;j++){
       const a=j*PI/4
       round(18.18*sin(a),7.6,18.18*cos(a),.45,15.2,blue)
    }
 }
 if(h.x===-5&&h.z===-7&&n===17){
    put(orb,M.stone,-9,dy+10,8,4.8,4.8,4.8,0x95cfc4)
    box(-9,24,8,17.8,.71,.72,iron)
    box(-9,24,8,.72,.71,19.64,iron)
    for(let j=0;j<4;j++){
       const a=j*PI/2
       ring(-9,10,8,5.62,gold,a*.5)
       put(chain,M.stone,-9+5.62*cos(a),dy+17,8+5.62*sin(a),.107,14,.107,iron)
    }
 }
 if(h.x===-3&&h.z===-7&&n===22){
    figure(models.angel[1],-9,0,-9,7.12)
    ring(-9,10,-5,4.4)
    for(let j=0;j<12;j++){
       const a=j*PI/6
       put(ashlar,M.stone,-9+4.15*sin(a),dy+10+4.15*cos(a),-5,.17,.78,.28,gold,0,0,-a)
    }
    put(orb,M.stone,-9,dy+10,-5,.4,.4,.4,gold)
    box(-9,11.58,-5,.26,3.6,.22,gold)
 }
}
export function precinctRoom(h,near,adjacent,batch,arc,column,tread,lip){
 const group=new T.Group(),layers=new Map()
 group.position.set(h.x*span,0,h.z*span)
 const farWest=western(h.x,h.z)
 const room={group,h,near,adjacent,blocks:[],figures:[],decks:[],layers,stream}
 if(grandBay(h))room.wind=pendulum(group,batch,M)
 const dial=farWest&&reach(h.x,h.z,7)
 if(dial&&dial.centre&&(dial.i===0||dial.i===2))room.wind=(time,phase)=>{
    for(const layer of layers.values())for(const child of layer.children)child.userData.wind?.(time,phase)
 }
 const size=farWest?6:5,stagger=(h.x+3*h.z)%size
 const band=n=>size*floor((n+stagger)/size)-stagger
 function stream(centre,inside,next=adjacent){
    const previous=room.centre,unchanged=!room.adjacent&&!next&&inside===room.inside
    room.centre=centre;room.inside=inside;room.adjacent=next
    if(!near&&unchanged&&(!inside||band(centre)===band(previous)))return
    const keep=new Set()
    function add(lo,hi,detail){
       const key=lo+':'+hi+':'+detail
       keep.add(key)
       if(layers.has(key))return
       const layer=new T.Group(),{put,finish}=batch(layer),bodies=new Set()
       layer.position.y=lo*rise
       for(let i=lo;i<=hi;i++)draw(neighbour(h,i),detail,layer,put,arc,column,tread,lip,lo*rise,bodies,batch)
       finish()
       for(const mesh of layer.children){
          if(!mesh.isMesh)continue
          const g=mesh.geometry
          // Bell drift happens in world space, after instance scaling.
          // Layer one transmits sunlight. The surrounding stone and
          // metal still cast onto the walk through the same shadow map.
          if(mesh.material===M.rose||mesh.material===M.prism)mesh.layers.set(1)
          if(mesh.material===M.medusa){
             mesh.computeBoundingBox();mesh.boundingBox.expandByScalar(2.45)
             mesh.computeBoundingSphere();mesh.boundingSphere.radius+=2.45
          }
          if(mesh.material===M.ray){
             mesh.computeBoundingBox()
             mesh.boundingBox.expandByVector(new T.Vector3(20,23,20))
             mesh.boundingSphere=mesh.boundingBox.getBoundingSphere(new T.Sphere())
             mesh.layers.set(1)
          }
          if(mesh.material===M.lanternfish){
             mesh.computeBoundingBox();mesh.boundingBox.expandByVector(new T.Vector3(5.5,8,18.5))
             mesh.boundingSphere=mesh.boundingBox.getBoundingSphere(new T.Sphere())
          }
          mesh.userData.bearing=bodies.has(g)||g.type==='LatheGeometry'||g===drum||g===orb||g.type==='ExtrudeGeometry'&&g!==tread&&g!==lip
       }
       layers.set(key,layer);group.add(layer)
    }
    if(!inside){
       add(-1,3,-1)
    }else if(near){
       const depth=farWest?11:7
       for(let n=centre-depth;n<=centre+depth;n++)add(n,n,abs(n-centre)<=1?2:0)
    }else{
       // Fixed batches retire at five or six storeys. The distant
       // skyline need not be rebuilt when the walker climbs one step.
       // Stagger the seams. When a stair crosses the edge of a batch
       // only one row of distant bays has to turn over in this frame.
       const level=band(centre)
       for(let i=level-2*size;i<=level+2*size;i+=size)add(i,i+size-1,next&&abs(i+2-centre)<=3?1:-1)
    }
    for(const [key,layer] of layers)if(!keep.has(key)){
       group.remove(layer);layer.traverse(m=>{if(m.isInstancedMesh)m.dispose()})
       layers.delete(key)
    }
    room.surfaces=null
 }
 // Only the playable bay and its standby tide worker need a floor
 // immediately. Neighbours are first streamed at the observer's height.
 if(near)stream(h.storey,true)
 return room
}
