import {ease} from './motion.js'
// Coordinates are relative to the hall. A square bearing with a round
// upper step and a rectangular bearing under an animal have different
// walkable outlines. Keep the actual half-extents used to draw each.
const {abs,min,max,hypot,sign,cos,sin}=Math
const clamp=(x,a,b)=>max(a,min(b,x))

export function slab(w,d,angle=0,cap=0){
 return {w,d,c:cos(angle),s:sin(angle),cap}
}

// Return the closest edge, its signed distance and inward normal. In
// a corner the normal rounds the corner for a body of finite radius.
export function edgeAt(b,x,z){
 const {w,d,c,s}=b.slab
 const a=x-b.x,h=z-b.z
 const u=c*a-s*h,v=s*a+c*h
 const i=abs(u)-w,j=abs(v)-d
 let gap,du,dv
 if(i>0&&j>0){
   gap=hypot(i,j);du=-sign(u)*i/gap;dv=-sign(v)*j/gap
 }else if(i>j){
   gap=i;du=-sign(u||1);dv=0
 }else{
   gap=j;du=0;dv=-sign(v||1)
 }
 const dx=c*du+s*dv,dz=c*dv-s*du
 return {gap,x:x+gap*dx,z:z+gap*dz,dx,dz}
}
export function pedestalTop(b,x,z){
 const {w,d,c,s,cap}=b.slab
 x-=b.x;z-=b.z
 if(abs(x*c-z*s)>w+.019||abs(x*s+z*c)>d+.019)return -Infinity
 return cap&&x*x+z*z>(cap+.012)**2?b.climb-.14:b.climb
}

export function pedestalGrip(b,p,y){
 const {gap,x,z,dx,dz}=edgeAt(b,p.x,p.z)
 if(gap<-.43||gap>3.55)return
 const r={x,z,dx,dz,block:b,width:min(.35,b.slab.w*.21),height:b.climb}
 // Shorten the step across a narrow animal pedestal. On a double
 // base aim just over the second step, leaving the toes room to land.
 const approach=min(.41,min(b.slab.d,b.slab.w)*.31)
 r.end={x:x+dx*approach,z:z+dz*approach}
 if(b.slab.cap){
    const d=hypot(p.x-b.x,p.z-b.z)
    if(d>.01){
       const u=(b.slab.cap-.127)/d
       const aim={x:b.x+(p.x-b.x)*u,z:b.z+(p.z-b.z)*u}
       if(hypot(aim.x-x,aim.z-z)<1.33)r.end=aim
    }
 }
 if(b.min<0&&y<0){
    const d=hypot(p.x-b.x,p.z-b.z)
    if(d<.1)return
    r.dx=(b.x-p.x)/d;r.dz=(b.z-p.z)/d
    if(y< -1.38)r.foundation={start:Math.atan2(r.dx,r.dz),from:y,arc:0}
    r.x=b.x-1.61*r.dx;r.z=b.z-1.61*r.dz
 }
 return r
}

// An unsupported outstretched arm is not a solid column. A falling
// player catches the first accessible patch of marble under the boots.
export function carvingFloor(index,b,x,y,z,rise=.245){
 const hit=index.cast(x,y+rise,z,0,-1,0,rise+.68,owner=>owner===b)
 return hit&&hit.normal.y>=.52?hit.y:-Infinity
}

// Inflation radii are in metres at the shins, pelvis, shoulders and head.
const body=[[.405,.166],[.811,.247],[1.244,.257],[1.638,.199]]
export function obstruction(index,b,x,y,z,margin=0){
 let worst=null,depth=0
 const own=o=>o===b
 for(const [height,radius] of body){
   const hit=index.nearest(x,y+height,z,radius+margin,own)
   if(!hit||hit.normal.y>.8&&height<.5)continue
   const overlap=radius+margin-hit.distance
   if(overlap>depth){depth=overlap;worst=hit}
 }
 return worst&&{hit:worst,depth}
}

