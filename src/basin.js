// Short waves on a moving tide. A 4 m strip of the next hall on each
// side lets an incoming bore hit the back of the wall and enter through
// the arch. Store pressure head at cell centres, flux at the faces.
import {shallow} from './shallow.js'
import {tide,localTide,span,sheltered} from './atlas.js'
import {western} from './reaches.js'
const {min,max,abs,floor}=Math
export const width=56,size=128
const radius=width/2,dx=width/size,dt=1/32,n=size*size
const coord=i=>(i+.5)*dx-radius
const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
// Clip each vertical sample ray against the box's local half spaces.
// Even an inclined stair, or a plinth standing on a gallery rather
// than on the floor, only displaces the water within its own height.
export function boundaries(size=128,width=56){
 const {abs,min,max,floor,ceil}=Math
 const radius=width/2,dx=width/size
 const index=x=>floor((x+radius)/dx)
 const coord=i=>(i+.5)*dx-radius
 const beds=new Map()
 function mark(i,y0,y1){
    if(y1<=.04||y0>18||y1<y0)return
    const cells=beds.get(i)
    if(cells)cells.push([y0,y1])
    else beds.set(i,[[y0,y1]])
 }
 function box(m,round=false){
   const ext=k=>(abs(m[k])+abs(m[8+k]))*(round?1:.5)+abs(m[k+4])*.5
   const cy=m[13],ey=ext(1)
   if(cy+ey<=.04||cy-ey>18)return
   const cx=m[12],cz=m[14],ex=ext(0),ez=ext(2)
   if(min(ex,ez)<.09)return
   const x0=max(0,index(cx-ex)),x1=min(size-1,index(cx+ex))
   const z0=max(0,index(cz-ez)),z1=min(size-1,index(cz+ez))
   const upright=abs(m[1])+abs(m[9])<1e-5
   const norm=k=>m[k]**2+m[k+1]**2+m[k+2]**2
   const a=norm(0),b=norm(4),c=norm(8)
   if(min(a,b,c)<1e-8)return
   for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const x=coord(i)-cx,z=coord(j)-cz
      if(upright){
         const u=(x*m[0]+z*m[2])/a,v=(x*m[8]+z*m[10])/c
         if(round?u*u+v*v<=1:abs(u)<=.5&&abs(v)<=.5)mark(j*size+i,cy-ey,cy+ey)
      }else{
         let low=-ey,high=ey
         for(let k=0;k<=8;k+=4){
            const cross=x*m[k]+z*m[k+2],y=m[k+1],extent=norm(k)*(round&&k!==4?.94:.5)
            if(abs(y)<1e-6){
               if(abs(cross)>extent){high=-Infinity;break}
            }else{
               const mid=-cross/y,half=extent/abs(y)
               low=max(low,mid-half);high=min(high,mid+half)
            }
         }
         if(low<high)mark(j*size+i,cy+low,cy+high)
      }
   }
 }
 // Intersect vertical rays with the indexed carving. One ray can
 // pass through a foot, empty air, a fold of fabric and then a hand.
 // Keep those intervals separate. Shared vertices are transformed once.
 let vertices=new Float32Array(0)
 function carving(position,m,faces){
    const cells=new Map()
    if(vertices.length<position.length)vertices=new Float32Array(position.length)
    // Offset by a fraction of a millimetre so a shared edge rarely
    // lands exactly on a centre, even in a perfectly symmetric model.
    for(let k=0;k<position.length;k+=3){
       const u=position[k],v=position[k+1],w=position[k+2]
       vertices[k]=(m[0]*u+m[4]*v+m[8]*w+m[12]+radius)/dx-.50031
       vertices[k+1]=m[1]*u+m[5]*v+m[9]*w+m[13]
       vertices[k+2]=(m[2]*u+m[6]*v+m[10]*w+m[14]+radius)/dx-.49973
    }
    for(let k=0;k<(faces?faces.length:position.length/3);k+=3){
       const a=3*(faces?faces[k]:k),b=3*(faces?faces[k+1]:k+1),c=3*(faces?faces[k+2]:k+2)
       const x=vertices[a],bx=vertices[b],cx=vertices[c]
       const left=max(0,ceil(min(x,bx,cx))),right=min(size-1,floor(max(x,bx,cx)))
       if(right<left)continue
       const z=vertices[a+2],bz=vertices[b+2],cz=vertices[c+2]
       const top=max(0,ceil(min(z,bz,cz))),bottom=min(size-1,floor(max(z,bz,cz)))
       if(bottom<top)continue
       const det=(bx-x)*(cz-z)-(bz-z)*(cx-x)
       if(abs(det)<1e-8)continue
       for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
          const s=((i-x)*(cz-z)-(j-z)*(cx-x))/det
          const t=((j-z)*(bx-x)-(i-x)*(bz-z))/det
          if(s<0||t<0||s+t>1)continue
          const y=(1-s-t)*vertices[a+1]+s*vertices[b+1]+t*vertices[c+1]
          const at=j*size+i
          if(!cells.has(at))cells.set(at,[])
          cells.get(at).push({y,sign:det<0?-1:1})
       }
    }
    for(const [at,hits] of cells){
       hits.sort((a,b)=>a.y-b.y)
       let winding=0,lo=0
       for(const {y,sign} of hits){
          if(!winding)lo=y
          winding+=sign
          if(!winding)mark(at,lo-.045,y+.045)
       }
       // Unpaired hits on open drapery are thin stone, never an
       // infinitely tall wall or a filled volume under the garment.
       if(winding)for(const {y} of hits)if(y>=lo)mark(at,y-.065,y+.065)
    }
 }
 function build(){
   const intervals=[]
   // Unite all overlapping slices of stone. Only revisit cells with a
   // potential obstruction as the water climbs up through the hall.
   for(const [at,list] of beds){
      list.sort((a,b)=>a[0]-b[0])
      let [a,b]=list[0]
      for(let k=1;k<list.length;k++){
        const [lo,hi]=list[k]
        if(lo>b+.08){intervals.push(at,a,b);a=lo}
        b=max(hi,b)
      }
      intervals.push(at,a,b)
   }
   return Float32Array.from(intervals)
 }
 return {box,carving,build,mark}
}

