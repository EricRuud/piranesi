import {Surface,blend,profile} from './natural.js'
import {blossom} from './botany.js'
import {models} from './load.js'
const {PI,cos,sin}=Math
const tau=2*PI,cream=0xffecc9
const gold=[.964,.69,.319],red=[.86,.097,.057],ochre=[.653,.331,.126]
const glaze=[.418,.61,.613],inside=[.201,.365,.36]
const cache=new Map()
function saved(name,gen){
 if(!cache.has(name))cache.set(name,gen())
 return cache.get(name)
}
function turned(g,rows,c,dx=0,dz=0){
 const curve=rows.map(([y,r],j)=>[j,y,r])
 g.grid(5*rows.length,48,(u,v)=>{
    const [y,r]=profile(curve,v*(rows.length-1))
    const a=tau*u
    const color=typeof c==='function'?c(v,a):c
    return [[r*sin(a)+dx,y,r*cos(a)+dz],color,[-1,v]]
 },true)
}
function waterCup(){
 const g=new Surface()
 turned(g,[[.001,.01],[.001,.068],[.01,.07],[.019,.051],[.042,.105],[.093,.141],[.105,.143],[.109,.139],[.105,.135],[.02,.081],[.02,.001]],
    v=>v<.26||Math.abs(v-.7)<.046?gold:blend(glaze,inside,.61+.33*cos(42*v)))
 turned(g,[[.089,.135],[.086,.127],[.086,.001]],[.392,.593,.624])
 return g.geometry()
}
export const letters={
 A:'004880 2363',B:'00085877765404 5482816000',C:'78180800107081',
 E:'78080070 0464',F:'780800 0464',H:'0008 8088 0484',I:'1878 4840 1070',
 L:'080070',M:'0008448880',N:'00088088',P:'00086887756404',
 R:'00086887756404 4480',S:'87180715047382716010',T:'0878 4840',
 U:'080110607178',Y:'084488 4440','&':'8042172848470401115084'
}
function lettering(g,text,cx,y,cz,size){
 const start=cx-size*(text.length*5.5-1.5)
 for(const [i,k] of [...text].entries()){
   if(!letters[k])continue
   for(const part of letters[k].split(' ')){
     for(let j=0;j+3<part.length;j+=2){
       const x=Number(part[j]),z=Number(part[j+1]),dx=Number(part[j+2])-x,dz=Number(part[j+3])-z
       const len=Math.hypot(dx,dz)
       if(!len)continue
       g.grid(1,1,(u,v)=>{
          const w=(u-.5)*1.14/len
          return [[start+size*(i*11+x+dx*v-w*dz),y,cz-size*(z+dz*v+w*dx)],gold,[-1,v]]
       })
     }
   }
 }
}
function tin(){
 const g=new Surface()
 // The shallow rolled lip and the gold thread on the lid are separate strips.
 const contour=[[.001,.96],[.004,1],[.011,1],[.016,.978],[.145,.978],[.149,1],[.158,1],[.16,.986],[.16,.046],[.16,.001]]
 g.grid(63,96,(u,v)=>{
   const a=u*tau
   const curve=t=>Math.sign(t)*Math.pow(Math.abs(t),.206)
   const w=v*(contour.length-1),j=Math.min(8,Math.floor(w))
   const [y,r]=blend(contour[j],contour[j+1],w-j)
   const color=y<.01||Math.abs(y-.145)<.004||Math.abs(y-.026)<.009||Math.abs(r-.849)<.031?gold:red
   return [[.229*r*curve(cos(a)),y,.161*r*curve(sin(a))],color,[-1,v]]
 },true,true)
 lettering(g,'HUNTLEY & PALMERS',0,.161,-.081,.00187)
 lettering(g,'FAMILY CIRCLE',0,.161,.111,.00247)
 for(let j=0;j<8;j++){
   const a=j*tau/8,x=.123*sin(a),z=.017+.039*cos(a)
   g.oval([x,.1618,z],[.032,.0014,.024],j%2?gold:ochre,16)
   for(let k=0;k<5;k++){
     const angle=k*tau/5
     g.oval([x+.016*cos(angle),.1634,z+.011*sin(angle)],[.0024,.0004,.0021],[.356,.172,.084],6)
   }
 }
 return g.geometry()
}
function bonds(){
 const g=new Surface()
 for(const s of [-1,1])for(let i=0;i<3;i++){
   g.grid(44,6,(u,v)=>{
      const a=tau*v,b=tau*u
      const r=.0385+.0033*cos(b)+.002*cos(a*5+.3)
      return [[s*(.112+.0053*i)+.0035*sin(b)+.014*sin(a+i*.26),.043+r*cos(a),r*sin(a)],blend(ochre,[.12,.06,.028],.78+.14*sin(a*37)),[-1,v]]
   },true)
 }
 return g.geometry()
}
function beads(){
 const g=new Surface()
 // The string falls forward from the nape between the bowed head and knees.
 for(let j=0;j<46;j++){
   const a=tau*j/46,t=cos(a)
   const p=[.069*sin(a),.353-.073*t-.048*t*t,.173+.107*t]
   const fishbone=j%5===0
   g.oval(p,fishbone?[.006,.022,.008]:[.009,.009,.009],fishbone?[.917,.83,.69]:[.895,.204+.097*sin(13*a),.08],9,-.31*t)
 }
 return g.geometry()
}
export function remembrance({kind,put,box,round,blocks,M,rand}){
 const little=kind==='child',group=kind==='alcove'
 const x=group?-16.41:little?-15:-19,z=group?-20.74:little?-20:16
 const w=group?6.63:little?1.86:2.43,d=group?2.85:little?1.62:1.46
 const h=group?.878:little?1.14:1.21
 // A low rectangular slab without the round base of a freestanding statue.
 box(x,h*.44,z,w-.27,h*.87,d-.27,0xb6ada1)
 box(x,.09,z,w,.18,d)
 box(x,h-.228,z,w-.146,.096,d-.17,0x96816a)
 box(x,h-.101,z,w,.202,d,group||little?0x62625e:0xb5aa95)
 blocks.push({x,z,r:Math.min(1.27,d*.56),min:0,max:h+.38,top:true})
 if(group)for(const s of [-1,1])blocks.push({x:x+s*2.1,z,r:1.22,min:0,max:h+.32,top:true})
 const set=(g,a,b,c,size=1,r=0)=>put(g,M.botany,x+a,h+b,z+c,size,size,size,0xffffff,r)
 const figure=(name,a,b,c,size=1,r=0,tint=cream)=>put(models[name][0],M.statue,x+a,h+b,z+c,size,size,size,tint,r)
 const bloom=saved('offering',()=>blossom(.48))
 if(group){
   for(let j=0;j<10;j++){
      figure(j===7?'worn':'rest',-2.8+j*.566,.003,-.29+.11*rand(),.88+.19*rand(),(rand()-.5)*.119,j===7?0xc8ad8c:cream)
   }
   figure('monkey',2.82,.001,.114,1,-.51)
   for(let j=0;j<9;j++)set(bloom,rand()*5-2.7,.005,.716+rand()*.275,.32+.27*rand(),rand()*tau)
 }else if(little){
   figure('folded',0,0,-.181,1)
   set(saved('coral necklace',beads),0,0,-.181)
   for(let j=0;j<4;j++)set(bloom,.27-.188*j,0,.38+rand()*.14,.46+.21*rand(),rand()*tau)
 }else{
   set(saved('tin',tin),-.611,.002,-.023,1,-.109)
   const strap=saved('twine',bonds)
   for(let j=0;j<4;j++){
      const y=j===3?.084:0,r=.146-.065*j,c=j===3?.013:(j-1)*.123
      figure('loose',0,y,c,1,r)
      set(strap,0,y,c,1,r)
   }
   figure('relic',.499,.002,-.036,1.13,-.344)
   set(bloom,.65,.005,.338,.55,1.2)
 }
 set(saved('vessel',waterCup),little?.49:group?2.71:-.31,.001,group?.947:.356,.78)
}

