// The Eighth Vestibule. Shell and appendages are in metres, facing +Z.
// The sclerites overlap towards the tail. Left and right chelae differ.
import {Surface,blend,profile} from './natural.js'
import {stem} from './botany.js'
import {herring} from './shoal.js'
const {PI,sin,cos,abs}=Math,tau=PI*2
const shell=[.078,.138,.152],blue=[.108,.212,.254],wine=[.33,.116,.074]
const clay=[.57,.239,.118],straw=[.77,.532,.274],cream=[.924,.782,.563]
const dark=[.039,.043,.051],cord=[.51,.398,.226]
function lobster(){
 const g=new Surface()
 function tag(start,code){
   for(let j=start;j<g.uv.length;j+=2)g.uv[j]=code
 }
 function link(points,r,s,c1,c2=c1,n=8,k=7,code=-20){
   const j=g.uv.length
   stem(g,points,r,s,c1,c2,n,k)
   tag(j,code)
 }
 function oval(p,size,c,detail=9){
   const j=g.uv.length
   g.oval(p,size,c,detail)
   tag(j,-20)
 }
 function plate(rows,rgb,highlight,detail=20){
   g.grid(detail,28,(u,t)=>{
     const [x,y,z,w,h]=profile(rows,t)
     const a=tau*u,k=.14+.27*cos(PI*.5*sin(a))+.44*Math.max(0,-sin(a))
     const col=blend(rgb,highlight,k)
     const fleck=sin(143*t+36*u)*cos(37*u-83*t)
     const c=blend(col,cream,.057*fleck+.17*Math.max(0.,fleck)**6)
     return [[x+cos(a)*w,y+h*sin(a),z],c,[-20,t]]
   },true,rows[0][3]>rows.at(-1)[3])
 }
 // Carapace, rostrum and two small stalked eyes.
 plate([[0,0,.054,-.024,.032,.029],[.16,0,.056,-.009,.044,.039],
  [.46,0,.056,.033,.046,.041],[.73,0,.055,.073,.043,.037],
  [.93,0,.059,.096,.029,.024],[1,0,.063,.104,.009,.013]],shell,wine,27)
 link([[0,.085,.065],[0,.088,.088],[0,.085,.129]],.009,.0007,blue,straw,10)
 for(const s of [-1,1]){
    link([[s*.019,.069,.087],[s*.027,.079,.107]],.006,.004,blue,clay)
    oval([s*.026,.079,.106],[.007,.007,.006],dark,14)
    oval([s*.027,.084,.109],[.0017,.0016,.0018],cream,7)
    for(let i=0;i<8;i++){
       const z=-.003+i*.011
       link([[s*.025,.082,z],[s*.032,.089,z+.006]],.0031,.0001,blue,straw,6,3)
    }
    link([[s*.036,.059,.08],[s*.041,.073,.119],[s*.051,.078,.137]],
      .009,.004,shell,clay)
    // A flexible, striped feeler emerging from a short rigid stalk.
    const antenna=[[s*.05,.078,.137],[s*.109,.157,.194],[s*.192,.169,.232],[s*.291,.11,.258]]
    link(antenna,.0029,.00039,clay,wine,7,42,s>0?-21:-22)
    for(let i=0;i<2;i++){
       link([[s*.006,.063,.096],[s*.014,.067,.139],[s*(.012+i*.031),.067+i*.027,.228]],
         .0024,.00036,straw,clay,6,18,s>0?-21:-22)
    }
    for(let j=0;j<4;j++){
       const x=.027+j*.005,z=.086-j*.007
       link([[s*.013,.033,.068],[s*x,.028,z],[s*x,.023,z+.037]],.004,.0007,blue,clay,6,7)
    }
 }
 // Six hard abdominal plates with scalloped lateral skirts.
 for(let i=0;i<6;i++){
    const z=-.024-.0214*i,y=.053-.0031*i-.0007*i*i,w=.037-i*.0031
    const tooth=.006*(1-i/6)
    plate([[0,0,y+.001,z+.013,w*.86,w*.71],[.27,0,y,z,w*1.11,w*.956],
       [.84,0,y-.003,z-.014,w,w*.89],[1,0,y-.004,z-.016,w*.91,w*.81]],blue,wine,9)
    for(const s of [-1,1]){
       link([[s*w*.83,y-.001,z],[s*w,y-.011,z-.008],[s*w*.92,y-.015-tooth,z-.019]],
         .009,.001,wine,clay,7,5)
    }
    const arc=Array.from({length:13},(_,j)=>{
      const a=PI*j/12
      return [w*cos(a),y-.003+w*.89*sin(a),z-.013]
    })
    link(arc,.0014,.0012,straw,wine,6,14)
 }
 for(let j=-2;j<=2;j++){
   const a=j*.517
   g.grid(13,18,(u,v)=>{
     const d=v*(.068-.003*abs(j)),b=(u-.5)*.046*sin(PI*v*.92)**.67
     const x=d*sin(a)+b*cos(a),z=-.143-d*cos(a)+b*sin(a)
     const y=.018-.013*v+.002*cos(41*u)*v+.0017*abs(j)
     return [[x,y,z],blend(wine,straw,(v**5)*.63+.12*sin(41*u)),[-20,v]]
   })
 }
 for(const s of [-1,1]){
    // Four walking legs on either side. Each tip meets the paving.
    for(let j=0;j<4;j++){
       const z=.043-j*.023,r=.097+.017*sin(.74*j)
       const p=[s*.024,.037,z],q=[s*.064,.032,z+.011-j*.006]
       const knee=[s*r,.069,.077-j*.052]
       const heel=[s*(r+.021),.024,.075-j*.053]
       const toe=[s*(r+.015),.0005,.064-j*.054]
       link([p,q],.009,.0067,blue,clay)
       link([q,knee],.008,.0046,blue,straw)
       link([knee,heel],.0053,.0041,wine,clay)
       link([heel,toe],.0042,.0006,clay,cream)
       oval(knee,[.0056,.0052,.0056],clay)
    }
    const heavy=s<0
    const wrist=[s*.096,.051,.146]
    link([[s*.029,.036,.059],[s*.086,.041,.079],[s*.091,.051,.094]],.013,.017,shell,blue)
    link([[s*.09,.053,.095],[s*.11,.058,.121],wrist],.014,.012,wine,blue)
    oval([s*.092,.053,.094],[.013,.016,.016],clay)
    const width=heavy?.033:.024,x=s*.092
    const palm=[[0,x,.053,.137,.009,.009],[.22,x,.046,.16,width*.92,.022],
      [.47,x,.041,.186,width,.025],[.72,x+s*.012,.038,.213,width*.51,.014],
      [1,x+s*.009,.023,.25,.001,.002]]
    plate(palm,blue,clay,23)
    link([[x-s*.014,.043,.184],[x-s*.028,.041,.213],[x-s*.017,.028,.249]],.012,.002,wine,straw,11,16)
    for(let j=0;j<8;j++){
       const [px,py,pz,r]=profile(palm,.605+.043*j)
       const reach=.005+.002*cos(j*2.5)
       link([[px-s*r*.76,py,pz],[px-s*(r+reach),py,pz+.002]],
         .0031,.00047,clay,cream,6,4)
       const [qx,qy,qz,b]=profile(palm,.246+.063*j)
       link([[qx+s*b*.77,qy,qz],[qx+s*(b+reach),qy+.003,qz+.006]],
         .0039,.0005,wine,straw,6,4)
    }
 }
 return g.geometry()
}

