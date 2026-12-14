// Two pauses in the flight of the sparrows. The coordinates are points
// measured on the high resolution sculptures, in each carving's own space.
import * as T from '../vendor/three.module.min.js'
import {Surface,blend,clamp} from './natural.js'
import {stem} from './botany.js'
import {starling} from './flight.js'
const {sin,cos,PI}=Math
const chestnut=[.57,.306,.122],nut=[.329,.194,.122],ink=[.047,.038,.036]
const ash=[.391,.371,.34],buff=[.912,.803,.667],clay=[.656,.418,.296]
const gardener=[
 [.0548,1.9032,.1626],[.1512,1.9012,.1627],[-.1511,1.6083,.1836],
 [.3007,1.6071,.1872],[-.2187,1.5713,.1254],[.4342,1.2841,.353],
 [.3569,1.5287,.2324],[-.024,1.6378,.1381]
]
const hive=[
 [-.0164,1.979,.0167],[-.1123,1.9518,-.0236],[-.0367,1.6859,.4347],
 [.1047,1.4879,.6013],[-.2109,1.6539,.071],[.1441,1.6407,.0808],
 [-.1464,1.6349,.4469],[.1993,1.364,.126]
]
function place(points,x,y,z,size,yaw){
 return points.map(([u,v,w])=>new T.Vector3(x+size*(cos(yaw)*u+sin(yaw)*w),y+size*v,z+size*(cos(yaw)*w-sin(yaw)*u)))
}
const first=place(gardener,-9,1.82,-12,2.6,1.15)
const last=place(hive,-21,15,11,2.475,PI*.5)
// The sound and the model of each bird use the same landing time.
export function perchedAt(phase,i){
 const t=phase-.156*i
 if(t>=24&&t<54)return first[i]
 if(t>=63&&t<123)return last[i]
 return null
}
function roost(){
 const body=new Surface(),head=new Surface()
 // A softly rounded breast and short neck leading into the crown.
 body.oval([0,.059,-.004],[.034,.037,.061],(u,v)=>{
   const back=clamp(v*2.14-1.16)
   const speck=.088*cos(42*u+5*sin(v*31))
   return blend(buff,nut,clamp(back+.117+speck))
 },30,-.41)
 body.oval([0,.08,.027],[.026,.027,.026],buff,24)
 head.oval([0,0,0],[.03,.029,.03],(u,v)=>{
   const a=2*PI*u,b=(v-.5)*PI
   const x=Math.abs(sin(a)*cos(b)),z=cos(a)*cos(b),y=sin(b)
   const brow=.056*cos(17*a+12*y)+.038*sin(23*y+a)
   let c=blend(buff,ash,.147+.196*(1-z)+.068*brow)
   if(y>.48-.158*z+brow)c=blend(ash,chestnut,clamp((x+.091*brow-.36)*7))
   if(y<.634&&y>.12+.21*z&&z<.33)c=blend(nut,chestnut,.642+brow)
   if(y>.022&&y<.26-.19*z&&z>.091)c=blend(ink,nut,.37)
   if(z>.42&&y<-.111&&x<.56-.22*y)c=blend(ink,ash,.136+.129*x)
   return c
 },48)
 for(const s of [-1,1]){
   head.oval([s*.024,.0049,.0133],[.0049,.0049,.0049],blend(ink,nut,.37),16)
   head.oval([s*.0259,.0047,.014],[.0042,.0042,.0042],[.028,.024,.022],16)
   head.oval([s*.0292,.0062,.0155],[.00084,.00084,.00084],[1,.986,.922],9)
   head.grid(9,10,(u,v)=>{
      const b=PI*u,t=1-v
      return [[.0097*cos(b)*t,-.002-.005*v+s*.0078*sin(b)*t,.026+.019*v],
           blend(s>0?ash:clay,ink,.31+.48*v+.16*cos(b)),[-1,v]]
   })
   // Layer vanes over the convex shoulder. Their roots follow the
   // contour of the breast and their outer ends meet above the tail.
   body.oval([s*.0215,.064,-.015],[.014,.021,.045],nut,22,-.167)
   for(let row=0;row<3;row++)for(let j=0;j<8;j++){
     const f=j/7
     body.grid(13,7,(u,v)=>{
        const t=2*u-1
        const extent=.079-.023*row+.011*f
        const width=.0054*(.02+Math.pow(Math.max(0,sin(PI*v**.683)),.54))
        const z=.016+.002*row-extent*v
        const lift=f-.5
        const y=.062+.035*lift*(1.-.533*v)+width*t+.0024*row+.009*v
        const p=(z+.016)/.047
        const arch=Math.pow(Math.max(0.,1-p*p),.76)
        const x=.019+.015*arch+.0019*row-.028*lift*lift-.011*v**4*(row===0?1.:0.)+.0017*(1.-t*t)
        const shade=blend(ink,chestnut,.061+.162*f+.146*row)
        const quill=blend(shade,buff,.081+.477*t**4+.142*(1.-Math.abs(t)))
        const bar=row?clamp((v-.692)*3.14)*(.224+.097*row):0
        return [[s*x,y,z],blend(quill,buff,bar),[u,v]]
     })
   }
   stem(body,[[s*.014,.042,.001],[s*.016,.027,-.009],[s*.016,.004,.004]],.0022,.0018,clay,clay,6,5)
   for(let toe=-1;toe<=1;toe++)
     stem(body,[[s*.016,.004,.004],[s*.016+.006*toe,.004,.014],[s*.016+.009*toe,-.003,.022]],.0013,.0007,clay,nut,5,4)
 }
 for(let j=-3;j<=3;j++)body.oval([j*.004,.062,-.078],[.0048,.0017,.043],j%2?nut:ink,9,.031)
 for(const g of [head,body]){
   for(let i=0;i<g.uv.length;i+=2)g.uv[i]=-8
 }
 return [body.geometry(),head.geometry()]
}

