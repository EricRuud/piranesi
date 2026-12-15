// Handholds use the collision shapes of the current hall, in hall coordinates.
// A grip faces into the stone. Its landing is checked separately from its face.
import {pedestalGrip,pedestalTop,carvingFloor} from './pedestals.js'
import {ease,fluting} from './motion.js'
import {arcadeHold,arcadeFace,arcadeReturn,bridgeRail,outsideDeck} from './arcades.js'
import {jamb,projection,corbelFace} from './springing.js'
const {hypot,abs,min,max,sign,sin,cos,atan2}=Math

// The parapet is a second handhold above the pavement. A climb finishes
// over its coping, then settles onto the gallery on the other side.
export function crest(r){
 if(r.rail)return r.height+r.rail.lip
 if(r.block?.column&&r.height===24)return 25.62
 return r.height+(r.block?.landing?.deck.rail||0)
}

// The shaft narrows above its base. The feet, camera and automatic
// scramble must all leave room for the same piece of stone.
export function radiusAt(b,y){
 if(b.plinth&&y>=b.climb-.1)return b.r*.4
 if(b.column&&y>1.68&&y<14.9)return fluting(y-1)+.046
 if(b.column&&y>25.1)return 1.13
 return b.r
}

// The camera passes close to the tapered shaft, then the rings,
// acanthus leaves and projecting abacus. A single abrupt change in
// radius can cut a tangential sightline for just one frame.
export function lensRadius(b,y,x,z){
 // The end pier narrows into the upper shaft as the gallery takes
 // its weight. The slab and cross-arch have their own sightline tests.
 if(b.column&&b.climb===24&&y>21.7)return b.r+(1.13-b.r)*ease((y-21.7)/1.72)
 if(b.square){
    const foot=y<.65,cap=y>b.max-.32
    const w=foot?1.04:cap?.96:.78,d=foot?1.44:cap?1.415:1.165
    return hypot(x,z)/max(.0001,abs(x)/w,abs(z)/d)
 }
 if(b.column&&y<1.84){
    const corner=1.46*Math.sqrt((x*x+z*z)/max(.0001,x*x,z*z))
    const plinth=1.45+max(0,corner-1.45)*ease((1.18-y)/.17)
    const rings=1.45-.18*ease((y-1.17)/.31)
    return rings+(plinth-1.45)+(fluting(y-1)+.046-rings)*ease((y-1.57)/.27)
 }
 if(!b.column||y<14.65||y>17.3)return radiusAt(b,y)
 const neck=fluting(y-1)+.046
 const collar=neck+(1.17-neck)*ease((y-14.65)/.32)
 const leaves=collar+.21*ease((y-15.14)/.55)
 const rim=leaves+(b.r-leaves)*ease((y-15.54)/.44)
 const corner=1.74*Math.sqrt((x*x+z*z)/max(.0001,x*x,z*z))
 return rim+max(0,corner-rim)*ease((y-15.61)/.48)*ease((17.3-y)/.62)
}

// Keep a clear line to the handhold. On a low pedestal the feet travel
// all the way onto its rim. A wall or a tall pier stops at arm's length.
function clearApproach(blocks,r,p,x,z,y){
 const dx=x-p.x,dz=z-p.z,len=dx*dx+dz*dz
 if(!len)return true
 for(const b of blocks){
   if(b===r.block||y<b.min||y>=b.max)continue
   const u=b.x-p.x,v=b.z-p.z
   if(b.column&&y<1.02&&max(abs(x-b.x),abs(z-b.z))<1.65)return false
   const t=min(1,(dx*u+dz*v)/len)
   if(t<=0)continue
   const clearance=radiusAt(b,y)+.145
   if((u-dx*t)**2+(v-dz*t)**2<clearance**2)return false
 }
 return true
}