// The white knight on f3 has just joined the game. Turn the pieces on
// individual profiles so they remain legible from across the table.
function piece(kind){
 const g=new Surface(),chalk=[1,.952,.863]
 const h={K:.192,Q:.186,B:.172,N:.087,R:.108,P:.122}[kind]
 turned(g,[[.001,.002],[.001,.069],[.009,.074],[.017,.071],[.022,.061],
  [.031,.065],[.036,.064],[.046,.053],[.052,.048],[h*.67+.015,.026],[h,.031],
  [h+.007,.057],[h+.014,.056],[h+.019,.038],[h+.026,.044],[h+.034,.032],[h+.035,.001]],
    v=>blend([.67,.594,.47],chalk,.73-.26*cos(v*16*PI)))
 if(kind==='P')g.oval([0,h+.061,0],[.044,.045,.044],chalk,22)
 if(kind==='K'||kind==='Q'){
   turned(g,[[h+.024,.029],[h+.057,.058],[h+.066,.064],[h+.079,.063],[h+.086,.053],[h+.096,.031],[h+.097,.001]],chalk)
   for(let i=0;i<8;i++){
      const a=i*tau/8
      g.oval([.057*sin(a),h+.084,.057*cos(a)],[.009,.015,.009],gold,8)
   }
   g.oval([0,h+.113,0],[.026,.027,.026],chalk,14)
   if(kind==='K'){
      g.oval([0,h+.154,0],[.01,.036,.01],chalk,10)
      g.oval([0,h+.161,0],[.031,.01,.01],chalk,10)
   }
 }
 if(kind==='B'){
   turned(g,[[h+.028,.027],[h+.044,.046],[h+.082,.041],[h+.124,.015],[h+.13,0]],chalk)
   g.oval([0,h+.137,0],[.015,.018,.015],gold,12)
 }
 if(kind==='R'){
   turned(g,[[h+.021,.034],[h+.076,.051],[h+.08,.062],[h+.106,.062],[h+.108,.001]],chalk)
   for(let j=0;j<6;j++){
     const a=j*tau/6
     g.grid(3,6,(u,v)=>{
       const [r,y]=[[.061,.107],[.061,.138],[.042,.138],[.042,.107]][Math.round(v*3)]
       return [[r*sin(a+.56*u),h+y,r*cos(a+.56*u)],chalk,[-1,v]]
     })
   }
 }
 if(kind==='N'){
   const curve=[[0,.052,.048,0],[.24,.037,.061,-.011],[.54,.029,.043,-.022],[.76,.032,.046,-.013],[1,.016,.027,.001]]
   g.grid(20,22,(u,v)=>{
      const a=tau*u,[rx,rz,z]=profile(curve,v)
      return [[rx*sin(a),h+.024+v*.162,z+rz*cos(a)],chalk,[-1,v]]
   },true)
   g.oval([0,h+.147,.034],[.035,.039,.065],chalk,21,.504)
   g.oval([0,h+.124,.084],[.027,.028,.029],chalk,16)
   for(let i=0;i<10;i++)g.oval([0,h+.074+.013*i,-.057+.017*cos(i*.67)],[.021,.023,.021],chalk,10,.421)
   for(let s of [-1,1]){
     g.oval([.017*s,h+.19,-.017],[.01,.029,.012],chalk,10,-.29)
     g.oval([.033*s,h+.16,.023],[.006,.006,.006],ochre,8)
   }
 }
 return g.geometry()
}
export function chess({box,round,put,M}){
 const y=3.645
 const oak=0x663e23,walnut=0x371f17,ebony=0x222328,ivory=0xffefd2
 // Fluted central support, carved aprons and an inlaid board.
 round(-9,2.52,0,.267,1.999,oak)
 for(const [up,w,b,c] of [[1.56,.558,.14,walnut],[1.68,.47,.14,oak],[1.79,.38,.08,walnut],
     [1.867,.317,.09,oak],[1.933,.35,.042,walnut],[3.128,.354,.075,walnut],[3.204,.344,.073,oak],[3.26,.446,.062,walnut]]){
   round(-9,up,0,w,b,c)
 }
 for(let j=0;j<16;j++)round(-9+.252*cos(j*PI/8),2.539,.252*sin(j*PI/8),.043,1.207,oak)
 for(const [h,w,d,c] of [[.305,1.62,.09,oak],[.232,1.68,.056,walnut],[.12,1.77,.164,oak],[.03,1.81,.04,walnut],[.015,1.7,.023,0xe4aa54],[.009,1.66,.012,walnut]]){
   box(-9,y-h,0,w,d,w,c)
 }
 // 1 e4 e5  2 Bc4 Nc6  3 d3 Nf6  4 Nf3
 const rows=['R.BQKB.R','PPPP.PPP','..N..N..','....P...','..B.P...','...P.N..','PPP..PPP','RNBQK..R']
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   const x=-9+(i-3.5)*.2,z=(j-3.5)*.2
   box(x,y-.003,z,.1997,.013,.1997,(i+j)%2?ebony:ivory)
   const k=rows[j][i]
   if(k==='.')continue
   const r=(j<4?0:PI)+.13*sin(j*18+i*11)
   put(saved('game'+k,()=>piece(k)),M.statue,x,y+.003,z,1,1,1,j<4?0x362537:ivory,r)
 }
}