// Seven distinct western gauges, independent of the number of halls.
const gauges=new Map()
let levels
const apron=Float32Array.from({length:n},(_,i)=>
  ease(min(i%size,size-1-i%size,floor(i/size),size-1-floor(i/size))/7))

// Long jumps on the chart can span 1,800 steps. Reconstruct both
// bracketing frames off-thread, then resume the exact stencil locally.
// Transfer the arrays once. Live play has no worker synchronization.
function survey({size,width},plan){
 const wet=boundaries(size,width)
 for(const {matrices,round} of plan.stone){
    for(let i=0;i<matrices.length;i+=16)wet.box(matrices.subarray(i,i+16),round)
 }
 for(const {positions,matrix,faces} of plan.figures)wet.carving(positions,matrix,faces)
 return wet.build()
}
function rebuild({data:{params,start,end,plan,checkpoint}}){
 if(plan)params.intervals=survey(params,plan)
 const state=shallow(params,checkpoint)(start,end)
 if(plan)state.bed=params.intervals
 const fields=[...Object.values(state.prev),...Object.values(state.next),state.solid,state.strikes,state.crests,state.pool]
 postMessage(state,fields.map(a=>a.buffer))
}
function spawn(){
 const url=URL.createObjectURL(new Blob([boundaries.toString(),survey.toString(),shallow.toString(),'\nonmessage=',rebuild.toString()],{type:'text/javascript'}))
 try{return new Worker(url)}finally{URL.revokeObjectURL(url)}
}
const quiet=()=>({rise:0,x:0,z:0,air:0})
export function basin(h,intervals,plan){
 const ox=h.x*span,oz=h.z*span
 levels??=Float32Array.from({length:157/dt+2},(_,i)=>tide(i*dt).height)
 let head=levels
 const highSill=h.kind==='meeting'||h.kind==='bed'
 if(highSill)head=levels.map((_,i)=>tide(i*dt,h.kind).height)
 else if(western(h.x,h.z)){
    const p={x:ox,z:oz}
    if(!gauges.has(h.z))gauges.set(h.z,levels.map((_,i)=>localTide(i*dt,h,p).height))
    head=gauges.get(h.z)
 }
 const params={size,width,dt,intervals,levels:head,eastOnly:h.kind==='moon',
    confluence:h.kind==='meeting',highSill}
 const packed=new Float32Array(4*n),envelope=[ox,oz,0,0]
 let advance=shallow(params),state=advance(0,0),last=-1,alpha=0,fade=1
 let pending=null,asyncSeek=typeof Worker!=='undefined',ready=true,revision=0
 function cancel(){
    pending?.worker.terminate()
    pending=null
 }
 function seek(start,end){
    try{
       const worker=spawn()
       pending={worker,end}
       worker.onmessage=({data})=>{
          if(worker!==pending?.worker)return
          if(data.bed){params.intervals=data.bed;plan=null}
          state=data;advance=shallow(params,state)
          cancel();last=-1
       }
       worker.onerror=e=>{
          if(worker!==pending?.worker)return
          e.preventDefault()
          asyncSeek=false;cancel();last=-1
       }
       const checkpoint=state.step>=start&&state.step<end?state:null
       worker.postMessage({params,start,end,plan,checkpoint})
       return true
    }catch{
       cancel();asyncSeek=false
       return false
    }
 }
 function at(phase){
   if(!active(h,phase))return null
   // A substep modulo the length of the tide may differ by one ulp
   // from the same frame on the render clock. It is not a rewind.
   if(abs(last-phase)<1e-8)return api
   const jump=phase-last
   last=phase
   const start=(highSill?104:phase<76?52:82)/dt,end=floor(phase/dt)+1
   // Discard obsolete jobs if the thumb changes direction or jumps
   // to another wave. Small forward deltas are caught up on arrival.
   if(pending){
      // Slow machines may take more than a second for a late tide.
      // Let a continuously advancing clock finish the first solve.
      if(end>=pending.end&&jump>=-1e-8&&jump<.5)return api
      cancel()
   }
   const from=state.step<start||state.step>end?start:state.step
   if(asyncSeek&&(plan||end-from>14)&&seek(start,end)){
      ready=false;revision++
      return api
   }
   if(plan){
      params.intervals=survey(params,plan);plan=null
      advance=shallow(params,state)
   }
   if(end!==state.step)state=advance(start,end)
   ready=true;revision++
   alpha=phase/dt-(end-1)
   fade=phase<76?ease((75-phase)/6):ease((139-phase)/7)
   return api
 }
 // Continue wall pressure into the nearest half-cell of solid stone.
 // This prevents a phantom trough at the edge of a column. The same
 // extension is used for the swimmer and for hardware filtering.
 function adjacent(i,solid){
    if(!solid[i])return i
    if(i%size&&!solid[i-1])return i-1
    if(i%size!==size-1&&!solid[i+1])return i+1
    if(i>=size&&!solid[i-size])return i-size
    if(i<n-size&&!solid[i+size])return i+size
    return i
 }
 function sample(x,z){
   if(!ready)return quiet()
   const a=(x-ox+radius)/dx-.5,b=(z-oz+radius)/dx-.5
   const i=floor(a),j=floor(b)
   if(i<0||j<0||i>=size-1||j>=size-1)return quiet()
   const u=a-i,v=b-j,p=j*size+i
   const {prev,next,solid}=state
   const sample=quiet()
   function add(q,w){
      const k=adjacent(q,solid)
      const t=w*fade*apron[q],s=t*(1-alpha),r=t*alpha
      const left=k%size?k-1:k,above=k>=size?k-size:k
      sample.rise+=s*prev.h[k]+r*next.h[k]
      sample.x+=.5*(s*(prev.x[k]+prev.x[left])+r*(next.x[k]+next.x[left]))
      sample.z+=.5*(s*(prev.z[k]+prev.z[above])+r*(next.z[k]+next.z[above]))
      sample.air+=s*prev.air[k]+r*next.air[k]
   }
   add(p,(1-u)*(1-v));add(p+1,u*(1-v))
   add(p+size,(1-u)*v);add(p+size+1,u*v)
   return sample
 }
 let drawn=-1
 function pixels(){
   if(drawn===revision)return packed
   drawn=revision
   if(!ready){
      packed.fill(0);envelope[2]=envelope[3]=0
      return packed
   }
   const {prev:a,next:b,solid}=state
   let top=0,bottom=0
   for(let i=0;i<n;i++){
      const p=adjacent(i,solid),left=p%size?p-1:p,above=p>=size?p-size:p
      const t=fade*apron[i],f=t*(1-alpha),g=t*alpha
      const height=f*a.h[p]+g*b.h[p]
      top=max(top,height);bottom=min(bottom,height)
      packed[4*i]=height
      packed[4*i+1]=.5*(f*(a.x[p]+a.x[left])+g*(b.x[p]+b.x[left]))
      packed[4*i+2]=.5*(f*(a.z[p]+a.z[above])+g*(b.z[p]+b.z[above]))
      packed[4*i+3]=f*a.air[p]+g*b.air[p]
   }
   envelope[2]=top;envelope[3]=-bottom
   return packed
 }
 // Thousands of drops only need height. Read the same four texels
 // as the GPU without allocating a velocity/foam record per drop.
 function height(x,z){
    const u=(x-ox+radius)/dx-.5,v=(z-oz+radius)/dx-.5
    const i=floor(u),j=floor(v)
    if(i<0||j<0||i>=size-1||j>=size-1)return 0
    const a=u-i,b=v-j,q=4*(j*size+i),r=q+4*size
    if(drawn!==revision)pixels()
    return (1-b)*((1-a)*packed[q]+a*packed[q+4])+b*((1-a)*packed[r]+a*packed[r+4])
 }
 // Push the nearest open faces apart. The next continuity step
 // turns this divergence into a dip and a ring of equal displaced
 // volume. Do not add a mound of water or inject flux through stone.
 function disturb(x,z,strength,pushX=0,pushZ=0){
    if(!ready||strength<=0)return
    const {next,solid}=state
    const u=(x-ox+radius)/dx-.5,v=(z-oz+radius)/dx-.5
    const r=1.11+.55*strength
    for(let j=max(1,floor(v)-2);j<=min(size-2,floor(v)+2);j++){
       for(let i=max(1,floor(u)-2);i<=min(size-2,floor(u)+2);i++){
          const p=i+j*size
          if(solid[p])continue
          const a=i-u,b=j-v
          const weight=(x,z)=>Math.exp(-(x*x+z*z)*2/(r*r))
          if(!solid[p+1])next.x[p]+=strength*weight(a+.5,b)*(a+.5+pushX)
          if(!solid[p+size])next.z[p]+=strength*weight(a,b+.5)*(b+.5+pushZ)
          next.air[p]=min(1,next.air[p]+strength*weight(a,b)*.82)
       }
    }
    revision++
 }
 function blocked(x,z){
    const i=floor((x-ox+radius)/dx),j=floor((z-oz+radius)/dx)
    return i>=0&&i<size&&j>=0&&j<size&&state.solid[j*size+i]
 }
 function rollers(visit){
    if(!ready)return
    const {crests}=state
    for(let i=0;i<crests.length;i+=7){
       const tick=crests[i]
       if(!tick)continue
       const age=last-tick*dt
       if(age<0||age>.57)continue
       const p=crests[i+1]
       const x=coord(p%size),z=coord(floor(p/size))
       if(abs(x)>24.1||abs(z)>24.1)continue
       visit(ox+x,crests[i+5],oz+z,crests[i+2],crests[i+3],crests[i+4]*fade,
          crests[i+6],age,tick*16384+p)
    }
 }
 function impacts(visit){
    if(!ready)return
    const {strikes}=state
    for(let i=0;i<strikes.length;i+=7){
       const tick=strikes[i]
       if(!tick)continue
       const age=last-tick*dt
       if(age<0||age>1.42)continue
       const p=strikes[i+1]
       const x=coord(p%size),z=coord(floor(p/size))
       if(abs(x)>24.1||abs(z)>24.1)continue
       const nx=strikes[i+2],nz=strikes[i+3]
       visit(ox+x-.34*dx*nx,strikes[i+5],oz+z-.34*dx*nz,nx,nz,strikes[i+4]*fade,
          strikes[i+6],age,tick*16384+p)
    }
 }
 const api={at,sample,height,pixels,impacts,rollers,blocked,disturb,ox,oz,envelope,cancel,
    get solid(){return state.solid},get ready(){return ready},get revision(){return revision}}
 return api
}
export function active(h,t){
 if(h?.kind==='bed'||h?.kind==='meeting')return t>=104&&t<139
 return h&&!sheltered(h.kind)&&!['lake','nest','coral','court'].includes(h.kind)&&
   ((t>=52&&t<75)||(t>=82&&t<(h.kind==='lantern'?157:139)))
}

