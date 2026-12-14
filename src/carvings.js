// Shallow carvings made in relief, with vertex tones in the drill holes.
// All the plates face local +Z. Keep a bounded set of reusable dies even
// on long walks through the unnamed halls.
import {Surface,clamp} from './natural.js'
const {sin,cos,PI,abs,hypot,sqrt}=Math
const turn=2*PI
const ivory=l=>[l,.951*l,.841*l]
const cache=new Map()
function relief(key,draw){
 if(!cache.has(key)){
   const g=new Surface()
   draw(g)
   const geo=g.geometry()
   geo.name=key
   cache.set(key,geo)
 }
 return cache.get(key)
}

// A curving stem with a bevel along its spine. The frame follows the
// tangent in the plane of the relief, including the tip of each volute.
function scroll(g,path,steps,thickness){
 g.grid(steps,6,(u,t)=>{
   const [x,y,z]=path(t),[x1,y1]=path(t+.0001)
   const length=hypot(x1-x,y1-y)||1
   const r=thickness*(1.-.71*t),a=turn*u
   const offset=r*sin(a)
   return [[x+(y-y1)*offset/length,y+(x1-x)*offset/length,z+r*cos(a)],
        ivory(.68+.23*cos(a)+.074*cos(3*a)-.38*t**7)]
 },true,true)
}
function rose(g,x,y,z,r,petals,angle){
 g.grid(6,petals*4,(u,t)=>{
   const a=turn*u+angle,leaf=.5+.5*cos(turn*u*petals)
   const w=(.028+.972*t)*r*(.7+.3*leaf*t*t)
   const h=sin(t*PI)*(.14+.21*leaf)+.12*(1-t)
   return [[x+sin(a)*w,y+cos(a)*w,z+r*h],ivory(.39+.38*leaf+.16*sin(t*PI))]
 },true)
 g.oval([x,y,z+.24*r],[r*.235,r*.235,r*.237],ivory(.91),7)
}

// A fan shell, a many-petalled sun, a nautilus and folded palm leaves.
// They recur in the smaller corners of the architectural order.
export function emblem(style){
 return relief('boss-'+style,g=>{
   if(style===0){
     g.grid(13,52,(u,t)=>{
       const a=(u-.5)*2.03,rib=.5+.5*cos(13*u*turn)
       const r=(.055+.945*t)*(.809+.061*rib-.22*a*a)
       const d=.04+.26*sin(t*PI*.82)*(.61+.39*rib)*(1-.51*a*a)
       return [[r*sin(a),r*cos(a)-.373,d],ivory(.414+.34*rib+.21*t)]
     })
     for(const s of [-1,1])scroll(g,t=>{
       const a=2.1*PI*t+.13,r=.113*(1-.86*t)
       return [s*(.137-r*cos(a)),-.323+r*sin(a),.081]
     },15,.044)
   }else if(style===1){
     rose(g,0,0,.024,.47,12,.11)
     rose(g,0,0,.133,.292,7,.31)
   }else if(style===2){
     g.grid(60,10,(u,t)=>{
       const a=t*3.94*PI+.38,b=u*turn,r=.018+.302*t*t
       const w=(.018+.161*t*t)*(.9+.093*cos(29*t*turn))
       return [[(r+w*cos(b))*sin(a)-.019,(r+w*cos(b))*cos(a)-.037,.045+w*sin(b)],
         ivory(.514+.24*sin(b)+.166*cos(29*t*turn))]
     },true)
   }else{
     for(let i=-4;i<=4;i++){
       const a=i*.297
       g.grid(9,6,(u,t)=>{
         const v=2*u-1,lobe=sin(PI*t),r=(.063+.84*t)*(1.-.311*a*a)
         const w=v*(.007+.084*lobe*(.85+.15*sin(t*24)))
         return [[r*sin(a)+w*cos(a),r*cos(a)-.372-w*sin(a),.035+lobe*(.057+.124*(1-abs(v)))+.09*t**4],
           ivory(.51+.422*(1-abs(v))+.064*sin(t*24))]
       })
     }
     rose(g,0,-.296,.079,.16,6,0)
   }
 })
}

