import {grandBay,wellTread,grandPoint,grandFeet} from './grand.js'
import {riverX,lakes,district,nave,location,precinct,clasp,flight,stepHeight} from './district.js'
// The paired stairs and the districts beyond the western door. All
// dimensions here are metres relative to a 48 m bay. Only the address is
// discrete. The camera, body and sea stay in the same world coordinates.
const {abs,atan2,sin,cos,PI,hypot,round,floor,min,max,sign}=Math
export const tank={x:9,z:-15.5,bed:1.88,sill:2.4,lip:-13,width:2.6,run:.57,count:12,area:30}
export const rise=12,steps=60,radius=5.2,half=1.28,turn=2*PI*radius
export const stair={x:10,z:14}
export const court=(x,z)=>z===-3&&(x===-1||x===-2)||district(x,z)
export const vertical=h=>h.kind==='lantern'
export function region(n){
 if(n< -4)return 'Abyssal Halls'
 if(n< -1)return 'Submerged Halls'
 if(n<0)return 'Lower Halls'
 if(!n)return 'Middle Halls'
 if(n>=3&&n<=5||n>8&&(n%11===1||n%11===2))return 'Cloud Halls'
 return n>5?'Remote Upper Halls':'Upper Halls'
}
function seed(x,z,n){
 let v=Math.imul(x,73856093)^Math.imul(z,19349663)^Math.imul(n,83492791)
 v=Math.imul(v^(v>>>16),0x45d9f3b)
 return (v^(v>>>16))>>>0
}
export function landing(x,z,storey){
 const key=seed(x,z,storey),regionName=region(storey)
 if(district(x,z))return {x,z,storey,kind:'lantern',region:regionName,seed:key,...location(x,z,storey)}
 const names=['The Gallery of Rain','The Hollow Bell','The Long Window','The White Crossing','The Salt Stair','The Court of Wings']
 const name=!storey?(x===-1?'The Lantern Stair':'The Stair of Shells'):
   x===-2&&storey===7?'The Nest in the Crown':names[((storey*5+(x===-1?0:2))%names.length+names.length)%names.length]
 return {x,z,storey,kind:'lantern',name,region:regionName,seed:key,
   note:'An imagined extension of the House. The two spiral stairs meet by the bridges. The eastern door at the middle pavement leads back to the sleeping hall.'}
}
// A single cut on the common face, seeded by its western owner. Some of
// the crossings are broken. There is always a way round by the south walk.
export function crossing(h){
 const n=h.storey,k=seed(-2,-3,n)
 return {owner:-2,open:!n||n===2||n===7||k%4!==1,z:n===0?0:(k%9)-5,width:!n?6:2.5+(k%5)*.42}
}
const plans=new WeakMap()
export function plan(h){
 if(plans.has(h))return plans.get(h)
 const n=h.storey,gate=crossing(h),west=h.x===-2
 const slabs=[],piers=[]
 function slab(x,z,width,depth,angle=0,top=0,thickness=.64){
    slabs.push({x,z,width,depth,angle,c:cos(angle),s:sin(angle),top,thickness})
 }
 if(district(h.x,h.z)){
    precinct(h,slab,piers)
    const result={slabs,piers,flight:flight(h),spiral:!nave(h.x,h.z)}
    plans.set(h,result)
    return result
 }
 // Split the perimeter into non-overlapping flags so a ray below a
 // gallery sees exactly the same opening as a boot from above.
 slab(0,22.22,48,3.56)
 slab(0,-21,48,6)
 for(const side of [-1,1])slab(side*21,1.22,6,38.44)
 if(n%2===0)slab(-16.4,12,3.2,4)
 if(!n||n===2)slab(0,1.22,5.6,38.44)
 const outer=!n?0:(h.seed%11)-6,inner=gate.z
 const a=atan2((west?outer-inner:inner-outer),36)
 if(gate.open)slab(0,(inner+outer)/2,36.4/cos(a),gate.width,a)
 else{
   for(const side of [-1,1]){
     const length=5+((h.seed>>>(side>0?4:8))&7)
     const x=side*(18-length*.5)
     slab(x,(inner+outer)/2-x*Math.tan(a),length/cos(a)+.2,gate.width,a)
   }
 }
 if(!n&&h.x===-1){
    const {x,z,bed,sill,lip,width,count,run}=tank
    slab(x,z,6,5,0,bed,2.5)
    for(const side of [-1,1]){
       slab(x+side*3.15,z,.3,5.6,0,3.18,3.8)
       slab(x+side*2.15,lip,1.7,.31,0,3.18,3.8)
    }
    slab(x,z-2.5,6,.3,0,3.18,3.8)
    slab(x,lip,width,.3,0,sill,3)
    for(let j=0;j<count;j++)slab(x,lip+(j+.5)*run,width,run,0,sill*(1-(j+1)/count),.59)
 }
 // The confined section ends before the view opens across both bays.
 if(!n||h.seed%3===0){
    const x=west?-20.6:20.6
    slab(x,outer,6.8,8,0,4.62,.75)
    for(const s of [-1,1])piers.push({x:west?-17.9:17.9,z:outer+s*3.63,r:.56,height:4})
 }
 for(const side of [-1,1]){
   for(const z of [-17,-7,7,17])piers.push({x:side*18,z,r:.77,height:rise})
   for(const x of [-16,-8,8,16])piers.push({x,z:side<0?-18:20.47,r:.61,height:rise})
 }
 // The central drum stands well inside the stair. The inner edge of
 // each tread overhangs an uninterrupted shaft of its own.
 piers.push({...stair,r:1.27,height:rise})
 const result={slabs,piers,gate,outer,spiral:true}
 plans.set(h,result)
 return result
}
export function slabGap(b,x,z){
 const u=x-b.x,v=z-b.z
 return max(abs(u*b.c-v*b.s)-b.width/2,abs(u*b.s+v*b.c)-b.depth/2)
}
function angleAt(x,z){return atan2(x-stair.x,z-stair.z)}
function onStair(x,z,margin=0){
 return abs(hypot(x-stair.x,z-stair.z)-radius)<=half+margin
}
function stepAt(x,z,y){
 const top=round(angleAt(x,z)*steps/(2*PI))*rise/steps
 return top+round((y-top)/rise)*rise
}
export function stone(h,x,z,y){
 let floorY=-Infinity,ceiling=Infinity
 function test(top,d){
    if(top<=y+.31)floorY=max(floorY,top)
    else ceiling=min(ceiling,top-d)
 }
 if(grandBay(h)){
    for(const elevation of [y-44,y,y+44]){
       const tread=wellTread(x,z,elevation)
       if(tread!==undefined)test(tread,.63)
    }
 }
 if(plan(h).spiral&&onStair(x,z)){
    const step=stepAt(x,z,y)
    test(step,.42);test(step-rise,.42);test(step+rise,.42)
 }
 for(let n=floor(y/rise)-1;n<=floor(y/rise)+1;n++){
    const layout=plan(neighbour(h,n)),f=layout.flight
    if(f&&abs(f.z-z)<=1.5&&abs(x)<15)test(stepHeight(f,x),.57)
    for(const b of layout.slabs){
       if(slabGap(b,x,z)<=1e-6)test(n*rise+b.top,b.thickness)
    }
 }
 return {floor:floorY,ceiling}
}
// Keep the adjoining plans local to the live address. A walk of any
// length can be forgotten without changing a single opening.
const adjoining=new WeakMap()
export function neighbour(h,n){
 if(h.storey===n)return h
 let map=adjoining.get(h)
 if(!map)adjoining.set(h,map=new Map())
 if(!map.has(n)){
    if(map.size>=6)map.delete(map.keys().next().value)
    map.set(n,landing(h.x,h.z,n))
 }
 return map.get(n)
}
export function spiral(p,y){
 if(!onStair(p.x,p.z,.93))return
 const a=angleAt(p.x,p.z)/(2*PI)
 const u=a+round(y/rise-a)
 if(abs(u*rise-y)>.39)return
 return {spiral:true,d:-turn*u,direction:-1}
}
export function spiralPoint(d,flight){
 if(flight?.grand)return grandPoint(d)
 const a=-d/radius
 return {x:stair.x+radius*sin(a),z:stair.z+radius*cos(a),y:-rise*d/turn}
}
export function spiralFooting(p,y,heading,h){
 if(h&&grandBay(h))return grandFeet(p,y,heading)
 if(!onStair(p.x,p.z,.07)||abs(stepAt(p.x,p.z,y)-y)>.22)return
 const a=angleAt(p.x,p.z),gradient=rise/turn*sin(heading-a)
 const tread=(x,z)=>stepAt(x,z,y)
 const ramp=(x,z)=>{
    const f=angleAt(x,z)/(2*PI)
    return (f+round(y/rise-f))*rise
 }
 return {...p,y,tread,ramp,dx:sin(heading),dz:cos(heading),gradient,weight:.38,edge:sign(cos(heading-a)),span:.84,crown:0}
}
// A lip of stone must be within reach, with a real landing behind it.
// This works on angled bridges, the rim of the pool and the spiral.
export function catchEdge(h,p,y,heading){
 for(let i=0;i<12;i++){
    const a=heading+Math.ceil(i/2)*(i%2?1:-1)*PI/6
    const dx=sin(a),dz=cos(a)
    for(const lip of [.24,.54,.84]){
       const x=p.x+dx*(lip+.38),z=p.z+dz*(lip+.38)
       const height=stone(h,x,z,y+3.09).floor
       if(height<y+.16||height>y+3.27||abs(x)>22.8||abs(z)>22.8)continue
       if(stone(h,x,z,height).ceiling-height<2)continue
       // The swimmer must clear the underside before reaching over it.
       if(stone(h,p.x,p.z,y).ceiling<height)continue
       if(plan(h).piers.some(b=>hypot(b.x-x,b.z-z)<b.r+.32))continue
       return {x,z,height,heading:a,lip,shore:true,tread:true,tuck:.09}
    }
 }
}
export function storeyAt(h,p){
 if(!vertical(h))return 0
 // Change at the landing in either direction. A little tolerance keeps
 // the two feet straddling a riser in the same hall.
 const n=h.storey,y=p.y
 if(y>=n*rise-.15&&y<(n+1)*rise-.06)return n
 return floor((y+.06)/rise)
}

