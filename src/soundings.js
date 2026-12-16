// Seven successive cross sections between the two outward-facing stair
// courts. Solve a 48 m wide strip, repeating it along the axis of the
// vaults. Each face is evaluated once per step, in cubic metres/second.
// The exterior sea supplies both ends. There is no source in the nave.
import {flux} from './hydraulics.js'
const {min,max,abs,floor,sqrt}=Math
export const inlet={width:12,bed:-10.85,lintel:-1.26,bars:11,bar:.16,jamb:14.4}
export const area=48*48
export const rate=32
const cells=7
export function discharge(a,b,gate){
 // With millimetres of head the square-root law can oscillate at a
 // fixed time step. Match to a linear resistance in that final film.
 const d=abs(a-b),factor=d<.004?sqrt(d/.004):1
 if(gate){
    const {width,bed,lintel,bars,bar,jamb}=inlet
    const low=flux(a,b,bed,lintel,2*(width-bars*bar))
    return factor*(low+flux(a,b,0,19.1,jamb))
 }
 // Below the walk the whole archway is flooded. Count the open water
 // above the slab separately, omitting the thickness of its soffit.
 return factor*(flux(a,b,-12,-.64,48)+flux(a,b,0,11.36,48)+flux(a,b,12,24,48))
}
export function channel(cycle,sea){
 const n=rate*cycle
 const outside=Float64Array.from({length:n},(_,j)=>sea(j/rate).height)
 const level=new Float64Array(cells).fill(outside[0])
 const flow=new Float64Array(cells+1)
 const heights=Array.from(level,()=>new Float64Array(n))
 const faces=Array.from(flow,()=>new Float64Array(n))
 // A quiet low tide between bores lets the pressures settle. Start
 // the published table on the limit cycle, even after seeking to zero.
 for(let pass=0;pass<8;pass++){
    const initial=level.slice()
    for(let j=0;j<n;j++){
       for(let i=0;i<=cells;i++){
          const a=i===0?outside[j]:level[i-1],b=i===cells?outside[j]:level[i]
          faces[i][j]=flow[i]=discharge(a,b,i===0||i===cells)
       }
       for(let i=0;i<cells;i++){
          heights[i][j]=level[i]
          level[i]+=(flow[i]-flow[i+1])/(rate*area)
       }
    }
    if(level.every((v,i)=>abs(v-initial[i])<1e-10))break
 }
 return (seconds,section)=>{
    const t=(seconds%cycle+cycle)%cycle*rate
    const j=floor(t)%n,f=t-floor(t),k=(j+1)%n
    const sample=xs=>xs[j]+(xs[k]-xs[j])*f
    const i=min(cells-1,max(0,section))
    return {height:sample(heights[i]),north:sample(faces[i]),south:sample(faces[i+1])}
 }
}