export function masonry(h,blocks,p,y,heading,terrain){
 const fx=sin(heading),fz=cos(heading)
 let best=null,score=Infinity
 function offer(r,d){
   const dot=r.dx*fx+r.dz*fz
   // At arm's length you can turn and catch a column beside you. A leap
   // needs a clear approach in the direction of travel.
   if(d>3.55||d<-.45||d>.85&&dot<.35||d>2&&dot<.73)return
   if(r.block?.column)columnFace(r,y)
   if(r.block?.arch)archFace(r,y)
   const x=r.x-.424*r.dx,z=r.z-.424*r.dz
   if(hypot(x-p.x,z-p.z)>(r.wall?3.74:3.35))return
   const step=r.block?.plinth&&r.height-y<=2.6
   if(!clearApproach(blocks,r,p,step?r.end.x:x,step?r.end.z:z,y))return
   // A catch may span open space, never the inside of a fallen shaft.
   if(terrain&&!terrain.clear(p,x,z,y))return
   const rank=d+1.42*(1-dot)
   if(rank<score){score=rank;best=r}
 }
 for(const b of blocks){
   if(!b.climb||y<b.min-.35)continue
   // A collision radius and a possible landing are not handholds.
   // Bare shafts still carry the rail and support a fall onto the base.
   if(b.column&&(!b.courses||y<-.45))continue
   const x=b.x-p.x,z=b.z-p.z
   if(b.landing){
      const edge=arcadeReturn(b,p,y)
      // The end pier shares its landing with the tall shaft. Leave
      // Space for the descent and E for the exposed flutes above it.
      if(edge&&best?.block?.engaged===b)edge.next=best
      if(edge)return edge
   }
   if(b.arch&&abs(y-b.climb)<.36&&abs(p.x-b.arch.tip)<.58&&abs(z)<1.11){
     const exit=sign(-z||1)
     const r={block:b,height:b.climb,width:.12,angle:atan2(0,-exit),exit,
       end:{x:b.arch.tip,z:b.z+.56*exit}}
     archFace(r,b.climb-1.51)
     return r
   }
   if(b.column&&b.climb!==24&&abs(y-b.climb)<.1&&hypot(x,z)<=b.r+.04){
     const exit=sign(-z||1)
     const r={block:b,height:b.climb,width:.55,angle:atan2(0,-exit),exit}
     columnFace(r,b.climb-1.51)
     return r
   }
   if(b.column&&b.climb===24&&abs(y-24)<.08&&abs(x)<1.24&&abs(abs(z)-2.26)<.95){
     return upperColumn(b,-sign(z))
   }
   if(y>b.climb-.34)continue
   const d=hypot(x,z)
   if(b.figure&&d>0&&d<b.extent+3.55){
     const r=pedestalGrip(b,p,y)
     if(r)offer(r,(r.x-p.x)*r.dx+(r.z-p.z)*r.dz)
     continue
   }
   if(d<.01||d>b.r+3.55)continue
   const dx=x/d,dz=z/d
   if(b.landing){
     const r=arcadeHold(b,dx,dz)
     // A rising tide can meet the pier halfway up. Take hold on
     // the near face before turning towards the circular cornice.
     const latest=b.landing.deck.walk?b.max-1.56:b.max-3.94
     r.from=min(latest,max(y,b.min)+.9)
     arcadeFace(r,y)
     if(b.landing.deck.walk&&y>latest-.9&&
        dx*b.landing.dx+dz*b.landing.dz<.45)continue
     offer(r,d-b.r)
     continue
   }
   const radius=b.column?1.46:b.r
   const r={x:b.x-radius*dx,z:b.z-radius*dz,dx,dz,height:b.climb,width:min(.55,radius*.4),block:b}
   if(b.column){
     // Swing around the capital, away from the stacked figures on the
     // inward face, and step beside the upper shaft on the gallery.
     r.angle=atan2(dx,dz)
     // A catch from water or a pile of debris starts on the near face
     // too. Otherwise the first arm movement can cross a whole shaft.
     r.turnFrom=min(10.04,max(.1,y+(b.deckTop?.89:0)))
     r.exit=sign(-dz||-b.z)
     if(b.climb===24)r.end=columnLanding(r)
   }
   if(b.arch){
     r.turnFrom=min(b.max-3.66,max(b.max-4.52,y))
     r.exit=sign(-dz||1)
     r.angle=atan2(dx,dz)
     r.width=.12
     r.end={x:b.arch.tip,z:b.z+.56*r.exit}
   }
   if(b.plinth)r.end={x:b.x-dx*b.r*.72,z:b.z-dz*b.r*.72}
   if(!b.plinth&&!b.arch&&!b.column){
      // A short return pier can share part of its capital with a much
      // taller shaft. Plant on its near edge, clear of the next column.
      const x=b.x-dx*b.r*.74,z=b.z-dz*b.r*.74
      if(blocks.some(c=>c!==b&&b.climb>=c.min&&b.climb<c.max&&
          (x-c.x)**2+(z-c.z)**2<(radiusAt(c,b.climb)+.24)**2))continue
      r.end={x,z}
   }
   offer(r,d-radius)
 }
 if(y>14&&y<22){
    const rail=bridgeRail(blocks,p,y,heading)
    if(rail)return rail
 }
 if(abs(y-24)<.08&&abs(abs(p.x)-12.39)<.87&&h.kind!=='moon'){
    const rail=handrail(blocks,p)
    if(rail)return rail
 }
 // The sides of the doorways lead to the gallery. The north/south
 // climbs turn inwards over its exposed edge. East and west emerge
 // through the breaks between the statues on the upper pavement.
 if(y>=-.5&&y<=24.08&&!['lake','ruin'].includes(h.kind)){
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
     const along=p.x*dz-p.z*dx,d=21.64-(p.x*dx+p.z*dz)
     if(abs(along)<6.5||d>3.55||h.kind==='moon'&&dx===-1)continue
     const shift=min(20.6,max(7.49,abs(along)))*sign(along)
     // Inside the great arch there is room for the body and the boom
     // at the inner jamb. Higher up, its curved soffit closes the corner.
     const exit=(dx?min(slot.last-.86,max(slot.first+.86,abs(shift))):jamb)*sign(along)
     const edge=dx?slot.outer:19.9
     const r={dx,dz,wall:{start:shift,exit,edge,from:min(17.9,max(2.6,y))},width:.54,height:24,
       end:{x:(edge+.73)*dx+exit*dz,z:(edge+.73)*dz-exit*dx}}
     wallFace(r,y)
     if(abs(y-24)<.08&&abs(exit-along)<.71&&abs(d-(21.64-edge-.73))<.68)return r
     if(y<23.68)offer(r,d)
   }
 }
 return best
}

