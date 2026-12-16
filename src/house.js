import {western} from './reaches.js'
import {district} from './district.js'
import {vertical,court,bounds,sight,rise} from './vertical.js'
import {lantern} from './lantern.js'
import {basin,join,active as flooding} from './basin.js'
import {slab as bearing,deflect,edgeAt} from './pedestals.js'
import {surfaceIndex} from './surfaces.js'
import {hasCourses,drumLips,seaCourses} from './courses.js'
import {aboveLake,cloudHall,fractureGap} from './gash.js'
import {archGap,galleryTrim,sidePaving,stairGap,upperGap} from './upper.js'
import {seaStairs} from './lower.js'
import {lensRadius,outerGallery,radiusAt,wedgeGap} from './grips.js'
import {crownStone,openArches} from './archwalk.js'
import {corbels,springing} from './springing.js'
import {well,wellGap,buildWell} from './wells.js'
import {rubbleField} from './rubble.js'
import {beachLetters,messages} from './traces.js'
import {perchedFlock} from './seabirds.js'
import {shelter} from './shelter.js'
import {castWeed} from './wrack.js'
import {landing} from './lobsters.js'
import {snowdrifts} from './winter.js'
import {cacheOfBooks} from './journals.js'
import {strand,belongings,trail} from './tideline.js'
import {galleryParts,order} from './galleries.js'
import {deckGap} from './arcades.js'
import {shellfish} from './littoral.js'
import {remembrance,chess} from './keepsakes.js'
import {nest} from './nest.js'
import {corals} from './coral.js'
import {ruins,shards} from './ruins.js'
import {rosebush} from './botany.js'
import {arcade} from './arcade.js'
import {foliage,corona} from './orders.js'
import {coffers,consoleStone,emblem,festoon} from './carvings.js'
import * as T from '../vendor/three.module.min.js'
import {models} from './load.js'
import {materials} from './light.js'
import {span,hall,sideStair,throughArch} from './atlas.js'
const pi=Math.PI,{cos,sin}=Math
const cube=new T.BoxGeometry(),disk=new T.CylinderGeometry(1,1,1,32),sphere=new T.SphereGeometry(1,14,10)
const slab=new T.PlaneGeometry()
const arcs=new Map()
function arc(radius,width,segments=20){
  const key=radius+':'+width+':'+segments
  if(!arcs.has(key)){
    let path=new T.Shape()
    path.absarc(0,0,radius+width,0,pi,false)
    path.absarc(0,0,radius,pi,0,true)
    const g=new T.ExtrudeGeometry(path,{depth:1,bevelEnabled:false,curveSegments:segments})
    g.translate(0,0,-.5)
    arcs.set(key,g)
  }
  return arcs.get(key)
}
function flute(){
  const g=new T.CylinderGeometry(.84,1,1,120,1,true)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const f=1-.039*Math.sin((i%121)*pi/6)**2
    p.setXYZ(i,p.getX(i)*f,p.getY(i),p.getZ(i)*f)
  }
  g.computeVertexNormals()
  return g
}
const column=flute()
function spandrel(r,top){
 const path=new T.Shape()
 path.moveTo(-r,0);path.lineTo(-r,top);path.lineTo(r,top);path.lineTo(r,0)
 path.absarc(0,0,r,0,pi,false)
 const g=new T.ExtrudeGeometry(path,{depth:1,bevelEnabled:false,curveSegments:20})
 g.translate(0,0,-.5);return g
}
const inset=spandrel(7.9,8.97),sideStone=spandrel(5.6,5.68)
const ring=new T.TorusGeometry(1,.125,8,36)

