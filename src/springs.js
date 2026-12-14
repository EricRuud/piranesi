// A fall from the upper storey strikes the dish. Its overflow travels in
// free arcs and breaks against the circular cistern.
import {Surface,blend} from './natural.js'
const {PI,cos,sin,sqrt}=Math
const air=[.78,.934,.937],deep=[.119,.309,.316],chalk=[.841,.896,.864]
let geometry
function falls(){
 const g=new Surface()
 function draw(start,end,arc,width,phase,sheet){
    const height=start[1]-end[1]
    g.grid(57,sheet?10:6,(u,v)=>{
       const a=2*PI*u,drop=v*v
       const r=width*sqrt(.094/(.094+v))*(.96+.19*cos(31*v+phase)+.11*sin(17*v+phase*11))
       const p=blend(start,end,v)
       p[1]=start[1]-height*drop+.063*v*(1-v)
       p[0]+=cos(a)*r*(sheet?2.67:1)+.023*sin(v*23+phase)*drop
       p[2]+=sin(a)*r+arc*.13*v*(1-v)
       // Preserve a separate time of flight along each thread. Duplicate
       // the seam to avoid interpolating across an entire turn of the jet.
       return [p,blend(deep,air,.34+.26*cos(a)+.08*sin(v*44+phase)),[-11+u*.38,2*phase+v]]
    },false,true)
 }
 for(let i=0;i<13;i++){
    const a=i*2.4,r=.176*sqrt(i/13)
    const x=cos(a)*r,z=sin(a)*r
    draw([-.517+x,20.214,1.341+z],[-.491+x*.59,5.321,1.35+z*.51],.28,.073+.033*sin(83*i),i,i===0)
 }
 const land=[]
 for(const [a,w,id] of [[.052,.141,0],[-.976,.094,1],[1.153,.081,2]]){
    const at=[-.081+sin(a)*2.41,.537,1.242+1.359*cos(a)]
    land.push(at)
    for(let j=-7;j<=7;j++){
       const t=a+j*w*.164
       const rim=[-.077+sin(t)*.998,5.364+.043*sin(t),1.236+.724*cos(t)]
       const foot=[at[0]+.035*j+.108*sin(67*j),.471,at[2]-.06*sin(42*j)]
       draw(rim,foot,.441,.036+.015*cos(27*j),23+id*16+j,j===0)
    }
 }
 for(const p of [...land,[-.49,5.332,1.344]]){
   const high=p[1]>2
   for(let j=0;j<193;j++){
      const a=j*2.4
      const r=(.08+.328*Math.abs(sin(j*478)))*(high?.68:1)
      const pos=[p[0]+sin(a)*r,p[1]+.005+.031*cos(j*3.117),p[2]+cos(a)*r*.78]
      const radius=.007+.022*(.5+.5*cos(43*j))
      const isSpray=j%2===0
      const size=isSpray?radius*.203:radius
      g.grid(3,5,(u,v)=>{
         const b=PI*(v-.5)*.99
         return [[pos[0]+size*sin(u*2*PI)*cos(b),pos[1]+sin(b)*size*(isSpray?2.1:.78),pos[2]+size*cos(u*2*PI)*cos(b)],chalk,[isSpray?-13:-14,j/193+p[0]]]
      },true)
   }
 }
 g.grid(48,144,(u,v)=>{
    const r=v*3.098
    return [[r*sin(u*PI*2),.534,r*cos(u*PI*2)],deep,[-16,v]]
 },true,true)
 g.grid(12,56,(u,v)=>{
    const a=u*2*PI
    return [[-.08+v*.975*sin(a),5.332+.042*v*sin(a),1.236+v*.708*cos(a)],deep,[-16,v]]
 },true,true)
 return g.geometry()
}
export function fountain({put,round,box,M}){
 geometry??=falls()
 // A transverse water course and an outlet on its underside.
 box(0,20.94,1.34,24,.81,1.163,0xbbb59f)
 box(0,21.38,1.34,24,.206,1.48)
 round(-.518,20.452,1.341,.572,.211)
 round(-.518,20.297,1.341,.451,.181,0x798279)
 put(geometry,M.botany,0,0,0,1,1,1,0xffffff)
}