export function sparrows(parent,material,rand){
 const group=new T.Group()
 parent.add(group)
 const [torso,head]=roost(),wing=starling()
 const perched=first.map((_,i)=>{
   const m=new T.Mesh(torso,material),h=new T.Mesh(head,material)
   m.add(h);h.position.set(0,.093,.029);group.add(m)
   m.scale.setScalar(.846+.127*rand())
   return m
 })
 function inAir(n){
   const batch=new T.InstancedMesh(wing,material,n)
   batch.frustumCulled=false
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
   for(let i=0;i<n;i++)batch.setColorAt(i,new T.Color(1.26+rand()*.62,.858+.23*rand(),.559+.27*rand()))
   group.add(batch)
   return batch
 }
 const many=inAir(112),few=inAir(8)
 const path=pts=>new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)))
 // A sweep up the eastern side, round the southern end and past the visitor.
 const sweep=path([[1,6,37],[0,5,22],[3,3,10],[12,9,1],[17,12,0],[15,12,9],[7,9,17],[0,7,19],
   [-5,4,16],[-4,3.6,11],[2,4.3,10],[4,5,15],[-2,7.3,17],[-6,8,11],[-4,7,1],[-4,7,-8],[0,7,-19],[0,6,-39]])
 const journeys=first.map((p,i)=>{
   const q=last[i]
   const spread=i*.103
   return [
    path([[-4,7,-8],[-7,7.48+spread,-9.1],[p.x+.61,p.y+.86,p.z+.32],p.toArray()]),
    path([p.toArray(),[p.x+.4,p.y+1.2,p.z+1],[-9.1,10.37+spread,-8.11],[-14,12.16+spread,-3.2],
       [-17.3,15.16+spread,4.17],[q.x+1.76,q.y+.49,9.71],q.toArray()]),
    path([q.toArray(),[q.x+1.13,q.y+.51,q.z],[-18.7,21,8],[-15,22.4+spread,1.41],[-9,21.23,-1],[-3,24.2,-1],[0,31,1],[0,42.1,0],[0,66,0]])]
 })
 const specs=Array.from({length:112},()=>[rand(),rand(),rand(),rand()])
 const obj=new T.Object3D(),a=new T.Vector3(),b=new T.Vector3()
 function move(instance,i,curve,f,size,offset){
   curve.getPoint(clamp(f),a)
   curve.getTangent(clamp(f),b)
   obj.position.copy(a)
   if(offset)obj.position.add(offset)
   obj.rotation.set(-Math.asin(Math.max(-1,Math.min(1,b.y))),Math.atan2(b.x,b.z),.26*sin(f*19),'YXZ')
   obj.scale.setScalar(size)
   obj.updateMatrix()
   instance.setMatrixAt(i,obj.matrix)
 }
 const offset=new T.Vector3()
 return function update(kind,t,phase,cold){
   group.visible=kind==='tides'&&phase<137
   if(!group.visible)return
   many.visible=phase<26
   if(many.visible){
     for(let i=0;i<specs.length;i++){
       const [u,v,j,k]=specs[i]
       const f=(phase-j*1.8)/23.5
       offset.set(2.18*(u-.5)+.39*sin(i+t*2.12),2.41*(v-.5)+.41*cos(i+t*1.93),2*(k-.5))
       move(many,i,sweep,f,.649+.264*k,offset)
     }
     many.instanceMatrix.needsUpdate=true
   }
   few.visible=false
   for(let i=0;i<8;i++){
     const m=perched[i],clock=phase-.156*i
     const station=perchedAt(phase,i)
     m.visible=!!station
     if(station){
       m.position.copy(station)
       m.position.y+=cold?.027:station===last[i]&&i===2?-.001:-.006
       m.rotation.y=i===2?1.312:i===3?2.764:1.37+1.617*sin(5.1*i)
       const tilt=sin(t*3.24+i*2.14)
       m.children[0].rotation.set(.138*tilt-.048,.588*Math.tanh(3*sin(t*1.65+i)),.094*cos(t*2+i),'YXZ')
     }
     if(station||clock<20){
       few.setMatrixAt(i,hidden)
       continue
     }
     few.visible=true
     const segment=clock<24?0:clock<63?1:2
     const f=segment===0?(clock-20)/4:segment===1?(clock-54)/9:(clock-123)/12
     move(few,i,journeys[i][segment],f,.684+.04*cos(i))
   }
   if(few.visible)few.instanceMatrix.needsUpdate=true
 }
}
const hidden=new T.Matrix4().makeTranslation(0,-120,0)