export function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
const white=0xfff7e4,grey=0xb4aa98,gold=0xc7a573
const tmp=new T.Object3D()
export function batch(group,trim){
  const bins=new Map()
  function put(g,m,x,y,z,w,h,d,color=white,ry=0,rx=0,rz=0){
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(w,h,d)
    tmp.updateMatrix()
    if(trim&&(g===cube||g===disk)&&m===materials.stone)trim.add(tmp.matrix)
    // Keep the large batches spatially compact. A single bound covering
    // two floors would force every capital into an underwater view.
    const sector=g===foliage?Math.floor(y/20)+':'+(x>0)+':'+(z>0):
       m===materials.kelp?(x>0)+':'+(z>0):''
    const id=g.id+':'+m.id+':'+sector
    if(!bins.has(id))bins.set(id,{g,m,items:[]})
    bins.get(id).items.push([tmp.matrix.clone(),new T.Color().setHex(color,T.LinearSRGBColorSpace)])
  }
  function finish(){
    for(const {g,m,items} of bins.values()){
      const mesh=new T.InstancedMesh(g,m,items.length)
      items.forEach(([mat,c],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,c)})
      group.add(mesh)
    }
    bins.clear()
  }
  return {put,finish}
}
function room(h,near,adjacent){
 if(vertical(h))return lantern(h,near,adjacent,batch,arc,column,random)
 const group=new T.Group(),kind=h.kind
 group.position.set(span*h.x,0,span*h.z)
 const rand=random(1272+h.x*9629+h.z*3127)
 const trim=near?galleryTrim():null
 const {put,finish}=batch(group,trim),M=materials
 const box=(x,y,z,w,a,d,c,r,rx,rz)=>put(cube,M.stone,x,y,z,w,a,d,c,r,rx,rz)
 const tile=(x,y,z,w,a,d,c)=>put(cube,M.pavement,x,y,z,w,a,d,c)
 const round=(x,y,z,r,a,c)=>put(disk,M.stone,x,y,z,r,a,r,c)
 const ball=(x,y,z,w,a,d,c,r,rx,rz)=>put(sphere,M.stone,x,y,z,w,a,d,c,r,rx,rz)
 const blocks=[],figures=[],decks=[]
 const lake=kind==='lake',ruin=lake||kind==='ruin',moon=kind==='moon'
 const rubble=ruin&&near?rubbleField(blocks):null
 const stairs=seaStairs(h),stairCount=stairs.length
 const style=order(h)
 const motif=(h.x*31+h.z*17+(h.x^h.z*5)*7+Math.floor(Math.abs(h.x*3+h.z)*.481))&3
 function tablet(x,y,z,w,d,height,a=0,pattern=motif){
    if(!near||height<.278)return
    for(let k=0;k<4;k++){
       const theta=a+k*pi/2
       const depth=k%2?w:d,span=(k%2?d:w)*.918
       const size=Math.min(height*.88,span*.73)
       const u=x+depth*sin(theta),v=z+depth*cos(theta)
       put(festoon(pattern%3),M.statue,u,y,v,span,height,.69,0xe3cdaa,theta)
       put(emblem((pattern+(k&1))%4),M.statue,u+.021*sin(theta),y,v+.021*cos(theta),size,size,.47,white,theta)
    }
 }
 const start=stairCount===3?-11:stairCount?-3:0

 const wellPlan=well(h)
 if(!wellPlan||wellPlan.depth===8)tile(0,-8.4,0,48,.8,48,0x857f68)
 if(wellPlan)buildWell({w:wellPlan,near,M,put,box,round,column,arc,models})
 else if(!lake){
   tile(0,-.39,17,48,.78,14)
   tile(0,-.39,-17,48,.78,14)
   for(const s of [-1,1])tile(s*(24-start)/2,-.39,0,24+start,.78,20)
   if(stairCount===3)for(let x of [-4,4])tile(x,-.39,0,2,.78,20)
   for(const x of stairs){
     if(near||adjacent){
       for(let i=0;i<40;i++)tile(x,-.5-i*.2,9.75-i*.5,6,.6,.51,0xdacdb4)
       for(let s of [-1,1]){
         box(x+3.07*s,-3.87,0,.36,.54,21.6,grey,0,-.381)
         box(x+3.07*s,.22,9.83,.62,.47,.62)
         if(near&&ruin)seaCourses(box,x,s)
       }
     }
   }
 }
 for(let s of [-1,1]){
   if(!ruin){
     tile(s*12.65,23.5,0,2.5,1,48)
     outerGallery(tile,s)
     sidePaving(h,tile,s)
     tile(0,23.5,s*21.9,22.8,1,4.2)
     // A stair rises along each side gallery. The slit leaves headroom at its upper end.
     if(near&&sideStair(h,s)){
       for(let i=0;i<96;i++){
         const z=19.8-i*40/96
         tile(16*s,.25*i-.24,z,4,.48,.43,0xe7d6b8)
       }
       for(const x of [13.94,18.06]){
         box(s*x,12,0,.38,1.14,46.7,grey,0,.54)
         box(s*x,13,0,.25,.18,46.7,white,0,.54)
         for(let j=0;j<=40;j++)box(s*x,.6*j+.52,20-j,.17,1.12,.17)
       }
       box(s*16,11.41,0,4.18,.67,46.6,grey,0,.54)
     }
   }
 }
 // A second order of arches, ladders of light and a broken roof over
 // the Upper Halls. The galleries remain open above the stairs.
 if(!ruin&&!moon){
   for(const s of [-1,1]){
     for(let z of [-18,-6,6,18]){
       const x=s*12
       box(x,24.26,z,2.58,.54,2.56)
       round(x,24.75,z,1.12,.49,grey)
       box(x,40.94,z,2.94,.48,2.91)
       if(near){
         round(x,25.12,z,1.04,.22)
         round(x,39.88,z,1.22,.27)
         round(x,40.58,z,1.29,.21,grey)
         put(foliage,M.statue,x,39.76,z,.83,.81,.83)
       }
     }
     for(let z of [-12,0,12]){
       put(arc(5.1,.94),M.stone,12*s,41.1,z,1,1,1.69,white,pi/2)
       if(near)put(arc(5.2,.18),M.stone,12*s,41.1,z,1,1,2.06,gold,pi/2)
     }
     box(12*s,47.43,0,2.03,.51,37.5,grey)
     if(near){
       // A low open balustrade with alternating block piers and colonnettes.
       for(let j=-20;j<=20;j++){
         if(Math.abs(j%6)===0)continue
         const z=j*.961
         if(!(j%4))box(s*11.59,24.76,z,.48,1.55,.49)
         else {
           round(s*11.59,24.68,z,.112,1.23)
           round(s*11.59,25.21,z,.158,.18,grey)
           round(s*11.59,24.21,z,.172,.16)
         }
       }
       for(let z of [-12,0,12]){
         box(s*11.59,25.49,z,.48,.247,11.54)
         box(s*11.59,24.09,z,.42,.186,11.54,grey)
       }
     }
   }
   const open=(Math.abs(h.x*3+h.z)%3===1||kind==='tides')
   for(const z of (open?[-18,18]:[-18,-6,6,18])){
      put(arc(11.02,.86),M.stone,0,41.12,z,1,1,1.52)
      if(near){
        put(arc(11.1,.19),M.stone,0,41.12,z,1,1,1.84,gold)
        box(0,52.53,z,.95,1.36,1.79,grey)
      }
   }
   if(near&&open){
     // Eight converging ribs carry a hollow lantern. The sun can still
     // shine diagonally into the great opening below.
     for(let s of [-1,1])for(let t of [-1,1]){
        const x=s*12,z=t*6,theta=Math.atan2(x,z)
        const dx=4.08*s,dz=2.04*t
        box(x-dx,44.12,z-dz,.87,.87,11.56,grey,theta,.587)
        box(x-dx,44.59,z-dz,.56,.43,11.45,white,theta,.587)
     }
     put(corona,M.statue,0,0,0,1,1,1,white)
     for(let i=0;i<18;i++){
       const a=i*pi/9,x=5.46*sin(a),z=5.46*cos(a)
       box(x,47.95,z,.756,.24,.757,grey,a)
       round(x,48.13,z,.339,.136)
       round(x,48.224,z,.272,.082,gold)
       put(column,M.stone,x,50.102,z,.242,3.723,.242,white,a)
       round(x,51.873,z,.261,.088,gold)
       round(x,51.975,z,.315,.142)
       box(x,52.127,z,.737,.196,.733,grey,a)
     }
     put(ring,M.stone,0,52.72,0,5.46,5.46,3.44,grey,0,pi/2)
   }
 }
 // Four monumental doorways and the sculpture galleries between them
 for(let i=0;i<4;i++){
   let a=i*pi/2,dx=Math.cos(a),dz=-Math.sin(a)
   const add=(g,m,u,y,v,w,b,d,c)=>put(g,m,u*dx+v*dz,y,u*dz-v*dx,w,b,d,c,a)
   const wall=(u,y,v,w,b,d,c)=>add(cube,M.stone,u,y,v,w,b,d,c)
   const closed=moon&&i!==3
   if(closed)wall(0,18,23.45,16,52,.9,grey)
   for(let s of [-1,1]){
     wall(s*16,6.5,23.48,16,29,1.04,grey)
     const plate=2*i+(s>0?1:0)+h.x*13+h.z*29+(kind==='tides'?3:0)
     add(arcade(plate,near),M.relief,s*15.68,10.5,22.934,1,1,1,white)
     if(near)wall(s*22.72,10.5,22.59,.69,21,.72,grey)
     if(!ruin){
       add(arcade(plate+2,false),M.relief,s*15.68,32,22.94,1,16/21,1,white)
       wall(s*16,21.5,23.4,16,1,1.2)
       wall(s*16,23,23.47,16,2,1.06,grey)
     }
     wall(7.9*s,3,23.12,1.6,22,1.74)
     if(near){
       for(let j=0;j<5;j++)wall(s*16,5.25*j,22.621,16,.144,.452,grey)
       for(let [y,w,b] of [[.36,2.42,.72],[.86,2.16,.27],[1.16,1.92,.32],[13.48,2.36,.45],[13.88,2.64,.26]])
         wall(s*7.9,y,23.1,w,b,w)
       add(column,M.stone,s*7.91,7.38,22.26,.76,12.34,.76,white)
       add(foliage,M.statue,s*7.91,12.756,22.26,.718,.791,.718,white)
     }
   }
   if(!ruin)add(inset,M.stone,0,14,23.45,1,1,.98,grey)
   add(arc(7,1.7),M.stone,0,14,23.22,1,1,1.64,white)
   if(near){
     if(!closed)add(coffers(7,1.64,19,motif),M.statue,0,14,23.22,1,1,1,white)
     add(emblem((motif+i)%4),M.statue,0,21.94,21.60,1.06,1.37,1.16,white)
     for(let r of [7.08,7.44,8.43])add(arc(r,.17),M.stone,0,14,23,1,1,2.27,grey)
     wall(0,21.94,22.9,1.19,1.88,2.55,gold)
     if(!ruin)for(let s of [-1,1]){
       add(ring,M.stone,6.39*s,20.18,22.7,1.09,1.09,1.1)
       add(sphere,M.stone,6.39*s,20.18,22.7,.78,.78,.42,grey)
       for(let j=0;j<9;j++){
         const t=j*2*pi/9
         add(sphere,M.stone,6.39*s+.46*cos(t),20.18+.46*sin(t),22.37,.191,.2,.15)
       }
     }
     for(let j=0;j<31;j++){
       const t=pi*(j+.5)/31
       put(cube,M.stone,7.98*cos(t)*dx+22.35*dz,14+7.98*sin(t),7.98*cos(t)*dz-22.35*dx,.8,.72,.29,j%2?white:0xf3e8d3,a,0,t)
     }
     if(!ruin)for(let j=-38;j<=38;j++)wall(j*.62,22.46,22.29,.31,.38,.48)
   }
   if(!ruin){
     wall(0,23.45,23.2,48,1.1,1.59)
     if(near)wall(0,22.78,23,48,.24,2.37,grey)
     add(arc(7,1.1),M.stone,0,34,23.2,1,1,1.32)
     for(let s of [-1,1])wall(s*7.8,29,23.3,1.6,10,1.4)
   }
 }
 if(near&&!ruin)corbels(box,(x,d)=>{
   put(consoleStone(),M.statue,x,16.67,22.21*d,1.34,1.84,1.01,white,d>0?pi:0)
   for(const edge of [-1,1]){
     put(emblem(motif),M.statue,x+1.047*edge,21.87,21.66*d,.791,.791,.63,white,edge*pi/2)
   }
 })
 function pedestal(x,y,z,r,b){
   const tidal=kind==='tides'&&Math.abs(x)===9&&z===0&&y===0
   if(tidal){
     // The Angel and the dish stand in the outer sea stairs. Their
     // foundations continue down through the steps to the lower floor.
     round(x,-4,z,1.51,8,0x928978)
     if(near){
       for(const [level,radius,height,tint] of [
         [-.1,1.78,.2,grey],[-.28,1.66,.16,white],[-.43,1.59,.14,grey],
         [-1.18,1.59,.13,gold],[-1.54,1.63,.18,grey],[-1.71,1.56,.14,white],
         [-3.32,1.61,.24,grey],[-7.67,1.89,.66,grey]
       ])round(x,level,z,radius,height,tint)
       for(let j=0;j<28;j++){
         const a=j*pi/14
         put(disk,M.stone,x+1.507*sin(a),-.784,z+1.507*cos(a),.086,.626,.086,0xbcb29e)
       }
     }
   }
   box(x,y+b*.43,z,r*1.69,b*.86,r*1.69,grey)
   box(x,y+.14,z,r*2,.28,r*2)
   box(x,y+b-.18,z,r*2,.36,r*2)
   if(near){
     box(x,y+b-.46,z,r*1.84,.18,r*1.84,gold)
     round(x,y+b+.07,z,r*.84,.14,grey)
     tablet(x,y+.5*b-.135,z,r*.845,r*.845,b-.91,0,(motif+Math.round(x*5+z*3))&3)
   }
   blocks.push({x,z,r:r*1.07,min:tidal?-8:y,max:y+b+4,plinth:true,slab:bearing(r,r,0,r*.84),climb:y+b+.14})
 }
 function statue(name,x,y,z,size,angle,base=1.4,r=Math.max(1.05,size*.228)){
    if(base>0){
      // Crouched and four-footed carvings need a long bearing surface.
      const footprint=({ape:[.99,.904],horse:[.43,.91],colt:[.43,.91],elephant:[.575,.872],fox:[.864,.852],squirrel:[.77,1.08]})[name]
      if(footprint){
        const w=footprint[0]*size,d=footprint[1]*size
        box(x,y+base*.5,z,w*.89,base,d*.89,grey,angle)
        tablet(x,y+base*.5-.112,z,w*.445,d*.445,base-.653,angle)
        for(let [h,gap,b,c] of [[.086,.17,.18,grey],[base-.32,.063,.096,gold],[base-.152,.19,.228,white],[base+.043,.07,.163,grey]])
          box(x,y+h,z,w+gap,b,d+gap,c,angle)
        blocks.push({x,z,r:Math.max(w,d)*.465,min:y,max:y+base+size,plinth:true,slab:bearing(w/2+.035,d/2+.035,angle),climb:y+base+.1245})
      }else pedestal(x,y,z,r,base)
      // Falling from a gallery can land on a carving. Use the close
      // mesh's actual height, including any raised arms or attributes.
      const b=blocks.at(-1),sculpt=models[name][0]
      if(!sculpt.boundingBox)sculpt.computeBoundingBox()
      b.top=true;b.figure=name
      b.extent=Math.max(Math.hypot(b.slab.w,b.slab.d),size*.5*Math.hypot(
        Math.max(Math.abs(sculpt.boundingBox.min.x),Math.abs(sculpt.boundingBox.max.x)),
        Math.max(Math.abs(sculpt.boundingBox.min.z),Math.abs(sculpt.boundingBox.max.z))))
      b.max=y+base+.12+size*.5*sculpt.boundingBox.max.y
    }
    if(near){
      const obj=new T.Mesh(models[name][1],M.statue)
      obj.position.set(x,y+base+.12,z);obj.rotation.y=angle;obj.scale.setScalar(size/2)
      // The reflected image covers a fraction of the same pixels,
      // through moving water. Keep the full carving in the main view.
      obj.userData.mirrorGeometry=models[name][1]
      const block=base>0?blocks.at(-1):null
      group.add(obj);figures.push({obj,name,block})
      if(kind==='flock')perchedFlock(put,models[name][0],x,y+base+.12,z,size,angle)
    }else{
      // Keep the silhouette on its plinth through the second doorway.
      put(models[name][1],M.statue,x,y+base+.12,z,size/2,size/2,size/2,white,angle)
    }
 }
 // Low sea vaults and transverse aisles underneath the pavement.
 if(near&&!ruin){
   for(const z of [-17.15,17.15]){
     for(const x of [-18,-12,-6,0,6,12,18]){
       put(column,M.stone,x,-5.61,z,.567,4.27,.567,0x7e7d6a)
       round(x,-7.71,z,.84,.61,grey)
       round(x,-3.78,z,.72,.335,grey)
       box(x,-3.546,z,1.67,.29,1.5)
       if(x<18){
         put(arc(2.42,.86),M.stone,x+3,-3.398,z,1,1,1.25,grey)
         put(arc(2.43,.17),M.stone,x+3,-3.398,z,1,1,1.75,0xbaae94)
       }
     }
   }
   // A group of smaller salt-darkened figures partially buried in silt.
   for(const side of [-1,1]){
     for(let j=0;j<3;j++){
       const x=side*(2.88+6*j),z=-20.05
       box(x,-7.63,z,2.13,.78,2.08,grey)
       box(x,-7.11,z,2.32,.26,2.24)
       statue(['king','dish','gardener'][j],x,-7.1,z,4.51,-.38*side,0)
     }
   }
 }
 const types=['sage','king','dish','trumpet','angel','gardener','elephant']
 // Keep the scale consistent along each bay, and vary subjects without
 // replacement. Special groups below take precedence over this selection.
 const choices=['sage','king','dish','trumpet','angel','gardener','elephant','wonder','cymbals','ship','companions','family','shoulder','horse','flowerchild','pruning','waves','mice']
 const shuffle=random(2039+73*h.x-5003*h.z)
 for(let j=choices.length-1;j>0;j--){
    const k=Math.floor(shuffle()*(j+1));[choices[j],choices[k]]=[choices[k],choices[j]]
 }
 const roomHeight=2.34+shuffle()*3.29
 for(const s of [-1,1]){
   for(const z of [-18,-6,6,18]){
     const x=12*s
     if(kind==='giants'&&s>0&&Math.abs(z)===6){
       // A suspended pier over the western bay opens a single great prospect
       // of both Giants, without two shafts in the middle of the view.
       box(x,16.39,z,3.54,.64,3.54)
       for(let i=0;i<5;i++)round(x,16.04-i*.29,z,1.57-.216*i,.31,i%2?grey:white)
       put(disk,M.stone,x,32,z,.94,18,.94)
       blocks.push({x,z,r:1.68,min:23,max:41,column:true})
       continue
     }
     if(lake?(z===s*6||x>0&&z===-18):ruin&&rand()<.46){
       const stump=rand()*1.7
       round(x,stump,z,1.28,4)
       rubble?.add(disk,M.stone,x,stump,z,1.28,4,1.28)
       continue
     }
     const courses=hasCourses(h,style,s,z)
     blocks.push({x,z,r:1.68,min:-8,max:ruin?16.68:50,column:true,courses,climb:ruin?16.68:24})
     box(x,-3.49,z,2.92,9.02,2.92,grey)
     const radius=courses&&near?1.093:1.17
     put(near?column:disk,M.stone,x,8.54,z,radius,15.3,radius)
     if(near){
       if(courses)drumLips(put,M.stone,x,z)
       tablet(x,.49,z,1.46,1.46,.79)
       for(let [y,r,b,c] of [[1.09,1.45,.24],[1.34,1.32,.24,grey],[1.55,1.27,.16],[15.022,1.142,.084],[15.169,1.077,.266,grey],[15.31,1.146,.078],[15.54,1.024,.48],[15.86,1.115,.39],[16.23,1.56,.185]])
          round(x,y,z,r,b,c)
       put(foliage,M.statue,x,15.137,z,1.,1.,1.)
     }
     box(x,16.48,z,3.46,.4,3.46)
     if(!ruin){
       put(disk,M.stone,x,32,z,.94,18,.94)
       if(near)springing(box,x,z)
       if(near&&style!=='antechamber'&&!['bulls','moon','giants','lake'].includes(kind))for(let j=0;j<4;j++){
         const y=3+j*3.08
         box(x-s*1.04,y,z,1.51,.24,1.93)
         put(consoleStone(),M.statue,x-s*1.06,y-.09,z,1,.89,1,white,-s*pi/2)
         round(x-s*1.22,y+.19,z,.68,.12)
         statue(['sage','king','dish','gardener'][j],x-s*1.36,y+.193,z,2.4,-s*pi/2,0)
       }
     }
   }
   if(kind==='giants'&&s>0){
     for(let z of [-18,18])for(let j=0;j<7;j++)
       box(12,13.87+j*.4,z-Math.sign(z)*(.59+j*.88),2.35,.41,1.69+1.76*j,j%2?grey:white)
     box(12,16.49,0,2.83,.62,36.63)
   }
   if(!ruin)for(let z of [-12,0,12]){
     put(sideStone,M.stone,12*s,16.65,z,1,1,1.6,grey,pi/2)
     put(arc(4.7,1.38),M.stone,12*s,16.65,z,1,1,2.13,white,pi/2)
     if(near)put(coffers(4.7,2.13,13,motif),M.statue,12*s,16.65,z,1,1,1,white,pi/2)
     if(near)put(arc(4.8,.22),M.stone,12*s,16.65,z,1,1,2.58,grey,pi/2)
   }
   if(!ruin)for(const z of [18*s,6*s]){
     put(arc(10.68,1.16),M.stone,0,16.68,z,1,1,1.61)
     if(near){
       if(openArches(h))crownStone(z,box,tile)
       put(coffers(10.68,1.61,27,motif),M.statue,0,16.68,z,1,1,1,white)
       put(arc(10.71,.18),M.stone,0,16.68,z,1,1,2.02,grey)
       put(arc(11.69,.23),M.stone,0,16.68,z,1,1,1.98)
       box(0,27.74,z,1.15,1.72,2.02,gold)
       for(let j=0;j<39;j++){
         const a=pi*(j+.5)/39
         box(11.29*cos(a),16.68+11.29*sin(a),z,.72,.66,1.85,white,0,0,a)
       }
     }
   }
   if(!ruin){
     box(12.24*s,22.32,0,2.16,1.2,48)
     box(12.4*s,23.06,0,2.31,.31,48,grey)
   }
   if(kind==='bulls'){
     for(const t of [-1,1])for(let [k,[x,z]] of [[s<0&&t>0?20.125:19.15,12],[8.5,18]].entries()){
       const n=(s>0?4:0)+(t>0?2:0)+k
       statue('watch'+n,s*x,0,t*z,8.42+.24*Math.sin(n*2.7),Math.atan2(-s*x,-t*z),1.64,2.18)
     }
   }else if(lake){
     statue(s<0?'angel':'sage',s*9,-6.8,s*8,15.7,-s*1.09,1.5,3.1)
   }else{
     for(let j=0;j<3;j++){
       const z=j*12-12
       let type=types[Math.floor(rand()*types.length)],size=4.3+rand()*.85
       if(['hall','nw5','s1','s2','nw2','pruning','east','twentytwo','sw','sw1','n8','ten','nw','flight','twelve','swirl'].includes(kind)){
          type=choices[j+(s>0?3:0)]
          size=roomHeight*(.97+.054*rand())
       }
       if(style==='bridges'||style==='loggia'&&j!==1)continue
       if(style==='antechamber'){
          if(j===1)continue
          size*=.66
       }
       if(style==='rotunda'&&j===1)continue
       if(kind==='flock'&&j===1)type=s<0?'gardener':'sage'
       if(kind==='tides'){
         type=(s<0?['digging','angel','sage']:['king','dish','trumpet'])[j]
         size=j===1?7.4:5.2
       }
       if(kind==='ape'&&s<0&&j===1){type='ape';size=6.7}
       if(kind==='horse'&&s<0&&j===1){type='horse';size=5.5;statue('colt',-8.35,0,4.26,2.73,1.32,.86)}
       if(kind==='trumpet'){
          type=(s<0?['trumpet','sage','flowerchild']:['waves','dish','mice'])[j]
          size=j===2?4.2:4.85
       }
       if(kind==='pruning'&&s<0&&j===1)type='pruning'
       if(kind==='gulls'&&j===1){
         type=s<0?'king':'elephant';size=5.16
       }
       if(kind==='gold')type='dish'
       if(kind==='coral'){
          type=(s<0?['angel','dish','sage']:['king','gardener','trumpet'])[j]
          if(j===1)size=5.68
          if(near)corals(put,M,type,s*9,1.82,z,size,-s*(j===1?.87:1.15))
       }
       if(kind==='hierophant'&&j===1){type='king';size=7}
       if(kind==='south'&&s<0&&j===1){type='elephant';size=5.5}
       if(kind==='horse'&&s>0&&j===1){type='ship';size=5.35}
       if(kind==='bed'&&s<0&&j===2){type='cymbals';size=3.74}
       if(kind==='catalogue'&&s<0&&j===1)continue
       if(kind==='meeting'&&s>0&&j===1){pedestal(9,0,0,1.6,1.4);continue}
       if(kind==='moon'){
         if(j===1)continue
         type=['sage','king','dish'][j]
       }
       if((kind==='giants'||kind==='faun')&&j===1)continue
       statue(type,s*9,0,z,size,moon?1.57:-s*(j===1?.87:1.15),1.7)
     }
   }
 }
 if(style&&(near||adjacent||style==='antechamber'))galleryParts({kind,h,near,put,M,column,box,round,arc,statue,blocks,decks})
 // Keep the figure at the door visible from either side of the threshold.
 if(kind==='faun'&&(near||adjacent))statue('faun',-21.06,0,7.76,4.4,1.22)
 if(aboveLake(h))cloudHall({shards,box,tile,round,put,M,models,blocks,near,column,arc,rnd:random(190)})
 if(ruin)ruins({h,ashlar:cube,ground:(...args)=>{put(...args);rubble?.add(...args)},put,box,round,arc,column,M,models,blocks,rnd:random(731+103*h.x+237*h.z),near,adjacent,lake})
 if(near){
   if(kind==='bulls')shelter({put,box,round,arc,M,blocks})
   // Plinths continue beneath the pavement and into the open upper galleries.
   if(!ruin&&!moon)for(let side of [-1,1])for(let j=0;j<4;j++){
     const z=j*11.8-17.7
     const name=choices[6+j+(side>0?4:0)]
     statue(name,side*19.96,24.55,z,4.82,-side*pi/2,0)
     box(side*19.96,24.26,z,2.6,.72,2.6,grey)
     blocks.push({x:side*19.96,z,r:1.35,min:23.92,max:29.47})
     put(models[types[(j+1)%5]][1],M.statue,side*13.8,-7.48,z,2.6,2.6,2.6,grey,-side*pi/2)
     box(side*13.8,-7.84,z,3.4,.78,3.4)
     for(let k=0;k<5;k++){
       const u=rand()*2.8
       ball(side*(12.1+u),-7.94,z+rand()*2,.74,.32,.51,grey)
     }
   }
   if(kind==='tides'){
     box(-22.05,13.62,11,1.73,1.36,2.9,grey)
     box(-21.43,14.02,11,2.94,.32,3.31)
     statue('hive',-21,13.85,11,4.95,pi/2,1.03,1.57)
   }
   if(kind==='catalogue'){
     // The chess board and opposing kings
     pedestal(-9,0,0,3,1.38)
     statue('player',-9,1.421,1.891,4.5,pi,0)
     statue('rival',-9,1.421,-1.865,4.41,0,0)
     chess({box,round,put,M})
   }
   if(kind==='mussels'||kind==='tides'||kind==='fish'){
     shellfish({kind,put,M,statue,rand:random(283),seed:random(307)})
   }
   if(['alcove','child','tin'].includes(kind)){
      remembrance({kind,put,box,round,blocks,M,rand:random(845)})
   }
   if(kind==='giants')for(let s of [-1,1]){
     // The backs of the wrists meet the dressed stone. The two torsos
     // break through below the ribs and face in towards the light.
     const z=s*11.74
     box(22.87,3.42,z,.78,8.98,8.04,grey)
     for(const dx of [-4.09,4.09])box(22.61,3.45,z+dx,.77,9.05,.25)
     for(const [y,d,w] of [[7.92,.9,8.6],[8.21,.82,8.2],[8.46,1.02,8.75]])
       box(22.65,y,z,d,.21,w)
     statue(s<0?'twin':'giant',21.4,-4.25,z,10.1,-pi/2,0)
     blocks.push({x:21,z,r:2.08,min:-1,max:5.9})
   }
   if(kind==='fox'){
     // Two satyrs and two squirrels share a low fan of steps.
     statue('fox',-19,0,-18,3.16,.657,1.17)
     for(let s of [-1,1]){
       statue('faun',-16.51+s*1.55,0,-15.51-s*1.55,1.51,-2.356+s*.49,.63,.817)
       statue('squirrel',-17.2+.436*s,0,-16.2-.436*s,.772+s*.038,-2.32+s*.27,.79)
     }
   }
   if(kind==='journals'){
     statue('angel',19.8,0,-19.84,5.64,-.78)
     put(rosebush(random(22425)),M.botany,19.8,1.49,-19.84,1,1,1,white,-.78)
     // The satchel and ten journals are tucked behind the statue.
     cacheOfBooks({put,M,box})
   }
   if(kind==='bed'||kind==='fish')belongings({kind,put,M,box,round,blocks})
   if(kind==='fish')landing({put,M})
   if(kind==='beach'||kind==='fish')strand({kind,put,M,rand:random(2439)})
   if(kind==='beach')beachLetters(put,M,random(23))
   if(kind==='rooks')messages(put,M,random(211))
   if(kind==='rooks')trail({put,box,ball,M,rand:random(8161)})
   if(kind==='nest'){
     put(nest(random(914)),M.botany,-6,0,13,1,1,1,white)
     strand({kind,put,M,rand:random(8172)})
     put(castWeed(random(421)),M.botany,0,-8,0,1,1,1,white)
   }
   if(kind==='gulls'){
     const woven=nest(random(717),true)
     // The papers are tucked in the king's crown. One nest sits in the
     // shelter of the elephant's legs, and others on the plinth ledges.
     for(let [x,y,z,r] of [[-8.983,6.883,.04,.611],[9,1.832,0,.71],[-8.03,1.828,.901,.48],[8.78,1.83,1.179,.54],
       [-10.5,3.14,6.57,.44],[10.59,6.21,-5.31,.48],[10.36,3.14,17.4,.49]]){
       put(woven,M.botany,x,y,z,r,r*.81,r,white,random(Math.floor(x*7167))()*6)
     }
   }
   if(moon){
     box(0,28,0,47.99,1.8,48,grey)
     // The floor climbs underneath the press of bodies. Staggered
     // supports disappear behind longer drapery and overlapping groups.
     const groups=['companions','shoulder','wonder','gardener','companions','sage','dish','king','shoulder','wonder','companions']
     for(let row=0;row<4;row++){
       const depth=-14.68-row*1.941
       for(let j=-6;j<=6;j++){
         const z=j*(row?2.476:2.681)+.358*sin(77*j+3.42*row)+(row%2)*1.241
         const x=depth+rand()*.66
         const h=.091+row*1.838+(row?.909:.56)*rand()+.57*sin(.781*j+1.7*row)**2+.51*row*sin(j*1.56+.92*row)**2
         let name=groups[(j+13+row*4)%groups.length]
         if(!row&&Math.abs(j)<=2)name=['shoulder','family','wonder','companions','sage'][j+2]
         let size=(row?3.52:3.122)+.756*rand()
         if(!row&&j===0)size=4.49
         if(row===1&&j===-1)name='shoulder'
         if(row===2&&j===1)name='companions'
         const angle=pi/2+z*.017+.31*(rand()-.5)
         // Each group rises from its own spur of marble. Keep their
         // fronts recessed so no horizontal shelf cuts through the crowd.
         const wide=name==='shoulder'||name==='family'||name==='companions'
         const width=(wide?.357:.211)*size
         const plinth=Math.max(.024,h-.22)
         put(disk,M.stone,x-.174,plinth*.5,z,.689,plinth,width*.86,0x5a5959,angle-pi/2)
         put(disk,M.stone,x-.08,h-.11,z,.768,.221,width,0x7f7c72,angle-pi/2)
         if(Math.abs(j)<=2||!row)statue(name,x,h-.119,z,size,angle,0)
         else put(models[name][1],M.statue,x,h,z,size*.5,size*.5,size*.5,white,angle)
       }
     }
     // Interleave onlookers in the gaps between shoulders. Their height
     // and offset vary independently from the figures immediately behind.
     for(const [x,z,h,size,name,r] of [
       [-15.32,1.184,.419,3.444,'gardener',.233],[-15.12,-1.337,.704,3.033,'sage',-.178],
       [-15.21,-4.146,.472,3.327,'wonder',.07],[-15.51,4.3,.71,3.57,'king',-.17],
       [-15.52,6.991,.31,4.55,'wonder',-.08],[-15.38,-6.819,.139,3.56,'companions',.173],
       [-17.547,-2.335,2.476,3.756,'sage',.014],[-17.572,2.675,3.078,3.14,'dish',.029],
       [-17.364,-5.11,2.426,4.33,'companions',-.103],[-17.764,5.101,2.311,3.245,'wonder',-.236],
       [-19.088,-1.33,4.222,3.689,'gardener',-.127],[-19.243,1.406,4.421,4.263,'wonder',.11]
     ]){
       put(disk,M.stone,x-.21,h*.5,z,.668,h,.644,0x615d56)
       statue(name,x,h-.119,z,size,pi/2+r,0)
     }
     blocks.push({x:-17.2,z:0,r:2.65,min:-1,max:4.6})
   }
 }
 finish()
 return {group,blocks,figures,h,near,rubble,decks,trim}
}
export function world(scene,notes){
 const chalk=new T.MeshBasicMaterial({color:0xfff4c7,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 function mark(h){
    if(!notes)return
    const r=loaded.get(h.x+','+h.z+'true')
    if(r.sign)r.group.remove(r.sign)
    const pose=notes.sign(h)
    if(!pose)return
    const group=r.sign=new T.Group()
    group.position.set(pose.x,pose.y+.028,pose.z)
    for(const s of [-1,1]){
       const line=new T.Mesh(cube,chalk)
       line.scale.set(.054,.008,.89)
       line.rotation.y=pose.yaw+s*.68
       group.add(line)
    }
    r.group.add(group)
 }
 const loaded=new Map()
 let current,standby,bridge,blend=0
 // The reflecting sea and its worker belong to the whole column.
 // Each streamed floor within it has its own storey and detail key.
 const same=(a,b)=>a&&b&&a.x===b.x&&a.z===b.z&&vertical(a)===vertical(b)
 function disposeRoom(r){
    r.basin?.cancel()
    r.group.traverse(m=>{if(m.isInstancedMesh)m.dispose()})
 }
 // The streaming footprint is shared by live arrivals and advance
 // preparation. Keep the current room, water and collision queries live
 // until the traveller actually crosses the threshold.
 function* footprint(h){
   const far=western(h.x,h.z)?5:district(h.x,h.z)?3:2
   for(let z=-far;z<=far;z++)for(let x=-far;x<=far;x++){
     const distance=Math.abs(x)+Math.abs(z)
     const wing=district(h.x+x,h.z+z)
     // The far ranks are visible through the open nave. Keep adjacent
     // inhabited halls on their existing, smaller streaming radius.
     if(distance>2&&!(far>=3&&wing&&x*x+z*z<=(far===5?25:10)))continue
     if(h.x===-1&&vertical(h)&&wing&&distance>1&&Math.abs(h.storey)>5)continue
     if(vertical(h)&&(x||z)&&Math.abs(h.storey)>5&&!court(h.x+x,h.z+z))continue
     // The western rooms can switch the nearest band of floors in
     // place. Preserve their distant architecture as a bridge approaches.
     const near=!x&&!z,adjacent=distance===1
     const id=(h.x+x)+','+(h.z+z)+(adjacent&&!wing?'adj':near)
     yield {id,x,z,near,adjacent,wing}
   }
 }
 function updateColumn(r,h,adjacent,wing){
   if(r.stream&&(r.centre!==h.storey||r.inside!==vertical(h)||wing&&r.adjacent!==adjacent)){
      r.stream(h.storey,vertical(h),adjacent)
   }
 }
 const staged=new Map()
 let destination,queue
 function clearStage(){
   for(const r of staged.values())disposeRoom(r)
   staged.clear()
   destination=queue=null
 }
 const matches=h=>same(destination,h)&&destination.storey===h.storey
 // A plunge between distant strata of the same column leaves no
 // common batch. Keep both sets until the cut, except for active
 // basins whose simulation must survive the journey.
 const disjoint=(r,h)=>r?.stream&&!r.basin&&Math.abs(r.centre-h.storey)>=30
 // Build at most one missing bay per frame, unattached to the scene.
 // A changed bearing or an early exit releases the unused instances.
 function prepare(h,prime){
   if(!h){
      if(destination)clearStage()
      return true
   }
   if(!matches(h)){
      clearStage()
      destination=h
      queue=footprint(h)
   }
   if(!queue)return true
   for(;;){
      const {value,done}=queue.next()
      if(done)break
      const {id,near,adjacent,wing,x,z}=value
      const live=loaded.get(id)
      if((live&&!disjoint(live,h))||(near&&same(standby?.h,h)))continue
      const r=room(near?h:hall(h.x+x,h.z+z),near,adjacent)
      updateColumn(r,h,adjacent,wing)
      staged.set(id,r)
      prime?.(r.group)
      return false
   }
   queue=null
   return true
 }
 function enter(h){
   // A detailed room prepared for the tide becomes the new playable
   // room at the sill. Retain exactly one other detailed room, offstage.
   const arriving=same(standby?.h,h)?standby:null
   if(!same(current,h)){
      if(standby&&!arriving)disposeRoom(standby)
      standby=arriving?loaded.get(current.x+','+current.z+'true'):null
      bridge=null
      if(!standby)blend=0
   }
   if(same(current,h)&&vertical(h)&&current.storey===h.storey){clearStage();return}
   current=h
   const keep=new Set()
   const ready=matches(h)
   for(const {id,near,adjacent,wing,x,z} of footprint(h)){
     keep.add(id)
     const old=loaded.get(id)
     if(ready&&staged.has(id)&&disjoint(old,h)&&old!==standby){
        loaded.delete(id);scene.remove(old.group);disposeRoom(old)
     }
     if(!loaded.has(id)){
       let r=near&&arriving
       if(!r&&ready&&staged.has(id)){
          r=staged.get(id)
          staged.delete(id)
       }
       if(!r)r=room(near?h:hall(h.x+x,h.z+z),near,adjacent)
       scene.add(r.group);loaded.set(id,r)
     }
     updateColumn(loaded.get(id),h,adjacent,wing)
   }
   clearStage()
   for(const [key,r] of loaded)if(!keep.has(key)){
     scene.remove(r.group)
     if(r!==standby)disposeRoom(r)
     loaded.delete(key)
   }
   mark(h)
 }
 function adjust(pos,focus,clock=0,phase=0){
   if(current.x<=-6)for(const view of loaded.values())view.wind?.(clock,phase)
   const r=loaded.get(current.x+','+current.z+'true')
   const [x,y,z]=focus||[pos.x-r.group.position.x,pos.y,pos.z-r.group.position.z]
   for(let {obj,name} of r.figures){
     const dist=Math.hypot(x-obj.position.x,z-obj.position.z,y-obj.position.y-obj.scale.y)
     const range=obj.scale.y<1.3?4.67:Math.max(7.,obj.scale.y*5.45)
     const threshold=focus?range*1.09:obj.geometry===models[name][0]?range*1.076:range
     obj.geometry=models[name][dist<threshold?0:1]
   }
 }
 // Sweep the boom through the same bounds as the feet. A camera behind
 // the walker must stop before an intervening statue or wall.
 const isCarving=owner=>owner?.figure
 function clip(eye,delta,gripped,descent=0){
   const r=loaded.get(current.x+','+current.z+'true')
   const shaft=well(current)
   const ox=eye.x-r.group.position.x,oz=eye.z-r.group.position.z
   if(vertical(current))return Math.min(sight(current,ox,eye.y,oz,delta),surfaces().sight(ox,eye.y,oz,delta))
   const radial=shaft?Math.hypot(ox,oz):0
   let limit=r.rubble?r.rubble.sight(ox,eye.y,oz,delta):1
   // Above a pedestal, trace the real marble. A raised arm can cross
   // the boom far beyond the base. The space below it can be clear.
   // Only build the high-detail index if the sweep meets a carving.
   const reach=delta.length()*limit+.24
   for(const {block:b} of r.figures){
      if(!b||eye.y+reach<b.climb-.03||eye.y-reach>b.max)continue
      if((ox-b.x)**2+(oz-b.z)**2>(b.extent+reach)**2)continue
      limit=Math.min(limit,surfaces().sight(ox,eye.y,oz,delta,isCarving))
      break
   }
   for(let i=1;i<=18&&(i-1)/18<limit;i++){
     const t=i/18,x=eye.x-r.group.position.x+t*delta.x,y=eye.y+t*delta.y,z=eye.z-r.group.position.z+t*delta.z
     const edge=y>=23.56?22.56:22.3
     const u=Math.abs(x),v=Math.abs(z)
     const stone=Math.max(edge-Math.max(u,v),6.62-Math.min(u,v))
     if(stone<0)return (i-1)/18
     if(stone<.22)limit=Math.min(limit,(i-1)/18+stone/.22)
     const trim=r.trim.gap(x,y,z)
     if(trim<=0)return (i-1)/18
     if(trim<.26)limit=Math.min(limit,(i-1)/18+trim/.26)
     const slab=Math.min(upperGap(current,x,y,z),fractureGap(current,x,y,z))
     if(slab<=0)return (i-1)/18
     if(slab<.37)limit=Math.min(limit,(i-1)/18+slab/.37)
     const stair=stairGap(current,x,y,z)
     if(stair<=0)return (i-1)/18
     if(stair<.4)limit=Math.min(limit,(i-1)/18+stair/.4)
     const arch=archGap(current,x,y,z)-.047
     if(arch<=0)return (i-1)/18
     if(arch<.38)limit=Math.min(limit,(i-1)/18+arch/.38)
     if(shaft){
        const gap=wellGap(shaft,x,y,z,descent,radial)
        if(gap<=0)return (i-1)/18
        if(gap<.31)limit=Math.min(limit,(i-1)/18+gap/.31)
     }
     for(const deck of r.decks){
        const gap=deckGap(deck,x,y,z)-.155
        if(gap<=0)return (i-1)/18
        if(gap<.38)limit=Math.min(limit,(i-1)/18+gap/.38)
     }
     for(const b of r.blocks){
       if(b.arch){
          const gap=wedgeGap(b,x,y,z)-.058
          if(gap<=0)return (i-1)/18
          if(gap<.36)limit=Math.min(limit,(i-1)/18+gap/.36)
       }
       if(y<b.min-.46||y>b.max+.46||b.figure&&y>b.climb+.16)continue
       const u=x-b.x,v=z-b.z
       const d2=u*u+v*v
       if(b.column&&d2>10.24)continue
       const radius=lensRadius(b,y,u,v)+.1
       const crown=b.column&&y>14.65&&y<17.3
       // Near a tangent, a few millimetres can separate a clear
       // sightline from one blocked at the walker's shoulder. Ease
       // in over the last handspan, including above a plinth or head.
       const shaft=b.column?Math.max(0,Math.min(1,(14-y)*.5)):0
       const margin=crown?.46:b.column?.21+.13*shaft:.26
       const base=b.plinth&&y>b.climb-.1&&y<b.climb+.16
       if(d2>=((base?b.r+.1:radius)+margin)**2)continue
       // The body can touch a projecting capital. An outward sightline
       // from that face is clear, but looking back through it is not.
       let away=0
       // A climber can find a foothold on rubble beside an arch
       // before clearing its pier. Releasing the hands must not
       // change which side of the pier can see the shoulder.
       if(b===gripped||b.column||b.arch){
          const a=u-t*delta.x,c=v-t*delta.z
          const outward=a*delta.x+c*delta.z
          if(outward>=0&&(!crown||delta.y<=0||eye.y>=15.85)){
             // At a tangent to the shaft, a tiny change of bearing
             // shouldn't toggle the entire length of the boom.
             away=outward/Math.max(.01,(.23+.09*shaft)*Math.sqrt((a*a+c*c)*(delta.x*delta.x+delta.z*delta.z)))
             if(away>=1)continue
          }
       }
       const d=Math.sqrt(d2)
       let gap=Math.max(b.min-y,y-b.max,d-radius)
       if(base)gap=Math.min(gap,Math.max(y-b.climb+.1,d-b.r-.1))
       if(gap<=0&&!away)return (i-1)/18
       if(gap<margin)limit=Math.min(limit,(i-1)/18+Math.max(away,gap/margin))
     }
   }
   return limit
 }
 function collide(pos,previous,freeTime=0){
   const r=loaded.get(current.x+','+current.z+'true')
   let x=pos.x-r.group.position.x,z=pos.z-r.group.position.z
   const px=previous?previous.x-r.group.position.x:0
   const pz=previous?previous.z-r.group.position.z:0
   if(vertical(current)){
      const local={x,z}
      bounds(current,local,{x:px,z:pz},pos.y)
      if(previous){
         for(const height of [.36,.91,1.5]){
            const hit=surfaces().nearest(local.x,pos.y+height,local.z,.29,bearingStone)
            if(!hit||Math.abs(hit.normal.y)>.77)continue
            const k=(.29-hit.distance)/(1-hit.normal.y**2)
            local.x+=hit.normal.x*k;local.z+=hit.normal.z*k
         }
      }
      pos.x=r.group.position.x+local.x;pos.z=r.group.position.z+local.z
      return
   }
   const crowd=current.kind==='moon'&&pos.y<4.3
   const visitor=current.kind==='meeting'&&pos.y>1.14
   const goalX=x,goalZ=z
   const front=Math.min(px,-12.61)
   if(crowd&&Math.abs(pz)>=18.66&&x< -12.61&&Math.abs(z)<18.66)z=Math.sign(pz)*18.66
   if(crowd&&Math.abs(z)<18.66)x=Math.max(front,x)
   for(const b of r.blocks){
     if(pos.y<b.min||pos.y>=b.max||visitor&&b.x===9&&b.z===0)continue
     if(b.deckTop&&pos.y>=b.deckTop-.064&&pos.y<b.deckTop+1.27&&previous){
        // The bracket below the third statue stands at chest height
        // on this gallery. Slide along either edge to the free flute.
        const side=Math.sign(b.x),face=Math.abs(b.x)-2.04
        const u=side*x,v=z-b.z
        if(u>face&&u<Math.abs(b.x)&&Math.abs(v)<1.21){
           if(face-side*px>=Math.abs(pz-b.z)-1.21)x=side*Math.max(face,side*px)
           else z=b.z+Math.sign(pz-b.z)*Math.min(1.21,Math.abs(pz-b.z))
        }
     }
     const d=Math.hypot(b.x-x,b.z-z)
     if(b.figure&&previous&&!crowd&&current.kind!=='bulls'&&!(b.min<0&&pos.y<b.climb-.28)){
        if(d<b.extent+.51){
           const step=deflect(b,x,z,px,pz,pos.y,surfaces)
           if(step){x=step.x;z=step.z}
        }
        continue
     }
     let reach=radiusAt(b,pos.y)+.31
     // Keep the head clear of the square capital on a rising tide
     // and when a released climber falls back past its underside.
     const crown=b.column&&freeTime>0&&pos.y>11.72&&pos.y<16.83
     if(crown){
        const corner=1.73*d/Math.max(.001,Math.abs(x-b.x),Math.abs(z-b.z))
        const f=Math.min(1,(pos.y-11.72)/2.57)
        reach=Math.max(reach,1.37+(corner+.26-1.37)*f)
     }
     if(d<reach&&d>.001){
       // A close study can start within the walking margin. Let the visitor
       // step away naturally without being thrown out on the first input.
       const prior=previous?Math.hypot(b.x-px,b.z-pz):Infinity
       const radius=Math.min(reach,prior+(crown?freeTime*3.81:0))
       if(d<radius){
          x=b.x+(x-b.x)*radius/d;z=b.z+(z-b.z)*radius/d
          // In the moonlit hall the press of figures reaches the west
          // shafts. Slide to the intersection of the two boundaries.
          // Pushing back along x alone erodes the shaft on every step.
          if(crowd&&x<front&&Math.abs(z)<18.66){
             x=front
             const chord=Math.sqrt(Math.max(0,radius**2-(x-b.x)**2))
             z=b.z+Math.sign(pz-b.z||z-b.z||1)*chord
          }
       }
     }
     if(previous&&b.column&&pos.y<1.02&&Math.max(Math.abs(x-b.x),Math.abs(z-b.z))<1.54){
       // At the foot of the shaft the last course is square. A walker
       // dropping beside the base can already be inside its round margin.
       const u=px-b.x,v=pz-b.z
       if(Math.abs(u)>Math.abs(v))x=b.x+Math.sign(u)*Math.min(1.54,Math.abs(u))
       else z=b.z+Math.sign(v)*Math.min(1.54,Math.abs(v))
     }
     if(previous&&b.square){
        const w=pos.y<.65?1.21:.95,d=pos.y<.65?1.61:1.335
        const u=px-b.x,v=pz-b.z
        if(Math.abs(x-b.x)<w&&Math.abs(z-b.z)<d){
           if(Math.abs(u)-w>Math.abs(v)-d)x=b.x+Math.sign(u)*Math.min(w,Math.abs(u))
           else z=b.z+Math.sign(v)*Math.min(d,Math.abs(v))
        }
     }
   }
   const edge=pos.y>=23.56?22.24:21.22
   // From inside a doorway slide along its jamb. Local coordinates may
   // differ by a few ulps after returning from distant world positions.
   if(Math.abs(px)>edge&&Math.abs(pz)<=6.52001&&Math.abs(x)>edge)z=Math.max(-6.52,Math.min(6.52,z))
   if(Math.abs(pz)>edge&&Math.abs(px)<=6.52001&&Math.abs(z)>edge)x=Math.max(-6.52,Math.min(6.52,x))
   // A grip or a fall can place the body just inside the usual margin.
   // Let it move back out from there without a single-frame displacement.
   function boundary(q,prior){
     return Math.sign(q)*Math.min(Math.abs(q),Math.max(edge,Math.abs(prior)))
   }
   if(Math.abs(z)>edge&&(Math.abs(x)>6.52||current.kind==='moon'))z=boundary(z,pz)
   if(Math.abs(x)>edge&&(Math.abs(z)>6.52||current.kind==='moon'&&x<0))x=boundary(x,px)
   // A pedestal can push the walker through the column beside it, or
   // a wall can push them back into the pedestal. Trim that final slide
   // at the first obstruction. Preserve a way out of a tight starting
   // point without letting each frame erode the previous clearance.
   if(previous&&(x!==goalX||z!==goalZ)){
      const dx=x-px,dz=z-pz,len=dx*dx+dz*dz
      let t=1
      for(const b of r.blocks){
         if(pos.y<b.min||pos.y>=b.max||visitor&&b.x===9&&b.z===0)continue
         if(b.figure&&!crowd&&current.kind!=='bulls'&&!(b.min<0&&pos.y<b.climb-.28)){
            if(pos.y<b.climb-.285){
               const edge=edgeAt(b,px,pz),into=dx*edge.dx+dz*edge.dz
               if(into>1e-8&&edgeAt(b,x,z).gap<Math.min(.304,edge.gap)-1e-7)t=Math.min(t,Math.max(0,edge.gap-.304)/into)
            }
            continue
         }
         const u=px-b.x,v=pz-b.z
         const start=u*u+v*v
         const clearance=Math.max(0,start-(radiusAt(b,pos.y)+.31)**2)
         const towards=-(u*dx+v*dz)
         if(2*towards<=len+clearance+1e-9)continue
         const root=Math.sqrt(Math.max(0,towards*towards-len*clearance))
         t=Math.min(t,clearance/(towards+root))
      }
      x=px+t*dx;z=pz+t*dz
   }
   pos.x=r.group.position.x+x;pos.z=r.group.position.z+z
 }
 function season(cold){
   const room=loaded.get(current.x+','+current.z+'true')
   if(room.stream)return
   if(cold&&!room.snow)room.snow=snowdrifts(room,materials.botany,models,batch,random)
   if(room.snow)room.snow.visible=!!cold
 }
 function terrain(){return loaded.get(current.x+','+current.z+'true').rubble}
 function wetRoom(r){
   if(!r.basin){
     // The worker receives a structured clone. Repeated figures share
     // one vertex buffer and the live renderer keeps its own arrays.
     const plan={stone:[],figures:[]}
     // Fallen sculptures are instanced with the rubble. Include just the
     // sculpted bodies, excluding decorative reliefs, garlands and leaves.
     const bodies=new Map()
     for(const pair of Object.values(models))for(const geometry of pair)bodies.set(geometry,pair[1])
     const layers=r.layers?[...r.layers.values()].filter(g=>g.position.y===0||g.position.y===rise):[r.group]
     for(const layer of layers)for(const m of layer.children){
       if(!m.isInstancedMesh)continue
       const body=m.material===materials.statue&&bodies.get(m.geometry)
       if(!body&&m.material!==materials.stone&&m.material!==materials.pavement)continue
       const matrices=r.layers?m.instanceMatrix.array.slice():m.instanceMatrix.array,g=body||m.geometry
       if(r.layers)for(let i=13;i<matrices.length;i+=16)matrices[i]+=layer.position.y
       if(g===cube||g===disk||g===column||g.type==='BoxGeometry'||g.type==='CylinderGeometry'){
          plan.stone.push({matrices,round:g.type!=='BoxGeometry'})
       }else if(body||g.type==='ExtrudeGeometry'){
          // At high tide the arch ring itself narrows the usable span.
          for(let i=0;i<m.count;i++)plan.figures.push({positions:g.attributes.position.array,
             faces:g.index?.array,matrix:matrices.subarray(i*16,i*16+16)})
       }
     }
     for(const {obj,name} of r.figures){
       obj.updateMatrix()
       const g=models[name][1]
       plan.figures.push({positions:g.attributes.position.array,faces:g.index?.array,matrix:obj.matrix.elements})
     }
     r.basin=basin(r.h,null,plan)
   }
   return r.basin
 }
 function waterway(pos,phase){
   const arch=(!vertical(current)||Math.abs(current.storey)<=3)&&flooding(current,phase)&&throughArch(current,pos,()=>12)
   const closed=arch&&(current.kind==='moon'&&arch.next.x<=current.x||
       arch.next.kind==='moon'&&current.x<=arch.next.x)
   if(!arch||closed||!flooding(arch.next,phase)){
      if(standby)disposeRoom(standby)
      standby=bridge=null;blend=0
      return
   }
   const t=Math.min(1,arch.f*5)
   blend=t*t*(3-2*t)
   if(!same(standby?.h,arch.next)){
      if(standby)disposeRoom(standby)
      standby=room(arch.next,true,false)
      bridge=null
   }
 }
 function flood(phase){
   if(!flooding(current,phase)||vertical(current)&&Math.abs(current.storey)>3)return null
   const local=wetRoom(loaded.get(current.x+','+current.z+'true'))
   if(!standby||!blend)return local.at(phase)
   bridge??=join(local,wetRoom(standby))
   return bridge.at(phase,blend)
 }
 // A distant room only needs its silhouette. Keep the detailed climbing
 // index in the active room, independent of the lens and reflection LOD.
 function surfaces(){
    const r=loaded.get(current.x+','+current.z+'true')
    if(!r.surfaces){
       const index=surfaceIndex()
       if(r.layers)for(const g of r.layers.values()){
          const offset=g.position.y-current.storey*rise
          if(offset>rise)continue
          // A distant root can carry a nearby head, fin or arch. Cache
          // the actual vertical extent of a static batch on the first
          // query, and index it only while it can meet a person or boom.
          const reaches=m=>{
             if(!m.userData.bearing)return false
             if(offset>=-2*rise)return true
             if(!m.boundingBox)m.computeBoundingBox()
             return m.boundingBox.max.y+offset>=-5
          }
          index.addInstances(g,m=>offset< -rise?reaches(m):
             m.material===materials.stone||m.material===materials.pavement||m.material===materials.statue,
             new T.Matrix4().makeTranslation(0,g.position.y,0))
       }
       index.addInstances(r.group,m=>m.material===materials.stone||m.material===materials.pavement||m.material===materials.statue||m.material===materials.relief)
       for(const {obj,name,block} of r.figures){
          obj.updateMatrix()
          index.add(models[name][0],obj.matrix,block||obj)
       }
       r.surfaces=index
    }
    return r.surfaces
 }
 const bearingStone=m=>m.userData.bearing
 function relief(p,y,drop){
   const index=surfaces()
   const below=index.cast(p.x,y+.29,p.z,0,-1,0,drop+.32,bearingStone)
   const above=index.cast(p.x,y+.31,p.z,0,1,0,2.8,bearingStone)
   return {floor:below?.y??-Infinity,ceiling:above?.y??Infinity}
 }
 function blocks(){return loaded.get(current.x+','+current.z+'true').blocks}
 function decks(){return loaded.get(current.x+','+current.z+'true').decks}
 return {enter,prepare,mark,relief,adjust,collide,season,clip,terrain,blocks,decks,flood,waterway,surfaces}
}
