// Polished shingle and the small things left by the ebbing water.
import {Surface,blend,profile} from './natural.js'
import {stem} from './botany.js'
const {PI,sin,cos,pow,abs,sqrt}=Math,tau=PI*2
const honey=[.714,.492,.277],chalk=[1.,.923,.817],rust=[.829,.318,.129]
const cord=[.231,.168,.109],sage=[.381,.421,.296],linen=[.778,.72,.579]
const round=x=>Math.sign(x)*pow(abs(x),.48)
function starfish(){
 const g=new Surface()
 for(let i=0;i<5;i++){
   const shape=[[0,.211,.163],[.22,.186,.148],[.48,.138,.115],[.795,.074,.074],[1,.007,.016]]
   const at=(t,u,h)=>{
     const a=i*tau/5+.128*sin(i*8)*t*t
     const [rx,ry]=profile(shape,t)
     const d=t*(.82+.239*cos(i*13.3))+.083
     const x=rx*sin(u*tau),y=ry*cos(u*tau)+ry*.481+.028+h+.032*sin(11*t+i)
     return [d*sin(a)+x*cos(a),y,d*cos(a)-x*sin(a)]
   }
   g.grid(14,10,(u,v)=>[at(v,u,0),blend(rust,honey,.36*cos(u*tau)+.18*v),[-1,v]],true,true)
   for(let j=0;j<13;j++)for(let k=-1;k<=1;k++){
      const t=.067+j*.071
      const r=.023*(1.-t*.67)
      g.oval(at(t,.081*k,.0017),[r,r,r],blend(chalk,honey,.61),5)
   }
 }
 g.oval([0,.098,0],[.23,.191,.23],rust,14)
 return g.geometry()
}
function scallop(){
 const g=new Surface()
 for(const s of [-1,1]){
   g.grid(10,68,(u,t)=>{
      const a=(u-.5)*2.38,rib=.5+.5*cos(2*PI*16*u)
      const r=t*(1.+.038*rib)
      const camber=sin(PI*t*.934)*cos(a*.947)
      const y=.096+s*.21*camber+.025*t*rib+.042*t
      return [[r*sin(a),y,r*cos(a)-.433],blend(honey,chalk,.319+.341*rib+.153*cos(19*t)+.174*t),[-1,t]]
   },false,s===1)
 }
 return g.geometry()
}
function whelk(){
 const g=new Surface()
 g.grid(75,16,(u,v)=>{
   const a=20*v,t=1-v*.962,r=.57*t
   const b=tau*u,l=.393*t*(1.+.039*cos(25*a))
   const d=r+l*cos(b)
   return [[d*sin(a),.328+.827*v+.919*l*sin(b),d*cos(a)],
            blend(honey,chalk,.55+.23*cos(17*a)+.12*cos(3*b)),[-1,v]]
 },true)
 return g.geometry()
}
function pebble(j){
 const g=new Surface()
 g.grid(5,9,(u,v)=>{
    const a=tau*u,b=PI*(v-.5)*.998
    const r=cos(b)*(.941+.097*sin(a*3+j)+.083*cos(4*b+j))
    const y=sin(b)*(.61+.051*cos(3*a))+.159
    return [[r*sin(a),y,r*cos(a)*.71],blend([.382,.348,.3],chalk,.53+.47*sin(b)),[-1,v]]
 },true)
 return g.geometry()
}
let shore
export function strand({put,M,kind,rand}){
 shore??=[starfish(),scallop(),whelk(),pebble(1),pebble(2),pebble(3)]
 const full=kind==='beach'
 const shades=[0xd0c4a8,0x5d6961,0x837364,0xfffae4,0x7f99a0,0xc1ae99]
 const sizes=[.124,.085,.055]
 if(kind==='nest'){
   // Bands of stranded shells on the lower pavement, eight metres below
   // the nest. The broadest strandline lies beyond the bottom step.
   for(let j=0;j<650;j++){
     const x=rand()*26-13,t=rand()
     const z=-12.49+.84*sin(.74*x)+.38*cos(1.71*x)-2.33*t*t
     const size=.014+rand()**2*.103
     put(shore[3+j%3],M.botany,x,-7.999,z,size,size,size,shades[j%6],rand()*tau,rand()*.33,rand()*.28)
   }
   for(let j=0;j<69;j++){
     const x=rand()*16-8,z=-10.91-rand()*4.85
     const idx=j%8===0?0:1+j%2,r=sizes[idx]*(.83+.69*rand())
     put(shore[idx],M.botany,x,-7.992,z,r,r,r,0xffefdd,rand()*tau,.075*rand(),.117*rand())
   }
   for(const [x,z,i] of [[-1.83,-12.36,0],[-1.41,-12.29,2],[-2.3,-12.71,1],[-1.5,-12.93,1]]){
     const r=sizes[i]*1.56
     put(shore[i],M.botany,x,-7.99,z,r,r,r,0xffefdc,rand()*tau)
   }
   return
 }
 if(full){
   for(let j=0;j<3400;j++){
      const t=rand()*2.-1.,x=t*10.43
      const drift=.4*sin(x*.674)+.275*cos(3*x+.561)
      const f=Math.pow(rand(),1.76)
      const z=10.63+drift+f*(2.61+.897*cos(x*1.1))
      const r=.019+.113*pow(rand(),2.7)+.038*(1.-f)
      const c=shades[Math.floor(rand()*shades.length)]
      const spin=rand()*tau,tip=rand()*.314,lean=rand()*.414
      // A scoop taken from the edge of the bank. Keep the shingle outside
      // the hollow untouched, including the shell placements downstream.
      const cut=((x-2.18)/.87)**2+((z-11.6)/1.18)**2
      if(cut<1&&j%13)continue
      const height=.005+(1-f)*r*.33+.054*(1-f)*Math.max(0,1-Math.abs(x)*.19)
      put(shore[3+j%3],M.botany,x,height,z,r,r,r,j%4?0xfff7e3:c,spin,tip,lean)
   }
 }
 for(let j=0;j<(full?69:16);j++){
   const i=j%13===0?0:1+(j%2)
   const r=sizes[i]*(.6+.83*rand())
   const x=full?9.7*sin(Math.floor(j/5)*5.73)+1.2*rand()-.6:rand()*12-6
   const z=(full?12.39+.61*sin(j%5):10.92)+1.5*rand()**2+.271*sin(x*2)
   put(shore[i],M.botany,x,.012,z,r,r,r,i===0?0xffcd9e:0xffefcc,rand()*tau,.095*rand(),.123*rand())
 }
 if(full){
   for(const [x,z,i] of [[-1.28,14.14,0],[-1.094,13.978,2],[-1.612,14.211,1],[-1.843,14.346,2]]){
     const r=sizes[i]*1.37
     put(shore[i],M.botany,x,.002,z,r,r,r,0xfff6df,rand()*tau)
   }
 }
}
function bedding(){
 const g=new Surface()
 // The two layers lie directly on the pavement. A folded blanket
 // insulates the underside of the bag. The other is thrown across it.
 function cloth(x0,y0,w,d,h,tone,quilt){
   g.grid(100,72,(u,v)=>{
      const b=(v-.5)*PI*.999,a=u*tau
      const x=round(sin(b)),f=round(cos(b)),z=round(sin(a))*f
      const wave=.021*sin(x*13+z*.74)+.013*cos(z*11-3*x)
      const crease=sin(x*31.41+.51*cos(z*4.)+wave*4)
      const tuck=-.041*pow(abs(crease),11)
      const loft=quilt?(.053*pow(1.-abs(x),2)+tuck)*f:.024*wave
      const shade=quilt?.343+.311*pow(abs(crease),13):.11
      const p=[x0+x*w+wave*.56,y0+round(cos(a))*f*(h+loft)+wave*.53,z*d+wave]
      return [p,blend(tone,cord,shade+.081*cos(x*13+z*21)),[-1,v]]
   },true)
 }
 cloth(0,.044,1.164,.535,.038,linen,false)
 cloth(-.028,.159,1.134,.496,.091,sage,true)
 cloth(-.841,.287,.33,.432,.093,linen,false)
 for(const side of [-1,1]){
   const edge=Array.from({length:35},(_,i)=>[i*.059-1,.162+.009*sin(i*.88),side*.491+.012*sin(i*.67)])
   stem(g,edge,.008,.008,linen,linen,5,56)
 }
 // A rumpled wool blanket hangs over the long edge of the pallet.
 g.grid(62,69,(u,v)=>{
   const t=u-.5,k=Math.max(.0,abs(t)-.342)*6.329
   const x=.281+(v-.5)*1.287+.051*sin(t*6.14+v*2.7)
   const z=t*1.596-Math.sign(t)*.198*k+.018*sin(v*27+u*1.1)
   const fold=.019*sin(v*24+u*3)+.018*sin(u*17-v*2)+.011*sin(v*51+7*t)
   const y=.327-.246*pow(k,1.12)+fold*(1.-k*.47)-.019*pow(x,2)-.026*pow(2*t,2)
   const stripe=abs(v-.11)<.023||abs(v-.18)<.009||abs(v-.882)<.014
   return [[x,y,z],blend(stripe?linen:[.614,.382,.262],cord,.206+.17*sin(v*24+u*3)),[-6+u,v]]
 })
 // A blue water bowl, a second one lost against the marble, and an
 // upturned saucepan. The bright lip catches the window light.
 for(const [x,z,r,tone] of [[.84,-.99,.127,[.16,.371,.581]],[-.39,-1.47,.153,linen],[.32,-.91,.104,[.31,.301,.249]]]){
   const ring=[[.01,.009],[.64,.009],[.68,.017],[.99,.76],[1.02,.79],[1.01,.85],[.933,.84],[.89,.71],[.602,.082],[.01,.08]]
   g.grid(ring.length-1,32,(u,t)=>{
     const [a,y]=ring[Math.round(t*9)]
     return [[x+r*a*sin(u*tau),r*y,z+r*a*cos(u*tau)],t>.55?blend(tone,cord,.28):tone,[-1,t]]
   },true)
   if(r===.104)stem(g,[[x,.066,z-.093],[x-.06,.082,z-.182],[x-.117,.091,z-.257]],.012,.018,cord,cord,8,9)
 }
 // Sticks of chalk and a folded remnant of an old shirt.
 for(let j=0;j<3;j++)stem(g,[[.52+j*.05,.011,.7],[.61+j*.041,.012,.763]],.009,.009,chalk,chalk,7,3)
 g.grid(28,24,(u,v)=>[[.76+.32*u,.038+.011*cos(26*u+v*5)+.009*sin(14*v),.683+.188*v+.014*cos(8*u)],linen,[-5.4+u*.2,v]])
 return g.geometry()
}
function net(){
 const g=new Surface()
 // Diamond mesh wrapped over the contents of a shallow basket.
 function point(u,v){
    const r=.401*(1.-.145*v+.103*sin(PI*v))+.023*cos(u*6+v*4)
    const p=[r*sin(u),.026+.541*v+.016*cos(u*6+v*2),r*cos(u)]
    return p
 }
 for(let j=0;j<25;j++)for(let s of [-1,1]){
    const a=j*tau/25
    const pts=Array.from({length:18},(_,k)=>point(a+s*k*.064,k/17))
    stem(g,pts,.0046,.0041,s>0?honey:cord,undefined,4,25)
 }
 for(let j=0;j<5;j++){
   const pts=Array.from({length:49},(_,k)=>point(tau*k/48,j===0?0:1-j*.019))
   stem(g,pts,.013,.011,cord,undefined,7,52)
 }
 // Compress the dry wrack into the bottom of the net.
 for(let j=0;j<96;j++){
    const a=j*2.399,r=.314*sqrt(((j*7)%24)/24)
    const p=[sin(a)*r,.101+.089*Math.floor(j/24),cos(a)*r]
    g.oval(p,[.137,.111,.102],blend([.17,.152,.029],[.569,.41,.154],.45+.28*sin(22*j)),7)
 }
 for(let j=0;j<45;j++){
    const a=j*2.399
    const r=.269*sqrt(j/45)
    const p=[sin(a)*r,.534-.141*j/45,cos(a)*r]
    const c=blend([.34,.298,.126],honey,.43+.19*cos(j*631))
    g.oval(p,[.1,.14,.123],c,8)
    g.grid(18,4,(u,v)=>{
       const x=(u-.5)*.086*sin(PI*v)
       return [[p[0]+.16*v*sin(a)+x,p[1]+.193*sin(PI*.934*v)+.02*cos(v*18),p[2]+v*.138*cos(a)+.026*sin(22*v)+x],c,[u,v]]
    })
 }
 return g.geometry()
}
let home
export function belongings({kind,put,M,box,round,blocks}){
 home??=[bedding(),net()]
 if(kind==='bed'){
    put(home[0],M.botany,-9,.006,16,1,1,1,0xffffff,-.193)
    put(home[1],M.botany,-10.62,.006,15.49,1,1,1,0xfff1db)
    blocks.push({x:-9,z:16,r:.65,min:-.1,max:.41})
    put(home[1],M.botany,-10.44,.008,14.77,.64,.72,.64,0x989880)
 }else{
    put(home[1],M.botany,-3.974,.014,11.13,1.14,1.14,1.14,0xd7e1de)
 }
}

