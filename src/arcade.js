// Each plate in the 6×4 atlas encodes tangent-space normals and diffuse
// visibility. Displace the stone separately to preserve real parallax.
import * as T from '../vendor/three.module.min.js'
import {courseTop} from './motion.js'
const sections=new Map()
let displacement
export async function loadPanels(){
 const data=await fetch(window.assets?.['panels.gz']||'assets/panels.gz')
 displacement=new Uint8Array(await new Response(data.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 if(displacement.length!==24*49*33)throw Error('Invalid arcade plates')
 sections.clear()
}

// A shallow joint follows the contours of the carving. Keep the original
// UVs across it. A projecting lower arris, a nearly level top and a hollow
// immediately above let the fingertips catch without obscuring the relief.
function courses(row){
 const bottom=row*5.25,rows=[[0,0,0]]
 for(let j=0;j<42;j++){
   const h=courseTop(j)-bottom
   for(const [off,depth,tilt] of [[-.352,0,0],[-.19,0,0],[-.074,0,-.27],[-.043,.071,-.38],[-.005,.074,.22],[.004,-.017,.79],[.042,0,0]]){
     if(h+off>.002&&h+off<5.248)rows.push([(h+off)/5.25,depth,tilt])
   }
 }
 rows.push([1,0,0])
 return rows
}
export function arcade(index,detailed){
 const key=(index&7)+(detailed?8:0)
 if(sections.has(key))return sections.get(key)
 const p=[],n=[],st=[],faces=[]
 const width=detailed?32:1
 // Every stretch of wall uses a different selection and arrangement.
 const inc=[5,7,11,13,17,19,23,1][index&7]
 for(let j=0;j<4;j++){
   const rows=detailed?courses(j):[[0,0,0],[1,0,0]]
   for(let i=0;i<4;i++){
     const plate=((4*j+i)*inc+7*(index&7))%24
     for(const [v,lip,tilt] of rows)for(let x=0;x<=width;x++){
       const u=x/width,k=p.length/3
       if(x<width&&v<1)faces.push(k,k+1,k+width+1,k+1,k+width+2,k+width+1)
       const y=v*48,lo=Math.min(47,Math.floor(y)),a=(plate*49+lo)*33+x
       let d=.38
       if(x&&x<width&&v&&v<1&&displacement){
         d=(displacement[a]+(y-lo)*(displacement[a+33]-displacement[a]))/255
       }
       p.push((i+u-2)*3.5,(j+v-2)*5.25,.101+d*.385+lip)
       n.push(0,tilt,Math.sqrt(1-tilt*tilt))
       st.push((plate%6+.004+u*.992)/6,((plate/6|0)+.003+v*.994)/4)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
 g.setIndex(faces)
 sections.set(key,g)
 return g
}
