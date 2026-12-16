import {cycle,span,tide,localTide} from './atlas.js'
import {lakes,riverX} from './district.js'
import {rise} from './vertical.js'
const {abs,max,floor,sin,PI}=Math
import {flux} from './hydraulics.js'
export {flux}
// A spring supplied by the cloud bank, three open reservoirs and a
// receiving tide. A pulse spends four seconds travelling down each
// aqueduct, then two in free fall. One table drives near and far water.
const rate=30,length=cycle*rate,area=12*16
export const transit=4,fallTime=2
const delay=(transit+fallTime)*rate
let levels,flows
function solve(){
 levels=lakes.map(()=>new Float64Array(length))
 flows=lakes.map(()=>new Float64Array(length))
 const stored=lakes.map(l=>l.lip)
 // Spin up to a cyclic solution without tying the result to visit order.
 for(let pass=0;pass<5;pass++)for(let i=0;i<length;i++){
    const phase=i/rate,sea=tide(phase).height
    const spring=3.14+2.68*sin((phase-12)*2*PI/cycle)
    for(let j=0;j<lakes.length;j++){
       const {n,lip,depth}=lakes[j]
       const y=stored[j],back=sea-n*rise
       const incoming=j?flows[j-1][(i+length-delay)%length]:flux(spring,y,1.1,2.71,1.16)
       const release=flux(y,back,lip,depth,3)
       const overtopping=flux(back,y,depth,Infinity,53)
       levels[j][i]=y+n*rise
       flows[j][i]=max(0,release)
       stored[j]=max(0,y+(incoming-release+overtopping)/(area*rate))
    }
 }
}
function sample(table,t){
 const a=((t%cycle+cycle)%cycle)*rate,i=floor(a)%length
 return table[i]+(table[(i+1)%length]-table[i])*(a-floor(a))
}
export function reservoir(j,t){
 if(!levels)solve()
 return {height:sample(levels[j],t),flow:sample(flows[j],t),
   spill:sample(flows[j],t-transit),landing:sample(flows[j],t-transit-fallTime)}
}
export function lakeAt(h,p){
 if(h.x!==-7||abs(p.x-h.x*span-riverX)>=6||abs(p.z-h.z*span+9)>=8)return -1
 return lakes.findIndex(l=>l.z===h.z&&p.y>=l.n*rise-.36&&p.y<l.n*rise+l.depth+2)
}
export function waterAt(t,h,p){
 const sea=localTide(t,h,p),j=lakeAt(h,p)
 if(j<0)return sea
 const {height}=reservoir(j,t)
 return height>sea.height?{height,surge:0,name:lakes[j].z===-6?'Spring water':'Falling water',sea}:sea
}
