// Routes over sculpture are discovered from the close mesh at the
// player's bearing. There are no authored heights for a knee or shoulder.
import {purchase} from './motion.js'
import {obstruction} from './pedestals.js'
const {abs,sin,cos,max,min,ceil,floor,hypot}=Math
const spacing=.115
const clamp=(x,lo,hi)=>min(hi,max(lo,x))

// A set of horizontal cuts through the marble. Include both sides of
// the body so a nearer forearm takes precedence over the torso behind it.
function section(index,b,p,base,dx,dz){
 const own=o=>o===b,rows=[]
 const count=ceil((b.max-base)/spacing)
 for(let k=0;k<=count;k++){
   const y=base+.044+spacing*k
   let d=Infinity,high=-1
   const depths=[]
   for(const side of [0,-.204,.204]){
      const x=p.x+dz*side,z=p.z-dx*side
      const hit=index.cast(x-dx*1.14,y,z-dz*1.14,dx,0,dz,3.49,own)
      const depth=hit?hit.distance-1.14:Infinity
      depths.push(depth)
      if(!hit)continue
      d=min(d,depth)
      high=max(high,hit.normal.y)
   }
   if(k){
      const last=rows[k-1]
      for(let i=0;i<3;i++){
         const rise=depths[i]-last.depths[i]
         // A corner or a fold that recedes at the top. Smooth
         // shafts, even ones with a slight taper, give no purchase.
         if(rise>.067&&last.depths[i]<last.d+.29)last.strong=true
      }
   }
   rows.push({y,d,depths,strong:high>.39})
 }
 return rows
}

// Horizontal clearance needed by knees, chest and head at a given
// height. Bound the slope so a projecting elbow draws the body away
// before the brow reaches it. Smooth the path within that envelope.
function pathThrough(rows){
 const path=[]
 for(let i=0;i<rows.length;i++){
   let d=Infinity
   for(let k=0;k<=15&&i+k<rows.length;k++){
      const margin=k<3?.263:k>13?.295:.383
      d=min(d,rows[i+k].d-margin)
   }
   path.push(min(1.95,d))
 }
 for(let i=path.length-2;i>=0;i--)path[i]=min(path[i],path[i+1]+.084)
 for(let i=1;i<path.length;i++)path[i]=min(path[i],path[i-1]+.084)
 return path.map((d,i)=>.5*d+.25*((path[i-1]??d)+(path[i+1]??d)))
}

// A place to stand needs a second sample under the other side of the
// boot and clear space above it. Reject a single protruding fingertip.
function perch(index,b,p,base,dx,dz,rows,path,ceiling){
 const own=o=>o===b
 let last=.92,limit=rows.length-1
 for(let k=0;k<rows.length;k++){
    const row=rows[k],feet=path[max(0,k-13)]
    if(row.strong&&row.d-feet<.84&&row.d-feet>-.07)last=row.y-base
    if(row.y-base>last+1.06){limit=k;break}
 }
 let best=null,score=-Infinity
 for(let k=limit;k>=2;k--){
   const row=rows[k]
   if(!Number.isFinite(row.d)||!row.strong&&rows[k+1]?.d<row.d+.13)continue
   if(best&&row.y<best.height-.51)break
   const start=path[max(0,k-13)]
   if(row.d-start>1.01||row.d-start<-.08)continue
   for(const side of [0,-.204,.204]){
     const edge=row.depths[side===0?0:side<0?1:2]
     if(!Number.isFinite(edge)||edge-start>1.015)continue
     for(const inset of [.173,.312]){
       const d=edge+inset
       const x=p.x+dx*d+dz*side,z=p.z+dz*d-dx*side
       const hit=index.cast(x,row.y+.387,z,0,-1,0,.55,own)
       if(!hit||hit.normal.y<.61||hit.y<base+.39||hit.y>ceiling)continue
       const y=hit.y
       const rank=y+.152*hit.normal.y-.235*abs(side)-.17*abs(d-start-.687)
       if(rank<=score)continue
       const bearing=sign=>index.cast(x+sign*.072*dz,y+.105,z-sign*.072*dx,0,-1,0,.211,own)
       if(!bearing(1)&&!bearing(-1))continue
       if(obstruction(index,b,x,y,z,.016))continue
       // Do not pull up under another outstretched arm.
       if(index.cast(x,y+.169,z,0,1,0,1.74,own))continue
       best={x,z,height:y,lip:edge};score=rank
     }
   }
 }
 return best
}

export function statueRoute(index,b,p,base,heading){
 const dx=sin(heading),dz=cos(heading)
 const rows=section(index,b,p,base,dx,dz)
 if(rows.length<4)return null
 const path=pathThrough(rows)
 if(path[0]<-.792||path[0]>.77)return null
 // Stop below the first impassable overhang. If the crown is out of
 // reach there may still be a perfectly usable elbow or knee lower down.
 let ceiling=Infinity
 for(let attempt=0;attempt<2;attempt++){
   const end=perch(index,b,p,base,dx,dz,rows,path,ceiling)
   if(!end)return null
   const height=end.height
   if(height<base+1.84){
     if(hypot(end.x-p.x,end.z-p.z)>1.45||end.lip<-.134)return null
     return {step:{...end,lip:max(.17,end.lip),heading,sculpture:b}}
   }
   const r={dx,dz,x:p.x,z:p.z,block:b,width:.061,base,height,end,sculpture:{path,p:{...p}}}
   const obstructionY=firstGap(index,r)
   if(obstructionY===null){
      statueFace(r,base)
      return r
   }
   ceiling=obstructionY+1.04
 }
 return null
}