export function festoon(variant){
 return relief('festoon-'+variant,g=>{
   // A recessed tablet with a raised lip, chipped bead and shadow reveal.
   const bevel=[[1,-.017,.3],[.994,.047,.67],[.971,.052,.96],[.947,.019,.38],
     [.928,.024,.72],[.919,.037,.89],[.903,.009,.32],[.02,.009,.48]]
   g.grid(bevel.length-1,4,(u,t)=>{
     const [r,d,l]=bevel[Math.round(t*(bevel.length-1))]
     const a=turn*u+PI/4
     return [[Math.SQRT2*r*cos(a),.5*Math.SQRT2*r*sin(a),d],ivory(l)]
   },true)
   for(const s of [-1,1]){
     for(const sy of [-1,1])rose(g,s*.815,sy*.316,.027,.086,5,variant+.32)
     // Tapered scroll and paired leaves. The underside droops in a
     // different catenary on each frieze.
     const path=t=>{
       const a=(.2+2.69*t)*PI,r=.218*(1-.924*t)
       const side=s*(.601-r*cos(a)-.249*(1-t)**8)
       return [side,.038-r*sin(a)-.116*(1-t)**7,.063+.012*cos(a)]
     }
     scroll(g,path,32,.047)
     const sag=variant===0?.23:variant===1?.112:.297
     const stem=t=>[s*(.136+.606*t),-.116-sag*sin(PI*t)+.075*t,.038]
     scroll(g,stem,19,.022)
     for(let i=0;i<10;i++){
       const t=(i+.5)/10,sign=i%2?1:-1
       g.grid(5,4,(u,v)=>{
         const [x,y,d]=stem(t+v*.124),flare=sin(v*PI)
         const w=(u-.5)*(.008+.122*flare),h=sign*v*.114
         return [[x+w,y+h+.031*flare,d+.052*(1-abs(2*u-1))*flare],
           ivory(.587+.27*sin(u*PI)+.082*v)]
       })
     }
   }
 })
}

// A row of recessed coffers. An arch sweeps from the right springing to
// the left. The short sides are radial so the row fits a curved soffit.
export function coffers(radius,depth,count,pattern){
 return relief('soffit-'+[radius,depth,count,pattern].join('-'),g=>{
   for(let i=0;i<count;i++){
     const theta=PI*(i+.5)/count
     const along=PI*radius/(2*count),half=.466*depth
     const at=(x,z,h)=>{
       const a=theta+x/radius,r=radius-h
       return [r*cos(a),r*sin(a),z]
     }
     const profile=[[1,-.019,.34],[.999,.082,.85],[.91,.087,.944],[.874,.05,.46],
       [.795,.043,.53],[.726,.086,.878],[.679,.087,.922],[.631,.008,.228],[.066,.009,.461]]
     g.grid(profile.length-1,8,(u,v)=>{
       const [w,h,l]=profile[Math.round(v*(profile.length-1))]
       const x=Math.SQRT2*cos(u*turn),z=Math.SQRT2*sin(u*turn)
       return [at(clamp(.5+x*.5)*2*along*w-along*w,Math.max(-1,Math.min(z,1))*half*w,h),ivory(l)]
     },true,true)
     const petals=4+((i%2)+pattern)%4
     g.grid(5,4*petals,(u,t)=>{
       const a=u*turn+theta*pattern,k=.5+.5*cos(u*petals*turn)
       const r=.54*t*(.66+.34*k)
       return [at(along*cos(a)*r,half*sin(a)*r,.018+.14*(1-t)+.08*k*sin(PI*t)),ivory(.505+.267*k+.155*(1-t))]
     },true)
   }
 })
}

// A voluted console underneath each shelf of small statues. Its rear
// disappears into the shaft so there are no unsupported floating shelves.
export function consoleStone(){
 return relief('console',g=>{
   g.grid(15,12,(u,t)=>{
     const a=turn*u,lip=.32*t**7
     const r=.134+.246*t+lip
     const rib=.92+.08*cos(a*6)
     return [[r*sin(a)*rib,t-.99,r*cos(a)*rib+.22*t-.18],ivory(.64+.175*cos(a*6)+.15*t)]
   },true)
   for(const s of [-1,1])scroll(g,t=>{
     const r=.182*(1-.89*t),a=2.89*PI*t
     return [s*(.253-r*cos(a)),-.248-r*sin(a)-.556*(1-t)**9,.438-.448*(1-t)**7]
   },29,.072)
 })
}
