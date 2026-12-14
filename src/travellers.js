// The joint origin is the hip. Local +Z is forward. Garments are lofted
// around the body, with separate cuffs, piping, lapels, repairs and hair ornaments.
import * as T from '../vendor/three.module.min.js'
import {Surface,profile,blend} from './natural.js'
import {stem} from './botany.js'
import {materials} from './light.js'
import {ease,swimStroke,onStone,strideLeg} from './motion.js'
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
 const N=(rows.length-1)*3,ring=Array.from({length:N+1},(_,j)=>section(rows,j/N))
 g.grid(N,sides,(u,t)=>{
   const a=u*tau,[y,w,d,z,x]=ring[Math.round(t*N)]
   const pleat=sin(a*11+2.73*t+.62*sin(13*t+3*a))*.49+sin(a*6+sin(t*9))*.433+.32*sin(t*44.+5*sin(2*a+t))
   const f=1.+fold*pleat
   const col=typeof color==='function'?color(u,t):color
   return [[x+w*f*curved(sin(a),exponent),y+fold*.041*cos(a*7),z+d*f*curved(cos(a),exponent)],shade(col,.925+1.23*fold*pleat+.07*t),[u,t]]
 },true)
}
function patch(g,at,c,rows=10,cols=15){
 g.grid(rows,cols,(u,t)=>[at(u,t),typeof c==='function'?c(u,t):c,[u,t]])
}
function part(parent,g,x=0,y=0,z=0){
 const obj=new T.Mesh(g instanceof Surface?g.geometry():g,materials.traveller)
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
 let offset=0
 return [0,1].map(()=>{
   const n=view.getUint32(offset,true),k=view.getUint32(offset+4,true);offset+=8
   const geometry=new T.BufferGeometry(),v=new Float32Array(n*3)
   for(let j=0;j<v.length;j++,offset+=2)v[j]=view.getInt16(offset,true)*.0000106
   geometry.setAttribute('position',new T.BufferAttribute(v,3))
   geometry.setAttribute('color',new T.BufferAttribute(new Uint8Array(b,offset,n*3),3,true));offset+=3*n
   geometry.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(offset,offset+2*k)),1));offset+=2*k
   geometry.computeVertexNormals()
   return geometry
 })
}
const wool=[.11,.136,.184],linen=[.981,.975,.949],flax=[.51,.49,.452],ash=[.319,.331,.327]
const olive=[.758,.593,.419],skin=[.592,.319,.206],thread=[.681,.662,.626]
function torso(guest){
 const g=new Surface(),fabric=guest?wool:flax
 loft(g,[[-.029,.143,.105],[.071,.167,.124],[.161,.141,.102],[.256,.158,.117],[.371,.187,.132],[.435,.204,.111],[.468,.137,.088],[.496,.073,.068]],
   guest?fabric:(u,t)=>shade(fabric,.973+.067*sin(18*u+11*t)+.047*cos(42*u+12*t)),guest?.018:.078,.89,56)
 loft(g,[[.391,.071,.063],[.535,.063,.062],[.596,.058,.055]],guest?olive:skin)
 // Standing collar and two turned points. The visitor's lapels and the
 // folded edges of the fisherman's shirt have quite different profiles.
 loft(g,[[.435,.11,.09],[.486,.082,.084],[.511,.077,.076]],guest?linen:ash,.017)
 const front=(u,t)=>[(u-.5)*(.014+.151*t),.153+.336*t,.111+.044*sin(t*PI)-.019*t]
 patch(g,front,guest?linen:flax)
 for(const s of [-1,1]){
   patch(g,(u,t)=>[s*(.016+.067*u+.028*t),.508-.083*t+.017*u,.092-.032*u+.043*t],guest?linen:ash)
   if(guest){
     const lapel=(u,t)=>[s*(.006+.077*t+u*(.016+.06*t)+.02*sin(t*3)),.184+.297*t-.032*u,.125+.042*sin(PI*t)-.047*u*t-.006*t]
     patch(g,lapel,[.182,.209,.258])
     wire(g,t=>lapel(1,t),.0022,wool)
     patch(g,(u,t)=>[s*(.071+.086*u),.151+.026*t,.124-.045*u],wool)
   }else{
     wire(g,t=>[s*.116*t,.432-.188*t,.108+.025*sin(t*PI)],.0022,ash)
   }
 }
 if(guest){
   for(let j=0;j<2;j++)oval(g,.004,.086+.072*j,.131,.007,.007,.003,sole,9)
   patch(g,(u,v)=>[.086+.067*u,.334+.009*v+.008*u,.126-.038*u],ash)
 }else{
   for(let j=0;j<5;j++)oval(g,.005,.125+.067*j,.131+.012*sin(j),.005,.005,.004,thread,8)
   // A slightly darker rectangle of cloth darned into the left shoulder.
   const repair=(u,v)=>[.012+.118*u,.301+.102*v-.018*u,-.146+.038*u*u+.009*v]
   patch(g,repair,blend(ash,flax,.52))
   for(let i=0;i<4;i++)seam(g,t=>i<2?repair(t,i):repair(i-2,t),thread,15)
   for(let j=0;j<21;j++){
      const a=j*.33
      const p=[.154*sin(a),-.019+.017*sin(17*a),.113*cos(a)]
      cord(g,[p,[p[0]+.005,p[1]-.013-.024*sin(14*j)**2,p[2]]],.0017,thread,.0004)
   }
 }
 return g
}
function adorn(neck){
 const glasses=new Surface()
 for(const s of [-1,1]){
   const frame=[.133,.115,.102],repair=s>0?[.548,.366,.213]:[.258,.312,.121]
   wire(glasses,t=>[s*(.035+.028*curved(cos(t*tau),.67)),.105+.019*curved(sin(t*tau),.67),.127-.005*cos(t*tau)],.0023,frame,32)
   cord(glasses,[[s*.062,.111,.123],[s*.078,.114,.061],[s*.082,.117,-.006],[s*.08,.103,-.027]],.0024,frame)
   wire(glasses,t=>[s*(.072+.009*t+.005*sin(52*t)),.113+.005*cos(52*t),.086-.073*t],.0021,repair,48)
   patch(glasses,(u,t)=>[s*(.082+.006*sin(t*5)+.008*u),.111-t*(s>0?.073:.111),.032+.017*sin(7*t)+u*.004],repair)
 }
 wire(glasses,t=>[(t-.5)*.017,.108+.003*sin(PI*t),.135-.006*cos(PI*2*t)],.0022,sole)
 part(neck,glasses)
 const locks=[]
 for(let j=0;j<17;j++){
   const g=new Surface(),a=(j-8)*.181,h=.182+.143*(.5+.5*cos(27.3*j)),r=.089+.014*cos(j*6.71)
   const curl=t=>{
     const theta=28*t+2.27*j+sin(t*9.2+j)
     const arc=a+.122*sin(t*7+j)
     const u=sin(arc),v=cos(arc)
     return [u*(r+.035*t)+.012*cos(theta),.175-h*t+.012*sin(theta*.71),
        -.027-v*(r+.065*t)-.011*sin(theta)-.027*t*t]
   }
   const umber=shade([.133,.084,.061],1+.28*cos(j))
   wire(g,curl,.016,umber,39)
   for(let k=0;k<2;k++)wire(g,t=>{
     const [x,y,z]=curl(t)
     return [x+.014*cos(t*34+k*3),y+.009*sin(t*34+k*3),z-.011]
   },.0043,shade(umber,1.6),37)
   const [x,y,z]=curl(.64+.26*sin(18*j))
   const coral=[.857,.231,.089],pearl=[.966,.908,.746]
   if(j%4===0){
     for(let k=0;k<3;k++)oval(g,x+.006*sin(k*3),y-.013*k,z-.021,.009,.008,.008,k===1?pearl:coral,9)
   }else if(j%4===1){
     // A ribbed cockle with a small pierced umbo
     patch(g,(u,t)=>{
       const b=(u-.5)*2.14
       return [x+.033*t*sin(b),y-.039*t*cos(b),z-.018-.009*sin(PI*t)-.003*cos(51*u)*t]
     },thread,7,24)
   }else if(j%4===2){
     cord(g,[[x,y,z-.017],[x+.006,y-.042,z-.024]],.0022,pearl)
     for(let i=0;i<5;i++)for(const s of [-1,1])cord(g,[[x+i*.001,y-i*.007,z-.018-i*.001],[x+s*(.018-.002*i),y-i*.008-.009,z-.022]],.0018,pearl,.0005)
   }else oval(g,x,y,z-.016,.011,.014,.009,j===7?pearl:[.448,.532,.513],9)
   locks.push(part(neck,g))
 }
 return locks
}
function limbs(parent,side,guest){
 const arm=joint(parent,side*.214,.405),fore=joint(arm,0,-.308),sleeve=new Surface(),cuff=new Surface()
 loft(sleeve,[[-.34,.052,.057],[-.294,.076,.08],[-.249,.082,.08],[-.142,.075,.079],[-.036,.092,.086],[.027,.083,.081],[.073,.009,.01]],guest?wool:flax,guest?.021:.084)
 loft(cuff,[[-.265,.038,.037],[-.191,.047,.05],[-.122,.061,.059],[-.066,.075,.078],[.005,.059,.056],[.03,.012,.012]],guest?wool:flax,guest?.024:.092)
 loft(cuff,[[-.277,.044,.048],[-.234,.049,.054]],guest?linen:ash,.027)
 if(!guest)for(let j=0;j<5;j++)wire(cuff,t=>[.049*sin(t*4+j),-.257+.033*t,.053*cos(t*4+j)],.0013,thread,8)
 const hand=guest?olive:skin
 oval(cuff,0,-.303,0,.034,.072,.046,hand)
 for(let i=0;i<4;i++){
   const z=(i-1.5)*.019
   cord(cuff,[[0,-.336,z],[0,-.378,z],[-side*.018,-.406+.006*abs(i-2),z],[-side*.04,-.409+.006*abs(i-2),z]],.011,hand,.0074)
 }
 cord(cuff,[[-side*.018,-.287,.03],[-side*.032,-.316,.053],[-side*.041,-.352,.044]],.017,hand,.01)
 part(arm,sleeve);part(fore,cuff)
 return {arm,fore}
}
function legs(parent,s,guest){
 const thigh=joint(parent,s*.101),shin=joint(thigh,0,-.433),foot=joint(shin,0,-.427)
 const trouser=new Surface(),leg=new Surface(),boot=new Surface()
 loft(trouser,[[-.49,.061,.063],[-.424,.078,.086],[-.363,.091,.095],[-.21,.096,.109],[-.04,.113,.125],[.041,.082,.09]],guest?wool:ash,guest?.019:.058)
 loft(leg,[[-.436,.049,.051],[-.318,.052,.059],[-.2,.069,.081],[-.091,.074,.076],[.012,.077,.078],[.05,.02,.019]],guest?wool:ash,guest?.016:.063)
 loft(leg,[[-.395,.065,.074],[-.341,.068,.077],[-.29,.067,.068],[-.172,.074,.084]],guest?wool:ash,.038)
 if(!guest)for(let j=0;j<10;j++){
   const a=.63*j
   wire(leg,t=>[.062*sin(a),-.392-.027*t*(1+.71*sin(2*j)),.072*cos(a)],.0017,thread,5)
 }
 const shoe=guest?sole:[.138,.427,.474]
 loft(boot,[[-.073,.065,.143,.063],[-.047,.068,.142,.066],[-.02,.064,.122,.054],[.024,.053,.071],[.044,.047,.056]],shoe,.017,.76)
 loft(boot,[[-.097,.069,.144,.063],[-.093,.073,.148,.063],[-.068,.073,.148,.063],[-.06,.069,.142,.063]],guest?sole:linen,.006,.79)
 for(let j=0;j<5;j++)for(const side of [-1,1]){
   const y=.036-j*.011,z=.052+j*.022
   cord(boot,[[side*.034,y,z],[0,y+.004,z+.011],[-side*.034,y-.008,z+.022]],.0024,guest?sole:linen)
 }
 part(thigh,trouser);part(shin,leg);part(foot,boot)
 return {thigh,shin,foot}
}
export function traveller(scene,face,guest=false){
 const root=joint(scene),hip=joint(root),chest=joint(hip),neck=joint(chest,0,.532,.011)
 part(neck,face,0,.004,.019)
 // The nape and crown are the nearest surfaces in the walking camera.
 // Layer locks over the portrait and comb a few individual strands into each.
 if(!guest){
   const cap=new Surface()
   for(let j=-9;j<=9;j++){
     const k=j/9,tone=.93+.137*cos(8*j)
     function lock(t,index){
       const a=k*1.17+.146*sin(5*t+1.6*k)+.053*sin(j*3+11*t)+index*.057
       const b=1.31-2.42*t+.076*sin(j*4.81)*t
       const r=.092+.0022*cos(11*t+j)+index*index*.006
       return [r*.97*sin(a)*cos(b),.158+r*sin(b),-.008-r*1.036*cos(a)*cos(b)]
     }
     wire(cap,t=>lock(t,0),.0091,shade([.141,.082,.064],tone),16)
     for(const side of [-1,1])wire(cap,t=>lock(t,side),.0028,shade([.214,.134,.091],tone),17)
   }
   part(neck,cap)
 }
 part(chest,torso(guest))
 const locks=guest?[]:adorn(neck)
 root.scale.setScalar(guest?1.075:1.046)
 if(guest){
   const tails=new Surface()
   loft(tails,[[-.148,.211,.152],[-.052,.197,.148],[.056,.182,.14],[.12,.165,.123]],wool,.022,.83,48)
   part(hip,tails)
 }
 const sides=[-1,1].map(s=>({s,...limbs(chest,s,guest),...legs(hip,s,guest)}))
 function pose({time:t=0,study=0,curve=0,rail=false,dome=false,corbel=false,stride=0,speed=0,climb=0,swim=0,jump=0,leading=-1,velocity=0,stepUp,ground,speak=0,turn=0,reach=0,land=0,wallY=root.position.y,course=wallY,top=24,gap=.39,lateral=0,mantle=0,waterline=1.214,swell,swimPace=speed}={}){
   const run=Math.min(1,Math.max(0,(speed-3)/3.6)),move=Math.min(1,speed/1.9)
   const gait=move*(1-swim)*(1-climb)*(1-jump)
   const step=stride-.147*sin(2*stride),wave=sin(step)
   const breath=sin(t*2.24+.31*sin(.732*t))+.19*sin(4.33*t)
   const shift=(1-move)*(1-climb)*(1-swim)*Math.tanh(2.6*sin(t*.667+.67*cos(t*.319)))
   const gesture=speak*Math.max(0,sin(t*2.1+1.32*sin(t*.876)))**2
   const impact=Math.max(0,-cos(2*stride-.31))**4
   const drive=ease(swimPace/1.74),roll=drive*sin(stride-.54),rise=.5+.5*sin(4*PI*course)
   const floatY=(waterline-.469+.376*drive-.112*sin(PI*drive)+.034*sin(stride*2-.63))/root.scale.y
   const flight=Math.tanh(.31*velocity),brace=jump*leading
   // Once the drop outlasts a normal jump, spread the arms for
   // balance. The leading shoulder opens first, the hips counter it,
   // and the feet come back under the body before contact.
   const spread=jump*ease((-velocity-5.08)/5.77)
   const wind=-velocity*.428
   const rock=spread*sin(wind+.42*sin(.81*wind))
   const stand=.95+.004*breath-(.013+.079*wave*wave+.009*impact-.042*run*cos(2*stride-2.04))*gait-(.08-.034*flight)*jump-.16*land
   hip.position.y=stand*(1-swim-climb)+floatY*swim+(.908+.041*rise-.17*reach)*climb
   hip.position.x=.026*shift+.032*gait*cos(step)+.067*sin(tau*course)*climb
   hip.position.z=-.037*climb+.075*reach
   hip.rotation.set(swim*(.19+1.122*drive)+climb*.043-jump*.052,.117*wave*gait+.167*roll*swim-.14*brace,.049*cos(stride)*gait+.057*sin(tau*course)*climb+.061*brace)
   chest.rotation.set(.041+.14*run*gait+(.18+.12*flight)*jump+.24*land+.144*climb+.46*reach-.029*swim+.014*breath,-.273*wave*gait+.19*sin(course*tau)*climb+.227*roll*swim+.297*brace,.011*sin(t*1.32)-.046*shift-turn*.56-.089*brace)
   neck.rotation.set(-.034-.106*run-.18*swim-.903*drive*swim-.36*climb+.038*breath+.087*gesture+.066*land,turn+.067*Math.tanh(5.7*sin(.853*t+.44*sin(t*1.6)))+.092*wave*gait+.48*swim*drive*Math.max(0,-roll)**3,-.061*sin(t*1.45))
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
   if(swell&&swim){
     const slope=swim*drive*swell.pitch
     hip.rotation.x-=slope
     hip.rotation.y+=swim*drive*swell.roll
     neck.rotation.x+=.73*slope
     neck.rotation.y-=.48*swim*drive*swell.roll
   }
   if(study){
     chest.rotation.x-=.096*study
     chest.rotation.y+=.36*study
     neck.rotation.y+=.76*study
     neck.rotation.x-=.38*study
   }
   // The empty plinth is 1.40 m high. Keep his weight on the stone
   // while he turns to look at the person addressing him.
   if(guest){
     hip.position.set(.012,.927+.002*breath,0)
     hip.rotation.set(0,0,.021)
     chest.rotation.set(-.25+.004*breath,.03,-.016)
     neck.rotation.set(.316+.022*breath+.089*gesture,turn+.044*sin(t*.82),-.072)
   }
   const push=stepUp?sin(PI*ease(mantle/.77)):0
   if(stepUp){
      hip.position.y-=push*(.04+.22*stepUp.lift)
      hip.position.x-=leading*.05*sin(tau*mantle)
      chest.rotation.x+=push*.29
      chest.rotation.y+=leading*.136*push
   }
   const hold=climb>0&&{y:wallY,course,top,distance:gap,weight:climb,v:lateral,mantle,curve,rail,corbel,dome}
   for(const [i,{s,arm,fore,thigh,shin,foot}] of sides.entries()){
      const phase=step+i*PI,a=sin(phase),b=cos(phase),lift=Math.max(0,b)
      const kick=3*stride+i*PI
      const knee=.62*land+(.15+.13*run+lift*(.68+.77*run))*gait+.105*(1-gait)+jump*(s===1?.42:1.14)+swim*((.55+.26*a)*(1-drive)+drive*(.12+.119*cos(kick-.7)))
      thigh.rotation.set(-knee*.5-a*(.486+.316*run)*gait-jump*(s===1?.81:-.32)+swim*(.146*sin(kick)*drive+.232*a*(1-drive)),0,s*(.047+(.284-.247*drive)*swim))
      shin.rotation.set(knee,0,0)
      foot.rotation.set(-knee*.62+.32*a*gait+swim*(.33+.81*drive+.095*sin(kick-1.4)),0,0)
      arm.position.y=.405
      arm.rotation.set(0,0,s*(.132+.036*breath+(.38-.168*flight)*jump+.091*climb+guest*.041+.23*land))
      arm.rotation.x=.143+a*(.438+.34*run)*gait+run*.363*gait-climb*(1.64+.32*a)-.68*reach+(.124-.24*flight)*jump+s*brace*(.914+.18*flight)
      arm.rotation.x+=s*leading*.5*push
      arm.rotation.z+=s*.34*balance
      // The rising forearm must clear the curve while turning face in.
      if(dome){
         arm.rotation.x+=2.33*climb*(1-climb)
         arm.rotation.z+=s*1.44*climb*(1-climb)
      }
      fore.rotation.set(-.247-.21*gait-.81*run*gait-.433*climb-(.52+.138*flight)*jump-.38*push,0,0)
      if(spread){
         const sweep=s*leading,reach=sin(wind+sweep*.91)
         arm.rotation.z+=s*spread*(.674+.311*reach)
         arm.rotation.x+=spread*(-.437-.619*sweep+.31*cos(wind-.67*sweep))
         fore.rotation.x+=spread*(.083-.214*reach)
      }
      const walking=(1-swim)*(1-climb)
      if(!guest&&walking>.001)strideLeg(sides[i],hip,root.scale.y,stride+i*PI,run,walking,move,jump,leading,flight,stepUp,mantle,ground,spread,rock)
      if(swim>0)swimStroke(sides[i],stride+i*PI,drive,swim)
      if(hold)onStone(sides[i],hip,chest,root.scale.y,hold)
      if(guest){
        const talking=s===-1?gesture:0
        arm.rotation.set(2.023,0,s*.345)
        fore.rotation.set(-2.493-.712*talking,.034*s,s*.553)
        const forward=s===1
        thigh.rotation.set(forward?-.338:-.076,0,-s*.163)
        shin.rotation.set(forward?.203:.094,0,0)
        foot.rotation.set(forward?-.083:-.018,s*.186,s*.147)
      }
   }
   for(const [i,lock] of locks.entries()){
     const delay=t-.027*i
     lock.rotation.x=.021*sin(delay*2.77+i)+.053*gait*sin(2*stride-.31*i)+.22*swim-.067*land+spread*(.23+.067*sin(wind*3+i))
     lock.rotation.z=.037*sin(delay*2.08+i*2.7)+.084*gait*sin(step-i*.138)+turn*.216
   }
 }
 pose()
 return {root,pose,sides,neck,hip,chest}
}