function firstGap(index,r){
 const {dx,dz,base,sculpture:{p}}=r
 let miss=0
 for(let y=base+.05;y<r.height-1.51;y+=.113){
   const d=offset(r,y)
   const x=p.x+d*dx,z=p.z+d*dz
   if(obstruction(index,r.block,x,y,z,-.026))return y
   let found=false
   for(const s of [-1,1]){
      const reach=purchase(y,s,true)
      const hand=digitTarget(index,r,s,true,reach.height)
      if(hand&&hypot(x+dz*s*.203-hand.x,z-dx*s*.203-hand.z,y+1.42-hand.y)<.838){
         found=true;break
      }
   }
   if(found)miss=0
   else if(++miss>2)return y-.226
 }
 return null
}

function offset(r,y){
 const {path}=r.sculpture
 const u=clamp((y-r.base)/spacing,0,path.length-1)
 const i=floor(u),f=u-i
 return path[i]+((path[i+1]??path[i])-path[i])*f
}
export function statueFace(r,y){
 const d=.424+offset(r,y),{p}=r.sculpture
 r.x=p.x+d*r.dx;r.z=p.z+d*r.dz
}

// Both the action prompt and the button use this survey. Reuse it across
// camera, shadow and reflection passes until the bearing or footing changes.
export function statueSurvey(){
 let previous
 function reset(){previous=null}
 function reach(blocks,surfaces,p,y,heading){
   const dx=sin(heading),dz=cos(heading)
   for(const b of blocks){
      if(!b.figure||y<b.climb-.155||y>b.max-.36)continue
      const u=b.x-p.x,v=b.z-p.z
      if(u*u+v*v>(b.extent+.21)**2||u*dx+v*dz<-.11)continue
      if(y<b.climb+.36&&abs(u*dz-v*dx)>1.14)continue
      if(previous?.b===b&&abs(previous.y-y)<.042&&hypot(previous.x-p.x,previous.z-p.z)<.112&&cos(heading-previous.heading)>.994){
         return previous.grip
      }
      const index=surfaces()
      if(!index)return null
      const grip=statueRoute(index,b,p,y,heading)
      previous={b,...p,y,heading,grip}
      return grip
   }
   return null
 }
 return {reset,reach}
}

// The two hands see different stone beside a narrow neck or a fold.
// Choose an actual point on the mesh near the expected reach, including
// the sides of the cut. Cache in hall space so reversing finds the same
// purchase without searching the sculpture on each rendered frame.
function locate(index,r,s,hand,course){
 const {dx,dz,block,sculpture}=r
 const {p}=sculpture
 const key=4*course+(hand?0:2)+(s>0?1:0)
 const marks=sculpture.marks??=new Map()
 if(marks.has(key))return marks.get(key)
 const y=min(r.height-.018,.136+course*.5)
 const level=clamp(y-(hand?1.324:.185),r.base,r.height-1.51)
 const across=s*(hand?.237:.144),depth=offset(r,level)
 const x=p.x+dz*across+dx*depth,z=p.z-dx*across+dz*depth
 const own=o=>o===block
 const forward=hand?.387:.386
 const hit=index.nearest(x+dx*forward,y+.031,z+dz*forward,.542,own)
 let mark=null
 if(hit){
    const along=(hit.x-x)*dx+(hit.z-z)*dz
    const wide=(hit.x-x)*dz-(hit.z-z)*dx
    if(along>-.042&&along<(hand?.812:.735)&&abs(wide)<.439){
       mark={x:hit.x,y:hit.y,z:hit.z}
    }
 }
 marks.set(key,mark)
 return mark
}
export function digitTarget(index,r,s,hand,y){
 const t=(y-.136)*2
 const n=floor(t),u=t-n
 const a=locate(index,r,s,hand,n)
 if(u<.0001)return a
 const b=locate(index,r,s,hand,n+1)
 if(!a||!b)return a?{...a,fade:1-u}:b?{...b,fade:u}:null
 return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u}
}

// Let a fresh reach arrest a fall on the same face. Test a planted
// point, not the space between successive holds. The nearest edge
// must still be within reach of that shoulder, with no other stone
// between the arm and the carving.
export function recoverCarving(index,r,p,y,velocity){
 if(velocity>=0||velocity< -6.2||y<r.base+.035||y>r.height-1.18)return
 const {dx,dz}=r
 const level=clamp(y+.081*velocity,r.base+.035,r.height-1.515)
 const grip={...r}
 statueFace(grip,level)
 const x=grip.x-.424*dx,z=grip.z-.424*dz
 if(hypot(p.x-x,p.z-z)>.58)return
 for(const s of [-1,1]){
    const sx=p.x+dz*s*.203,sz=p.z-dx*s*.203
    const course=Math.floor((y+1.42-.136)*2)
    for(const k of [course+1,course]){
       const q=locate(index,grip,s,true,k)
       if(!q)continue
       const u=q.x-sx,v=q.z-sz,h=q.y-y-1.42
       if(h<-.18||u*dx+v*dz<.064)continue
       const reach=hypot(u,v,h)
       if(reach>.807||index.cast(sx,y+1.42,sz,u,h,v,reach-.044))continue
       grip.recover={level,side:s,mark:q}
       return grip
    }
 }
}
