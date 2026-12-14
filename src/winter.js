// Ice follows the actual undersides of projecting arms, wings and attributes.
// The upper envelope of the same mesh receives a layer of settled snow.
import {Surface,blend} from './natural.js'
import * as T from '../vendor/three.module.min.js'
const {sin,cos,PI,abs}=Math
const deposits=new WeakMap()
const white=[.936,.975,1.],dusk=[.546,.687,.776]
function relief(mesh){
 const a=mesh.attributes.position
 if(!mesh.boundingBox)mesh.computeBoundingBox()
 const {min,max}=mesh.boundingBox
 const step=Math.max(.006,(max.x-min.x)/221,(max.z-min.z)/188)
 const w=3+Math.ceil((max.x-min.x)/step),h=3+Math.ceil((max.z-min.z)/step)
 const top=new Float32Array(w*h).fill(-Infinity),base=new Float32Array(w*h).fill(Infinity)
 const idx=mesh.index?.array,n=idx?idx.length:a.count
 const x0=min.x-step,z0=min.z-step
 for(let i=0;i<n;i+=3){
   const ia=idx?idx[i]:i,ib=idx?idx[i+1]:i+1,ic=idx?idx[i+2]:i+2
   const x=(a.getX(ia)-x0)/step,z=(a.getZ(ia)-z0)/step
   const u=(a.getX(ib)-x0)/step,v=(a.getZ(ib)-z0)/step
   const p=(a.getX(ic)-x0)/step,q=(a.getZ(ic)-z0)/step
   const det=(u-x)*(q-z)-(p-x)*(v-z)
   if(abs(det)<1e-7)continue
   const left=Math.ceil(Math.min(x,u,p)),right=Math.floor(Math.max(x,u,p))
   const start=Math.ceil(Math.min(z,v,q)),end=Math.floor(Math.max(z,v,q))
   for(let j=start;j<=end;j++)for(let k=left;k<=right;k++){
     const b=((k-x)*(q-z)-(j-z)*(p-x))/det,c=((j-z)*(u-x)-(k-x)*(v-z))/det
     if(b<0||c<0||b+c>1)continue
     const y=a.getY(ia)*(1-b-c)+a.getY(ib)*b+a.getY(ic)*c
     const cell=k+j*w
     top[cell]=Math.max(y,top[cell])
     base[cell]=Math.min(y,base[cell])
   }
 }
 return {w,h,step,top,base,x0,z0}
}
function pendant(g,x,y,z,r,d,rand){
 const skew=(rand()-.5)*.012,angle=rand()*6
 const rings=3+Math.floor(7*rand()),groove=.047+.057*rand()
 g.grid(21,10,(u,v)=>{
   const a=u*2*PI+angle
   // A rounded root emerges from the underside of the stone. Rings of
   // successive meltwater freeze at uneven intervals down the length.
   const t=Math.max(0,(v*21-2)/19)
   const shoulder=Math.min(1,v*13)
   const width=(.008+Math.pow(1.-t,1.23))*(1.+groove*cos(rings*2*PI*t+angle)+.061*sin(3*a+3*t))
   const radius=r*shoulder*width
   return [[x+cos(a)*radius+skew*t,y+.012*(1-shoulder)-t*d,z+sin(a)*radius],blend(dusk,white,.29+.7*t),[-32+u*.22,t]]
 },true)
}
function frost(mesh,random){
 if(deposits.has(mesh))return deposits.get(mesh)
 const rand=random(12561+mesh.attributes.position.count)
 const {w,h,step,top,base,x0,z0}=relief(mesh)
 const g=new Surface(),ids=new Int32Array(w*h).fill(-1)
 const anchors=[]
 // Build a smooth support field with compact falloff. Narrow ledges
 // receive powder in the material but cannot carry a deep layer.
 const support=new Float32Array(w*h)
 for(let j=2;j<h-2;j++)for(let i=2;i<w-2;i++){
   const k=j*w+i,y=top[k]
   if(!Number.isFinite(y))continue
   let total=0
   for(let r=-2;r<=2;r++)for(let s=-2;s<=2;s++){
     const slope=(top[k+s+r*w]-y)/(2.1*step)
     total+=1/(1+slope*slope)
   }
   support[k]=total/25
 }
 const soft=support.slice()
 for(let j=2;j<h-2;j++)for(let i=2;i<w-2;i++){
    const k=j*w+i
    let weight=0
    for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)
       weight+=support[k+dz*w+dx]*(3-abs(dx))*(3-abs(dz))
    soft[k]=weight/81
 }
 for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
   const idx=j*w+i,y=top[idx]
   if(y<.14)continue
   const x=x0+i*step,z=z0+j*step
   // A soft rim of snow with small irregular lobes where the wind caught it.
   let count=0,mean=0,weight=0
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
     const other=top[idx+dz*w+dx]
     weight+=soft[idx+dz*w+dx]
     if(abs(y-other)<step*1.92){count++;mean+=other}
   }
   const cover=count/9
   const f=Math.min(1,Math.max(0,(weight/9-.623)*3.36))
   const shoulder=f*f*(3-2*f)
   const puff=cover*(.019+.004*cos(16*x+5*z)+.005*sin(31*z-23*x)+.004*sin(11*x+4*z))
   // Taper back into the carving before each silhouette or ledge. Faces
   // bridging a deep fold would otherwise leave a visible serrated edge.
   const bury=step*1.12
   const depth=(puff+bury)*shoulder-bury
   ids[idx]=g.pos.length/3
   g.pos.push(x,y+.36*(mean/count-y)*shoulder+depth,z)
   g.rgb.push(...blend(dusk,white,.619+shoulder*.36))
   g.uv.push(-31,shoulder)
   if(count<4||base[idx]<.82||y-base[idx]>.53||abs(x)+.74*abs(z)<.235)continue
   // Water runs towards an exposed lip before freezing. An unbroken
   // underside, particularly on the great dish, stays clear.
   if(![idx-2,idx+2,idx-2*w,idx+2*w].some(k=>!Number.isFinite(top[k])))continue
   if(rand()>.126||Math.min(base[idx-1],base[idx+1],base[idx-w],base[idx+w])<base[idx]-.024)continue
   if(anchors.find(p=>abs(x-p[0])+abs(z-p[1])<.081))continue
   anchors.push([x,base[idx],z])
 }
 function tri(a,b,c){
   if(ids[a]<0||ids[b]<0||ids[c]<0)return
   if(g.uv[2*ids[a]+1]+g.uv[2*ids[b]+1]+g.uv[2*ids[c]+1]<.06)return
   if(Math.max(abs(top[a]-top[b]),abs(top[b]-top[c]),abs(top[c]-top[a]))>step*2.53)return
   g.faces.push(ids[a],ids[b],ids[c])
 }
 for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
   const k=i+j*w
   tri(k,k+w,k+1);tri(k+1,k+w,k+w+1)
 }
 for(const [x,y,z] of anchors){
   const length=.039+.204*rand()**2
   pendant(g,x,y,z,.004+length*(.027+.028*rand()),length,rand)
   if(rand()<.56)pendant(g,x+.008,y-.001,z-.004,.005,length*(.25+.47*rand()),rand)
 }
 const result=g.faces.length?g.geometry():null
 deposits.set(mesh,result)
 return result
}