function wallCourse(r,y){
 const {start,exit,from}=r.wall
 const along=start+(exit-start)*ease((y-from)/(19.9-from))
 const relief=21.53+1.061*ease((abs(along)-8.1)/1.31)
 const side=!!r.dx
 const crown=side?22.591:21.53
 const depth=relief+(corbelFace(y+1.69,side)-crown)*ease((y-14.46)/1.65)
 r.x=depth*r.dx+along*r.dz
 r.z=depth*r.dz-along*r.dx
}

// The coursing gives the general line of the ascent. A pilaster or a
// carving can project across it. Measure both shoulders and the chest
// at the chosen offset, then anticipate the next projection before
// the head reaches it. Memoise rows in the grip, never in the room.
function wallClearance(r,index,course,lane){
 const cache=r.wall.rows??=new Map()
 const key=course*16+lane
 if(cache.has(key))return cache.get(key)
 const {dx,dz}=r,y=course/6
 const q={dx,dz,wall:r.wall}
 wallCourse(q,y)
 let depth=.305
 for(const offset of [-.189,0,.189]){
    const side=lane*.18+offset
    const x=q.x-dx*.82+dz*side,z=q.z-dz*.82-dx*side
    for(const h of [.38,.81,1.02,1.22,1.38,1.49,1.61,1.726]){
       const clearance=h<.5?.19:h>1.6?.141:.116
       const hit=index.cast(x,y+h,z,dx,0,dz,.82+depth-clearance)
       if(hit)depth=hit.distance-.82+clearance
    }
 }
 // Fine acanthus leaves can sit between two rays. Check the space
 // occupied by the head and chest before accepting an exposed capital.
 if(y>10.52&&y<14.15){
    for(const [h,radius] of [[1.18,.285],[1.59,.222]]){
       const x=q.x+(depth-.405)*dx+lane*.18*dz
       const z=q.z+(depth-.405)*dz-lane*.18*dx
       const close=index.nearest(x,y+h,z,radius)
       if(close)depth-=radius-close.distance
    }
 }
 const d=max(-.71,min(depth,22.633-q.x*dx-q.z*dz))
 cache.set(key,d)
 return d
}

