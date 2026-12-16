import {canopy} from './rainroof.js'
import {cupola} from './cupola.js'
import {organCase} from './organ-case.js'
import {constellation} from './rays.js'
import {loggia} from './tracery.js'
import {greatStair} from './clockwell.js'
import {grandBay} from './grand.js'
import {roseWindow} from './rose.js'
import {hangPrism} from './prism.js'
import {ossuary} from './ribcage.js'
import {orbitRate} from './resonance.js'
import {leviathan} from './leviathan.js'
import {bloom} from './medusa.js'
import {orchard,sails} from './sails.js'
// Shared dies for the western vaults. Angles are in radians. Only the
// gimbals move. They are hung above the highest reachable stone.
import * as T from '../vendor/three.module.min.js'
import {materials as M} from './light.js'
import {models} from './load.js'
import {compass} from './emblems.js'
import {reach} from './reaches.js'
import {Surface} from './natural.js'
const {abs,PI,sin,cos,max,min,hypot}=Math
const brass=0xdb9a38,agate=0x213f58,pearl=0xfff7e5,bronze=0x91643b
const block=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,36,24)
const band=new T.TorusGeometry(1,.011,8,112),rib=new T.TorusGeometry(1,.024,7,96)
const shaft=new T.CylinderGeometry(1,1,1,12),tip=new T.ConeGeometry(1,1,9)
const bell=new T.LatheGeometry([[14.5,0],[14.7,.45],[14.5,.98],[13.2,1.61],[12.8,2],[12.7,2.4],
 [11.31,3.6],[10.8,4.9],[9.2,9],[8.39,17],[8.6,17.9],[8.2,18.42],[8,19.2],[7,20.2],
 [4.22,21.5],[2.66,21.7],[0,21.9],[0,20.93],[4,20.6],[6.24,19],[7.1,17],[8,9],[10,4],
 [12.87,.4],[13.4,0],[14.5,0]].map(p=>new T.Vector2(...p)),80)
