import {Surface} from './natural.js'
import {Shape,ExtrudeGeometry} from '../vendor/three.module.min.js'
const {sin,cos,PI}=Math
const ivory=0xfffcf4
// The end of the low vault curves inwards like the hinge of a shell.
// Its ribs meet just above the level of the stone bench.
function scallop(){
 const g=new Surface()
 g.grid(41,180,(u,v)=>{
   const a=PI*u,r=.002+v*1.72
   const ridge=(.5+.5*cos(30*a))**.38
   const offset=.152*Math.sqrt(Math.max(0,1-v*v))-.092*ridge*v
   return [[r*cos(a),r*sin(a),offset],[1,1,1]]
 },false)
 return g.geometry()
}
const shell=scallop()
// Connect the arch to the sloping underside of the staircase.
function spandrel(){
 const profile=new Shape()
 profile.moveTo(-2.063,0)
 profile.lineTo(-2.013,0)
 profile.absarc(0,.844,2.013,PI,0,true)
 profile.lineTo(2.013,0)
 profile.lineTo(2.063,0)
 profile.lineTo(2.063,6)
 profile.lineTo(-2.063,6)
 profile.closePath()
 const g=new ExtrudeGeometry(profile,{depth:4.887,bevelEnabled:false,curveSegments:36})
 const p=g.attributes.position
 for(let j=0;j<p.count;j++)if(p.getY(j)>5)p.setY(j,11.173-.6*(8.644+p.getZ(j)))
 g.computeVertexNormals()
 return g
}
const backing=spandrel()

// Folded and fluted foil. The torn edge and the two crimped seams
// are still apparent at floor level.
function paper(){
 const g=new Surface()
 g.grid(38,36,(u,v)=>{
   const x=u-.5,z=v-.5
   const fold=sin(8*u+5*v)+.68*sin(11*v-6*u)
   const crease=cos(41*v+7*u)+cos(47*u+11*v)+sin(u*95+v*117)
   const seam=Math.abs(z)>.442
   const y=.029+.013*fold+.0027*crease+(seam?.0024*sin(90*u):0)
   const edge=z<-.482?.019*sin(45*u):0
   const badge=Math.hypot(x,z*1.46)
   const pale=seam||badge<.248&&badge>.19||Math.abs(z+.32)<.017
   return [[.138*x+.012*sin(6*v),y,.206*(z+edge)+.008*fold],
     pale?[.951,.863,.599]:[.86,.98,1],[-42+u,v]]
 },false,true)
 return g.geometry()
}
const foil=paper()
export function shelter({put,box,round,arc,M,blocks}){
 const x=-16,y=.844
 put(backing,M.stone,x,0,8.644,1,1,1,0xafa695)
 box(x,3.128,8.59,4.246,.182,.37,ivory)
 box(x,3.303,8.604,4.174,.144,.262,0xb7ae9a)
 box(x,2.974,8.46,.391,.494,.516,ivory)
 for(let i=0;i<33;i++){
   const a=PI*(i+.5)/33
   box(x+1.875*cos(a),y+1.875*sin(a),8.452,.323,.166,.101,
      i%2?0xdfcdb7:ivory,0,0,a)
 }
 put(arc(1.704,.338),M.stone,x,y,10.95,1,1,4.99,ivory)
 put(shell,M.stone,x,y,13.133,1,1,1,ivory)
 box(x,1.367,13.502,4.05,2.739,.32,ivory)
 box(x,.416,13.274,3.79,.842,.41,ivory)
 for(const side of [-1,1]){
   box(x+1.889*side,y/2,10.95,.371,y,5,ivory)
   box(x+1.72*side,.13,10.955,.396,.26,5.12,ivory)
   box(x+1.77*side,.279,10.955,.378,.08,5.071,ivory)
   for(let j=0;j<9;j++)blocks.push({x:x+1.87*side,z:8.59+j*.588,r:.226,min:0,max:2.37})
 }
 for(const z of [8.51,9.98,11.45,12.92]){
    put(arc(1.583,.205),M.stone,x,y,z,1,1,.27,ivory)
    put(arc(1.548,.071),M.stone,x,y,z,1,1,.115,ivory)
    for(const s of [-1,1]){
      round(x+1.697*s,.48,z,.144,.96,ivory)
      round(x+1.697*s,.83,z,.187,.11,ivory)
    }
 }
 box(x,.218,12.87,3.35,.45,.664,ivory)
 box(x,.466,12.811,3.263,.086,.701,ivory)
 for(let j=-3;j<=3;j++)blocks.push({x:x+.505*j,z:13.412,r:.33,min:0,max:2.96})
 // The old wrappings under the stair are distinct from the four
 // which blow in from the south-east.
 for(const [px,pz,c,a] of [[-15.37,12.2,0x874839,1.57],[-15.09,12.333,0x455369,-.23],[-17.13,11.98,0x946944,-1.3]]){
   put(foil,M.botany,px,.002,pz,1,1,1,c,a)
 }
 for(let i=0;i<4;i++)put(foil,M.botany,15.81+i*.47,.003,16.37+.367*sin(i*8.2),1,1,1,
   [0x8d3832,0x284556,0xbc9739,0x417365][i],.49*i)
}
