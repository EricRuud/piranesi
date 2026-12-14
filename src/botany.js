// The freshwater lake and the carved roses share a vocabulary of individually
// curled petals. Keep leaves, sepals, stamens and branches in one draw each.
import {Surface,blend} from './natural.js'
import * as T from '../vendor/three.module.min.js'
const {sin,cos,PI,pow}=Math,TAU=2*PI
const golden=PI*(3-Math.sqrt(5))
const white=[1,.964,.895],pollen=[1,.623,.098]
function add(a,b){return a.map((x,i)=>x+b[i])}
function polar(c,a,d,y){return [c[0]+d*sin(a),c[1]+y,c[2]+d*cos(a)]}

export function stem(g,pts,r0,r1,col0,col1=col0,seg=7,count=11,furrow=.036){
 const line=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q)))
 const {normals,binormals}=line.computeFrenetFrames(count,false)
 const centres=Array.from({length:count+1},(_,j)=>line.getPointAt(j/count))
 g.grid(count,seg,(u,v)=>{
   const j=Math.round(v*count),a=TAU*u
   const r=(r0*(1-v)+r1*v)*(1+furrow*sin(a*5+v*7))
   const p=centres[j].clone().addScaledVector(normals[j],r*cos(a)).addScaledVector(binormals[j],r*sin(a))
   return [p.toArray(),blend(col0,col1,v),[-1,v]]
 },true)
}

