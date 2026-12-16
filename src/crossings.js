// Wayfinding over a continuous bridge floor. Each cell carries the next
// footstep towards an outer court. A bounded field follows the walker as
// they change bays. Nothing is added to the map of unvisited places.
import {hall,span} from './atlas.js'
import {nave} from './district.js'
import {plan,slabGap} from './vertical.js'
import {western,axis,station} from './reaches.js'
const {abs,max,min,ceil,floor,hypot,round,sign}=Math
const size=64,step=span/size
function layout(cx,cz,n,r,dir){
 const side=r*2+1,N=size*side
 const x0=span*(cx-r-.5)+step/2,z0=span*(cz-r-.5)+step/2
 const x=i=>x0+(i%N)*step,z=i=>z0+floor(i/N)*step
 const column=u=>round((u-x0)/step),row=v=>round((v-z0)/step)
 const open=new Uint8Array(N*N),next=new Int32Array(N*N).fill(-1)
 function paint(u,v,w,d,test,value){
    const a=max(0,column(u-w)-1),b=min(N-1,column(u+w)+1)
    const c=max(0,row(v-d)-1),e=min(N-1,row(v+d)+1)
    for(let j=c;j<=e;j++)for(let i=a;i<=b;i++){
       const at=j*N+i
       if(test(x(at),z(at)))open[at]=value
    }
 }
 const obstacles=[]
 for(let u=cx-r;u<=cx+r;u++)for(let v=cz-r;v<=cz+r;v++){
    const {slabs,piers}=plan(hall(u,v,n))
    const X=u*span,Z=v*span
    for(const b of slabs){
       if(abs(b.top)>.08)continue
       const w=(abs(b.c)*b.width+abs(b.s)*b.depth)/2,d=(abs(b.c)*b.depth+abs(b.s)*b.width)/2
       paint(X+b.x,Z+b.z,w,d,(p,q)=>slabGap(b,p-X,q-Z)<=0,1)
    }
    for(const p of piers)obstacles.push([X+p.x,Z+p.z,p.r+.4])
 }
 for(const [a,b,c] of obstacles)paint(a,b,c,c,(p,q)=>hypot(p-a,q-b)<c,0)
 // Inset both edges of each bridge after joining the paving stones.
 // Otherwise a perfectly sound joint between bays would become a crack.
 const usable=new Uint8Array(N*N)
 for(let i=0;i<open.length;i++)if(open[i]&&
    (i%N===0||open[i-1])&&(i%N===N-1||open[i+1])&&
    (i<N||open[i-N])&&(i>=N*(N-1)||open[i+N]))usable[i]=1
 const queue=[]
 function seed(i){
    if(!usable[i]||next[i]!==-1)return
    next[i]=i;queue.push(i)
 }
 for(let i=0;i<N;i++){
    if(!dir||dir===1)seed(i*N+N-1)
    if(!dir||dir===-1)seed(i*N)
    if(!dir||dir===2)seed((N-1)*N+i)
    if(!dir||dir===-2)seed(i)
 }
 const offsets=[1,-1,N,-N,N+1,N-1,-N+1,-N-1]
 for(let head=0;head<queue.length;head++){
    const i=queue[head]
    for(const d of offsets){
       const j=i+d
       if(!usable[j]||next[j]!==-1)continue
       const across=j%N-i%N
       if(abs(across)>1||across&&(!usable[i+across]||!usable[j-across]))continue
       next[j]=i;queue.push(j)
    }
 }
 const index=(u,v)=>min(N-1,max(0,row(v)))*N+min(N-1,max(0,column(u)))
 function towards(foot){
    const {x:u,z:v}=foot
    let p=index(u,v)
    if(next[p]===-1){
       let gap=1.68
       for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
          const q=index(u+i*step,v+j*step)
          if(next[q]===-1)continue
          const d=hypot(x(q)-u,z(q)-v)
          if(d<gap){gap=d;p=q}
       }
       if(next[p]===-1)return
    }
    // Stop sighting along the road as soon as the next bend would
    // send the traveller over its inside edge.
    for(let j=0;j<22&&next[p]!==p;j++){
       const q=next[p],dx=x(q)-u,dz=z(q)-v
       const count=ceil(hypot(dx,dz)/.31)
       let clear=true
       for(let k=1;k<count;k++)if(!usable[index(u+dx*k/count,v+dz*k/count)]){clear=false;break}
       if(!clear&&j)break
       p=q
    }
    let dx=x(p)-u,dz=z(p)-v
    if(next[p]===p){
       if(p%N===0)dx-=2
       else if(p%N===N-1)dx+=2
       else dz+=p<N?-2:2
    }
    return {dx,dz}
 }
 return towards
}
export function bridgeGuide(){
 let prior,route
 return (h,foot,dest)=>{
    if(!nave(h.x,h.z))return
    const west=western(h.x,h.z)
    const cx=west?axis(station(h.x)):-5,cz=west?-6:-5,r=west?2:1
    const dx=dest.x-cx,dz=dest.z-cz
    const dir=h.storey?0:abs(dx)>r?sign(dx):2*sign(dz)
    const key=[cx,cz,h.storey,dir].join(',')
    if(prior!==key){route=layout(cx,cz,h.storey,r,dir);prior=key}
    return route(foot)
 }
}