export function safeLanding(index,r){
 const b=r.block,{dx,dz,end}=r
 // Test a short sidestep if a robe or an ankle fills the intended
 // landing. Never slide to the opposite side of the carving.
 let lower=null
 for(const side of [0,.21,-.21,.41,-.41,.59,-.59]){
   for(const shift of [0,-.123,.105]){
     const x=end.x+dx*shift+dz*side,z=end.z+dz*shift-dx*side
     const y=pedestalTop(b,x,z)
     if(!Number.isFinite(y)||edgeAt(b,x,z).gap>-.085)continue
     const surface=carvingFloor(index,b,x,y,z)
     const height=max(surface,y)
     if(obstruction(index,b,x,height,z,.012))continue
     if(height<b.climb-.01){
       lower??={end:{x,z},height}
       continue
     }
     r.end={x,z}
     r.height=height
     return true
   }
 }
 // A swimmer has several courses in which to round the submerged
 // drum. If a carving overhangs this face, traverse to its free side.
 if(r.foundation){
   const {start}=r.foundation
   for(const arc of [.24,-.24,.48,-.48,.74,-.74,1,-1,1.28,-1.28,1.54,-1.54,1.82,-1.82]){
      const a=start+arc,d=b.slab.cap-.067
      const x=b.x-d*sin(a),z=b.z-d*cos(a)
      if(obstruction(index,b,x,b.climb,z,.015))continue
      if(carvingFloor(index,b,x,b.climb,z)>b.climb+.01)continue
      r.end={x,z};r.foundation.arc=arc
      return true
   }
 }
 if(lower)Object.assign(r,lower)
 return !!lower
}

export function foundationFace(r,y){
 const {start,arc,from}=r.foundation
 const angle=start+arc*ease((y-from-.67)/max(.81,-from-.61))
 r.dx=sin(angle);r.dz=cos(angle)
 const b=r.block
 // The lower courses are circular. The upper square course projects
 // furthest at a corner. Lean out ahead of the shoulders.
 const rim=b.slab.w/max(abs(r.dx),abs(r.dz))
 const d=1.53+(rim-1.53)*ease((y+2)/1.21)
 r.x=b.x-r.dx*d;r.z=b.z-r.dz*d
}

// A horizontal response only removes travel into the stone. It does
// not propel the walker away from a wall on landing or on a close start.
export function deflect(b,x,z,oldX,oldZ,y,surfaces){
 if(y<b.climb-.285){
   const hit=edgeAt(b,x,z)
   if(hit.gap>=.304)return
   const delta=max(0,min(.304,edgeAt(b,oldX,oldZ).gap)-hit.gap)
   return {x:x-hit.dx*delta,z:z-hit.dz*delta}
 }
 const index=surfaces()
 const block=obstruction(index,b,x,y,z)
 if(!block)return
 const n=block.hit.normal
 const len=hypot(n.x,n.z)
 if(len<.01)return {x:oldX,z:oldZ}
 const dx=n.x/len,dz=n.z/len
 const step=clamp((oldX-x)*dx+(oldZ-z)*dz,0,block.depth/len)
 return {x:x+dx*step,z:z+dz*step}
}

// Balance on an uneven crown. Sample at the ankle and the ball of
// each foot. Draw the stance in when the outer foot would hang free.
// The hips have to come down before the trailing leg can straighten.
export function carvingFeet(index,b,p,y,heading){
 const dx=sin(heading),dz=cos(heading)
 const sole=(side,along)=>{
    const x=p.x+side*dz+along*dx,z=p.z-side*dx+along*dz
    const hit=index.cast(x,y+.235,z,0,-1,0,.448,o=>o===b)
    if(hit&&hit.normal.y>.33)return hit.y-y
 }
 const feet=[]
 for(const s of [-1,1]){
    let best,score=Infinity
    for(const width of [.133,.089,.054]){
       const at=.021*s
       const heel=sole(s*width,at)
       if(heel===undefined)continue
       const ball=sole(s*width,at+.134)
       const cost=abs(heel)+.58*(.133-width)+(ball===undefined?.058:0)
       if(cost<score){
          const roll=clamp(Math.atan2(heel-(ball??heel),.134),-.47,.47)
          best={x:s*width,y:heel+.103/cos(roll),roll};score=cost
       }
       if(score<.027)break
    }
    feet.push(best??{x:s*.071,y:.089,roll:.19})
 }
 return {feet,lower:clamp(.135-min(feet[0].y,feet[1].y),.022,.166)}
}