let snowbank
function drift(){
 if(snowbank)return snowbank
 const g=new Surface()
 g.grid(22,49,(u,v)=>{
    const a=u*2*PI,r=v*.999+.001
    const w=1.+.147*sin(5*a+.4)+.085*sin(7*a)+.077*cos(a*3)
    const x=r*w*cos(a),z=r*w*sin(a)
    const y=.926-r*r+.127*sin(7*x+z)*(.2+.8*r)+.046*sin(21*z+9*x)
    return [[x,y,z],white,[-31,.78]]
 },true)
 snowbank=g.geometry()
 return snowbank
}
export function snowdrifts(room,mat,models,batch,random){
 const snow=new T.Group()
 const {put,finish}=batch(snow)
 const seed=random(57983)
 const land=(x,y,z,w,d,h,a=0)=>put(drift(),mat,x,y-.018,z,w,h,d,0xffffff,a)
 for(const {name,obj} of room.figures){
   if(obj.scale.y<1.37||obj.position.y<-.51)continue
   const g=frost(models[name][0],random)
   if(!g)continue
   const {x,y,z}=obj.position,k=obj.scale.x
   put(g,mat,x,y,z,k,k,k,0xffffff,obj.rotation.y)
 }
 for(const side of [-1,1]){
   for(let i=0;i<19;i++){
      const z=seed()*40-20
      land(side*(10.1+seed()*2.48),0,z,.73+seed()*.94,1.05+seed()*2,.137+seed()*.34,seed())
   }
   if(room.h.name.includes('Vestibule')){
     if(room.h.kind!=='ruin')for(let i=0;i<94;i+=2){
        const z=19.8-i*40/96
           land(side*(14.57+.29*seed()),.25*i,z,.32+.21*seed(),.41,.193+.181*seed())
     }
     for(const stair of room.h.kind==='tides'?[-8,0,8]:[0]){
        for(let i=0;i<10;i++){
           const p=seed()
           land(stair+side*(2.371+.24*p),-.2-i*.2,9.75-i*.5,.52+p*.61,.452,.14+p*.19)
        }
        land(stair+side*2.37,0,10.8,.73+seed(),1.113,.31)
     }
   }
 }
 finish()
 room.group.add(snow)
 return snow
}
export function flurry(mat,rand){
 const g=new Surface()
 for(let i=0;i<9700;i++){
   const x=rand()*48-24,y=rand()*44,z=rand()*48-24
   const r=.017+.046*rand()**2
   const j=g.pos.length/3
   for(let k=0;k<3;k++){
     const a=k*2*PI/3
     g.pos.push(x,y,z)
     g.rgb.push(.881,.932,r)
     g.uv.push(-34+cos(a)*r,sin(a)*r)
   }
   g.faces.push(j,j+1,j+2)
 }
 const mesh=new T.InstancedMesh(g.geometry(),mat,1)
 mesh.setColorAt(0,new T.Color(1,1,1))
 mesh.frustumCulled=false
 return mesh
}
