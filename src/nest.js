import {Surface,blend,profile} from './natural.js'
import {stem} from './botany.js'
const {sin,cos,PI}=Math
const cache=new Map()
const umber=[.237,.168,.079],bronze=[.531,.357,.135],olive=[.324,.333,.134],paper=[1.,.943,.754]
export function nest(rand,gull=false){
 if(cache.has(gull))return cache.get(gull)
 const g=new Surface(),n=gull?79:242
 const radial=(a,y,r)=>[r*sin(a),y,r*cos(a)]
 const shape=[[0,.475,.007],[.24,.418,.137],[.49,.362,.345],[.65,.328,.425],[.79,.24,.412],[.94,.118,.359],[1,.001,.357]]
 g.grid(34,50,(u,v)=>{
   const a=2*PI*u,[r,y]=profile(shape,v)
   const rough=.017*sin(a*21+v*37)+.012*sin(a*9-v*97)
   return [radial(a,y+rough*.47,r+rough),blend([.102,.067,.029],umber,.31+.26*cos(18*a)+.18*sin(v*83)),[-1,v]]
 },true)
 for(let i=0;i<n;i++){
    const angle=i*2.3999,fly=rand()>.81
    const t=rand()*.837+.043
    const spread=.421+.831*rand()
    const [radius,height]=profile(shape,t)
    const rise=rand()*.117-.058
    const rough=rand()*6.28
    const straw=i%7===0,feather=i%17===0
    const base=feather?paper:straw?bronze:rand()>.5?olive:umber
    function weave(v){
      const loose=fly?Math.pow(v,5):0
      const r=radius+.012+.032*sin(angle*17+v*6)+.027*cos(v*9+rough)+.091*loose
      const y=height+.023+.031*cos(v*7+angle)+rise*(2*v-1)+loose*(height>.244?.073:-.041)
      return radial(angle+v*spread,Math.max(.008,y),r)
    }
    const pt=Array.from({length:8},(_,j)=>weave(j/7))
    stem(g,pt,straw?.006:.011,feather?.002:.004,base,blend(base,bronze,.31),5,gull?7:13)
    if(!straw){
      g.grid(gull?9:19,4,(u,v)=>{
         const p=weave(v),a=angle+v*spread
         const d=sin(PI*v)**.55
         const k=2*u-1,w=k*d*(feather?.026:.037)
         const roll=rough+v*2.37+sin(8*v+rough)*.87
         const x=w*cos(roll)+.006*Math.abs(k)+.005*sin(24*v)*k
         const q=[p[0]+x*sin(a),p[1]+w*sin(roll),p[2]+x*cos(a)]
         return [q,blend(base,feather?paper:bronze,.47*v+.17*k*k),[2+u,v]]
      })
    }
    if(i%8===0&&!gull)for(let j=0;j<3;j++)g.oval(pt[j+1],[.013,.016,.012],bronze,6)
 }
 if(gull){
   // Curled scraps of handwriting woven into the herring gull's nest.
   for(let j=0;j<6;j++){
     const at=(u,v,offset=0)=>{
       const a=.174+j*1.05+v*.839+.032*u
       const y=.424+v*.087+.039*sin(v*9+j)+.172*(u-.5)+.007*cos(43*v+j)
       return radial(a,y,.319+.073*sin(v*3+j)+.057*u*u+offset)
     }
     g.grid(24,7,(u,v)=>[at(u,v),blend(umber,paper,.69+.29*u),[-1,v]])
     for(let line=0;line<4;line++)for(let k=0;k<4;k++){
       const base=rand()*.039+.08+.215*k
       g.grid(19,1,(u,v)=>{
         const t=base+v*.153
         const d=.19+line*.172+.019*u+.024*sin(42*v)+.026*sin(91*v)*cos(13*v)
         return [at(d,t,.0012),umber,[-1,v]]
       })
     }
   }
 }
 cache.set(gull,g.geometry())
 return cache.get(gull)
}

export function egg(){
 const g=new Surface()
 g.grid(24,32,(u,v)=>{
    const b=PI*(v-.5)*.999
    const r=.079*cos(b)*(1.-.127*sin(b))
    const a=2*PI*u,y=.111*sin(b)
    return [[r*sin(a)+y*.41,.46+y*.922-r*sin(a)*.41,r*cos(a)],blend([.871,.781,.642],[1.,.964,.857],v),[-1,v]]
 },true)
 return g.geometry()
}