export function wallFace(r,y,index,v=0){
 wallCourse(r,y)
 if(!index||y>=22.4)return
 const u=y*6,a=Math.floor(u),t=v/.18,b=Math.floor(t)
 function offset(i,j){
    let d=.36
    for(let k=-4;k<=4;k++)d=min(d,wallClearance(r,index,i+k,j)+.089*abs(k))
    return d
 }
 function row(j){
    const lo=offset(a-1,j),p=offset(a,j),q=offset(a+1,j),hi=offset(a+2,j)
    return .25*(lo+2*p+q+(u-a)*(hi+q-p-lo))
 }
 const d=(row(b)*(1-t+b)+row(b+1)*(t-b))*ease((22.4-y)/.91)
 r.x+=d*r.dx;r.z+=d*r.dz
}

// Keep the mesh, walking surface, camera sweep and handholds in agreement.
export const slot={inner:18.57,outer:21.38,first:9.68,last:13.92}
export function galleryOpening(x,z){
 return abs(x)>slot.inner&&abs(x)<slot.outer&&abs(z)>slot.first&&abs(z)<slot.last
}
export function outerGallery(tile,s){
 const {inner,outer,first,last}=slot
 function slab(x1,x2,z1,z2){
    tile(s*(x1+x2)/2,23.5,(z1+z2)/2,x2-x1,1,z2-z1)
 }
 slab(18.3,inner,-24,24)
 slab(outer,24,-24,24)
 slab(inner,outer,-first,first)
 slab(inner,outer,last,24)
 slab(inner,outer,-24,-last)
}

function upperColumn(block,exit){
 const r={block,height:24,width:.55,exit,angle:sign(block.x)*Math.PI/2}
 r.end=columnLanding(r)
 columnFace(r,crest(r)-1.51)
 return r
}

// A surviving rail joins each pair of upper columns. The ends use the
// same stone faces as a full ascent, so a hand can pass from one to
// the other without changing position or bearing at the join.
function handrail(blocks,p){
 const dx=sign(p.x)
 const centre=12*Math.round(p.z/12)
 if(abs(centre)>12||abs(p.z-centre)>3.74)return null
 const column=z=>blocks.find(b=>b.column&&b.climb===24&&b.x===dx*12&&b.z===z)
 const a=column(centre-6),b=column(centre+6)
 if(!a||!b)return null
 const low=upperColumn(a,1),high=upperColumn(b,-1)
 return {dx,dz:0,x:low.x,z:p.z,height:24,width:0,end:{x:low.end.x,z:p.z},
   rail:{low,high,centre,start:p.z,rate:0,lateral:0,lip:1.62}}
}

