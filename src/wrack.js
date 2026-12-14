// Laminaria ribbons and branching bladderwrack. Flexibility is in uv.y
// so stipes, branches and their attached gas vesicles bend together.
import {Surface,clamp} from './natural.js'
const {sin,cos,PI}=Math
export function ribbon(type){
 const g=new Surface(),angle=type===0?4.51:type===1?2.12:-3.88
 g.grid(type===2?31:21,4,(u,v)=>{
   const a=v*angle+.55*sin(8*v+type)
   const edge=u*2-1
   const r=.5*(.081*(1.-v)+Math.pow(Math.max(.0001,sin(PI*Math.pow(v,1.38))),.56))
   const ripple=.16*sin(35*v-4*edge)*v+.074*cos(49*v+2*edge)
   const x=edge*r*(1.+ripple)
   const z=r*(.34*edge*edge+.46*ripple*edge+.18*(1.-Math.abs(edge)))
   const b=type===1?.81:1
   const px=cos(a)*x-sin(a)*z+.71*sin((6.5+type)*v)*v
   const py=v*b+.016*edge*sin(23*v)-.142*Math.pow(v,4)*Number(type!==2)
   const pz=sin(a)*x+cos(a)*z+.51*sin(12*v+type)*v+v*v*(type===2?.9:2.2)
   return [[px,py,pz],[1,1,1],[u,v]]
 })
 return g.geometry()
}
export function wrack(){
 const g=new Surface()
 // Short dichotomous branches terminating in swollen pairs of air sacs.
 function stem(x,y,z,direction,length,depth){
   const bend=sin(x*17+z*5+y*3)
   const at=t=>{
      const a=direction+.26*bend*t
      return [x+sin(a)*t*length,y+cos(a)*t*length,z+length*.28*sin(t*3.1)*bend]
   }
   g.grid(6,2,(u,t)=>{
     const p=at(t)
     const w=(u-.5)*(.042+.016*sin(PI*t)+(depth?0:.021*sin(2*PI*t)))*(.51+depth*.24)
     p[0]+=cos(direction)*w;p[1]-=sin(direction)*w
     p[2]+=Math.abs(w)*.26
     return [p,[1,1,1],[u,p[1]]]
   })
   const end=at(1.)
   if(depth){
     for(const s of [-1,1])stem(...end,direction+s*(.38+.06*depth),length*.82,depth-1)
   }
   if(depth===1){
     for(const s of [-1,1]){
       const c=at(.68)
       c[0]+=.026*s
       g.grid(5,7,(u,v)=>{
         const a=2*PI*u,b=(v-.5)*PI*.994
         const p=[c[0]+.022*sin(a)*cos(b),c[1]+.042*sin(b),c[2]+.022*cos(a)*cos(b)]
         return [p,[1,1,1],[2,p[1]]]
       },true)
     }
   }
 }
 stem(0,0,0,.091,.356,3)
 return g.geometry()
}

// Detached shreds held down at one end by the shingle. Their longitudinal
// coordinate also gives a phase lag from the base to the last trailing tip.
let cast
export function castWeed(rand){
 if(cast)return cast
 const g=new Surface()
 const colours=[[.49,.321,.121],[.49,.469,.182],[.264,.291,.101],[.404,.207,.064],[.613,.428,.16]]
 function tuft(x,z,n){
   for(let i=0;i<n;i++){
     const length=.38+1.26*rand(),angle=-.42+rand()*.83
     const width=.034+rand()**2*.094,twist=rand()*8-4
     const k=rand()*6,rootX=x+.21*rand(),rootZ=z+rand()*.25
     const col=colours[Math.floor(rand()*5)],lift=rand()*.28+.11,lean=rand()*.18
     const tear=rand()*.54+.35,side=rand()>.5?1:-1
     g.grid(33,6,(u,v)=>{
       const e=2*u-1
       const split=1.-Math.max(0.,1.-Math.abs(tear-v)*25.)*Math.max(0.,e*side)*.76
       const w=width*(.085+Math.pow(Math.max(0,sin(PI*v**1.29)),.59))*split
       const a=twist*v+.813*sin(10*v+k)
       const crinkle=.0073*v*cos(48*v+5*e+k)
       const edge=e*w*(1.+.115*sin(31*v+e))
       const y=.009+lift*v+lean*sin(v*PI)+edge*sin(a)+crinkle
       const bend=.087*sin(13*v+k)*v+edge*cos(a)
       const xx=rootX+length*v*cos(angle)-sin(angle)*bend
       const zz=rootZ+length*v*sin(angle)+cos(angle)*bend
       const light=.63+.291*v+.247*(1-Math.abs(e))+.094*cos(7*v+k)
       return [[xx,y,zz],col.map(c=>c*light),[-38+u,v]]
     })
   }
 }
 for(let i=0;i<27;i++){
   const x=rand()*22-12
   tuft(x,-13.38+.95*sin(.74*x)+rand()*1.91,4+Math.floor(rand()*7))
 }
 tuft(-3.28,-12.95,7)
 tuft(-1.23,-13.546,5)
 cast=g.geometry()
 return cast
}
