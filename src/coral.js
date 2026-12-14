import {models} from './load.js'
// Dry coral branches cling to particular carvings and grow into their poses.
// Local coordinates are in metres, relative to a two-metre marble figure.
import * as T from '../vendor/three.module.min.js'
import {Surface,blend} from './natural.js'
import {stem} from './botany.js'
const {sin,cos,PI}=Math
const v=(...p)=>new T.Vector3(...p)

function antler(seed,fan){
 const g=new Surface()
 let state=seed
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const bronze=[.381,.118,.062],pale=[1.09,.871,.657]
 function grow(p,d,len,r,order){
   const q=p.clone().addScaledVector(d,len)
   const c=p.clone().lerp(q,.5)
   c.x+=len*(random()-.5)*.266;c.z+=len*(random()-.5)*.292
   const tone=a=>blend(bronze,pale,.09+.835*(1-a/7)**1.78)
   const a=tone(order+.48),b=tone(order-.1)
   stem(g,[p.toArray(),c.toArray(),q.toArray()],r*1.08,r*(order?.74:.41),a,b,order>1?8:5,order>2?6:3,.088)
   if(!order){
     g.oval(q.toArray(),[r*.59,r*.72,r*.59],pale,5)
     return
   }
   if(order>1||random()>.62){
     const n=order>3?6:2
     for(let j=0;j<n;j++){
       const k=j*2.399
       const pt=blend(c.toArray(),q.toArray(),j/n)
       pt[0]+=.85*r*sin(k);pt[2]+=.84*r*cos(k)
       g.oval(pt,[r*.31,r*.41,r*.31],b,5)
     }
   }
   let axis=v(0,0,1)
   if(!fan)axis=v(cos(order*2.1),0,sin(order*2.1))
   const side=axis.cross(d).normalize()
   const sign=random()>.5?1:-1
   for(let s of [-1,1]){
     const strength=s===sign?.86:.33
     let nd=d.clone().addScaledVector(side,(strength+.24*random())*s)
     nd.y+=.23+(fan?.084:0)
     nd.z+=(random()-.5)*(fan?.25:.76)
     const child=nd.normalize()
     grow(q,child,len*(.688+.188*random()),r*(.635+.123*random()),order-1)
   }
   if(order>2&&random()<.51){
     const lateral=v(-d.y,d.x*.4+.29,.46).normalize()
     grow(c,lateral,len*.629,r*.48,order-2)
   }
 }
 grow(v(0,0,0),v(.071,1,.055),.389,.076,6)
 return g.geometry()
}
let twigs
const colors=[0xdd9275,0xeab288,0xd46a54,0xffc3a7,0xb4493b]
export function corals(put,M,kind,x,y,z,size,angle){
 twigs??=[antler(33,true),antler(37,false),antler(389,true),antler(912,false)]
 const mesh=models[kind][0].attributes.position
 // Snap each root to the installed mesh, including imported replacements.
 // Its first few centimetres sit inside the surface, under the chisel marks.
 const closest=new T.Vector3()
 let i=0
 function cluster(dx,dy,dz,length,twist=0,bend=0,pitch=0,shade){
   let best=Infinity
   for(let j=0;j<mesh.count;j++){
     const xx=mesh.getX(j),yy=mesh.getY(j),zz=mesh.getZ(j)
     const d=(xx-dx)**2+(yy-dy)**2+(zz-dz)**2
     if(d<best){best=d;closest.set(xx,yy,zz)}
   }
   const root=v(0,1,0).applyEuler(new T.Euler(pitch,twist,bend,'YXZ'))
   closest.addScaledVector(root,-Math.min(.041,.088*length))
   dx=closest.x;dy=closest.y;dz=closest.z
   const k=.5*size
   const a=x+k*(dx*cos(angle)+dz*sin(angle)),b=z+k*(dz*cos(angle)-dx*sin(angle))
   const w=length*k
   put(twigs[i%4],M.botany,a,y+dy*k,b,w,w,w,shade||colors[(i*3)%5],angle+twist,pitch,bend)
   i++
 }
 if(kind==='dish'){
    for(let t=0;t<11;t++){
      const a=t*2*PI/11
      cluster(-.082+.079*sin(a),1.899,.039+.076*cos(a),.167+.087*cos(a*3),a,0,.512)
    }
    for(let side of [-1,1])for(let j=-2;j<=2;j++){
      cluster(.192*side,1.272,.434,.221+.039*cos(3*j),.38*side+.47*j,-j*.468,1.03+.25*sin(j),0xffbb99)
    }
 }else if(kind==='king'||kind==='sage'){
   for(let s of [-1,1]){
     cluster(.093*s,1.855,.014,.593,.167*s,-s*.69,-.18)
     cluster(.146*s,1.774,-.064,.372,-.617*s,-s*1.42)
   }
 }else if(kind==='angel'||kind==='trumpet'){
   for(let s of [-1,1])for(let j=0;j<4;j++){
      cluster(s*(.19+.128*j),1.45+.102*j,-.121,.32+.037*j,s*.37,-s*.51,.46)
   }
 }else{
    for(let s of [-1,1])cluster(s*.26,1.11,.127,.718,s*.64,-s*.57)
 }
 for(let s of [-1,1]){
   cluster(s*.12,.342,.183,.386,s*.131,-s*.911,.46)
   cluster(s*.233,.045,-.16,.62,s*.464,-s*.42)
   cluster(s*.248,.73+s*.18,.008,.47+s*.11,s*.31,-s*.54,.42)
 }
}
