// The messenger bag is a little less than two feet across. Rounded stitched
// welts and the wear on the straps should remain visible from an arm's length.
import {Surface,blend,profile} from './natural.js'
import {stem} from './botany.js'
const {PI,sin,cos,abs,sign,pow}=Math
const thread=[.759,.549,.296],brass=[.911,.647,.232],umber=[.216,.104,.047],tan=[.518,.259,.117]
const tau=2*PI,r=(x,p=.32)=>sign(x)*pow(abs(x),p)
const old=(s,t,h)=>blend(umber,tan,.36+.209*sin(s*8+t*1.84)+.183*t+.17*h)
function band(g,at,color,width=58,height=28){
 g.grid(height,width,(u,v)=>[at(u,v),typeof color==='function'?color(u,v):color,[-8+u*.56,v]])
}
function welt(g,point,n=50,radius=.0026,c=umber){
   const path=Array.from({length:n+1},(_,j)=>point(j/n))
   const start=g.uv.length
   stem(g,path,radius,radius,c,c,6,n)
   for(let i=start;i<g.uv.length;i+=2)g.uv[i]=c===brass?-9:-8
}
function seams(g,at,n){
 for(let i=0;i<n;i++){
   band(g,(u,v)=>at((i+.74*u)/n,v),thread,1,1)
 }
}
function satchel(){
 const g=new Surface()
 const sides=[[0,.004,.272,.081],[.038,.007,.293,.108],[.076,.024,.297,.109],[.261,.095,.296,.114],
    [.57,.212,.302,.12],[.93,.369,.299,.108],[1,.393,.28,.089]]
 function point(u,v){
   const [y,w,d]=profile(sides,v)
   const a=tau*u,x=r(sin(a)),z=r(cos(a))
   const f=.004*cos(13*a+v*7)*sin(v*PI)**2
   return [(w+f)*x,y+.003*sin(6*x+v*8),z*(d+f+.008*cos(x*7+v*6))]
 }
 band(g,point,(u,v)=>old(u,v,.65),92,27)
 for(const t of [.071,.892])welt(g,u=>point(u,t),84,.0042)
 for(let s of [-1,1]){
   band(g,(u,v)=>[s*(.298-.014*cos(13*v)*sin(u*PI)),.027+.359*v,.19*(u-.5)],(u,v)=>old(v,u,0),10,24)
 }
 function flap(u,v){
    const k=2*u-1
    const [y,d]=profile([[0,.34,-.126],[.187,.419,-.084],[.339,.424,.066],[.48,.389,.122],[.788,.246,.14],[1,.171,.139]],v)
    const corner=pow(abs(k),7)
    return [k*(.311-.019*pow(v,9)),y+.035*corner*pow(v,6)+.004*cos(k*6+v),d-.015*corner*v+.006*sin(6*k+v*3)]
 }
 band(g,flap,(u,v)=>{
   const groove=Math.abs(Math.abs(.622*(u-.5))-.171)
   const shadow=.32*Math.exp(-groove*groove/.00096)
   const faded=.27*(pow(abs(u*2-1),16)+pow(v,21))
   return blend(tan,umber,.179+.173*sin(8*u+v)+.107*cos(v*14+8*u)+shadow-faded)
 },82,42)
 for(let x of [0,1])welt(g,t=>flap(x,t),31,.0047)
 welt(g,t=>flap(t,1),62,.005)
 seams(g,(t,v)=>{
   const p=flap(.024+t*.952,.964+.008*v)
   p[2]+=.0016
   return p
 },62)
 for(let s of [-1,1]){
    const x=s*.171
    const base=[[0,.034,.116],[.13,.089,.121],[.3,.137,.135],[.46,.181,.151],[.72,.305,.149],[.89,.374,.138],[.95,.409,.121],[1,.431,.074]]
    function strap(u,v){
       const [y,z]=profile(base,v)
       return [x+.048*(u-.5),y,z+.004*sin(PI*u)+.002*sin(5*v+s)]
    }
    band(g,strap,(u,v)=>blend(umber,tan,.193+.47*(2*u-1)**4+.082*cos(16*v)),9,28)
    for(let u of [0,1]){
       welt(g,v=>strap(u,v),26,.0021)
       seams(g,(t,f)=>{
          const p=strap(.071+.82*u+.032*f,t)
          p[2]+=.0013
          return p
       },34)
    }
    welt(g,t=>[x+.034*r(sin(t*tau),.24),.165+.031*r(cos(t*tau),.26),.162+.003*sin(t*tau)],34,.0041,brass)
    welt(g,t=>[x,.13+.043*t,.168],5,.0028,brass)
    g.oval([x,.071,.126],[.006,.006,.004],brass)
    const top=strap(.5,.84)
    g.oval(top,[.0061,.0061,.0042],brass)
    for(let j=0;j<4;j++){
       const hole=strap(.5,.557+.056*j)
       hole[2]+=.00035
       g.oval(hole,[.0034,.0041,.0016],[.108,.057,.027],8)
    }
 }
 function loop(u,v){
    const a=PI*v
    return [.315*cos(a),.314+.302*pow(sin(a),.79),.039*(u-.5)-.023+.068*sin(a)*cos(a)]
 }
 band(g,loop,tan,6,60)
 for(let i of [0,1])welt(g,t=>loop(i,t),48,.0037)
 return g.geometry()
}
function notebook(j){
 const g=new Surface(),leather=blend([.035,.029,.026],[.102,.089,.073],.44+.28*cos(j))
 const curl=v=>.0029*sin(v*PI)+.0019*cos(8*v+j)
 for(let s of [-1,1]){
   g.grid(6,60,(u,v)=>{
     const a=tau*u,x=r(sin(a),.194),z=r(cos(a),.194)
     const f=.0014*sin(v*PI)
     return [[x*(.152+f),s*(.016+.005*v)+curl((x+1)*.5),z*(.118+f)],leather,[-8+u*.56,v]]
   },true)
   band(g,(u,v)=>[(u-.5)*.302,s*.02+curl(u),.236*(v-.5)],leather,20,6)
 }
 // Fine edges of the gatherings on the front, rounded spine on the right.
 g.grid(21,62,(u,v)=>{
   const a=tau*u,x=r(sin(a),.137),z=r(cos(a),.137)
   const f=.0016*cos(63*v)
   return [[.001+x*(.147+f),.032*(v-.5)+curl((x+1)*.5),z*(.111+f)],blend([.483,.364,.207],[1.,.929,.782],.67+.216*cos(63*v)),[-1,v]]
 },true)
 band(g,(u,v)=>[(u-.5)*.308,.02*cos(v*PI)+curl(u),.112+.014*sin(v*PI)],leather,23,16)
 // A small number in white gel pen at the foot of each black spine.
 const strokes=['13 31 36  16 56','04 22 43 33 16 56','04 31 43 24 45 36 06',
   '41 04 54  41 46','51 11 13 43 55 36 06','51 22 04 16 46 54 43 13',
   '01 51 25 26','11 41 52 43 14 05 16 46 55 44 13 02 11','53 13 02 11 41 53 46 16',
   '14 31 36  61 91 96 66 61']
 for(const stroke of strokes[j].split('  ')){
    const pts=stroke.split(' ').map(pair=>[-.125+.002*Number(pair[0]),.011-.003*Number(pair[1]),.128])
    for(let i=1;i<pts.length;i++)welt(g,t=>blend(pts[i-1],pts[i],t),3,.0011,[.98,.97,.91])
 }
 return g.geometry()
}
let pieces
export function cacheOfBooks({put,M,box}){
 pieces??=[satchel(),...Array.from({length:10},(_,j)=>notebook(j))]
 const shelf=4.928
 box(20.89,shelf*.5-.041,-20.84,1.6,shelf-.084,1.29,0xada49a)
 box(20.89,shelf-.091,-20.84,1.77,.182,1.5)
 box(20.89,shelf-.278,-20.84,1.692,.109,1.388,0x827668)
 put(pieces[0],M.botany,20.739,shelf,-20.74,1,1,1,0xffffff,-.091)
 for(let j=0;j<10;j++){
   const x=21.28+.023*sin(j),y=shelf+.021+j*.043,z=-20.73+.014*sin(j*4.69),a=.132*cos(j*2)
   put(pieces[j+1],M.botany,x,y,z,1,1,1,0xfff7ed,a)
 }
}