// On the open span over a doorway the hands catch the paving itself.
// There is no continuous post below it. Keep both shoulders clear of
// the stepped corbels and leave room for the marked north ascent.
export function galleryLip(h,p,y,marked){
 if(h.kind==='lake'||h.kind==='ruin'||y>23.89||y<22.35)return
 const dz=sign(p.z),d=19.8-abs(p.z)
 if(d<0||d>1.65||abs(p.x)>5.76)return
 let left=-5.76,right=5.76
 if(dz<0&&marked){
    if(p.x<marked.x)right=marked.x-marked.width-.74
    else left=marked.x+marked.width+.74
    if(p.x<left||p.x>right)return
 }
 return {x:p.x,z:dz*19.8,dx:0,dz,width:0,height:24,transfer:22.035,end:{x:p.x,z:dz*21.21},
    rail:{open:true,low:{x:left},high:{x:right},centre:(left+right)/2,start:p.x,rate:0,lateral:0,lip:0}}
}

export function traverseRail(grip,dt,right,down,sprint){
 const rail=grip.rail
 const {low,high,centre,start}=rail
 const axis=grip.dx?'z':'x',side=grip.dx||-grip.dz
 const last=grip[axis]
 let target=last<=centre?low:high
 // The rail itself spans both shafts. Descend only at a pier with
 // projecting courses, even if the plain end is nearer.
 const canDescend=end=>!end.block?.column||end.block.courses
 if(!canDescend(target))target=target===low?high:low
 const follow=down&&!rail.open&&abs(right)<.15&&canDescend(target)
 const direction=follow?sign(target[axis]-last):right*side
 let next
 if(rail.spacing&&!direction){
    // Coast to the nearest double hold. A hand stopped halfway
    // between two steps would otherwise hang in the air.
    const d=rail.spacing,k=16
    rail.rest??=start+d*Math.round((last-start+rail.rate/12)/d)
    const error=last-rail.rest,drift=rail.rate+k*error,decay=Math.exp(-k*dt)
    next=rail.rest+(error+dt*drift)*decay
    rail.rate=(rail.rate-k*dt*drift)*decay
 }else{
    rail.rest=null
    rail.rate+=(direction*(sprint?2.02:1.13)-rail.rate)*(1-Math.exp(-12*dt))
    next=last+dt*rail.rate
 }
 grip[axis]=grip.end[axis]=min(high[axis],max(low[axis],next))
 if(rail.spacing&&grip[axis]!==next)rail.rate=0
 rail.lateral=(grip[axis]-start)*side
 return follow&&abs(grip[axis]-target[axis])<.001?target:null
}

// Clear the top rail by a full step on landing. The first shaft of
// the upper order is directly behind us if we stop at its centre line.
function columnLanding({block,exit}){
 return {x:block.x+sign(block.x)*.84,z:block.z+2.26*exit}
}

function turnToExit(r){
 const delta=atan2(0,-r.exit)-r.angle
 return atan2(sin(delta),cos(delta))
}

// In a cleft, climb straight until there is room to round the shaft.
// Sliding one coordinate along the debris while turning the other cuts
// across the inside of the column. Sample the intended arc at boot level.
export function columnRoute(r,terrain){
 const arc=turnToExit(r),b=r.block
 const samples=Math.ceil(abs(arc)*14)
 for(let n=1;n<=samples;n++){
   const t=r.angle+arc*n/samples
   const height=terrain.height(b.x-1.52*sin(t),b.z-1.52*cos(t))
   r.turnFrom=max(r.turnFrom,min(10.04,height+.08))
 }
}