// Two independently clocked basins share an 8 m apron. Cross-fade the
// incident and transmitted fields in world coordinates, never in camera
// coordinates. Reversing the order of the halls gives the same surface
// at the crossing. Most of the sill belongs to the receiving basin, so
// its incoming crest is already visible on approach.
export function join(a,b){
 const dx=(b.ox-a.ox)/span,dz=(b.oz-a.oz)/span
 const link=[dx,dz,0,0],envelope=[a.ox,a.oz,0,0]
 let previousA=-1,previousB=-1,revision=0
 function at(phase,amount=1){
    a.at(phase);b.at(phase)
    if(!a.ready||!b.ready)return a.ready?a:b
    const lead=1.12*(phase<76?-dx:dx+(dz-dx)*ease((phase-106)/2))
    if(previousA!==a.revision||previousB!==b.revision||link[2]!==lead||link[3]!==amount){
       previousA=a.revision;previousB=b.revision
       link[2]=lead;link[3]=amount;revision++
    }
    return api
 }
 function weight(x,z){
    const d=dx*(x-a.ox)+dz*(z-a.oz)-span/2+link[2]
    return link[3]*ease(.5+d/5.6)
 }
 function sample(x,z){
    const w=weight(x,z)
    if(!w)return a.sample(x,z)
    if(w===1)return b.sample(x,z)
    const p=a.sample(x,z),q=b.sample(x,z)
    return {rise:p.rise+(q.rise-p.rise)*w,x:p.x+(q.x-p.x)*w,
      z:p.z+(q.z-p.z)*w,air:p.air+(q.air-p.air)*w}
 }
 function height(x,z){
    const w=weight(x,z)
    if(!w)return a.height(x,z)
    if(w===1)return b.height(x,z)
    return (1-w)*a.height(x,z)+w*b.height(x,z)
 }
 function disturb(...args){
    // Displace both overlapping sheets. Blending two partial-strength
    // wakes would lose half the impulse at the centre of a doorway.
    a.disturb(...args);b.disturb(...args);revision++
 }
 function blocked(x,z){
    return weight(x,z)<.5?a.blocked(x,z):b.blocked(x,z)
 }
 function rollers(visit){
    a.rollers((x,y,z,u,v,p,...rest)=>visit(x,y,z,u,v,p*(1-weight(x,z)),...rest))
    b.rollers((x,y,z,u,v,p,...rest)=>visit(x,y,z,u,v,p*weight(x,z),...rest))
 }
 function impacts(visit){
    a.impacts((x,y,z,u,v,p,...rest)=>visit(x,y,z,u,v,p*(1-weight(x,z)),...rest))
    b.impacts((x,y,z,u,v,p,...rest)=>visit(x,y,z,u,v,p*weight(x,z),...rest))
 }
 function pixels(){
    const p=a.pixels()
    b.pixels()
    envelope[2]=max(a.envelope[2],b.envelope[2]*link[3])
    envelope[3]=max(a.envelope[3],b.envelope[3]*link[3])
    return p
 }
 const api={at,sample,height,pixels,impacts,rollers,blocked,disturb,ox:a.ox,oz:a.oz,envelope,link,far:b,
    ready:true,get revision(){return revision},get solid(){return a.solid}}
 return api
}

// One world-space sample for water optics, wet stone and kelp.
export const floodGLSL=`
uniform sampler2D basinMap,farBasin;
uniform vec4 basinBounds,archLink;
vec4 flood(vec2 q){
 if(basinBounds.z+basinBounds.w<.001)return vec4(0.);
 vec2 p=q-basinBounds.xy;
 vec4 a=textureLod(basinMap,p/${width}.+.5,0.);
 if(archLink.w<=0.)return a;
 float d=dot(p,archLink.xy)-${span/2}.+archLink.z;
 float w=archLink.w*smoothstep(-2.8,2.8,d);
 if(w<=0.)return a;
 vec2 st=(p-${span}.*archLink.xy)/${width}.+.5;
 return mix(a,textureLod(farBasin,st,0.),w);
}
`
