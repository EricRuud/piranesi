// Each plate in the 6×4 atlas encodes tangent-space normals and diffuse
// visibility. Displace the stone separately to preserve real parallax.
import * as T from '../vendor/three.module.min.js'
const sections=new Map()
let displacement
export async function loadPanels(){
 const data=await fetch(window.assets?.['panels.gz']||'assets/panels.gz')
 displacement=new Uint8Array(await new Response(data.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 if(displacement.length!==24*49*33)throw Error('Invalid arcade plates')
 sections.clear()
}
export function arcade(index,detailed){
 const key=(index&7)+(detailed?8:0)
 if(sections.has(key))return sections.get(key)
 const p=[],n=[],st=[],faces=[]
 const width=detailed?32:1,height=detailed?48:1
 // Every stretch of wall uses a different selection and arrangement.
 const inc=[5,7,11,13,17,19,23,1][index&7]
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
   const plate=((4*j+i)*inc+7*(index&7))%24
   for(let y=0;y<=height;y++)for(let x=0;x<=width;x++){
     const u=x/width,v=y/height
     const k=p.length/3
     if(x<width&&y<height)faces.push(k,k+1,k+width+1,k+1,k+width+2,k+width+1)
     let d=detailed&&displacement?displacement[(plate*49+y)*33+x]/255:.276
     if(!x||x===width||!y||y===height)d=.38
     p.push((i+u-2)*3.5,(j+v-2)*5.25,.101+d*.385)
     n.push(0,0,1)
     st.push((plate%6+.004+u*.992)/6,((plate/6|0)+.003+v*.994)/4)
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