// Follow the taper of the shaft and the projecting cornice. Keep a
// constant reach to the surface as the character moves around the column.
export function columnFace(r,y){
 const b=r.block
 const arc=turnToExit(r)
 const turn=r.angle+arc*ease((y-(r.turnFrom??.1))/2.77)
 const foot=ease((y-.65)/.97),cap=ease((y-12.12)/1.6)
 r.curve=foot*(1-cap)
 const radius=1.17+.29*(1-foot)+.54*ease((y-13.9)/1.32)+r.curve*(fluting(y)-1.17)
 let angle=turn+(r.around||0)/(radius+.424)
 if(b.deckTop)angle=outsideDeck(b,angle,r.angle+arc,y,r.turnFrom)
 r.dx=sin(angle);r.dz=cos(angle)
 // Follow the square corners of the pedestal and the little pier built
 // into the aisle's end column. Round the join so the shoulders can slide
 // from one curve to the other without an abrupt change in direction.
 let face=radius+max(0,1.46/max(abs(r.dx),abs(r.dz))-1.68)*ease((1.46-y)/.57)
 const post=b.engaged
 if(post&&y<post.max+.55){
    const u=b.x-post.x,v=b.z-post.z
    const along=u*r.dx+v*r.dz,across=u*r.dz-v*r.dx
    const lip=along+post.r-.5*across*across/(post.r+.424)
    face+=max(0,lip-face)*ease((post.max+.55-y)/.85)
 }
 r.x=b.x-face*r.dx;r.z=b.z-face*r.dz
 if(r.height===24&&y>12.6){
   // The arch spans the entire depth of the column above the capital.
   // Traverse its inner corner before reaching the underside of the vault.
   const u=ease((y-12.6)/2.19),s=sign(b.x)
   const bend=atan2(s*u,-r.exit*(1-u))
   r.dx=sin(bend);r.dz=cos(bend)
   const overhang=projection(y+.93)
   r.x=b.x-s*u*overhang
   const offset=radius-.4*u*(1-u)+u*.55*ease((y-19)/3)
   // The end bays meet the transverse gallery. Pass inside its corner
   // before turning onto the railing, with room for a shoulder on either side.
   const outer=abs(b.z)===18&&sign(b.z)===r.exit
   r.z=b.z+r.exit*(outer?offset+(1.51-offset)*ease((y-17)/2.7):offset)
 }
}

// The broken span has air below it. Intersect a vertical line with the
// radial and tangential extents of each surviving wedge. Keep its upper
// surface separate from the layer of rubble on the ground.
function archSection(b,x){
 const {spring,wedges}=b.arch
 x*=sign(b.x)
 let top=-Infinity,base=Infinity
 for(const {s,c,inner,outer,half} of wedges){
   const lo=max((inner-x*c)/s,(-half+x*s)/c)
   const hi=min((outer-x*c)/s,(half+x*s)/c)
   if(hi>=lo){
      top=max(top,spring+hi)
      base=min(base,spring+lo)
   }
 }
 return {top,base}
}
export function wedgeGap(b,x,y,z){
 const depth=abs(z-b.z)-1.08
 if(depth>.5||y<b.max-.85||y>b.climb+1.5)return Infinity
 x*=sign(b.x);y-=b.max
 let gap=Infinity
 for(const {s,c,inner,outer,half} of b.arch.wedges){
   const radius=x*c+y*s
   gap=min(gap,max(inner-radius,radius-outer,abs(y*c-x*s)-half))
 }
 return max(depth,gap)
}
// A fall beside the arch must stay on the same side of its facing.
// At the crown, shorten an uphill stride to match the slope of the
// stone. Below the curve there is room to walk right through.
export function archPassage(b,old,p,y,rise){
 if(!b||abs(p.z-b.z)>1.42||y>b.climb+1.5)return -Infinity
 const {top,base}=archSection(b,p.x)
 const depth=abs(p.z-b.z),previous=abs(old.z-b.z)
 if(top>y+rise&&depth<1.1&&y>=b.max-.35){
    // Let a swimmer or a sideways step clear the lip before crossing it.
    if(previous>=1.1&&top-y<=.22){
       p.z=old.z
       return y+rise
    }
    const prior=archSection(b,old.x).top
    if(previous<1.1&&prior!==-Infinity&&y>=prior-.35){
       let near=old.x,far=p.x
       for(let i=0;i<8;i++){
          const x=.5*(near+far)
          if(archSection(b,x).top>y+rise)far=x
          else near=x
       }
       p.x=near
       return y+rise
    }
 }
 const pier=abs(p.x-b.x)<1.26&&y<b.max-.22
 if(!pier&&(y>=top-.22||y+1.89<base))return -Infinity
 if(previous>=1.06){
    p.z=b.z+sign(old.z-b.z)*max(depth,min(previous,1.42))
 }else{
    p.x=old.x
 }
 return -Infinity
}
export function brokenPier(x,z,spring,radius,steps){
 const inc=1.37/radius,wedges=[]
 for(let i=0;i<steps;i++){
   const angle=(i+.47)*inc
   wedges.push({angle,s:sin(angle),c:cos(angle),inner:radius-.986,outer:radius+.986,half:inc*radius*.52})
 }
 const last=wedges.at(-1),tip=sign(x)*(last.outer*last.c-.14*last.s)
 const b={x,z,r:1.44,min:0,max:spring,arch:{spring,radius,wedges,tip}}
 b.climb=archSection(b,tip).top
 return b
}

