import * as T from '../vendor/three.module.min.js'
import {Surface,blend,profile,clamp} from './natural.js'
import {materials as M} from './light.js'
const {cos,sin,PI}=Math
// Width, vertical radius and displacement of the lateral line.
const sections=[
 [-.316,.007,.016,.002],[-.257,.013,.023,.003],[-.191,.031,.046,.006],
 [-.113,.051,.074,.009],[-.022,.068,.096,.006],[.074,.077,.102,.003],
 [.161,.066,.088,.003],[.216,.053,.072,.009],[.277,.031,.044,.011],
 [.319,.009,.014,.004],[.325,.001,.002,.004]]
export function herring(species){
 const g=new Surface()
 const back=species?[.112,.227,.254]:[.099,.16,.232],silver=species?[.68,.741,.65]:[.726,.814,.86]
 const loc=(t,slab=false)=>{
   let [x,y,centre]=profile(sections,t)
   return [x,y*(species?.79:1),centre]
 }
 g.grid(30,24,(u,v)=>{
   const z=-.316+v*.641,a=2*PI*u
   let [x,y,h]=loc(z)
   let top=sin(a)
   let tint=blend(silver,back,clamp(.32+top*.91))
   if(z>.182)tint=blend(tint,[.243,.346,.413],.23)
   return [[x*cos(a),y*top+h,z],tint,[v,top]]
 },true)
 // The tail has two separate, swept and tapered lobes.
 function fin(a,b,c,d,color,brighter,side=1){
   g.grid(7,10,(u,v)=>{
     const root=blend(a,b,u),tip=blend(c,d,u)
     const p=blend(root,tip,v)
     p[2]+=.018*sin(u*PI)*v
     p[0]+=side*.0057*sin(2*PI*u)*sin(PI*v)
     return [p,blend(color,brighter,v*.71),[2+u,v]]
   },false,side<0)
 }
 const finColor=[.18,.312,.328],rim=[.384,.502,.46]
 for(let s of [-1,1]){
   fin([0,0,-.274],[0,s*.019,-.278],[0,0,-.364],[s*.007,s*.108,-.431],finColor,rim,s)
   // Pectoral fins are swept back, just below the cover of the gills.
   fin([s*.068,-.015,.13],[s*.072,.012,.136],[s*.137,-.045,-.013],[s*.128,.003,.026],finColor,rim,s)
   fin([s*.026,-.078,.04],[s*.031,-.079,.001],[s*.06,-.111,-.055],[s*.038,-.092,-.097],rim,finColor,s)
   // Arched edge of the gill plate.
   g.grid(14,3,(u,v)=>{
     const a=(v-.46)*2.03,z=.146+.049*(1.-cos(a))+.008*u
     const [x,y,h]=loc(z)
     return [[s*(x+.003)*cos(a),y*sin(a)+h,z],blend([.223,.292,.302],silver,u),[-1,v]]
   },false,s>0)
   // Silver and amber iris with a small specular catchlight.
   const d=species?.026:.032
   g.oval([.041*s,d,.247],[.013,.022,.024],[.14,.161,.182],12)
   g.oval([.047*s,d,.248],[.01,.018,.02],[.93,.759,.382],12)
   g.oval([.052*s,d,.249],[.007,.013,.014],[.016,.032,.047],12)
   g.oval([.058*s,d+.006,.253],[.002,.004,.004],[1.9,2.,1.9],7)
   g.grid(6,2,(u,v)=>{
     const z=.325-.061*v
     return [[s*(loc(z)[0]+.001),.002+.003*u-.009*v,z],[.113,.19,.21],[-1,v]]
   })
 }
 fin([0,.089,.025],[0,.075,-.104],[0,.148,-.045],[0,.081,-.131],finColor,rim)
 fin([0,-.044,-.161],[0,-.026,-.23],[0,-.076,-.206],[0,-.043,-.241],finColor,rim)
 return g.geometry()
}
export function shoal(parent,rand){
 const meshes=[0,1].map(i=>{
   const g=new T.InstancedMesh(herring(i),M.fish,18)
   g.instanceMatrix.setUsage(T.DynamicDrawUsage)
   for(let j=0;j<g.count;j++){
     const f=.84+.15*sin(j*7.31)
     g.setColorAt(j,new T.Color(f,f+.057,f+.097))
   }
   // Swimming deforms the tail on the GPU. Bound all positions in the
   // six streams analytically, including the tail and the moving tide.
   g.boundingBox=new T.Box3()
   g.boundingSphere=new T.Sphere()
   parent.add(g)
   return g
 })
 const obj=new T.Object3D()
 const fish=Array.from({length:36},()=>[.45+rand()*.65,rand(),rand()])
 return function swim(t,w,kind){
   const lake=kind==='lake',live=kind!=='coral'&&kind!=='moon'
   for(const g of meshes)g.visible=live
   if(!live)return
   fish.forEach(([scale,speed,q],i)=>{
     const group=Math.floor(i/6),x0=group===0?0:(group%2?1:-1)*Math.ceil(group/2)*5.07
     const a=t*(.35+.006*group)+i*.31
     const width=1.27+.63*Math.sin(i)
     const height=lake?.7-Math.abs(Math.cos(i)):Math.min(w.height-.54,-2.9)-.92*Math.sin(i)**2
     const y=height+.146*sin(a*2.3+q)
     obj.position.set(x0+width*cos(a),y,-4+sin(a)*3.6)
     obj.rotation.set(-.09*cos(a*2.3+q),Math.atan2(-width*sin(a),3.6*cos(a))+.035*sin(7*t+i),.24*sin(a+q),'YXZ')
     obj.scale.setScalar(scale);obj.updateMatrix()
     meshes[i%2].setMatrixAt(Math.floor(i/2),obj.matrix)
   })
   for(const g of meshes){
      const y=lake?.2:Math.min(w.height-.54,-2.9)-.46
      g.boundingBox.min.set(-18,y-1.24,-8.4)
      g.boundingBox.max.set(18,y+1.24,.4)
      g.boundingBox.getBoundingSphere(g.boundingSphere)
      g.instanceMatrix.needsUpdate=true
   }
 }
}
