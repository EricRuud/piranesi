import {district} from './district.js'
import {precinctRoom} from './precinct.js'
// A precinct of two bays. A shell owns its flights, figures and bridges
// up to the next sill. Keep each die shared, even on very long walks.
import * as T from '../vendor/three.module.min.js'
import {span} from './atlas.js'
import {plan,rise,stair,steps,radius,half,neighbour} from './vertical.js'
import {emblem,consoleStone} from './carvings.js'
import {foliage} from './orders.js'
import {nest} from './nest.js'
import {models} from './load.js'
import {materials as M} from './light.js'
const {PI,sin,cos,abs}=Math
const stone=0xd9c8a7,shadow=0x807262,lead=0x514c45,pale=0xfff3d6,brass=0xbf8d4a
const cube=new T.BoxGeometry(),disc=new T.CylinderGeometry(1,1,1,16)
const stepAngle=2*PI/steps
function wedge(inner,outer){
 const a=stepAngle*.501,path=new T.Shape()
 path.absarc(0,0,outer,PI/2-a,PI/2+a,false)
 path.absarc(0,0,inner,PI/2+a,PI/2-a,true)
 path.closePath()
 return new T.ExtrudeGeometry(path,{depth:1,bevelEnabled:false,curveSegments:1}).rotateX(-PI/2).rotateY(PI).translate(0,-1,0)
}
const step=wedge(radius-half,radius+half),lip=wedge(radius-half-.064,radius+half+.064)
const loop=new T.TorusGeometry(.125,.028,5,10)
function build(h,near,batch,arc,column,random){
 const group=new T.Group(),{put,finish}=batch(group)
 const n=h.storey,{slabs,piers,outer}=plan(h),west=h.x===-2,rand=random(h.seed)
 group.position.y=n*rise
 const box=(x,y,z,w,b,d,c=stone,a=0)=>put(cube,M.stone,x,y,z,w,b,d,c,a)
 const round=(x,y,z,r,b,c=stone)=>put(disc,M.stone,x,y,z,r,b,r,c)
 const arch=(x,y,z,r,w,d,a=0,c=stone)=>put(arc(r,w),M.stone,x,y,z,1,1,d,c,a)
 const bodies=new Set([disc])
 const under=n<0,high=h.region==='Remote Upper Halls'
 const tint=under?0x818779:high?0xfff4dd:n%3?0xdbccb4:0xb9ae98
 for(const b of slabs){
    const {x,z,width:w,depth:d,angle:a,top:y,thickness:t}=b
    put(cube,M.pavement,x,y-t/2,z,w,t,d,tint,a)
    if(!near)continue
    box(x,y-t+.05,z,w+.08,.13,d+.08,shadow,a)
    if(d<6&&w>7){
       for(const s of [-1,1]){
          const v=(d*.5-.22)*s
          box(x+v*sin(a),y+.006,z+v*cos(a),w,.017,.115,lead,a)
          box(x+(v-s*.13)*sin(a),y+.008,z+(v-s*.13)*cos(a),w,.018,.053,brass,a)
       }
       for(let i=1;i<w/1.5;i++){
          const u=i*1.5-w*.5
          box(x+u*cos(a),y+.002,z-u*sin(a),.022,.009,d-.6,shadow,a)
       }
    }
 }
 for(const b of piers){
    const {x,z,r,height:l}=b
    put(near?column:disc,M.stone,x,l/2,z,r,l,r,tint)
    if(near){
       for(const [y,size,depth,c] of [[.24,1.26,.48,shadow],[.57,1.18,.17,pale],[l-1.19,1.06,.15,shadow],[l-.45,1.27,.19,brass]])
          round(x,y,z,r*size,depth,c)
       put(foliage,M.statue,x,l-1.21,z,r*.92,r*.77,r*.92)
       box(x,l-.21,z,r*2.7,.42,r*2.7)
    }
 }
 // The newel carries a cantilever at every fifth riser. Overlapping
 // voussoirs expose a dark saw-tooth profile against the window light.
 for(let i=0;i<steps;i++){
    const a=i*stepAngle,y=rise*i/steps
    put(step,M.stone,stair.x,y,stair.z,1,.42,1,i%5?stone:tint,a)
    if(!near)continue
    put(lip,M.stone,stair.x,y+.004,stair.z,1,.078,1,i%5?pale:brass,a)
    if(i%5===0){
       box(stair.x+2.97*sin(a),y-.54,stair.z+2.97*cos(a),.53,.37,4.16,shadow,a)
       put(consoleStone(),M.statue,stair.x+1.76*sin(a),y-.98,stair.z+1.76*cos(a),1.12,1.3,2.62,tint,a)
    }
 }
 // The three outside elevations have the original four-door rhythm at
 // the Middle Halls. Higher up the stone dissolves into open fenestration.
 for(const a of [0,PI,west?-PI/2:PI/2]){
    if(west&&a===-PI/2)continue
    const wall=(u,y,w,l,c,d=.85,v=23.6)=>box(u*cos(a)+v*sin(a),y,v*cos(a)-u*sin(a),w,l,d,c,a)
    const opening=(u,y,r,w,d,c)=>arch(u*cos(a)+23.57*sin(a),y,23.57*cos(a)-u*sin(a),r,w,d,a,c)
    if(n>=0&&n<=2){
       for(const s of [-1,1])wall(s*15.6,6,16.8,12,shadow)
       if(n===1){
          opening(0,2,7.1,.96,1.37,pale)
          wall(0,10.95,15,1.72,shadow)
       }
    }else{
       if(under||!high&&n%3===0)wall(0,6,48,12,under?0x494941:shadow,.39,23.94)
       for(let i=-3;i<=3;i++)wall(i*8,3.8,1.37,7.6,tint,1.44)
       for(let i=-20;i<=20;i+=8){
          opening(i,7.5,3.35,.77,1.42,tint)
          if(near)opening(i,7.5,3.54,.13,1.76,brass)
       }
    }
    wall(0,11.74,48,.52,tint,1.3)
    if(near){
       for(let i=-2;i<=2;i++)wall(i*8,11.33,1.19,.59,shadow,1.55)
       wall(0,11.04,48,.17,brass,1.58)
    }
 }
 // One order of transverse arches spans both bays, with long stretches
 // where the keystones are missing and the neighbouring stair is exposed.
 if(!n||h.seed%3!==1){
    for(const x of [-18,18]){
       arch(x,5.84,0,6.31,.96,1.38,PI/2,tint)
       for(const z of [-12,12])arch(x,6.24,z,4.32,.79,1.29,PI/2,tint)
    }
    for(const z of [-18,20.47]){
       arch(0,4.46,z,7.42,.93,1.32,0,tint)
       for(const x of [-12,12])arch(x,6.81,z,3.46,.78,1.23)
    }
 }
 if(west&&n%3===0){
    arch(24,3.9,0,17.42,2,3.28,PI/2,tint)
    for(const s of [-1,1]){
       box(24,1.95,s*18.4,3,3.9,2.08,shadow)
       box(24,3.8,s*18.4,3.7,.74,2.78)
    }
    if(near)arch(24,3.9,0,17.71,.26,3.71,PI/2,brass)
 }
 if(near){
    for(const s of [-1,1]){
       const x=west?-17.9:17.9
       if(!n||h.seed%3===0){
          put(emblem(s>0?0:1),M.statue,x+(west?.62:-.62),2.1,outer+s*3.63,.73,.91,.81,pale,west?PI/2:-PI/2)
       }
       // Two chains hanging over the unpaved part of the well.
       for(let i=0;i<40;i++)put(loop,M.stone,-15,i*.3,s*10,.79,1.39,1,lead,i*PI/2)
    }
    if(high)for(let x=-16;x<=16;x+=8){
       // Project each nest shelf from the pier between two open windows.
       box(x,6.26,-22.55,2.5,.46,1.72,shadow)
       put(nest(rand,true),M.botany,x,6.47,-22.28,.92,.99,.93,stone,rand()*PI)
    }
 }
 // A colossal figure belongs to the lowest of three storeys. Leave
 // the crossing clear on its southern side. Reuse only the coarse die
 // for the silhouette, even when seen from an upper gallery.
 if(n%3===0){
    const subject=west&&n===6?'king':['trumpet','angel','dish','sage','gardener'][h.seed%5]
    const x=-9,z=-13.3,scale=under?13.5:11.64
    round(x,1.1,z,4.19,2.2,shadow)
    round(x,2.25,z,4.67,.44,tint)
    const carving=models[subject][1]
    bodies.add(carving)
    put(carving,M.statue,x,2.47,z,scale,scale,scale,tint,.43)
    if(subject==='king'){
       if(!carving.boundingBox)carving.computeBoundingBox()
       const top=2.47+scale*carving.boundingBox.max.y
       put(nest(rand),M.botany,x,top-.24,z,2.34,1.7,2.34,stone)
    }
 }
 // A banded pier is the short climb between adjacent galleries. The
 // smooth drums of the surrounding colonnade offer no similar purchase.
 if(n%2===0){
    box(-18.62,5.7,12,1.1,11.4,1.94,shadow)
    if(near)for(let i=0;i<45;i++)box(-18.06,i*.25+.18,12,.24,.113,1.88,i%4?stone:brass)
 }
 finish()
 for(const m of group.children){
    const g=m.geometry
    // The flight and the slab have analytic contacts. For a fall onto
    // the crown of an arch or a fold of a robe, use the actual triangles.
    m.userData.bearing=bodies.has(g)||g.type==='ExtrudeGeometry'&&g!==step&&g!==lip
 }
 return group
}
export function lantern(h,near,adjacent,batch,arc,column,random){
 if(district(h.x,h.z))return precinctRoom(h,near,adjacent,batch,arc,column,step,lip)
 const group=new T.Group(),layers=new Map()
 group.position.set(h.x*span,0,h.z*span)
 const room={group,h,near,blocks:[],figures:[],decks:[],layers,stream}
 function stream(centre,inside){
    room.centre=centre;room.inside=inside
    const keep=new Set()
    const bottom=inside?centre-9:adjacent?-2:-1,top=inside?centre+8:adjacent?6:4
    for(let n=bottom;n<=top;n++){
       const close=inside&&abs(n-centre)<=1
       const key=n+':'+close
       keep.add(key)
       if(layers.has(key))continue
       const layer=build(neighbour(h,n),close,batch,arc,column,random)
       layers.set(key,layer);group.add(layer)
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
