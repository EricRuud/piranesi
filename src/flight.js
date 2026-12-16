import {flightLine} from './thermal.js'
// The column of birds in the Seventeenth Vestibule. A few continuous streams
// share an updraft. Each bird follows its own moving line through that stream.
// One instanced draw includes both wing joints, with the strokes on the GPU.
import * as T from '../vendor/three.module.min.js'
import {Surface,blend,profile} from './natural.js'
const {sin,cos,PI}=Math,tau=2*PI
const soot=[.097,.089,.081],breast=[.433,.41,.369],blue=[.153,.167,.194]
export function starling(){
 const g=new Surface()
 const sections=[[-.11,.006,.011,.013],[-.06,.03,.034,.007],[-.008,.047,.045,.003],[.032,.04,.044,.011],[.059,.028,.031,.037],[.088,.023,.022,.043],[.103,.002,.006,.042]]
 g.grid(8,8,(u,v)=>{
   const a=u*tau,z=-.11+.213*v,[w,h,y]=profile(sections,z)
   return [[sin(a)*w,y+h*cos(a),z],blend(soot,breast,(.5-.5*cos(a))**2*(1-v*v)),[-4,v]]
 },true)
 g.grid(1,5,(u,v)=>{
   const r=.012-.0119*v,k=tau*u
   return [[r*sin(k),.04+r*cos(k),.092+v*.039],[.593,.411,.161],[-4,v]]
 },true)
 for(const s of [-1,1]){
   g.oval([s*.023,.05,.081],[.004,.004,.004],[.007,.006,.004],5)
   g.grid(2,3,(u,v)=>{
     const x=(.005+.039*v)*u*s
     return [[x,.013+.011*v,-.049-v*(.106+.018*u)],blue,[-4,v]]
   })
   const rows=[[0,.019,-.093,.052],[.065,.036,-.079,.05],[.113,.048,-.067,.066],[.166,.041,-.051,.044],[.211,.03,-.037,.008],[.268,.018,-.061,-.059]]
   g.grid(7,4,(u,t)=>{
     const x=.268*t,[y,z,l]=profile(rows,x)
     return [[s*x,y+.012*sin(PI*u),z+(l-z)*u],blend(blue,soot,.51*t+.25*u),[-6,t]]
   })
   // Separate swept primaries leave slivers of sky between the tips.
   for(let i=0;i<6;i++){
     const f=i/5,root=.067+.097*f
     g.grid(3,2,(u,v)=>{
       const x=root+(.048+.064*f)*v+.016*(2*u-1)*(1-.91*v)
       const z=-.042+.065*f-(.056+.031*f)*v
       return [[x*s,.033-.019*v-.008*v*f+.004*sin(PI*u),z],blend(blue,soot,.38+.54*v),[-6,v]]
     })
   }
 }
 return g.geometry()
}
export function flight(parent,material,rand){
 const count=692
 const mesh=new T.InstancedMesh(starling(),material,count)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.boundingBox=new T.Box3()
 mesh.boundingSphere=new T.Sphere()
 parent.add(mesh)
 const bird=new T.Object3D()
 const birds=Array.from({length:count},(_,i)=>{
   const tone=.43+rand()**2*.97
   mesh.setColorAt(i,new T.Color(tone,tone*.994,tone*1.024))
   return [i%5,rand(),rand(),rand(),1.04+.69*rand()]
 })
 const a=new T.Vector3(),b=new T.Vector3()
 function update(t,w,kind,court){
   mesh.visible=!!court||kind==='swirl'||kind==='flight'
   if(!mesh.visible)return
   mesh.count=court?176:count
   mesh.position.y=court?.y||0
   mesh.position.z=kind==='flight'?48:0
   mesh.boundingBox.makeEmpty()
   const bottom=Math.max(1.37,w.height+1.17)
   const height=Math.max(3.6,23.8-bottom)
   function at(p,time,ribbon,q,u,v){
     if(court)return flightLine(p,court,time,ribbon,q,u,v)
     // The braid compresses and opens as it climbs. A slower lateral
     // oscillation carries the whole column from one side of the hall to the other.
     const rise=q*tau+time*(.159+.009*ribbon)+ribbon*1.71
     const h=.5+.44*sin(rise)+.088*(u-.5)
     const pitch=1.38*sin(PI*h+time*.48)
     const ripple=.22*sin(time*1.92+v*15+rise)+.13*cos(time*2.22+u*43)
     const twist=ripple+time*(.884+ribbon*.112)+rise*1.7+pitch+ribbon*2.391+1.273*v
     const radius=.27*sin(time*2.1+u*6.28)+1.35+u*2.523+1.46*sin(rise+1.57)**2+.393*cos(3.8*rise+v*6.28)
     const x=1.31*cos(5*h+time*.51)+cos(twist)*radius
     const z=1.76*sin(7*h+time*.46)+sin(twist)*radius
     return p.set(x,bottom+h*height+.411*cos(twist*2.+v*8.),z)
   }
   for(let i=0;i<mesh.count;i++){
     const [stream,q,u,v,scale]=birds[i]
     at(a,t,stream,q,u,v)
     at(b,t+.016,stream,q,u,v).sub(a)
     bird.position.copy(a)
     bird.position.y-=mesh.position.y
     mesh.boundingBox.expandByPoint(bird.position)
     bird.rotation.set(-Math.atan2(b.y,Math.hypot(b.x,b.z)),Math.atan2(b.x,b.z),.61+.256*cos(t*1.47+i),'YXZ')
     bird.scale.setScalar(court?1.56*scale:scale)
     bird.updateMatrix()
     mesh.setMatrixAt(i,bird.matrix)
   }
   // Include the wing sweep. None of these vertices are visible from
   // the opposite side of a high, downward-facing reflection camera.
   mesh.boundingBox.expandByScalar(.94).getBoundingSphere(mesh.boundingSphere)
   mesh.instanceMatrix.needsUpdate=true
 }
 return update
}