export function archFace(r,y){
 const b=r.block,{spring,tip}=b.arch
 // Turn the corner on the supporting pier, then follow the curved band
 // diagonally to a point on the crown of the last remaining stone.
 const arc=atan2(0,-r.exit)-r.angle
 const from=r.turnFrom??spring-4.52
 const angle=r.angle+atan2(sin(arc),cos(arc))*ease((y-from)/(spring-1.43-from))
 r.dx=sin(angle);r.dz=cos(angle)
 const radiusAtCorner=1.06/max(abs(r.dx),abs(r.dz))+.21*ease((y-spring+2.3)/1.07)
 const rise=max(0,y-spring+1.51)
 const bend=min(1,rise/(r.height-spring))
 const theta=Math.asin(min(1,bend*Math.sqrt(max(0,1-(tip/b.x)**2))))
 r.x=b.x*cos(theta)-radiusAtCorner*r.dx
 r.z=b.z-radiusAtCorner*r.dz
}

export function stoneFloor(blocks,p,y,surfaces){
 let floor=-Infinity
 for(const b of blocks){
   // A fall along a fluted shaft first meets its three projecting
   // rings and then the square base. Catch those ledges from above
   // instead of allowing the shaft to widen through a falling body.
   if(b.column&&y>.97&&abs(p.x-b.x)<1.56&&abs(p.z-b.z)<1.56){
      const d=hypot(p.x-b.x,p.z-b.z)
      if(d<1.424&&y>1.58)floor=max(floor,1.63)
      else if(d<1.471&&y>1.41)floor=max(floor,1.46)
      else if(d<1.605&&y>1.16)floor=max(floor,1.21)
      else floor=max(floor,1.02)
   }
   if(b.arch){
     if(abs(p.z-b.z)<1.1&&y>b.max-.35){
        const ledge=archSection(b,p.x).top
        if(y>=ledge-.35)floor=max(floor,ledge)
     }
     // Include the side stop itself, even after converting from a
     // distant hall's world coordinates. A fall can catch the coping
     // from above but must not be pulled up onto it from underneath.
     if(abs(p.x-b.x)<1.305&&abs(p.z-b.z)<1.4201&&y>=b.max-.01)floor=max(floor,b.max)
     continue
   }
   if(b.figure&&surfaces){
     if(y<b.climb-.39||abs(p.x-b.x)>b.extent||abs(p.z-b.z)>b.extent)continue
     const base=pedestalTop(b,p.x,p.z)
     if(y>=base-.25)floor=max(floor,base)
     if(y<b.max+.68)floor=max(floor,carvingFloor(surfaces(),b,p.x,y,p.z))
     continue
   }
   // Landing on the crown of a carving or a low stone table from a
   // gallery should not permit the next frame to pass through its core.
   if((b.top||b.landing)&&y>=b.max-.01&&(p.x-b.x)**2+(p.z-b.z)**2<(radiusAt(b,b.max)+.04)**2)
      floor=max(floor,b.max)
   if(!b.climb||b.landing||b.climb===24||y<b.climb-.31)continue
   if((p.x-b.x)**2+(p.z-b.z)**2<(b.r+.04)**2)floor=max(floor,b.climb)
 }
 return floor
}
