// The joint origin is the hip. Local +Z is forward. Garments are lofted
// around the body, with separate cuffs, piping, lapels, repairs and hair ornaments.
import * as T from '../vendor/three.module.min.js'
import {Surface,profile,blend} from './natural.js'
import {stem} from './botany.js'
import {materials,uniforms} from './light.js'
import {lockSwing,ease,swimStroke,treadKick,breastCycle,onStone,strideLeg} from './motion.js'
const {PI,sin,cos,pow,abs}=Math, tau=2*PI
const sole=[.081,.069,.064]
const shade=(rgb,v)=>rgb.map(c=>c*v)
const oval=(g,x,y,z,a,b,c,col,n=12)=>g.oval([x,y,z],[a,b,c],col,n)
function cord(g,points,r,color,r2=r){stem(g,points,r,r2,color,color,6,Math.max(5,points.length*2))}
function wire(g,at,r,col,n=24){cord(g,Array.from({length:n+1},(_,i)=>at(i/n)),r,col)}
function seam(g,at,col,n=24){
 for(let i=0;i<n;i++)cord(g,[at(i/n),at((i+.61)/n)],.0012,col)
}
function section(rows,v){
 const t=v*(rows.length-1)
 return profile(rows.map(([y,w,d,z=0,x=0],i)=>[i,y,w,d,z,x]),t)
}
const curved=(n,a)=>Math.sign(n)*pow(abs(n),a)
function loft(g,rows,color,fold=0,exponent=1,sides=32){
 const N=(rows.length-1)*5,ring=Array.from({length:N+1},(_,j)=>section(rows,j/N))
 g.grid(N,sides,(u,t)=>{
   const a=u*tau,[y,w,d,z,x]=ring[Math.round(t*N)]
   const pleat=sin(a*11+2.73*t+.62*sin(13*t+3*a))*.49+sin(a*6+sin(t*9))*.433+.32*sin(t*44.+5*sin(2*a+t))
   const f=1+fold*pleat
   const col=typeof color==='function'?color(u,t):color
   return [[x+w*f*curved(sin(a),exponent),y+fold*.041*cos(a*7),z+d*f*curved(cos(a),exponent)],shade(col,.925+1.23*fold*pleat+.07*t),[u,t]]
 },true)
}
function patch(g,at,c,rows=10,cols=15){
 g.grid(rows,cols,(u,t)=>[at(u,t),typeof c==='function'?c(u,t):c,[u,t]])
}
function part(parent,g,x=0,y=0,z=0){
 const mesh=g instanceof Surface?g.geometry():g
 const obj=new T.Mesh(mesh,materials.traveller)
 obj.position.set(x,y,z);parent.add(obj);return obj
}
function joint(parent,x=0,y=0,z=0){
 const obj=new T.Group();parent.add(obj);obj.position.set(x,y,z);return obj
}
export async function faces(){
 const data=await fetch(window.assets?.['travellers.gz']||'assets/travellers.gz')
 if(!data.ok)throw Error('Could not load the two portraits')
 const b=await new Response(data.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const view=new DataView(b)
 const fitted=view.getUint32(0)===0x494e4b33 // INK3
 let offset=fitted?4:0
 const [player,guide,explorerHand,visitorHand]=[-3,-4,-6,-6].map(region=>{
   const n=view.getUint32(offset,true),k=view.getUint32(offset+4,true);offset+=8
   const geometry=new T.BufferGeometry(),v=new Float32Array(n*3)
   for(let j=0;j<v.length;j++,offset+=2)v[j]=view.getInt16(offset,true)*.0000106
   geometry.setAttribute('position',new T.BufferAttribute(v,3))
   // Reserve separate printing treatments for the two portraits. A
   // missing UV in the old mesh put the fabric weave over the eyes.
   const uv=new Float32Array(n*2)
   for(let i=0;i<n;i++)uv[2*i]=region
   geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
   geometry.setAttribute('color',new T.BufferAttribute(new Uint8Array(b,offset,n*3),3,true));offset+=3*n
   // Skin, cornea, hair and mouth share the draw call. Keep the
   // submaterial stable at the boundary between brow and eyelid.
   if(fitted)for(let i=0;i<n;i++){
     const tag=view.getUint8(offset++)
     uv[2*i+1]=(tag>>6)+(tag&63)/252
   }
   const Index=n<65536?Uint16Array:Uint32Array,end=offset+Index.BYTES_PER_ELEMENT*k
   geometry.setIndex(new T.BufferAttribute(new Index(b.slice(offset,end)),1));offset=end
   geometry.computeVertexNormals()
   return geometry
 })
 player.hand=explorerHand;guide.hand=visitorHand
 return [player,guide]
}
// The two coats are cut in body coordinates. Sample the dressed surface
// for every facing and seam so the edges follow the tension in the cloth.
const wool=[.057,.074,.109],linen=[.99,.985,.951],flax=[.646,.62,.573],ash=[.23,.234,.227]
const olive=[.67,.437,.265],skin=[.421,.211,.12],thread=[.79,.752,.666]
const bell=x=>Math.exp(-x*x)
function borders(g,fn,c,r=.0016){
 for(const k of [0,1]){
   wire(g,t=>fn(t,k),r,c,30)
   wire(g,t=>fn(k,t),r,c,22)
 }
}
function mend(g,fn,c){
 patch(g,fn,(u,v)=>shade(c,.84+.15*sin(28*u+18*v)+.076*cos(27*v)),20,21)
 borders(g,fn,shade(c,.58))
 for(const k of [0,1]){
   seam(g,t=>fn(t,k?.96:.04),thread,16)
   seam(g,t=>fn(k?.96:.04,t),thread,12)
 }
}
function torso(guest){
 const g=new Surface()
 const dye=guest?wool:flax
 // Heights, half breadth, sternum, lumbar curve. Waist and thorax
 // are offset, and the shoulder line falls away from the neck.
 const sections=[
   [-.146,.218,.153,.163],[-.063,.218,.152,.161],[.012,.205,.138,.15],
   [.095,.172,.119,.108],[.162,.162,.115,.103],[.223,.166,.119,.114],
   [.29,.174,.125,.118],[.353,.184,.134,.122],[.394,.185,.121,.115],
   [.422,.182,.111,.11],[.445,.161,.097,.098],[.47,.119,.077,.081],
   [.492,.069,.059,.061]
 ]
 // The spare linen gathers in folds at a narrower waist. Leave
 // enough cloth at the shoulder to meet the rolled sleeve.
 if(!guest)for(const row of sections){
   const waist=bell((row[0]-.132)/.237)
   const fit=1-ease((row[0]-.329)/.149)
   row[1]*=1-fit*(.066+.104*waist)
   row[2]*=1-fit*(.086+.105*waist)
   row[3]*=1-fit*(.105+.067*waist)
 }
 const low=guest?-.146:-.067
 const top=.492
 function dress(a,h,extra=0){
   const [w,f,b]=profile(sections,h),s=sin(a),c=cos(a)
   // Two diagonal tensions from the tucked side of the shirt meet
   // at the waist. Shorter wrinkles radiate from the armholes.
   const hip=bell((h-.083)/.104),pit=bell((h-.326)/.064)*s*s
   const drape=sin(13*a+11*h+1.6*sin(15*h+3*a))*.44+.3*cos(7*a-8*h)
   const tug=hip*(.68*sin(95*h+5*sin(2*a)+2*sin(3*a+19*h))+.5*sin(157*h-5*c))
   const fan=pit*sin(137*h+9*c+1.5*cos(a*5))
   const pull=bell((h-.319+.126*c+.035*s)/.084)*s*s
   const crease=sin(116*h+16*c+3*s+2*sin(7*a))
   const fold=(guest?.0038:.0092)*(drape+.69*tug+.48*fan+.52*pull*crease+.14*cos(29*a+21*h)+.2*pull*sin(195*h-13*s+3*sin(7*a)))
   const cut=1-.182*bell((h+.075)/.121)
   const x=(w+fold+extra)*curved(s,cut*.934)
   const z=((c>0?f:b)+fold+extra)*curved(c,cut*.86)-.009*sin(8*h)+.009
   const y=h-(guest?0:bell((h-low)/.044)*(.023*cos(3*a)+.024*sin(4*a)+.007*sin(19*a)+.006*sin(52*a)))
   return [x,y,z]
 }
 function cloth(a,h){
   const fray=guest?0:bell((h-low)/.118)
   const sun=.94+.09*sin(4*a+9*h)+.051*cos(13*a-3*h)
   const salt=fray*(.44+.15*cos(a*14))+.134*bell((h-.068)/.051)
   const armhole=bell((h-.316)/.115)*sin(a)**6
   const collar=bell((h-.446)/.064)*bell(abs(sin(a))-.46,.33)
   return shade(dye,sun-salt-.395*armhole-.244*collar)
 }
 // Cut away the neckline. The skin, shirt front, facing and collar
 // all use the same V, so neither fabric can bridge across the throat.
 const slit=guest?.467:.368
 const under=guest?linen:flax,flesh=guest?olive:skin
 const width=y=>.038*Math.max(0,(y-slit)/(top-slit))
 const turn=(x,h)=>Math.asin(Math.sign(x)*Math.min(.99,abs(x/profile(sections,h)[0])**(1/.92)))
 const front=(x,y,lift=.004)=>dress(turn(x,y),y,lift)
 function panel(u,y){
   const x=width(y),a=turn(x,y)
   return dress(a+u*(tau-a*2),y)
 }
 g.grid(92,116,(u,v)=>{
   const h=low+(top-low)*v
   return [panel(u,h),cloth(tau*u,h),[u,v]]
 })
 const begin=g.uv.length
 loft(g,[[.448,.061,.052,.004],[.48,.055,.054,.013],[.5,.052,.054,.017],[.544,.052,.055,.023],[.576,.049,.048,.031],[.602,.034,.031,.034],[.617,.012,.015,.037]],
   (u,v)=>shade(flesh,.93-.47*v+.085*cos(16*u)),.005,1,56)
 patch(g,(u,v)=>{
   const h=slit+(top-slit)*v
   const p=blend(panel(1,h),panel(0,h),u)
   p[2]+=.003*sin(PI*u)*sin(v*PI)-.005*bell((v-.64)/.22)*sin(PI*u)
   return p
 },(u,v)=>shade(flesh,.79-.23*v-.11*cos(4*PI*u)),40,24)
 for(let j=begin;j<g.uv.length;j+=2)g.uv[j]=-6
 const placket=(u,t)=>{
   const y=(guest?.12:low)+t*(slit-(guest?.12:low))
   return front((guest?.014+.062*t:.016)*(2*u-1),y,.006)
 }
 patch(g,placket,(u,v)=>shade(under,.96+.049*cos(41*v)),66,21)
 wire(g,t=>placket(guest?.57:.87,t),.0013,shade(under,.47),69)
 const band=(u,v)=>{
    const a=.492+(tau-.984)*u
    const w=guest?0:.0027*sin(11*a+.5)+.003*sin(5*a)
    return [(.077-.015*v)*sin(a),.476+(.031+w)*v,.014+(.073-.011*v)*cos(a)]
 }
 patch(g,band,(u,v)=>shade(under,.79+.18*v+.045*sin(27*u)),12,92)
 wire(g,t=>band(t,1),.0017,shade(under,1.09),87)
 if(!guest)seam(g,t=>band(t,.83),thread,41)
 for(const s of [-1,1]){
   const facing=(u,v)=>{
     const h=slit+(top-slit)*v
     return front(s*(width(h)+u*(guest?.042:.018)),h,.006+.004*sin(u*PI))
   }
   patch(g,facing,shade(under,.94),36,14)
   wire(g,t=>facing(.015,t),.0018,shade(under,.56),38)
   if(!guest)seam(g,t=>facing(.23,t),thread,17)
   const fold=(u,v)=>{
     // One edge wraps up behind the neck, the other turns out to a point.
     const y=.506-(guest?.074:.094)*v-.017*u+.055*u*v+.004*s*v
     const x=s*(.017+.041*u+.024*v+.003*v*u+.005*sin(v*PI))
     const p=front(x,y,.01)
     const z=p[2]+.008+.015*(1-v)+.009*sin(u*PI)+.007*sin(v*PI)+(guest?.014:.001)
     return [x,y,z]
   }
   patch(g,fold,(u,v)=>shade(under,.97+.18*sin(PI*u)-.045*v),34,22)
   borders(g,fold,shade(under,.72))
   if(guest){
     // Basted roll of the lapel and separate notched upper leaf.
     const lapel=(u,v)=>{
       const x=.004+.061*v+(.013+.078*v)*u
       const y=.105+.306*v+.025*u-.047*u*v
       return front(s*x,y,.012+.014*sin(PI*u)+.006*v)
     }
     const lapelDye=[.089,.116,.161]
     patch(g,lapel,(u,t)=>shade(lapelDye,.78+.21*cos(u*6)+.14*t),42,20)
     borders(g,lapel,shade(wool,.74),.0018)
     const notch=(u,t)=>front(s*(.074+.059*u-.017*t),.394+.055*t-.008*u-.012*t*u,.025+.004*u)
     patch(g,notch,lapelDye)
     borders(g,notch,shade(wool,.76))
     const pocket=(u,v)=>front(s*(.065+.09*u),.056+.036*v+.007*u,.007)
     patch(g,pocket,shade(wool,1.24))
     borders(g,pocket,shade(wool,.58))
   }
 }
 for(let j=0;j<5;j++){
   const y=guest?.158+.056*j:-.018+.078*j
   if(!guest&&j===2)continue
   const [x,h,z]=front(0,y,.011)
   oval(g,x,h,z,.005,.005,.0027,thread,12)
   cord(g,[[x-.002,h,z+.003],[x+.002,h,z+.003]],.001,ash)
 }
 if(guest){
   for(let j=0;j<2;j++)oval(g,...front(-.003,.022+.08*j,.018),.008,.008,.004,sole,14)
   const breast=(u,v)=>front(.083+.08*u,.308+.014*v+.01*u,.008)
   patch(g,breast,shade(wool,1.55))
   borders(g,breast,shade(wool,.64))
   wire(g,t=>dress(PI,low+.572*t,.0015),.0014,shade(wool,.49),56)
 }else{
   const yoke=t=>.361+.016*cos(6*t)
   for(let i=0;i<2;i++)wire(g,t=>dress(2.05+2.18*t,yoke(t)+i*.008,.003),.0018,i?thread:ash,62)
   mend(g,(u,v)=>dress(3.29+.783*u,.161+.135*v-.037*u+.008*cos(v*7+u*4),.005),[.297,.291,.264])
   mend(g,(u,v)=>dress(2.1+.45*u,.062+.069*v+.014*u,.006),[.486,.465,.41])
   mend(g,(u,v)=>dress(-.72+.49*u,.09+.109*v-.014*u,.006),ash)
   wire(g,t=>dress(t*tau,low+.008,.002),.002,shade(ash,.94),142)
   for(let j=0;j<103;j++){
     const a=2.399*j,p=dress(a,low)
     cord(g,[p,[p[0]+.005*sin(a),p[1]-.005-.027*sin(j*14)**6,p[2]+.005*cos(a)]],.0016,thread,.00028)
   }
 }
 return g
}
// Set the frames just off the orbital rims. The right temple has a
// loose end of kelp. The fish skin on the other side holds more tightly.
function adorn(neck){
 const g=new Surface(),horn=[.053,.043,.034],silver=[.62,.571,.462]
 for(const s of [-1,1]){
   const rim=t=>[s*(.0318+.0253*curved(cos(t*tau),.88)),.105+.0195*curved(sin(t*tau),.89)+.0017*cos(t*tau),.115-.006*cos(t*tau)]
   wire(g,rim,.00142,horn,44)
   wire(g,t=>{const [x,y,z]=rim(.056+.372*t);return [x,y+.0016,z+.001]},.00056,silver,26)
   cord(g,[[s*.056,.111,.11],[s*.064,.111,.108],[s*.073,.113,.07],[s*.077,.114,.006],[s*.077,.093,-.014]],.0019,horn)
   oval(g,s*.058,.111,.111,.002,.002,.0017,silver)
   const hide=s>0?[.449,.273,.134]:[.156,.183,.067]
   wire(g,t=>[s*(.068+.009*t+.0047*sin(63*t)),.112+.0032*cos(63*t),.092-.074*t],.002,hide,58)
   patch(g,(u,t)=>[s*(.078+.005*sin(t*7)+.006*u-.005*t),.108-t*(s>0?.069:.108),.021+.026*sin(6*t)+u*.003-.016*t],hide)
 }
 wire(g,t=>[(t-.5)*.016,.108+.004*sin(PI*t),.119+.003*sin(PI*t)],.002,horn,12)
 for(let i=0;i<g.uv.length;i+=2)g.uv[i]=-7
 part(neck,g)
 const locks=[]
 const pearl=[.982,.9,.756],coral=[.923,.204,.076],bone=[.764,.699,.573]
 // The swept curls end in a loose knot high on the back of the
 // head. Loop long sections back through the knot, letting a few
 // tendrils slip free below it. Distances here are relative to the tie.
 const tie=[-.005,.164,-.078]
 for(let j=0;j<26;j++){
   const stray=j>=20
   const h=new Surface(),a=stray?[-1.76,-1.27,-.59,.21,1.16,1.92][j-20]:j*tau/20
   const s=sin(a)
   const length=[.167,.231,.168,.191,.158,.212][j-20]
   const ink=shade([.033,.021,.017],1+.34*cos(j*7.431))
   // The bunched underlayer fills the open centre, so that turning
   // against a bright arch does not leave daylight through the knot.
   if(!j)oval(h,0,.011,-.02,.042,.037,.022,shade(ink,.73),21)
   // Loops that cross the centre keep the knot soft and irregular.
   const weave=!stray&&j%3===2
   const lock=(t,k=0)=>{
      const wave=31*t+2.399*k+1.2*sin(12*t+j)+.64*cos(38*t+j+k)
      const strand=k?(.007+.004*cos(4*k))*(.75+.25*sin(PI*t)):0
      const curl=(18+3*sin(3*j))*t+j*1.27+.72*sin(t*9+j)+.196*k
      const loop=sin(PI*t)**1.52
      const radius=(.022+(.027+.006*cos(4.79*j))*sin(PI*t)**.66)*(weave?1-1.24*loop:1)
      const angle=a+3.23*t+.18*sin(curl)
      const spread=.008*cos(curl)+strand*cos(wave)
      const twist=.008*sin(curl)+strand*sin(wave)
      if(stray){
         const f=ease(3*t)
         const drift=s*(.017+.039*f+.023*t)+.009*sin(11*t+3*j)
         const x=drift+spread
         const y=.014-length*t+.006*sin(curl)
         const z=-.017-.021*f-.024*t*t+.023*s*s*f+twist
         return [x,y,z]
      }
      const x=1.166*radius*sin(angle)+spread+(weave?.017*loop*cos(j):0)
      const y=.014+radius*cos(angle)+.76*twist+(weave?.027*loop*sin(j*3.421):0)
      const z=-.003-(.046+.011*sin(j*4.9)+(weave?.009:0))*loop-.013*t+twist+.012*cos(angle)
      return [x,y,z]
   }
   const path=(k,n)=>Array.from({length:n+1},(_,i)=>lock(i/n,k))
   stem(h,path(0,42),stray?.006:.011,.0015,ink,shade(ink,1.51),8,54,.185)
   for(let k=1;k<=8;k++){
     const tint=shade(ink,1+.23*k)
     // Split locks into tapering, twisted wisps. Offsetting the ridge
     // gives each ribbon a glint of light as it turns.
     const points=path(k,72)
     h.grid(72,2,(u,t)=>{
       const [x,y,z]=points[Math.round(72*t)],twist=43*t+3.8*k+j
       const w=(k<=4?.0059:k<7?.0021:.00094)*(1-.95*t*t)*(.8+.2*cos(66*t+k))
       const dx=w*(u*2-1),dz=w*.68*sin(PI*u)
       return [[x+dx*cos(twist)-dz*sin(twist),y,z+dx*sin(twist)+dz*cos(twist)],shade(tint,.69+.54*sin(PI*u)+.47*t),[-5,t]]
     })
   }
   for(let i=0;i<h.uv.length;i+=2)h.uv[i]=-5
   // Loose strings of beads, ribbed shells and vertebrae lie along
   // the outward-facing curl. Leave alternate locks undecorated.
   const start=h.uv.length
   if([0,3,5,10,13,16,20,21,22,24,25].includes(j)){
     const f=stray?.496+.206*sin(4.69*j):.47+.071*cos(j)
     const braid=lock(f)
     const angle=stray?.53*a:a+3.23*f
     const side=sin(angle),out=cos(angle)
     const x=braid[0]+.005*side,y=braid[1]+(stray?0:.009*out)
     const z=braid[2]-(stray?.011:.015)
     const scale=(stray?.61:.54)*(.88+.19*sin(j*1.248))
     const tilt=.44*cos(j*2.13)
     const point=(X,Y,Z)=>[x+scale*(X*cos(tilt)-Y*sin(tilt)+.28*side*Z),y+scale*(Y*cos(tilt)+X*sin(tilt)),z+scale*(.28*side*X-Z)]
     const anchor=point(0,-.013,.004)
     cord(h,[braid,point(.006,.012,0),anchor],.0021,bone)
     wire(h,t=>point(.015*sin(t*tau),.004*sin(2*t*tau),-.014+.014*cos(t*tau)),.0022,coral)
     if(j%4===0){
       for(let i=0;i<5;i++){
         const r=.006+(i%2)*.003
         oval(h,...point(.004*sin(i*3),-.007-.014*i,.004),r*scale,r*scale,r*scale,i%2?pearl:coral,10)
       }
     }else if(j%4===1&&j!==25&&j!==13){
       const shell=(u,v)=>{
         const b=(u-.5)*1.96,r=.007+.042*v
         return point(r*sin(b),-r*cos(b),.008+.015*sin(PI*v)+.003*cos(67*u)*v)
       }
       patch(h,shell,(u,v)=>shade(pearl,.91+.18*cos(67*u)-.18*v),12,44)
       wire(h,t=>shell(t,1),.0018,pearl,36)
       oval(h,...anchor,.008*scale,.009*scale,.008*scale,coral)
     }else if(j%4===2){
       wire(h,t=>point(.013*t,-.08*t,.007),.00145,bone)
       for(let k=1;k<8;k++){
         const p=point(.0016*k,-.009*k,.007)
         oval(h,...p,.002,.0025,.002,pearl,8)
         for(const side of [-1,1])cord(h,[p,point(.0016*k+side*(.023-.002*k),-.012*k-.006,.009)],.0012,bone,.00039)
       }
     }else{
       oval(h,...point(0,-.022,.007),.012*scale,.016*scale,.009*scale,[.37,.491,.465],13)
       oval(h,...point(.002,-.044,.008),.008*scale,.009*scale,.007*scale,pearl)
     }
   }
   for(let i=start;i<h.uv.length;i+=2)h.uv[i]=-7
   // Two thinner strands lie over the fastening and catch the light.
   if(stray){
      for(let k=0;k<2;k++){
         const line=path(3+2*k,40)
         const count=h.uv.length
         stem(h,line,.00163,.00031,shade(ink,1.7),ink,5,41)
         for(let i=count;i<h.uv.length;i+=2)h.uv[i]=-5
      }
   }
   const tuft=part(neck,h,...tie)
   tuft.userData.loose=stray
   locks.push(tuft)
 }
 return locks
}
// Sleeve centre lines follow the existing reach solver, including the
// visitor's forearms. The skin rolls from deltoid to elbow to wrist.
function limbs(parent,side,guest,hand){
 const arm=joint(parent,side*(guest?.214:.201),.405),fore=joint(arm,0,-.308)
 const g=new Surface(),fabric=guest?wool:flax
 const wrist=guest?-.558:(side<0?-.455:-.415)
 const rings=[
   [-.57,.043,.045],[-.496,.046,.047],[-.443,.053,.055],[-.394,.061,.06],
   [-.348,.062,.064],[-.311,.057,.058],[-.278,.061,.061],[-.19,.061,.069],
   [-.126,.057,.067],[-.062,.059,.074],[-.023,.061,.077],[0,.06,.076],
   [.028,.051,.069],[.046,.04,.058],[.057,.027,.041],[.063,.012,.023],[.064,.001,.002]
 ]
 const cut=(u,v,d=0)=>{
   const a=u*tau,y=wrist+(.064-wrist)*v
   const [width,depth]=profile(rings,y)
   const fit=guest?1:.843+.124*ease((y+.156)/.17)
   const w=width*fit,b=depth*fit
   const r=bell((y+.305)/.079),hem=bell((y-wrist)/.061)
   const twist=3.6*sin(a+.51*side)+1.3*cos(3*a+y*16)
   const furrow=(guest?.0031:.0068)*(r*sin(y*139+twist)+.55*r*sin(203*y-twist)+.59*hem*cos(174*y+twist)+.42*cos(6*a+sin(12*y)))
   const shift=side*(.012+.018*ease((y+.255)/.161)+.046*ease((y+.017)/.105))
   const gather=bell((y+.091)/.082)*sin(8*a+17*y+side)
   const pinch=bell((y+.116-.082*cos(a))/.016)*(.5-.5*side*sin(a))
   return [(w+furrow+d+.004*gather-.007*pinch)*sin(a)-shift,y,(b+furrow+d+.005*gather-.006*pinch)*cos(a)-.009*sin(v*PI)]
 }
 const cutTone=(u,v)=>shade(fabric,.792+.13*v+.066*sin(18*u+v*14)-.13*bell((v-.29)/.073)-.24*bell((v-.751)/.18)*Math.max(0,-side*sin(u*tau)))
 patch(g,cut,cutTone,65,46)
 wire(g,t=>cut(.53,t*.94,.002),.0016,guest?sole:ash,54)
 const join=t=>cut(t,.81-.131*side*sin(t*tau)+.007*cos(t*tau*2),.0006)
 wire(g,join,.00072,shade(fabric,.8),52)

 const cuff=new Surface()
 if(guest){
   loft(cuff,[[-.281,.025,.032],[-.282,.037,.041],[-.277,.039,.043],[-.236,.044,.047]],linen,.004)
   for(let i=0;i<4;i++)oval(g,...cut(side>0?.28:.72,.023+.023*i,.002),.005,.005,.005,sole)
 }else{
   // Exposed flexors taper to the wrist under the turned-up linen.
   loft(cuff,[[-.275,.025,.032],[-.242,.027,.034],[-.204,.029,.036],[-.153,.033,.039],[-.106,.036,.042],[-.062,.037,.043]],
     (u,v)=>shade(skin,.77+.17*sin(13*u+2*v)+.11*v),.029,.96,48)
   for(let k=0;k<cuff.uv.length;k+=2)cuff.uv[k]=-6
   for(let j=0;j<3;j++){
     const turn=(u,v)=>cut(u,.033*j+.049*v+.009*sin(tau*u+j),.003+.006*sin(PI*v)+.002*cos(u*17+j))
     patch(g,turn,shade(flax,.47+.15*j),9,52)
     wire(g,t=>turn(t,.09),.002,ash,56)
     if(!j)seam(g,t=>turn(t,.25),thread,35)
   }
   if(side<0)mend(g,(u,v)=>cut(.385+.265*u,.161+.234*v+.03*sin(u*4),.004),[.191,.179,.163])
   else for(let k=0;k<11;k++){
     const t=.24+k*.009
     cord(g,[cut(.44,t,.001),cut(.47,t+.01,.004),cut(.5,t+.018,.002)],.0017,ash)
   }
 }
 for(let i=0;i<g.uv.length;i+=2)g.uv[i]=(guest?6:2)+(side>0?2:0)+Math.max(0,g.uv[i])
 const sleeve=part(arm,g)
 sleeve.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,-.308,0),.455)
 part(fore,cuff)
 if(hand){
   if(side<0){
     hand=hand.clone().scale(-1,1,1)
     const f=hand.index.array
     for(let j=0;j<f.length;j+=3){const a=f[j];f[j]=f[j+1];f[j+1]=a}
   }
   if(guest&&side<0){
     // Cup the hand against the back of the case, wrapping the four
     // fingers around the far edge and the thumb over the near edge.
     const pos=hand.attributes.position
     for(let k=0;k<pos.count;k++){
       const x=pos.getX(k),y=-.88*pos.getY(k),z=pos.getZ(k)
       const thumb=ease((z-.031)/.012)*ease((x-.011)/.019)
       const reach=y-thumb*Math.max(0,y-.018)
       const bend=ease((reach-.108)/.023)
       const pad=.0195-.003*Math.exp(-Math.max(0,x-.0165)/.004)
       const outer=Math.min(x,pad)+bend*Math.max(0,x-pad)
       pos.setX(k,outer+thumb*ease((.032-reach)/.012)*(x-outer))
       // Turn the distal phalanges back over the bevel. Rotate about
       // the far edge so the fingertips rest on the front of the case.
       const theta=1.04*ease((outer-.031)/.017)*ease((reach-.109)/.022)
       const across=outer-.031,over=reach-.109
       pos.setX(k,pos.getX(k)+across*(cos(theta)-1)+over*sin(theta))
       pos.setY(k,-(.109+over*cos(theta)-across*sin(theta))/.88)
     }
     hand.computeVertexNormals()
   }
   if(guest&&side>0){
     const pos=hand.attributes.position
     for(let k=0;k<pos.count;k++){
       const x=pos.getX(k),y=pos.getY(k),z=pos.getZ(k)
       const angle=-.61*ease((-y-.091)/.06)*(1-ease((z-.005)/.028))
       pos.setX(k,x*cos(angle)-(y+.098)*sin(angle))
       pos.setY(k,x*sin(angle)+(y+.098)*cos(angle)-.098)
     }
     hand.computeVertexNormals()
   }
   const palm=part(fore,hand,0,-.26,0)
   palm.scale.y=.88
 }
 return {arm,fore}
}
// A dark glass rectangle seated in the right hand. Build the corners
// around the long axis, with a narrow metal lip and a recessed lens.
function device(fore){
 const g=new Surface()
 const alloy=[.34,.339,.328],glass=[.026,.044,.058],black=[.019,.019,.023]
 const back=(u,t)=>{
   const a=tau*u
   return [.02+.009*t,-.33+.037*curved(sin(a),.17),.021+.07*curved(cos(a),.17)]
 }
 g.grid(3,56,(u,v)=>[back(u,v),alloy],true)
 for(const v of [0,1]){
   g.grid(4,56,(u,t)=>{
     const [x,y,z]=back(u,v)
     return [[x,-.33+(y+.33)*t,.021+(z-.021)*t],v?glass:black]
   },true,!v)
   wire(g,t=>back(t,v),.0012,alloy,56)
 }
 oval(g,.018,-.352,.072,.0025,.009,.009,alloy,16)
 oval(g,.016,-.352,.072,.0017,.0065,.0065,glass,16)
 oval(g,.017,-.335,.072,.0019,.003,.003,linen)
 for(let i=0;i<g.uv.length;i+=2)g.uv[i]=-7
 part(fore,g)
}
// From the waist to the fork the two halves share the centre seams.
// Below that point each loop continues all the way around one thigh.
// At the last ring positions and weights exactly match the moving cuffs.
function trousers(parent,sides,guest){
 const g=new Surface(),fabric=guest?wool:[.261,.252,.214]
 for(const {s,ring,thigh} of sides){
   g.grid(20,44,(u,v)=>{
      const turn=-s*(.25+u),a=turn-Math.floor(turn)
      const hem=ring(a)
      hem[0]+=thigh.position.x
      const below=ease(v/.35),above=Math.max(0,(v-.35)/.65)
      const distance=Math.min(u,1-u),inside=bell(distance/.169)
      const seat=sin(PI*above)
      const pinch=inside*bell((v-.33)/.24)
      const halfWidth=(.181+.021*seat-.012*above)*(guest?1:.848)
      const halfDepth=(.134+.013*seat-.024*above)*(guest?1:.832)
      const seam=s*halfWidth*curved(sin(PI*u),.84)
      const front=-cos(PI*u)
      const back=halfDepth*curved(front,.88)-.004-seat*.021
      // Reshape the upper leg into a single hip section. Both halves
      // meet exactly at x=0, even at maximum thigh abduction.
      const fork=hem[0]*(1-below*inside)
      const x=fork+(seam-fork)*ease(above*1.28)
      const y=hem[1]+(.062-hem[1])*v-.033*pinch*below
      const z=hem[2]*(1-ease(above*1.31))+back*ease(above*1.31)
      const weight=1-ease(v*1.12)
      const left=.5+.5*Math.max(-1,Math.min(1,x/.052))*below+.5*s*(1-below)
      const tension=.042*sin(63*y+15*u+.3*s)
      const color=shade(fabric,.885-.29*pinch+tension-.09*bell(distance/.018))
      return [[x,y,z],color,[12+2*Number(guest)+(1-left)*weight,left*weight]]
   },false,s<0)
 }
 const seat=part(parent,g)
 seat.name='Trouser seat'
 seat.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,-.06,0),.43)
}
function legs(parent,s,guest){
 const thigh=joint(parent,s*(guest?.101:.086)),shin=joint(thigh,0,-.433),foot=joint(shin,0,-.427)
 const upper=new Surface(),calf=new Surface(),shoe=new Surface()
 let ring
 const cloth=guest?wool:[.261,.252,.214]
 // A separate fall over each knee. Tension runs down the crease of
 // the dress trousers and breaks against the vamp of the Oxford.
 const thighProfile=[
  [-.495,.057,.059,.004],[-.455,.068,.074,.006],[-.421,.073,.081,.004],
  [-.371,.075,.084,.006],[-.325,.077,.083,.009],[-.231,.088,.099,.006],
  [-.162,.092,.103,.002],[-.099,.093,.107,-.004],[-.043,.094,.105,-.006],
  [.006,.085,.099,-.005],[.052,.062,.067,0]
 ]
 const calfProfile=[
  [-.43,.063,.074,.003],[-.389,.061,.073,.002],[-.338,.058,.063,0],
  [-.272,.062,.069,-.003],[-.193,.069,.081,-.009],[-.121,.074,.085,-.011],
  [-.078,.068,.076,-.002],[-.038,.068,.072,0],[0,.073,.077,.002],[.053,.059,.06,0]
 ]
 // Recut the garment itself. Both panels meet the same bent knee.
 // Leave room at the cuff for the exposed ankle and its torn hem.
 if(!guest)for(const rows of [thighProfile,calfProfile])for(const row of rows){
    const calf=rows===calfProfile
    const cuff=calf?ease((-row[0]-.222)/.127):0
    const kneecap=bell((row[0]+(calf?0:.433))/.072)
    row[1]*=.768+.052*kneecap+.094*cuff
    row[2]*=.793+.05*kneecap+.065*cuff
 }
 for(const [g,rows,top] of [[upper,thighProfile,true],[calf,calfProfile,false]]){
   const low=top?-.495:guest?-.425:-.35+.024*s,high=top?-.176:.053
   const at=(u,t,d=0)=>{
     const a=u*tau,y=low+(high-low)*t
     const [w,b,z]=profile(rows,y)
     const strain=top?bell((y+.128)/.063)+bell((y+.414)/.057):bell((y+.36)/.053)+bell((y+.057)/.047)
     const crease=guest?.0046*bell(sin(a)/.106):0
     const fold=(guest?.0025:.0052)*(strain*(sin(123*y+3*cos(a+.56*s))+.54*cos(177*y+2*sin(3*a)))+.49*cos(5*a+8*y))
     return [(w+d+fold)*sin(a),y,z+(b+d+crease+fold)*cos(a)]
   }
   if(top)ring=u=>at(u,1)
   patch(g,at,(u,v)=>shade(cloth,.81+.08*v+.066*sin(14*u-2*v)+.076*cos(7*u+v*2)),top?42:62,top?44:42)
   wire(g,t=>at(s>0?.25:.75,t,.001),.0017,shade(cloth,.51),49)
   if(!top&&!guest){
     const cuff=(u,v)=>at(u,.145*v+.021*sin(12*u),.004+.005*sin(PI*v))
     patch(g,cuff,shade(cloth,1.35),14,46)
     seam(g,t=>cuff(t,.12),thread,34)
     for(let j=0;j<25;j++){
       const p=at(j/25,0)
       cord(g,[p,[p[0]+.004*sin(j),p[1]-.01-.028*sin(17*j)**2,p[2]]],.0013,thread,.0005)
     }
     loft(g,[[-.436,.034,.04],[-.411,.035,.043],[-.33,.038,.042],[-.262,.041,.045]],shade(skin,.71),.019)
   }
   if(top&&!guest&&s>0)mend(g,(u,v)=>at(.239*(u-.5),.073+.227*v+.016*sin(8*u),.005),[.146,.138,.119])
 }
 // Heel, arch, ball and toe each have their own cross section. The
 // raised toe turns up from the sole instead of ending in a cylinder.
 const leather=guest?[.028,.026,.029]:[.084,.283,.342]
 const last=[[-.08,.023,.022,-.041],[-.067,.044,.046,-.021],[-.026,.05,.055,-.014],
   [.026,.052,.053,-.014],[.066,.054,.041,-.024],[.122,.057,.031,-.036],
   [.166,.054,.027,-.038],[.194,.042,.019,-.038],[.206,.011,.009,-.043]]
 const vamp=(u,v,lift=0)=>{
   const z=-.08+.286*v,[width,h,c]=profile(last,z),a=tau*u
   return [(width+lift)*curved(sin(a),.81)-s*.006*v,c+(h+lift)*curved(cos(a),.74),z]
 }
 patch(shoe,vamp,leather,42,35)
 const bottom=(u,v)=>{
   const z=-.081+.29*v,a=tau*u
   const w=profile(last,z)[0]+.0035
   return [w*curved(sin(a),.67)-s*.006*v,-.082+.013*curved(cos(a),.42)+.014*v**7,z]
 }
 patch(shoe,bottom,guest?sole:linen,39,26)
 for(let j=0;j<5;j++){
   const z=.029+j*.018
   for(const side of [-1,1]){
     const at=t=>vamp(side*.085*(1-2*t),(z+.08+.018*t)/.286,.004)
     oval(shoe,...at(0),.0041,.003,.0041,ash)
     wire(shoe,at,guest?.0016:.0025,guest?sole:linen,9)
   }
 }
 wire(shoe,t=>vamp((t-.5)*.46,.794,.0014),.0017,guest?sole:thread,30)
 part(thigh,upper);part(shin,calf);part(foot,shoe)
 return {thigh,shin,foot,ring}
}
export function traveller(scene,face,guest=false){
 const root=joint(scene),hip=joint(root),chest=joint(hip),neck=joint(chest,0,.52,.028)
 part(neck,face,0,.004,.019)
 part(chest,torso(guest))
 const locks=guest?[]:adorn(neck)
 const pendulums=locks.map((lock,i)=>lock.userData.loose?lockSwing(i):null)
 function settle(){for(const spring of pendulums)spring?.reset()}
 root.scale.setScalar(guest?1.075:1.046)
 const sides=[-1,1].map(s=>({s,...limbs(chest,s,guest,face.hand),...legs(hip,s,guest)}))
 trousers(hip,sides,guest)
 if(guest)device(sides[0].fore)
 function pose({time:t=0,plant,reading=0,study=0,curve=0,rail=false,dome=false,corbel=false,stride=0,speed=0,climb=0,swim=0,jump=0,leading=-1,velocity=0,stepUp,ground,speak=0,turn=0,reach=0,land=0,wallY=root.position.y,course=wallY,top=24,gap=.39,lateral=0,mantle=0,waterline=1.214,swell,swimPace=speed,freestyle=0,knock,heading=0,wade=0}={}){
   const run=Math.min(1,Math.max(0,(speed-3)/3.6)),move=Math.min(1,speed/1.9)
   const gait=move*(1-swim)*(1-climb)*(1-jump)
   const step=stride-.147*sin(2*stride)
   const wave=sin(step)*(1-run)+sin(stride+.73)*run
   const bound=run*gait
   const breath=sin(t*2.24+.31*sin(.732*t))+.19*sin(4.33*t)
   const shift=(1-move)*(1-climb)*(1-swim)*Math.tanh(2.6*sin(t*.667+.67*cos(t*.319)))
   const gesture=speak*Math.max(0,sin(t*2.1+1.32*sin(t*.876)))**2
   const impact=Math.max(0,-cos(2*stride-.31))**4
   const recoil=knock?.stagger||0,tilt=knock?.lean||0,flinch=knock?.flinch||0
   const across=knock?knock.x*cos(heading)-knock.z*sin(heading):0
   const forward=knock?knock.x*sin(heading)+knock.z*cos(heading):0
   const drive=ease(swimPace/1.74)*(1-.73*recoil),rise=.5+.5*sin(4*PI*course)
   const crawl=drive*freestyle,pair=drive-crawl,rest=1-drive
   const stroke=breastCycle(stride)
   const roll=crawl*sin(stride-.54)
   const lean=(.135+.035*cos(2*stride-.28))*rest+pair*(.936-.238*stroke.breathe+.029*stroke.close)+1.215*crawl
   const depth=.438*rest+pair*(.285-.012*stroke.breathe-.022*stroke.close)+.153*crawl
   const bob=.019*sin(stride*2-.63)*(1-pair)+.01*pair*cos(stride+.26)
   const floatY=(waterline-depth+bob)/root.scale.y
   const flight=Math.tanh(.31*velocity),brace=jump*leading
   // Once the drop outlasts a normal jump, spread the arms for
   // balance. The leading shoulder opens first, the hips counter it,
   // and the feet come back under the body before contact.
   const spread=jump*ease((-velocity-5.08)/5.77)
   const wind=-velocity*.428
   const rock=spread*sin(wind+.42*sin(.81*wind))
   // Drop through loading, spring off the toe and float at midflight.
   const walkDrop=.013+.079*wave*wave+.009*impact
   const runDrop=.075-.044*cos(2*stride-1.56)
   const stand=.95+.004*breath-walkDrop*(gait-bound)-runDrop*bound-(.08-.034*flight)*jump-.16*land
   hip.position.y=stand*(1-swim-climb)+floatY*swim+(.908+(.041-.008*curve)*rise-.17*reach)*climb
   if(ground?.feet)hip.position.y-=ground.lower*(1-move)
   hip.position.x=.026*shift+(.032*gait-.019*bound)*cos(step)+.067*sin(tau*course)*climb
   hip.position.z=-.037*climb+.075*reach
   hip.rotation.set(swim*(lean+.088*pair*stroke.breathe)+climb*.043-jump*.052,(.117*gait+.044*bound)*wave+.167*roll*swim-.14*brace,.049*cos(stride)*gait+.057*sin(tau*course)*climb+.061*brace)
   chest.rotation.set(.041+(.211+.028*sin(2*stride))*bound+(.18+.12*flight)*jump+.24*land+.144*climb+.46*reach-swim*(.041+.088*pair*stroke.breathe)+.014*breath,-(.273*gait+.137*bound)*wave+.19*sin(course*tau)*climb+.227*roll*swim+.297*brace,.011*sin(t*1.32)-.046*shift-turn*.56-.089*brace)
   neck.rotation.set(-.034-.159*bound-swim*(lean-.206*crawl-.095*pair*(1-stroke.breathe))-.36*climb+.038*breath+.087*gesture+.066*land,turn+.067*Math.tanh(5.7*sin(.853*t+.44*sin(t*1.6)))+.092*wave*gait+.48*swim*drive*Math.max(0,-roll)**3,-.061*sin(t*1.45))
   const balance=ground?.tread?ground.weight*gait:0
   if(balance){
      // Rise on the planted foot before the other leg clears its
      // next tread. The block tops stand above the arc of travel.
      hip.position.y+=balance*(.139*ground.crown-.067+.068*Math.cos(stride*2))
      chest.rotation.x+=balance*(.082+.126*ground.gradient)
      neck.rotation.x-=balance*.071*ground.gradient
   }
   if(spread){
      hip.rotation.x+=.158*spread
      hip.rotation.z+=.105*leading*rock
      chest.rotation.x+=.116*spread+.066*rock
      chest.rotation.y-=leading*(.188*spread+.13*rock)
      neck.rotation.x+=.199*spread
   }
   if(swim&&rest){
     const tread=swim*rest
     hip.position.x+=tread*.019*sin(stride+.54)
     hip.rotation.y+=tread*.083*sin(stride)
     chest.rotation.y-=tread*.148*sin(stride-.19)
     chest.rotation.z+=tread*.034*cos(stride+.24)
     neck.rotation.y+=tread*.058*sin(stride-.28)
     neck.rotation.z-=tread*.031*cos(stride+.32)
   }
   if(swell&&swim){
     const slope=swim*drive*swell.pitch
     hip.rotation.x-=slope
     hip.rotation.y+=swim*drive*swell.roll
     neck.rotation.x+=.73*slope
     neck.rotation.y-=.48*swim*drive*swell.roll
   }
   const ford=wade*(1-swim)*(1-climb)*(1-jump)
   if(ford){
     // Feel for the paving with a broad stance and hold the sleeves
     // up. Push the shoulder into the water when taking a step.
     hip.position.y-=.033*ford
     chest.rotation.x+=.132*ford*gait
     neck.rotation.x-=.093*ford*gait
     chest.rotation.z+=.055*ford*gait*cos(stride)
   }
   if(tilt||recoil){
     // The hips go with the water. The ribs follow a beat later.
     // Bow the head, throw an arm out to the low side and right the
     // trunk with a smaller counter-rotation as the wave passes.
     hip.position.y-=recoil*(.107+.05*swim)
     hip.position.x+=.073*across*tilt
     hip.rotation.z-=.29*across*tilt
     hip.rotation.x+=.28*forward*tilt
     chest.rotation.z-=.24*across*tilt
     chest.rotation.x+=.22*forward*tilt+.14*flinch
     chest.rotation.y+=.19*tilt*(across+.62*forward)
     neck.rotation.x+=.27*flinch-.21*tilt*forward
     neck.rotation.z+=.26*tilt*across
   }
   if(study){
     chest.rotation.x-=.096*study
     chest.rotation.y+=.36*study
     neck.rotation.y+=.76*study
     neck.rotation.x-=.38*study
   }
   // Rest against the front edge of the plinth with his weight on one hip.
   if(guest){
     hip.position.set(.017,.942+.002*breath,-.19)
     hip.rotation.set(0,.126,.028)
     chest.rotation.set(-.039+.012*breath,-.214+.09*gesture,-.038)
     uniforms.reading.value=reading
     neck.rotation.set(.087+.023*breath+.105*gesture+.61*reading,.074+turn*.91+.041*sin(t*.82),.052+.072*gesture)
   }
   const push=stepUp?sin(PI*ease(mantle/.77)):0
   if(stepUp){
      hip.position.y-=push*(.04+.22*stepUp.lift)
      hip.position.x-=leading*.05*sin(tau*mantle)
      chest.rotation.x+=push*.29
      chest.rotation.y+=leading*.136*push
   }
   const hold=climb>0&&{plant,y:wallY,course,top,distance:gap,weight:climb,v:lateral,mantle,curve,rail,corbel,dome}
   for(const [i,{s,arm,fore,thigh,shin,foot}] of sides.entries()){
      const phase=step+i*PI,a=sin(phase),b=cos(phase),lift=Math.max(0,b)
      const kick=3*stride+i*PI
      const knee=.62*land+(.15+.13*run+lift*(.68+.77*run))*gait+.105*(1-gait)*(1-swim)+jump*(s===1?.42:1.14)
      const tread=.58+.33*a
      const fold=rest*tread+crawl*(.17+.128*cos(kick-.7))+pair*(.098+1.87*stroke.heels)
      const reachLeg=rest*(-tread*.65+.187*a)+crawl*(.17*sin(kick)-.058)+pair*(.061-.93*stroke.heels+.139*stroke.close)
      const openLeg=.047+swim*(.252*rest+pair*(.389*stroke.spread-.048)-.006*crawl)
      thigh.rotation.set(-knee*.5-a*(.486+.316*run)*gait-jump*(s===1?.81:-.32)+swim*reachLeg,-s*swim*pair*.338*stroke.turn,s*openLeg)
      shin.rotation.set(knee+swim*fold,0,0)
      const point=rest*(.24-.31*tread)+crawl*(1.096+.095*sin(kick-1.4))+pair*(1.032-1.215*stroke.turn)
      foot.rotation.set(-knee*.62+.32*a*gait+swim*point,s*swim*pair*.75*stroke.turn,0)
      arm.position.y=.405
      arm.rotation.set(0,0,s*(.095+.021*breath+(.38-.168*flight)*jump+.091*climb+guest*.041+.23*land))
      arm.rotation.x=.143+.079*shift*s+a*.438*(gait-bound)-climb*(1.64+.32*a)-.68*reach+(.124-.24*flight)*jump+s*brace*(.914+.18*flight)
      arm.rotation.x+=s*leading*.5*push
      arm.rotation.z+=s*.34*balance
      // The rising forearm must clear the curve while turning face in.
      if(dome){
         arm.rotation.x+=2.33*climb*(1-climb)
         arm.rotation.z+=s*1.44*climb*(1-climb)
      }
      fore.rotation.set(-.322-.091*s*shift-.21*gait-.433*climb-(.52+.138*flight)*jump-.38*push,0,0)
      if(bound){
         // Drive the opposite elbow back, letting the other wrist
         // rise in front of the sternum. Forearms lag the upper arm.
         const pump=sin(stride+i*PI+.74)
         arm.rotation.x+=bound*(1.012*pump-.17)
         arm.rotation.y-=bound*s*(.14-.123*pump)
         arm.rotation.z+=bound*s*(.106+.074*pump)
         fore.rotation.x+=bound*(-1.034+.204*sin(stride+i*PI+.28))
         fore.rotation.z-=s*bound*.133
      }
      if(spread){
         const sweep=s*leading,reach=sin(wind+sweep*.91)
         arm.rotation.z+=s*spread*(.674+.311*reach)
         arm.rotation.x+=spread*(-.437-.619*sweep+.31*cos(wind-.67*sweep))
         fore.rotation.x+=spread*(.083-.214*reach)
      }
      if(ford){
         arm.rotation.z+=s*ford*(.717+.108*a)
         arm.rotation.x-=ford*(.34+.09*a)
         fore.rotation.x-=ford*(.763-.117*b)
      }
      const walking=(1-swim)*(1-climb)
      if(!guest&&walking>.001)strideLeg(sides[i],hip,root.scale.y,stride+i*PI,run,walking,move,jump,leading,flight,stepUp,mantle,ground,spread,rock,wade)
      if(swim*rest>0)treadKick(sides[i],stride+i*PI,swim*rest,swell?.clearance)
      if(swim>0)swimStroke(sides[i],stride,drive,swim,freestyle,lean,i*PI)
      if(recoil){
         const loaded=.5+.5*s*across
         const spread=1.07-.49*loaded
         arm.rotation.z+=s*spread*recoil*(1-.6*swim)
         arm.rotation.x+=recoil*(.42*forward+.21*s)+flinch*(.15-.35*loaded)
         fore.rotation.x-=recoil*(.48-.19*swim)
         if(swim){
            thigh.rotation.x+=recoil*(.21*s-.16*forward)
            shin.rotation.x+=.31*recoil*(1-loaded)
         }
      }
      if(hold)onStone(sides[i],hip,chest,root.scale.y,hold)
      if(guest){
        const accent=s>0?gesture:0
        const tap=s>0?reading*Math.max(0,sin(6.83*t+1.54*sin(4*t)))**3:0
        arm.rotation.set(-.13-.048*breath-.25*accent,.08*s,s*(.084+.07*accent))
        // Bring his hands together over the notebook-sized device.
        const dir=new T.Vector3(-s*((s<0?.694:.393)-.39*accent+.032*reading+.03*tap),.349+.046*s+.411*accent+.033*breath+.18*reading-.049*tap,.783-.081*s+.045*tap).normalize()
        const wrist=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),dir)
        fore.quaternion.copy(arm.quaternion).invert().multiply(wrist)
        fore.rotateY(-s*((s<0?.71:.51)+.32*accent))
        const forward=s===1
        thigh.rotation.set(forward?-.436:-.19,0,-s*.163)
        shin.rotation.set(forward?.275:.139,0,0)
        foot.rotation.set(forward?.28:-.038,s*.186,s*.147)
      }
   }
   {
     const slot=guest?4:0
     // References follow the final blend between walking and climbing.
     for(const [i,side] of sides.entries()){
       uniforms.thighs.value[slot/2+i]=side.thigh.quaternion
       uniforms.sleeves.value[slot+2*i]=side.arm.quaternion
       uniforms.sleeves.value[slot+2*i+1]=side.fore.quaternion
     }
   }
   const damp=uniforms.coat.value[3].w
   if(!guest)uniforms.squint.value=Math.min(1,flinch*1.18)
   for(const [i,lock] of locks.entries()){
     const delay=t-.019*i
     if(!lock.userData.loose){
        lock.rotation.x=.016*sin(2*stride+.21*i)*gait+.022*swim
        lock.rotation.z=.014*wave*gait+.031*turn
        continue
     }
     const out=.021*sin(delay*2.77+i)+.053*gait*sin(2*stride-.31*i)+(.226+.053*drive*sin(stride+i))*swim-.067*land+spread*(.23+.067*sin(wind*3+i))
     const side=.037*sin(delay*2.08+i*2.7)+(.067+.072*run)*gait*sin(step-i*.138)+.068*swim*roll+turn*.216
     const drag=1-.39*damp
     const swing=pendulums[i].move(t,out*drag+.086*bound-.186*forward*flinch,
        side*drag+.24*across*flinch,damp)
     lock.rotation.x=swing.x
     lock.rotation.z=swing.z
   }
 }
 pose()
 return {root,pose,sides,neck,hip,chest,settle}
}
