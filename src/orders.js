// Carved capitals shared by the tall interior columns. Coordinates in metres,
// with the abacus just over one metre above the foot of the lower leaf ring.
import {Surface,clamp} from './natural.js'
const {PI,sin,cos,abs,pow}=Math
function carving(distant=false){
 const g=new Surface()
 function acanthus(index,count,second){
   const a=2*PI*(index+(second?.5:0))/count
   const scale=second?1.:.92
   g.grid(distant?4:14,distant?5:12,(u,t)=>{
     const v=2*u-1,h=1.-abs(v)
     const flare=sin(PI*t)
     const lobes=sin(18*t+4*h)
     const w=(.158+.196*pow(Math.max(0,flare),.72)+.041*lobes)*(.98-.61*t*t)
     const spread=a+v*w*scale
     const rib=.132*pow(h,9)+.069*lobes*lobes*flare+.023*abs(v)*cos(33*t)
     const r=1.017+scale*(.279*t+.152*pow(t,4)+rib)+.1*(second?1:-1)
     const y=.06+(second?.276:0)+.921*t-.272*pow(t,9)-.071*abs(v)+.043*lobes
     const tone=.68+.17*t+.1*lobes*lobes+.041*h
     return [[r*sin(spread),y,r*cos(spread)],[tone,tone*.972,tone*.903]]
   })
 }
 for(let i=0;i<12;i++){
   acanthus(i,12,false);acanthus(i,12,true)
 }
 // Paired spirals at each corner. Their centres are recessed like the
 // drilled holes on a broken Corinthian capital.
 for(let i=0;i<4;i++)for(let s of [-1,1]){
    const angle=PI*.5*i
    const point=t=>{
       let a=PI*(.72-2.86*t),r=.296*(1.-.897*t)
       let w=s*(1.108+r*cos(a)),y=.863+r*sin(a)-.394*pow(1.-t,8.)
       return [w,y,1.19+.119*t]
    }
    g.grid(distant?11:29,distant?4:7,(u,t)=>{
       const [x,y,z]=point(t),[a,b]=point(t+.0001)
       const l=Math.hypot(x-a,y-b)||1,k=2*PI*u
       const thick=.087-.041*t,dy=(a-x)/l,dx=(y-b)/l
       const h=x+dx*thick*sin(k),v=y+dy*thick*sin(k),d=z+thick*cos(k)
       const light=.941-.49*pow(t,6)+.033*cos(k*3)
       return [[h*cos(angle)+d*sin(angle),v,d*cos(angle)-h*sin(angle)],[light,light*.958,light*.85]]
    },true,true)
    if(distant)continue
    const [x,y,z]=point(1.)
    g.oval([x*cos(angle)+z*sin(angle),y,z*cos(angle)-x*sin(angle)],[.077,.077,.077],[.87,.777,.651],8)
 }
 // Carved egg-and-dart band at the neck.
 if(!distant)for(let i=0;i<32;i++){
   const a=i*PI/16
   g.oval([1.074*sin(a),.046,1.074*cos(a)],[.092,.115,.092],[.946,.902,.807],7)
 }
 return g.geometry()
}
export const foliage=carving()
export const distantFoliage=carving(true)

// The lantern is mostly seen from underneath. Recessed mouldings cast a
// sequence of narrow shadows across the soffit, framing an open blue centre.
function lantern(){
 const g=new Surface(),tau=2*PI
 function band(profile){
   g.grid(profile.length-1,144,(u,v)=>{
     const [r,h,value,warmth=0]=profile[Math.round(v*(profile.length-1))]
     return [[r*sin(tau*u),h,r*cos(tau*u)],[value,value*(.969-warmth*.14),value*(.887-warmth*.28)]]
   },true)
 }
 band([[4.72,47.84,.91],[4.72,47.76,.82],[4.828,47.744,.594],[4.836,47.32,.781],[4.82,47.27,.629],
   [4.761,47.25,.7,1],[4.734,47.193,.983,1],[4.763,47.163,.77,1],[4.816,47.14,.366],
   [4.746,46.918,.823],[4.589,46.829,.87],[4.581,46.752,.691],[4.66,46.732,.629],
   [4.694,46.697,.933,1],[4.722,46.681,.792,1],[4.767,46.703,.62],[4.804,46.773,.56],
   [4.836,46.798,.472],[5.023,46.833,.557],[5.067,46.82,.814],[5.083,46.784,.91],
   [5.121,46.798,.624],[5.142,46.843,.628],[5.874,46.843,.686],[5.914,46.774,.93],
   [5.952,46.798,.61],[5.967,46.858,.473],[6.224,46.868,.67],[6.289,46.78,.698],
   [6.389,46.836,.872],[6.389,46.919,.863],[6.133,47.189,.836],[6.146,47.63,.918],
   [6.256,47.73,.761],[6.272,47.84,.88],[4.72,47.84,.91]])
 for(let i=0;i<72;i++){
   const a=i*tau/72
   const at=(r,h,offset)=>[r*sin(a+offset/r),h,r*cos(a+offset/r)]
   // The leaves are broad at the foot and splay towards the outside.
   for(const side of [-1,0,1]){
     g.grid(9,6,(u,t)=>{
       const c=2*u-1,edge=abs(c)
       const width=(.011+.089*pow(sin(t*PI),.676))*(side?.768:1)
       const reach=t*(side?.453:.624)
       const r=5.168+reach-.034*edge
       const offset=side*(.059+.144*t)+width*c
       const depth=sin(t*PI)**.52*(.048+.086*(1-edge))+.023*cos(c*PI*2.17)*t
       const shade=(.686+.261*(1.-edge)+.094*t)*(i%2?.956:1)
       return [at(r,46.843-depth,offset),[shade,.949*shade,.818*shade]]
     },false,true)
   }
   g.oval(at(4.917,46.802,0),[.087,.117,.087],[.927,.754,.511],7)
   g.oval(at(4.917,46.801,.214),[.038,.067,.038],[.81,.711,.537],5)
 }
 return g.geometry()
}
export const corona=lantern()