function chalkMarks(rand){
 const g=new Surface()
 const signs={
   E:[[[1,1],[0,1],[0,0],[1,0]],[[0,.51],[.72,.51]]],
   S:[[[1,.96],[.26,1],[0,.72],[.76,.49],[.99,.24],[.73,.009],[.11,.031]]],
   2:[[[.012,.728],[.25,1],[.88,.91],[1,.724],[.073,.013],[1,.011]]],
   3:[[[0,.951],[.947,.957],[.431,.528],[.952,.44],[1,.089],[.46,0],[0,.062]]],
   1:[[[.021,.68],[.58,1],[.498,.01]]],
   V:[[[0,1],[.481,.018],[1,.981]]],
   '>':[[[0,.498],[1,.51]],[[.44,.791],[1,.513],[.477,.217]]]
 }
 function trace(a,b,wall){
   const steps=8
   const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)
   for(let j=0;j<(wall?6:3);j++){
      const c=blend(wall?[1.26,1.046,.06]:chalkWhite,[.52,.479,.286],rand()*.48)
      const d=(rand()-.5)*(wall?.058:.021)
      g.grid(steps,1,(u,v)=>{
        const pt=blend(a,b,v)
        const k=(u-.5)*(wall?.044:.013)+d+.007*(rand()-.5)
        const x=pt[0]+k*dy/length,y=pt[1]-k*dx/length
        if(!wall)return [[x,.004+.0004*j,y],c,[-1,v]]
        const radius=.76*(1.-.16*(y-1.21)/12.34)
        const theta=Math.asin((x-7.91)/radius)
        const flute=radius*(1-.039*sin(theta*10)**2)
        return [[x,y,-22.26+sqrt(flute*flute-(x-7.91)**2)+.006+.001*j],c,[-1,v]]
      })
   }
 }
 const chalkWhite=[1.,1.,.921]
 // A shorthand path consistent with this interpretation of the atlas.
 for(const [i,char] of [...'3E>2S>3E>1V'].entries()){
   const x=4.386+.223*i,z=-20.38+.069*sin(.416*i)
   for(const path of signs[char])for(let j=1;j<path.length;j++){
     const p=([u,v])=>[x+u*.141+.029*v,z-.264*v+.012*rand()]
     trace(p(path[j-1]),p(path[j]))
   }
 }
 trace([7.688,1.571],[8.095,2.463],true)
 return g.geometry()
}
let marks
export function trail({put,box,ball,M,rand}){
 marks??=chalkMarks(rand)
 put(marks,M.botany,0,0,0,1,1,1,0xffffff)
 // Thin scraps between the feeding birds.
 for(let i=0;i<32;i++){
   const x=1.04*sin(i*2.38),z=.584+1.16*cos(i*14.1)
   ball(x,.012,z,.011+.018*rand(),.013,.041+.033*rand(),i%3?0xc5ae8c:0x849398,rand()*tau)
 }
}
