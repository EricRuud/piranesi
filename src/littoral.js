// Colonies living at the margins of the stairs and on one marble body.
import * as T from '../vendor/three.module.min.js'
import {Surface,profile,blend} from './natural.js'
import {models} from './load.js'
const {sin,cos,PI}=Math
function mussel(fine){
 const g=new Surface()
 const body=[[0,.016,.012,.013],[.09,.127,.093,.07],[.38,.218,.147,.103],[.7,.25,.174,.127],[.87,.231,.15,.119],[.973,.133,.074,.091],[1,.008,.007,.073]]
 const violet=[.141,.138,.226],deep=[.032,.053,.088],oyster=[.462,.497,.443]
 g.grid(fine?13:7,fine?12:8,(u,t)=>{
    const a=u*2*PI
    const [rx,ry,y]=profile(body,t)
    const lip=Math.abs(cos(a))
    const x=rx*sin(a)+.062*t*t
    const c=blend(deep,violet,.041+.67*lip+.19*t)
    const pigment=blend(c,oyster,(t**11)*.3+(1-lip)**8*.35)
    return [[x,y+ry*cos(a),t-.22],pigment,[-3+lip*.4,t]]
 },true,true)
 if(fine){
   // A small scattering of chalky, open barnacle tests.
   for(const [x,t,r] of [[-.057,.33,.038],[.098,.49,.048],[.013,.589,.065],[.109,.613,.024]]){
     const [,ry,y]=profile(body,t)
     g.grid(4,9,(u,v)=>{
       const a=PI*2*u
       const w=[1,.89,.69,.42,.39][Math.round(v*4)]*r*(.88+.14*cos(a*4))
       const h=[-.61,.27,.72,.71,.36][Math.round(v*4)]*r
       return [[x+sin(a)*w,y+ry+h,t-.22+cos(a)*w],v===1?deep:blend(oyster,[.851,.834,.724],v),[-1,v]]
     },true)
   }
 }
 return g.geometry()
}
let valves
const pale=0xdad4d0,blue=0x899dcf,salt=0xffedc1
const across=new T.Vector3(1,0,0),axis=new T.Vector3(0,1,0),turn=new T.Quaternion(),align=new T.Quaternion(),euler=new T.Euler()
function draw(put,M,x,y,z,size,c,rot,normal,tilt,fine){
 valves??=[mussel(false),mussel(true)]
 // Place the hinge at the attachment point. The opposite end turns out
 // towards the light. Rotate the whole shell into the supporting surface.
 turn.setFromAxisAngle(axis,rot)
 align.setFromUnitVectors(axis,normal).multiply(turn)
 turn.setFromAxisAngle(across,tilt)
 euler.setFromQuaternion(align.multiply(turn),'YXZ')
 put(valves[+fine],M.botany,x,y,z,size,size,size,c,euler.y,euler.x,euler.z)
}
let growth
function colony(mesh,rand){
 // Pick points uniformly by triangle area, then thin in three dimensions.
 // This stays independent of the mesh density in small features like eyes.
 const geom=mesh.attributes.position,idx=mesh.index.array
 const cells=new Set(),a=new T.Vector3(),b=a.clone(),c=a.clone(),n=a.clone(),p=a.clone()
 const colonies=[]
 for(let j=0;j<idx.length;j+=3){
   a.fromBufferAttribute(geom,idx[j])
   b.fromBufferAttribute(geom,idx[j+1]).sub(a)
   c.fromBufferAttribute(geom,idx[j+2]).sub(a)
   n.crossVectors(b,c)
   const samples=Math.floor(n.length()*2164+rand())
   n.normalize()
   for(let k=0;k<samples;k++){
     let u=rand(),v=rand()
     if(u+v>1){u=1-u;v=1-v}
     p.copy(a).addScaledVector(b,u).addScaledVector(c,v)
     const {x,y,z}=p
     const gap=.027*sin(y*37+z*11)+.024*cos(42*x-y*6)
     if((y>1.481+gap&&x>.176+gap)||(y>1.609+gap&&x>-.092+gap*.46))continue
     const cell=Math.floor(x*23)+128*Math.floor(y*23)+16384*Math.floor(z*23)
     if(cells.has(cell))continue
     cells.add(cell)
     const size=(.075+.049*rand())*(y>1.63?.58:1)
     colonies.push([p.clone(),n.clone(),size,rand()*PI*2,-.044-rand()*.71,rand()>.924])
   }
 }
 return colonies
}
export function shellfish({kind,put,M,statue,rand,seed}){
 const encrusted=kind==='mussels'
 if(encrusted){
    const x=-4.28,z=7.43,s=1.63,y=.58,angle=.869
    statue('outstretched',x,0,z,s*2,angle,y-.12,.969)
    growth??=colony(models.outstretched[0],rand)
    const n=new T.Vector3()
    for(const [p,dir,len,r,tilt,fine] of growth){
      const dx=s*(p.x*cos(angle)+p.z*sin(angle)),dz=s*(p.z*cos(angle)-p.x*sin(angle))
      n.copy(dir).applyAxisAngle(axis,angle)
      draw(put,M,x+dx,y+s*p.y,z+dz,len*s,r>4?pale:r>2?blue:salt,r,n,tilt,fine)
    }
 }
 for(let j=0;j<(encrusted?18:12);j++){
   const z=9.75-.5*j
   const n=encrusted?62:5
   for(let i=0;i<n;i++){
      const x=encrusted?(i/(n-1)-.5)*5.76:((i%2?1:-1)*(2.63+.24*seed()))
      const cover=.722+.26*sin(x*3+z*2)+.21*cos(x+z*5)
      for(let q=0;q<(encrusted?5:4);q++){
         if(seed()>cover+.18)continue
         const u=x+.072*(seed()-.5),v=z+.081*(q-2)+.068*seed()
         const len=.109+.089*seed()
         const rot=.836*sin(x+z)+seed()*2.01
         draw(put,M,u,-.201-j*.2,v,len,seed()>.6?pale:seed()>.32?blue:salt,rot,axis,-.251-seed()*.516,seed()>.883)
      }
   }
 }
}
