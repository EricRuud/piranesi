// The joint origin is the hip. Local +Z is forward. Garments are lofted
// around the body, with separate cuffs, piping, skirt, pack and scarf.
import * as T from '../vendor/three.module.min.js'
import {Surface,profile,blend} from './natural.js'
import {stem} from './botany.js'
import {materials} from './light.js'
const {PI,sin,cos,pow,abs}=Math, tau=2*PI
const brass=[.926,.662,.219],old=[.38,.193,.092],hide=[.219,.117,.085],sole=[.108,.075,.062]
const canvas=[.822,.728,.546],storm=[.123,.287,.301],deep=[.084,.178,.191],saffron=[.903,.478,.104]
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
function pack(){
 const g=new Surface()
 loft(g,[[.041,.001,.001],[.046,.128,.061],[.06,.165,.081],[.098,.169,.088],[.259,.17,.085],[.299,.155,.068],[.31,0,0]],old,.047,.334,56)
 const flap=(u,v)=>{
   const x=2*u-1
   return [.17*x,.186+.044*x*x+.131*v,-.099+.023*pow(x,8)+.018*v+.002*cos(9*u+6*v)]
 }
 patch(g,flap,blend(old,canvas,.137))
 wire(g,t=>flap(t,0),.005,hide)
 seam(g,t=>flap(t,.057),canvas,44)
 for(const s of [-1,1]){
   const x=s*.103
   patch(g,(u,v)=>[x+(u-.5)*.032,.068+.252*v,-.096-.009*sin(v*PI)],hide)
   wire(g,t=>[x+.021*curved(cos(tau*t),.36),.184+.019*curved(sin(tau*t),.36),-.11],.0027,brass)
   oval(g,x,.119,-.105,.004,.004,.003,brass)
 }
 // A rolled chart, bound twice. Visible spiral of paper at both ends.
 const roll=[.672,.562,.402]
 for(let j=0;j<3;j++)patch(g,(u,v)=>{
    const a=tau*u,r=.041+.005*j
    return [.421*(v-.5),.345+r*sin(a)+v*.021,-.013+r*cos(a)]
 },shade(roll,1.+j*.117),14,32)
 for(const s of [-1,1]){
   wire(g,t=>[s*.211,.355+s*.0105+.05*t*sin(t*23),-.013+.05*t*cos(t*23)],.006,roll,56)
   wire(g,t=>[s*.129,.355+s*.007+.053*sin(tau*t),-.013+.053*cos(tau*t)],.009,hide)
 }
 // Brass wind rose set into the clasp.
 const hub=[0,.241,-.103]
 oval(g,...hub,.036,.036,.006,brass,24)
 oval(g,0,.241,-.109,.031,.031,.004,deep,24)
 for(let j=0;j<8;j++){
   const a=j*PI/4,r=j%2?.021:.03
   cord(g,[[0,.241,-.114],[sin(a)*r,.241+cos(a)*r,-.114]],.005,brass,.0006)
 }
 return g
}
function torso(guest){
 const g=new Surface(),cloth=guest?[.59,.179,.105]:storm,scarf=guest?[.221,.399,.382]:saffron
 loft(g,[[-.072,.127,.087],[.012,.182,.128],[.135,.161,.101],[.21,.17,.123],[.344,.207,.148],[.442,.226,.123],[.501,.137,.095],[.529,.064,.063]],cloth,.061, .86,58)
 loft(g,[[-.015,.175,.133],[.009,.192,.142],[.137,.167,.119],[.186,.174,.126]],guest?[.502,.152,.102]:deep,.035)
 loft(g,[[.055,.191,.14],[.115,.185,.136]],hide,.017)
 for(const y of [.055,.111])wire(g,t=>[.19*sin(tau*t),y,.142*cos(tau*t)],.003,old)
 oval(g,0,.088,.144,.038,.029,.01,brass)
 for(let j=0;j<5;j++)oval(g,0,.184+.055*j,.137+.017*sin(.62*j),.006,.006,.005,brass)
 loft(g,[[.419,.072,.061],[.546,.067,.065],[.601,.061,.06]],guest?[.677,.421,.312]:[.55,.282,.174])
 for(const s of [-1,1]){
   const strap=(u,t)=>[s*(.145+.044*(u-.5)+.013*sin(t*PI)),.184+.323*sin(t*PI),.144*cos(t*PI)]
   patch(g,strap,old,28,6)
   wire(g,t=>strap(.061,t),.002,canvas)
   wire(g,t=>strap(.939,t),.002,hide)
 }
 if(guest){
   loft(g,[[.304,.269,.193],[.36,.276,.182],[.443,.254,.16],[.49,.201,.131],[.536,.104,.094]],deep,.079)
   for(const y of [.316,.333])wire(g,t=>[.278*sin(tau*t),y+.005*sin(tau*t*9),.201*cos(tau*t)],.003,brass)
   wire(g,t=>[.187*(2*t-1),.445-.163*sin(t*PI),.1+.108*sin(t*PI)],.003,brass)
   oval(g,0,.262,.208,.032,.041,.008,brass)
   oval(g,0,.262,.217,.022,.027,.007,storm)
 }
 for(let j=0;j<4;j++){
   const r=.176-.019*j,h=.461+.028*j
   loft(g,[[h-.019,r*.969,r*.911],[h,r,r*.971],[h+.024,r*.913,r*.872],[h+.031,.065,.062]],shade(scarf,.74+.095*j),.085,1,52)
   wire(g,t=>[r*sin(tau*t),h+.004*cos(t*12),r*.977*cos(tau*t)],.0028,j===2?canvas:scarf)
 }
 return g
}
function limbs(parent,side,guest){
 const arm=joint(parent,side*.214,.405),fore=joint(arm,0,-.308),sleeve=new Surface(),cuff=new Surface()
 loft(sleeve,[[-.34,.052,.057],[-.294,.076,.08],[-.249,.082,.08],[-.142,.075,.079],[-.036,.092,.086],[.027,.083,.081],[.073,.009,.01]],guest?[.568,.214,.121]:storm,.084)
 loft(cuff,[[-.265,.038,.037],[-.191,.047,.05],[-.122,.061,.059],[-.066,.075,.078],[.005,.059,.056],[.03,.012,.012]],canvas,.097)
 loft(cuff,[[-.268,.042,.044],[-.228,.048,.049],[-.111,.067,.066]],old,.033)
 for(let j=0;j<3;j++)loft(cuff,[[-.251+j*.053,.051+j*.009,.051+j*.009],[-.24+j*.053,.051+j*.009,.051+j*.009]],j===1?hide:brass)
 const hand=guest?[.715,.432,.293]:[.553,.288,.183]
 oval(cuff,0,-.303,0,.034,.072,.046,hand)
 for(let i=0;i<4;i++){
   const z=(i-1.5)*.019
   cord(cuff,[[0,-.336,z],[0,-.378,z],[-side*.018,-.406+.006*abs(i-2),z],[-side*.04,-.409+.006*abs(i-2),z]],.011,hand,.0074)
 }
 cord(cuff,[[-side*.018,-.287,.03],[-side*.032,-.316,.053],[-side*.041,-.352,.044]],.017,hand,.01)
 part(arm,sleeve);part(fore,cuff)
 return {arm,fore}
}
function legs(parent,s){
 const thigh=joint(parent,s*.101),shin=joint(thigh,0,-.433),foot=joint(shin,0,-.427)
 const trouser=new Surface(),leg=new Surface(),boot=new Surface()
 loft(trouser,[[-.49,.061,.063],[-.424,.078,.086],[-.363,.091,.095],[-.21,.096,.109],[-.04,.113,.125],[.041,.082,.09]],deep,.078)
 loft(leg,[[-.436,.049,.051],[-.318,.052,.059],[-.2,.069,.081],[-.091,.074,.076],[.012,.077,.078],[.05,.02,.019]],hide,.05)
 loft(leg,[[-.317,.062,.064],[-.19,.078,.086],[-.102,.087,.088]],canvas,.071)
 wire(leg,t=>[(.063+.021*t)*sin(35*t),-.314+.207*t,(.069+.023*t)*cos(35*t)],.006,old,74)
 loft(boot,[[-.084,.071,.139,.061],[-.055,.076,.141,.064],[-.018,.069,.119,.053],[.027,.055,.06],[.061,.05,.056]],old,.019,.73)
 loft(boot,[[-.099,.069,.139,.063],[-.077,.076,.143,.063]],sole,.01,.76)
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
 const equipment=guest?null:part(chest,pack(),0,.013,-.146)
 const skirt=new Surface()
 loft(skirt,[[-.151,.246,.188],[-.065,.232,.172],[.028,.212,.157],[.057,.19,.129]],guest?[.502,.152,.102]:storm,.085,.87,50)
 part(hip,skirt)
 const tassels=[]
 for(const s of [-1,1]){
   const g=new Surface()
   patch(g,(u,v)=>[s*(.038+.145*u+.054*v),-.137-v*(guest?.49:.28)+.08*u,-.148+.064*u-.053*v+.017*sin(9*u+v*2)],
     (u,v)=>v>.917||u>.956?old:guest?[.561,.193,.136]:storm,24,20)
   tassels.push(part(hip,g))
 }
 // Short joint chain carries the loose end of the windblown neckcloth.
 let pivot=joint(chest,.092,.498,-.115)
 const cloth=[]
 for(let i=0;i<7;i++){
   const g=new Surface()
   patch(g,(u,t)=>[(u-.5)*(.097+i*.004),-.089*t+.005,-.01*sin(u*7+i*.55)-.006*t],(u,t)=>{
     if(u<.062||u>.938||i===6&&t>.47&&t<.71)return canvas
     return shade(guest?storm:saffron,.87+.112*cos(u*8))
   },6,20)
   if(i===6)for(let j=0;j<13;j++){
      const x=(j-6)*.0092,y=-.111+.009*sin(j*14),z=-.01*sin(j*.57+3.3)-.006
      cord(g,[[x,-.077,z],[x+.001,-.091,z],[x+.004*sin(j),y,z-.005]],.0029,j%3?saffron:canvas,.0017)
   }
   cloth.push(pivot);part(pivot,g)
   pivot=joint(pivot,0,-.079,-.006)
 }
 const sides=[-1,1].map(s=>({s,...limbs(chest,s,guest),...legs(hip,s)}))
 function pose({time:t=0,stride=0,speed=0,climb=0,swim=0,jump=0,speak=0,turn=0,reach=0,land=0}={}){
   const run=Math.min(1,Math.max(0,(speed-3)/3.6)),move=Math.min(1,speed/1.9)
   const gait=move*(1-swim)*(1-climb)*(1-jump)
   const step=stride-.147*sin(2*stride),wave=sin(step)
   const breath=sin(t*2.24+.31*sin(.732*t))+.19*sin(4.33*t)
   const shift=(1-move)*(1-climb)*(1-swim)*Math.tanh(2.6*sin(t*.667+.67*cos(t*.319)))
   const gesture=speak*Math.max(0,sin(t*2.1+1.32*sin(t*.876)))**2
   const impact=Math.max(0,cos(2*stride-.31))**4
   hip.position.y=.948+.004*breath-(.036*wave*wave+.022*impact)*gait-.085*climb-.102*jump-.102*swim-.093*land
   hip.position.x=.026*shift+.02*gait*cos(step)+.05*wave*climb
   hip.rotation.set(swim*.94+climb*.13-jump*.15,.095*wave*gait,.034*cos(stride)*gait+.065*wave*climb)
   chest.rotation.set(.046+.193*run*gait+.11*jump-.38*swim+.017*breath,-.239*wave*gait+.12*wave*climb,.011*sin(t*1.32)-.046*shift-turn*.71)
   neck.rotation.set(-.034-.113*run-.65*swim-.31*climb+.046*breath+.087*gesture+.066*land,turn+.067*Math.tanh(5.7*sin(.853*t+.44*sin(t*1.6)))+.131*wave*gait,-.061*sin(t*1.45))
   if(equipment)equipment.rotation.x=.042+.067*gait*cos(2*stride-.74)+.092*land+.037*climb
   for(const [i,{s,arm,fore,thigh,shin,foot}] of sides.entries()){
      const phase=step+i*PI,a=sin(phase),b=cos(phase),lift=Math.max(0,b)
      const knee=.62*land+(.15+.13*run+lift*(.68+.77*run))*gait+.105*(1-gait)+climb*(.83+.51*a)+jump*(s===1?.42:1.14)+swim*(.18+.18*a)
      thigh.rotation.x=-knee*.5-a*(.486+.316*run)*gait-climb*(.68+.29*a)-jump*(s===1?.81:-.32)+swim*a*.37
      thigh.rotation.z=s*(.047+.116*climb+.091*swim)
      shin.rotation.x=knee
      foot.rotation.x=-knee*.62+.32*a*gait+.55*swim+climb*.17
      arm.rotation.z=s*(.132+.036*breath+.185*jump+.091*climb+.89*swim+guest*.077)
      arm.rotation.x=.143+a*(.438+.34*run)*gait+run*.363*gait-climb*(2.16+.69*a)-.97*reach-.44*jump+s*jump*.69+swim*(.163+1.6*cos(step+s*PI*.5))
      fore.rotation.x=-.247-.21*gait-.54*run*gait-.433*climb-.324*jump-.53*swim
      if(guest&&s===-1){fore.rotation.x-=.418+speak*.16+.76*gesture;arm.rotation.x-=speak*.17+.246*gesture;arm.rotation.z-=.127*gesture}
      tassels[i].rotation.x=.164+.229*gait*(1-a)+.177*climb+.195*swim
   }
   for(const [i,p] of cloth.entries()){
     const delay=t-i*.073,wind=.53*sin(delay*1.58)+.32*cos(2.963*delay)+.18*sin(4.341*delay)
     p.rotation.x=i===0?.888+move*.37:-.167+.124*wind+.104*move+.058*move*sin(step*2-i*.87)
     p.rotation.z=i===0?.45+.108*wind:.103*sin(delay*4.3-i*.45)+.097*wind-turn*.28
     p.rotation.y=.156*cos(delay*3.11-i*.51)+.058*move*sin(step-i*.69)
   }
 }
 pose()
 return {root,pose}
}