function engine(layer,base,batch){
 const root=new T.Group(),parts=[]
 root.position.set(0,base+34,0)
 layer.add(root)
 const axle=new T.Vector3(0,1,0)
 for(let j=0;j<4;j++){
    const pivot=new T.Group(),{put,finish}=batch(pivot)
    const r=[23.5,19.6,15.9,11.3][j]
    const colour=j===1?agate:brass
    put(j===0?rib:band,M.stone,0,0,0,r,r,r,colour)
    if(j===0||j===2){
       for(let k=0;k<72;k++){
          const a=k*PI/36,long=k%6===0
          put(block,M.stone,r*sin(a),r*cos(a),0,long?.28:.115,long?2.2:.89,.46,long?brass:pearl,0,0,-a)
          if(long)put(tip,M.stone,(r+1.8)*sin(a),(r+1.8)*cos(a),0,.5,2.9,.5,brass,0,0,-a)
       }
    }
    const moon=[2.02,3.16,1.61,1.27][j]
    put(sphere,M.stone,0,r,0,moon,moon,moon,[pearl,0x9d482d,0x359686,pearl][j])
    put(rib,M.stone,0,r,0,moon*1.37,moon*1.37,moon*1.37,brass,.21,1.18)
    put(shaft,M.stone,0,0,0,.109,2*r,.109,brass)
    put(sphere,M.stone,0,-r,0,.81,.81,.81,brass)
    if(j===3){
       put(sphere,M.stone,0,0,0,7,7,7,0x185f9c)
       for(let i=0;i<6;i++)put(band,M.stone,0,0,0,7.13,7.13,7.13,brass,i*PI/6)
       for(let i=-2;i<=2;i++){
          const a=i*PI/7,q=7.13*cos(a)
          put(band,M.stone,0,7.13*sin(a),0,q,q,q,brass,0,PI*.5)
       }
    }
    finish();root.add(pivot);parts.push(pivot)
 }
 // Evaluate absolute angles. Rebuilding a distant bay never resets a moon.
 const angles=[.031,-.052,.094,orbitRate]
 root.userData.wind=time=>{
    root.quaternion.setFromAxisAngle(axle,.26*sin(.026*time))
    for(const [j,p] of parts.entries())p.rotation.set(.51+j*.58,.31+j*1.2,time*angles[j]+j*2.38,'YXZ')
 }
 root.userData.wind(0)
}
// Each rib runs between two real corners of the nave. A narrow opening
// at the apex keeps a shaft of light on the dial. Use a fixed shape per
// architectural family to bound the geometry cache on a long journey.
const ribs=new Map()
function vault(order){
 if(ribs.has(order))return ribs.get(order)
 const g=new Surface(),pointed=order===2||order===4
 const radius=Math.SQRT2*108
 g.grid(45,10,(s,v)=>{
   const a=v*(PI*.5-.064),t=s*2*PI
   const x=radius*cos(a),y=64*sin(a)+(pointed?21*v**4:0)
   const tangent=Math.atan2(64*cos(a)+(pointed?84*v**3/(PI*.5-.064):0),-radius*sin(a))
   const r=(1.69+1.31*(1-v)**4)*(.91+.09*cos(t*5))
   return [[x+r*cos(t)*sin(tangent),y-r*cos(t)*cos(tangent),r*sin(t)],[1,1,1]]
 },true,true)
 const geometry=g.geometry();ribs.set(order,geometry)
 return geometry
}
// A separate UV range distinguishes inlaid discs from plain slabs without
// another material, texture or shader programme.
const seal=new T.CircleGeometry(1,96)
const uv=seal.attributes.uv
for(let i=0;i<uv.count;i++)uv.setX(i,8+uv.getX(i))
export function cathedral(h,ctx){
 const {layer,dy,put,box,round,arch,figure,full,close,batch}=ctx
 const area=reach(h.x,h.z,h.storey)
 const {i,u,v,order,main,rim,base,centre}=area
 if(main&&close&&(rim||(!u||!v)&&max(abs(u),abs(v))===2)){
    const r=rim?2.52:1.56
    put(seal,M.pavement,0,dy+.024,0,r,r,r,compass(i,base).code,0,-PI/2)
 }
 if(rim){
    if(!v&&main)for(const sign of [-1,1]){
       arch(sign*14,2.83,0,2.86,.58,1.2,PI/2,brass)
       box(sign*14,5.69,0,1.32,.54,9.84,agate)
    }
    return
 }
 loggia(area,h.storey,ctx)
 if(main&&base>=7&&abs(u)+abs(v)===1)hangPrism(ctx,!!u)
 if(centre&&i===1&&h.storey===20)for(const s of [-1,1]){
    box(14.38*s,1.063,20.8,.623,.08,5.69,brass)
    box(14.66*s,.83,20.8,.124,.09,5.54,agate)
    for(const z of [18.29,23.31]){
       round(14.38*s,1.12,z,.29,.24,agate)
       put(sphere,M.stone,14.38*s,dy+1.43,z,.263,.291,.263,brass)
    }
 }
 if(main&&base>0&&order===1)orchard(h,ctx)
 if(main&&base>0&&order===2)sails(h,ctx,u,v)
 const outer=abs(u)===2&&abs(v)===2,deep=base<0
 const colour=deep?0x548385:[pearl,0xf6dcaf,0xf9e3d8,0x87a9ad,0xc3e1ea][order]
 if(outer){
    // Massive corner pylons carry the four swept ribs. The segments
    // share a footprint on every floor, including the narrow balconies.
    round(6*u,6,6*v,5.53,12,colour)
    if(main){
       round(6*u,1,6*v,7.2,2,agate)
       round(6*u,2.21,6*v,6.72,.51,brass)
       if(base!==-1){
          round(6*u,30,6*v,7.4,2.4,agate)
          round(6*u,31.6,6*v,7.9,.81,brass)
       }
    }
 }
 if(grandBay(h)&&h.storey>=7&&h.storey<=29){
    greatStair(h.storey,ctx)
    return
 }
 if(!main||base===-1)return
 if(centre){
    if(i===2&&base===0){
       organCase(ctx)
       arch(0,6,-14.72,6.43,1.41,1.6,0,agate)
       arch(0,6,-14.72,6.3,.36,2.13,0,brass)
       round(0,13.3,-14.72,2.74,.88,agate)
       round(0,13.85,-14.72,3.17,.32,brass)
       figure(models.trumpet[1],0,14,-14.72,7.15,.29)
       for(const r of [5.6,6.23,7.12])put(rib,M.stone,0,dy+21.17,-16.95,r,r,r,brass)
       for(let j=-12;j<=12;j++){
          const a=j*PI/16,len=j%4===0?4.34:j%2?1.24:2.68
          const r=7.17+len*.5
          put(tip,M.stone,r*sin(a),dy+21.17+r*cos(a),-16.95,.28,len,.25,brass,0,0,-a)
       }
       return
    }
    if(base!==0){
       for(let j=0;j<4;j++)put(vault(order),M.stone,0,dy+31,0,1,1,1,colour,(j+.5)*PI/2)
       const cap=order===2||order===4?116:95
       for(const y of [cap,cap+1.5])put(rib,M.stone,0,dy+y,0,10.23,10.23,10.23,brass,0,PI/2)
       const dome=canopy(i,base)
       if(dome)cupola(ctx,models,dome,cap)
       if(!i&&base===7){
          engine(layer,dy,batch)
          round(0,77,0,.48,38,brass)
          round(0,60,0,2.3,1.8,agate)
       }else if(i===3&&base===7){
          roseWindow(ctx,models)
       }else if(i===1&&base===18){
          leviathan(ctx)
       }else if(i===1&&base===-23){
          ossuary(h,ctx)
       }else if(i===5&&base===-34){
          constellation(ctx,models)
       }else if(!i&&base===-12){
          // A drowned bronze shell with a hollow throat and raised fillets.
          if(deep)bloom(h,put,M.medusa,dy,47)
          put(bell,M.stone,0,dy+7,0,1,1,1,bronze)
          for(const [r,y] of [[14.68,7.62],[12.51,9.33],[8.64,24.78],[8.4,25.33]])
             put(rib,M.stone,0,dy+y,0,r,r,r,brass,0,PI/2)
          put(rib,M.stone,0,dy+31,0,3.3,3.3,3.3,brass)
          round(0,74,0,.36,84,agate)
       }else{
          for(let j=0;j<8;j++){
             const a=(j+.5)*PI/4,r=[17,14,16,12,18][order],x=r*sin(a),z=r*cos(a)
             round(x,1.7,z,1.68,3.4,agate)
             figure(models[['horse','gardener','angel','trumpet','king'][order]][1],x,3.4,z,3.6,PI+a)
          }
       }
    }
    if(!deep){
       // A sun compass inlaid flush with the landing.
       for(const r of [3,3.25,4.1])put(band,M.stone,0,dy+.051,0,r,r,r,brass,0,PI/2)
       for(let j=0;j<24;j++){
          const a=j*PI/12
          box(2.34*sin(a),.028,2.34*cos(a),.075,.048,j%3?.92:2.52,j%3?agate:brass,a)
       }
    }
 }
 if(order===3&&max(abs(u),abs(v))<=1){
    for(const s of [-1,1])for(const f of [-1,1]){
       round(4.12*s,8.6,4.12*f,.81,17.2,colour)
       round(4.12*s,17,4.12*f,1.11,.8,brass)
    }
    for(const s of [-1,1]){
       arch(0,17.27,4.12*s,3.47,1.2,1.22,0,pearl)
       arch(4.12*s,17.27,0,3.47,1.2,1.22,PI/2,pearl)
    }
    put(rib,M.stone,0,dy+20.93,0,4.8,4.8,4.8,brass,0,PI/2)
    if(close)figure(models[['horse','ship','pruning','trumpet'][h.seed%4]][1],4.12,17.4,4.12,2.6,-PI*.73)
 }
}