// The dividing arcade has no wall below the arches. The outer three
// walls join the old pavement and gallery and close below the sea sill.
export function opening(h,axis,side,along,y){
 if(court(h.x+(axis==='x'?side:0),h.z+(axis==='z'?side:0)))return true
 return abs(along)<=6.5&&(y>=-.31&&y<=18.5||y>=23.6&&y<=31)
}
export function bounds(h,p,old,y){
 for(const axis of ['x','z']){
    const other=axis==='x'?'z':'x',side=sign(p[axis])
    if(abs(p[axis])<=22.78)continue
    if(opening(h,axis,side,p[other],y))continue
    if(abs(old[axis])>22.78&&opening(h,axis,side,old[other],y)){
       p[other]=sign(p[other])*6.5
    }else p[axis]=side*22.78
 }
 const n=floor(y/rise)
 if(h.x===-7){
    // Keep a shoulder's breadth from the pool walls. The original
    // point test let a swimmer press an eye into the marble at corners.
    const lake=lakes.find(l=>l.z===h.z&&l.n===n)
    if(lake&&y<n*rise+lake.depth-.31&&abs(old.x-riverX)<5.77&&abs(old.z+9)<7.74){
       const onSteps=abs(p.z+11)<1.46&&y>n*rise+lake.depth-.83
       p.x=max(riverX-5.29,onSteps?p.x:min(riverX+5.29,p.x))
       p.z=max(-16.27,p.z)
       if(abs(p.x-riverX)>1.08||y<n*rise+lake.lip-.31)p.z=min(-1.74,p.z)
    }
 }
 if(!nave(h.x,h.z)&&n%2===0&&abs(p.z-12)<1.22&&abs(p.x+18.62)<.94){
    if(abs(old.z-12)>=1.22)p.z=12+sign(old.z-12)*1.22
    else p.x=-18.62+sign(old.x+18.62)*.94
 }
 for(const b of plan(neighbour(h,n)).piers){
    if(y-n*rise>b.height)continue
    const x=p.x-b.x,z=p.z-b.z,r=hypot(x,z)
    if(r<b.r+.32&&r>.0001){
       p.x=b.x+x*(b.r+.32)/r;p.z=b.z+z*(b.r+.32)/r
    }
 }
 // Slide along the face of a bridge. Under its soffit both directions
 // are free. A stroke into a riser can still follow the curve of a step.
 const blocked=(x,z)=>stone(h,x,z,y).ceiling<y+1.86
 if(blocked(p.x,p.z)&&!blocked(old.x,old.z)){
   if(!blocked(old.x,p.z))p.x=old.x
   else if(!blocked(p.x,old.z))p.z=old.z
   else Object.assign(p,old)
 }
}
export function sight(h,x,y,z,d){
 let limit=1
 for(let j=1;j<=24;j++){
   const f=j/24,u=x+d.x*f,v=z+d.z*f,t=y+d.y*f
   for(const [axis,a,b] of [['x',u,v],['z',v,u]]){
      if(abs(a)>23.22&&!opening(h,axis,sign(a),b,t))return (j-1)/24
   }
   const n=round(t/rise),local=t-n*rise
   let gap=Infinity
   if(plan(h).spiral&&onStair(u,v,.13))gap=abs(t-stepAt(u,v,t)+.21)-.33
   if(grandBay(h)){
      const top=wellTread(u,v,t,.15)
      if(top!==undefined)gap=min(gap,abs(t-top+.315)-.315)
   }
   const stepsHere=plan(neighbour(h,floor(t/rise))).flight
   if(stepsHere&&abs(stepsHere.z-v)<1.67&&abs(u)<15.17)gap=min(gap,abs(t-stepHeight(stepsHere,u)+.285)-.29)
   if(district(h.x,h.z)||local<.3||local>3.5)for(let k=n-(district(h.x,h.z)?1:0);k<=n;k++)for(const b of plan(neighbour(h,k)).slabs){
      const level=t-k*rise
      gap=min(gap,max(slabGap(b,u,v),level-b.top,b.top-b.thickness-level))
   }
   for(const b of plan(neighbour(h,floor(t/rise))).piers){
      if(b.height===rise||local<b.height)gap=min(gap,hypot(b.x-u,b.z-v)-b.r)
   }
   if(gap<.1)return (j-1)/24
   if(gap<.28)limit=min(limit,(j-1)/24+(gap-.1)/.18)
 }
 return limit
}

export function ladder(h,p,y){
 if(nave(h.x,h.z))return clasp(h,p,y)
 const base=2*rise*floor((y+.18)/(2*rise))
 if(y<base-.16||y>base+rise+.12||abs(p.z-12)>1.07||p.x< -19.65||p.x> -15.1)return
 if(y<base+rise-.12&&p.x< -18)return
 return {x:-17.94,z:12,dx:-1,dz:0,base,height:base+rise,width:.68,
    ladder:true,end:{x:-18.83,z:12}}
}
