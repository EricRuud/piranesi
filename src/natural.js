// Small parametric surfaces for the living inhabitants of the House.
// +Z is the direction of travel. Each surface has its own shading coordinates.
import * as T from '../vendor/three.module.min.js'
const {sin,cos,PI}=Math
export const unit=a=>new T.Vector3(...a).normalize().toArray()
export const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
export const clamp=x=>Math.min(1,Math.max(0,x))
export function profile(rows,t){
 let i=0
 while(i<rows.length-2&&t>rows[i+1][0])i++
 const a=rows[i],b=rows[i+1],p=rows[Math.max(0,i-1)],q=rows[Math.min(rows.length-1,i+2)]
 const d=b[0]-a[0],v=clamp((t-a[0])/d)
 return a.slice(1).map((x,k)=>{
   const j=k+1,h=b[j],m=(h-p[j])*d/(b[0]-p[0]),n=(q[j]-x)*d/(q[0]-a[0])
   return x+v*(m+v*(3*(h-x)-2*m-n+v*(m+n+2*(x-h))))
 })
}
export class Surface {
 constructor(){this.pos=[];this.rgb=[];this.uv=[];this.faces=[]}
 grid(rows,cols,vertex,loop=false,flip=false){
   const start=this.pos.length/3,step=cols+(loop?0:1)
   for(let j=0;j<=rows;j++)for(let i=0;i<step;i++){
     const v=j/rows,u=i/cols
     const [p,c,st]=vertex(u,v)
     this.pos.push(...p)
     this.rgb.push(...c)
     this.uv.push(...(st||[u,v]))
     if(j===rows||i===cols)continue
     const a=start+j*step+i,b=start+j*step+(i+1)%step,c1=b+step,d=a+step
     if(flip)this.faces.push(a,d,c1,a,c1,b)
     else this.faces.push(a,b,c1,a,c1,d)
   }
 }
 oval(centre,size,rgb,segments=10,angle=0){
   this.grid(Math.ceil(segments*.6),segments,(u,v)=>{
     const a=2*PI*u,b=(v-.5)*PI*.999
     const x=sin(a)*cos(b)*size[0],y=sin(b)*size[1],z=cos(a)*cos(b)*size[2]
     const p=[x+centre[0],centre[1]+y*cos(angle)-z*sin(angle),centre[2]+y*sin(angle)+z*cos(angle)]
     return [p,typeof rgb==='function'?rgb(u,v):rgb,[-1,v]]
   },true)
 }
 geometry(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
   g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
   g.setIndex(this.faces);g.computeVertexNormals()
   return g
 }
}