function line(){
 const g=new Surface()
 for(let j=0;j<2;j++){
   const pts=Array.from({length:180},(_,i)=>{
     const a=i*.22+j*.04,r=.166+.0062*a+.008*cos(5*a)
     return [r*sin(a),.013+.009*j+.007*cos(3*a+j*.57),r*.69*cos(a)]
   })
   stem(g,pts,.0054,.006,cord,straw,6,396)
 }
 stem(g,[[-.27,.011,.087],[-.415,.014,.191],[-.51,.024,.274],[-.418,.014,.324],[-.311,.013,.229]],
   .006,.006,cord,straw,7,37)
 return g.geometry()
}
function bucket(){
 const g=new Surface()
 const steel=[.418,.486,.459],rust=[.448,.229,.128]
 const point=(a,y,r)=>[sin(a)*r,y,cos(a)*r]
 const hoop=(h,r,w,c)=>stem(g,Array.from({length:57},(_,i)=>point(tau*i/56,h,r)),w,w,c,c,8,96)
 g.grid(42,91,(u,v)=>{
   const a=u*tau,h=.024+.362*v,r=.141+.041*v
   const worn=.41+.114*sin(a*2+v*7)+.32*cos(a*18+sin(v*2))
   const shade=blend([.159,.245,.231],steel,worn)
   const patina=Math.max(0,cos(48*v+.67*sin(16*a))+sin(27*a+v*23)-1.38)
   return [point(a,h,r),blend(shade,rust,patina),[-8.49,v]]
 },true)
 g.grid(1,72,(u,v)=>[point(u*tau,.021,.142*v),dark,[-1,v]],true)
 hoop(.014,.142,.012,rust)
 for(let h of [.046,.058,.282,.294])hoop(h,.142+.113*(h-.023),.003,steel)
 hoop(.38,.181,.012,steel)
 // A worn handle lying against the side of the pail.
 const bail=Array.from({length:33},(_,i)=>{
    const a=i*PI/32
    return [.19*cos(a),.334-.097*sin(a),.172*sin(a)]
 })
 stem(g,bail,.005,.0049,rust,steel,9,47)
 stem(g,bail.slice(12,21),.013,.013,cord,clay,9,21)
 for(const s of [-1,1]){
    g.oval([s*.181,.333,0],[.012,.024,.022],steel,18)
    g.oval([s*.192,.333,0],[.005,.009,.009],rust,12)
 }
 for(let i=0;i<28;i++)for(const side of [-1,1]){
    const centre=i*tau/28
    const path=Array.from({length:12},(_,j)=>{
       const u=j/11
       return point(centre+side*.513*u,.391-.126*u*u,.181-.123*u)
    })
    stem(g,path,.0026,.002,side<0?straw:cord,cord,4,13)
 }
 hoop(.264,.058,.0046,cord)
 return g.geometry()
}
function spreadNet(){
 const g=new Surface()
 const at=(u,v)=>{
    const x=(u-.5)*1.21,z=(v-.5)*.784
    const gather=.008*cos(u*17+v*7)+.012*sin(u*12-v*5)
    return [x+gather,.024+gather,z+.022*cos(u*15)]
 }
 for(const side of [false,true]){
   const steps=side?29:19
   for(let i=0;i<=steps;i++){
     const u=i/steps,r=u===0||u===1?.007:.0022
     const path=Array.from({length:33},(_,j)=>side?at(u,j/32):at(j/32,u))
     stem(g,path,r,r,cord,side?straw:cord,4,35)
   }
 }
 return g.geometry()
}
let live,rope,trap,fishes,net
export function landing({put,M}){
 live??=lobster()
 rope??=line()
 trap??=bucket()
 net??=spreadNet()
 fishes??=[0,1].map(id=>{
    const fish=herring(id),uv=fish.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,-3.71,Math.min(1,Math.abs(uv.getY(i))))
    return fish
 })
 put(trap,M.botany,-3.52,.002,11.68,1,1,1,0xffffff,.217)
 put(net,M.botany,-4.817,0,11.968,1,1,1,0xffffff)
 for(let j=0;j<7;j++){
   const k=.457+.065*sin(j*2.13),x=(j-3)*.143
   const z=(j%2?-.091:.091)+.039*sin(j*9.613)
   put(fishes[j%2],M.botany,-4.817+x,.036+k*.071,11.968+z,k,k,k,0xe8ffff,
      (j%2?PI:0)+.134*cos(j*11),0,PI*.49)
 }
 put(rope,M.botany,-3.814,.001,12.346,1,1,1,0xffffff,.597)
 for(const [x,z,k,a,c] of [
   [-2.853,11.867,1.17,.914,0xffe7c5],[-3.04,11.374,.927,-.61,0xf2efeb],
   [-3.477,10.853,.98,1.775,0xdcf8ff],[-2.536,10.275,1.08,-2.361,0xdddede]]){
    put(live,M.botany,x,.002,z,k,k,k,c,a)
 }
}