// A single unfamiliar leaf below the Fox. Both edges taper to points.
// The midrib and each curving lateral vein follow the cupped surface.
export function yellowLeaf(){
 const g=new Surface(),ochre=[.87,.408,.047],gold=[1.,.827,.086],rim=[.512,.221,.028]
 function at(x,t,r=0){
   const bend=sin(PI*t),width=.076*(.711+.27*t)*Math.max(.001,bend)**.879
   const curl=.017*pow(t,6)+.007*pow(1-t,5)
   return [x*width*(1.+.026*sin(t*126))+.018*bend,
     .008*x*x*bend+.007*x*sin(t*5.)*bend+curl+.0017*x*sin(29*t+x*3)+r,
     .341*(t-.5)-x*x*.022*bend]
 }
 g.grid(91,36,(u,t)=>{
   const x=2*u-1
   const a=.61+.168*sin(t*23-4.*x)+.134*cos(56*t+14*x)
   const fade=.86*pow(Math.abs(x),14.)+.071*sin(t*218+u*138)
   return [at(x,t),blend(blend(ochre,gold,a),rim,Math.min(1,fade)),[-46+u,t]]
 },false,true)
 const rib=[1,.862,.316]
 stem(g,[[.006,.014,-.225],...Array.from({length:12},(_,j)=>at(0,j/11,.001))],
     .00221,.00047,ochre,rib,7,42)
 for(let i=0;i<12;i++)for(const side of [-1,1]){
   const y=.042+.068*i+.011*side
   stem(g,Array.from({length:8},(_,j)=>{
     const f=j/7
     return at(side*f*.952,y+(.077+.069*f)*f,.00062)
   }),.00083,.00021,rib,ochre,5,13)
 }
 const geo=g.geometry(),uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)if(uv.getX(i)>-44)uv.setX(i,-47)
 return geo
}
function pad(){
 const g=new Surface()
 g.grid(9,62,(u,v)=>{
   const a=.21+(TAU-.42)*u+.136*v*sin(2*PI*u)
   const r=(.018+.982*v)*(.98-.13*cos(a)+.029*sin(9*a)+.012*sin(19*a))
   const y=.006+.026*v*v+.033*pow(v,6)*(.59+sin(a*9+.3)*.62+.23*sin(a*13))
   const c=blend([.29,.368,.191],[.127,.231,.169],v)
   return [[r*sin(a),y+.008*v*sin(a*18),r*cos(a)],c,[u,v]]
 })
 return g.geometry()
}
export function blossom(tight){
 const g=new Surface()
 // Sepals and long white petals, smaller and steeper towards the centre.
 for(let i=0;i<25;i++){
   const k=i/25,a=i*golden
   const length=.256*(1-k*.54+.061*cos(31*i))
   const rise=.24+1.18*k+.1*sin(i*4.71)+tight*.69*(1-.67*k)
   g.grid(6,5,(u,v)=>{
     const w=u*2-1,w2=w*w
     const flat=pow(.002+sin(PI*v),.734)
     const r=.014+v*length*cos(rise+.24*(.62-v))+.029*w2*flat
     const width=w*(.054-.041*k)*flat
     const y=.019+v*length*sin(rise)+.031*v*v+.016*w2*flat
     const c=i<4?blend([.28,.396,.183],[.64,.808,.59],v):
        blend([.87,.672,.342],white,Math.min(1,.28+v*1.16))
     return [[sin(a)*r+cos(a)*width,y,cos(a)*r-sin(a)*width],c,[2+u,v]]
   },false,true)
 }
 for(let j=0;j<24;j++){
   const a=j*golden,d=.049*Math.sqrt((j+.5)/24)
   const p=polar([0,.106-d*.89,0],a,d,0)
   g.oval(p,[.006,.039,.007],pollen,5)
 }
 return g.geometry()
}
let pond
export function lilies(b,m,rand){
 pond??=[pad(),blossom(0),blossom(1)]
 const placed=[]
 for(let i=0;i<48;i++){
   const x=i===0?-.44:rand()*40-20,z=i===0?10.7:rand()*40-20
   for(let j=0;j<14;j++){
     const angle=j*golden+i,d=j===0?0:Math.sqrt(j)*.723
     const px=x+d*sin(angle),pz=z+d*cos(angle)
     const r=.19+rand()**1.42*.391
     if(placed.some(([u,v,s])=>(u-px)**2+(v-pz)**2<.84*(s+r)**2))continue
     placed.push([px,pz,r])
     if(j===0||j%6===2&&rand()>.36){
       const size=.511+rand()*.548
       b.put(pond[rand()>.74?1:2],m,px,1.451,pz,size,size,size,0xfffcf8,rand()*TAU,rand()*.072)
     }else{
       b.put(pond[0],m,px,1.454+rand()*.006,pz,r,r,r,rand()<.5?0xbec894:0xd8eacc,rand()*TAU)
     }
   }
 }
}
function rose(g,c,size,az,tilt){
 const ivory=[1.,.86,.741],blush=[.581,.284,.203]
 for(let i=0;i<19;i++){
   const a=i*golden,t=i/19
   g.grid(6,7,(u,v)=>{
     const b=(u-.5)*(1.66+t*.68),theta=a+b
     const k=(1.-t*.83)*(.43+.47*v)+v**5*.26*(1.-t)
     const x=k*sin(theta),z=k*cos(theta)
     const y=v*(.59+.79*t)+.26*v*sin(PI*u)-.22*v**5*(1.-t)+.039*sin(13*u+3*i)*v
     const p=[x,y*cos(tilt)-z*sin(tilt),z*cos(tilt)+y*sin(tilt)]
     let q=[p[0]*cos(az)+p[2]*sin(az),p[1],p[2]*cos(az)-p[0]*sin(az)]
     const col=blend(blush,ivory,(.23+v*.77)*(1.-t*.49))
     return [add(c,q.map(f=>f*size)),col,[2+u,v]]
   })
 }
}
function sprig(g,p,a,h){
 const d=h*.76
 const end=polar(p,a,d,h*.42)
 stem(g,[p,end],.008,.003,[.383,.311,.204],undefined,5,3)
 for(let j=0;j<5;j++){
    const side=j===4?0:j%2?1:-1
    const c=blend(p,end,.23+.181*j)
    const q=a+side*(1.46-.14*j)
    const radius=.52*h
    g.grid(9,4,(u,v)=>{
      const w=(u-.5)*sin(v*PI)**.79*radius*(.48+.09*cos(8*PI*v))
      const r=radius*v
      const y=v*radius*(.4+.34*cos(a*3+j))+.28*Math.abs(w)+.021*sin(v*PI)
      return [add(c,[r*sin(q)+w*cos(q),y,r*cos(q)-w*sin(q)]),
        blend([.273,.269,.152],[.681,.661,.433],v),[2+u,v]]
    },false,true)
 }
}
let thorns
export function rosebush(rand){
 if(thorns)return thorns
 const g=new Surface(),branch=[.382,.298,.203]
 for(let j=0;j<6;j++){
   const side=j%2?-1:1
   let p=[.07*side,-.07,.292]
   const h=2.08+rand()*2.63
   let last=0
   for(let i=1;i<=8;i++){
     const t=i/8,a=side*(.46+t*.73*sin(7*t+j)+j*.075)
     const radius=.65+.42*sin(t*PI)+.29*sin(j+11*t)
     const q=[radius*sin(a)-.26*t,t*h,radius*cos(a)+.18]
     let mid=blend(p,q,.46);mid[0]+=.119*sin(j+i*2)
     stem(g,[p,mid,q],.051*(1-last*.86),.051*(1-t*.86),branch,[.513,.392,.233],9,9)
     for(let k=0;k<3;k++){
       const theta=a+k*2.31
       const r=k===1?mid:k?p:q
       stem(g,[r,polar(r,theta,.039,-.016),polar(r,theta,.072,-.07)],.022,.0004,branch,white,6,5)
       sprig(g,r,theta,.21+rand()*.21)
     }
     if(i===8||i>1&&rand()<.46){
       const theta=a+rand()*1.82-.91
       const c=polar(q,theta,.161,.177)
       stem(g,[q,c],.017,.012,branch,undefined,7,6)
       rose(g,c,.085+rand()*.087,theta,.54+rand()*.92)
     }
     p=q;last=t
   }
 }
 thorns=g.geometry()
 return thorns
}
