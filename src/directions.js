import {dial} from './grand.js'
import {nave} from './district.js'
import {bridgeGuide} from './crossings.js'
import {western,reach} from './reaches.js'
import {vertical,plan,stone,stair,rise} from './vertical.js'
// Bearings for a walker. Keep one door in mind until a threshold is
// crossed. Only the stones in the current hall need to be surveyed.
import {atlas,hall,sideStair,span} from './atlas.js'
import {radiusAt} from './grips.js'
import {well} from './wells.js'
import {stairHeight} from './upper.js'
import {seaStairs} from './lower.js'
import {north,niche,rooks,beach,visitor,ledges} from './expedition.js'
const {abs,hypot,round,max,min}=Math
const clues=[
 {dest:atlas[13],title:'Find the visitor',point:visitor},
 {dest:atlas[9],title:'Read the chalk',point:rooks},
 {dest:atlas[10],title:'Find the stones',point:beach},
 {dest:atlas[13],title:'Return to the visitor',point:visitor},
 {dest:atlas[0],title:'Reach the western niche',point:niche}
]
export function errand(seen){
 if(!seen.has('met'))return clues[0]
 if(!seen.has('chalk'))return clues[1]
 if(!seen.has('pebbles'))return clues[2]
 if(!seen.has('promise')&&!seen.has('reported'))return clues[3]
 if(!seen.has('hive'))return clues[4]
}

const doors=[[0,-1,'North'],[1,0,'East'],[0,1,'South'],[-1,0,'West']]
const same=(a,b)=>a.x===b.x&&a.z===b.z
const moon=atlas.find(h=>h.kind==='moon')
const east={x:moon.x+1,z:moon.z}

// The moon room is a cul-de-sac. Go round it when crossing the
// western galleries. To enter or leave, take its one eastern door.
export function crossings(a,b){
 if(same(a,b))return 0
 if(same(a,moon))return 1+crossings(east,b)
 if(same(b,moon))return 1+crossings(a,east)
 const across=a.x===moon.x&&b.x===moon.x&&(a.z-moon.z)*(b.z-moon.z)<0
 const along=a.z===moon.z&&b.z===moon.z&&(a.x-moon.x)*(b.x-moon.x)<0
 return abs(a.x-b.x)+abs(a.z-b.z)+(across||along?2:0)
}

export function passage(h,dest,x,z){
 const remaining=crossings(h,dest)
 let nearest=Infinity,exit
 for(const [dx,dz,name] of doors){
    if(h.kind==='moon'&&dx!==1)continue
    const next=hall(h.x+dx,h.z+dz)
    if(next.kind==='moon'&&dx!==-1||crossings(next,dest)>=remaining)continue
    // Prefer a named, open hall when two routes are equally short.
    const score=hypot(24*dx-x,24*dz-z)+(sideStair(next,-1)?24:0)+(well(next)?15:0)+(next.kind==='hall'?8:0)
    if(score<nearest){
       nearest=score
       exit={x:25*dx,z:25*dz,name:name+' door',remaining}
    }
 }
 return exit
}

// Leave space to turn before a plinth or shaft. The flooded openings
// of sea stairs are swimmable. The underside of a flight or a bridge
// can close a passage just as the water reaches a swimmer’s shoulders.
const n=81,step=span/(n-1),half=span/2
const offsets=[1,n,-1,-n,n+1,n-1,1-n,-1-n]
const cell=v=>min(n-1,max(0,round((v+half)/step)))
const index=(x,z)=>cell(x)+n*cell(z)
const X=i=>i%n*step-half,Z=i=>Math.floor(i/n)*step-half
function pavement(h,space,water,x,z){
 const blocked=new Uint8Array(n*n)
 const low=space.decks().filter(d=>!d.walk&&water<d.top+(d.rail||0)+1&&
    (d.rail?d.spring<water+5.9:water||!sideStair(h,-1)))
 const ring=space.decks().find(d=>d.walk)
 const outside=ring&&hypot(x,z)>ring.outer+.45
 const pit=well(h),stairs=seaStairs(h),walls=ledges(h),terrain=space.terrain()
 for(let i=0;i<blocked.length;i++){
    const x=X(i),z=Z(i),u=abs(x),v=abs(z)
    if(vertical(h)){
       const y=h.storey*rise
       if(stone(h,x,z,y).floor!==y||plan(h).piers.some(b=>hypot(x-b.x,z-b.z)<b.r+.52)||
          max(u,v)>22.35&&min(u,v)>5.9)blocked[i]=1
       continue
    }
    if((u>20.7||z< -20.7||z>21.05)&&min(u,v)>5.94||
       pit&&hypot(x,z)<pit.r+.94||
       ring&&(water||outside)&&hypot(x,z)<ring.outer+1.42||
       !water&&v<10.64&&stairs.some(c=>abs(x-c)<3.65)||
       abs(u-16)<2.83&&z<20.66&&.6*(20-z)<(water>0?water+6.1:3.72)&&.6*(20-z)>water-4.4&&sideStair(h,x)||
       low.some(d=>abs(x-d.x)<d.w+1&&abs(z-d.z)<d.d+1)||
       walls.includes(north)&&abs(x-north.x)<1.97&&z< -18.45||
       walls.includes(niche)&&abs(z-niche.z)<1.68&&x< -19.31||
       h.kind==='moon'&&x< -11.97&&v<19.22||
       terrain&&terrain.height(x,z)>.28)blocked[i]=1
 }
 if(vertical(h)){
    // A point on a flagstone is not necessarily a safe place for a
    // running turn. Leave one cell for the second foot at a drop.
    const mask=blocked.slice()
    for(let i=0;i<mask.length;i++)if((i%n&&mask[i-1])||
       ((i+1)%n&&mask[i+1])||mask[i+n]||mask[i-n])blocked[i]=1
 }
 for(const b of space.blocks()){
    if(b.min>water||b.max<=water-2)continue
    // The path behind a Minotaur is just wider than a shoulder.
    const r=radiusAt(b,0)+(b.r>2?.56:.89)
    const wide=b.column?2.03:b.square?1.77:r,deep=b.square?2.17:wide
    for(let row=cell(b.z-deep);row<=cell(b.z+deep);row++){
       for(let i=row*n+cell(b.x-wide);i<=row*n+cell(b.x+wide);i++){
          if(b.column||b.square||hypot(X(i)-b.x,Z(i)-b.z)<=r)blocked[i]=1
       }
    }
 }
 return blocked
}

// Work back from the door. Keep the next stone for each place
// on the floor, including detours the player has yet to make.
function bearings(h,space,goal,water,x,z){
 const blocked=pavement(h,space,water,x,z)
 function closest(x,z,usable){
    let candidate=index(x,z)
    if(usable(candidate))return candidate
    let best=Infinity
    for(let i=0;i<n*n;i++){
       const d=(x-X(i))**2+(z-Z(i))**2
       if(d<best&&usable(i)){candidate=i;best=d}
    }
    return candidate
 }
 const end=closest(goal.x,goal.z,i=>!blocked[i])
 const queue=[end],next=new Int16Array(n*n).fill(-1)
 next[end]=end
 for(let j=0;j<queue.length;j++){
    const i=queue[j],col=i%n
    for(const d of offsets){
       const k=i+d
       if(next[k]!==-1||blocked[k]||abs(k%n-col)>1)continue
       const across=k%n-col
       if(across&&(blocked[i+across]||blocked[k-across]))continue
       next[k]=i;queue.push(k)
    }
 }
 return (x,z)=>{
    const start=closest(x,z,i=>next[i]!==-1)
    const gap=hypot(X(start)-x,Z(start)-z)
    let to=start
    if(gap<.93){
       // Aim as far along the chosen line as is clear, rather
       // than turning the needle at every little paving stone.
       while(to!==end){
          const q=next[to],dx=X(q)-x,dz=Z(q)-z
          const samples=Math.ceil(hypot(dx,dz)/.26)
          let clear=true
          for(let i=1;i<samples;i++){
             if(blocked[index(x+i*dx/samples,z+i*dz/samples)]){clear=false;break}
          }
          if(!clear&&to!==start)break
          to=q
       }
    }
    return {gap,to:to===end?goal:{x:X(to),z:Z(to)}}
 }
}

export function directions(){
 let room,task,exit,find,previous,water
 const along=bridgeGuide()
 function guide(h,walker,space,goal=errand(walker.visited),near){
    if(!goal)return
    const {foot}=walker
    const x=foot.x-h.x*span,z=foot.z-h.z*span
    const {dest,title,point}=goal
    const change=h!==room||goal!==task
    if(change){
       room=h;task=goal;water=undefined;find=previous=null
       exit=passage(h,dest,x,z)
       if(!h.storey&&western(h.x,h.z)){
          const {rim,u,v}=reach(h.x,h.z,0)
          // At sea level the only straight ways through the western
          // void are the two central roads. Approach them along the rim.
          if(rim&&exit&&nave(h.x+Math.sign(exit.x),h.z+Math.sign(exit.z))&&u&&v){
             const sx=exit.z?-Math.sign(u):0,sz=exit.x?-Math.sign(v):0
             exit={x:25*sx,z:25*sz,name:'Follow the outer walk',remaining:exit.remaining}
          }
       }
    }
    if(vertical(h)){
       if(walker.swim){
          const shore=near==='rim'
          return {dx:0,dz:1,hint:shore?'Climb out onto the stone':'Rise through a gap in the walk',stop:shore||foot.y< -3.5,dest,title}
       }
       if(walker.stairs?.grand){
          const landing=dial(walker.stairs)
          const hint=landing?'Step off at the '+landing:'Descend to the next striped crossing'
          return {dx:0,dz:1,hint,stop:true,dest,title}
       }
       if(nave(h.x,h.z)){
          const next=along(h,foot,dest)
          if(next&&!walker.stairs)return {...next,hint:h.storey?'Follow the bridge to the outer stairs':'Follow the crossing to the outer walk',dest,title}
          return {dx:0,dz:1,hint:walker.stairs?'Follow the flight to its landing':'Return to the bridge or climb to the next landing',dest,title,stop:true}
       }
       if(walker.stairs||h.storey){
          const toward=foot.y>0?'Descend':'Climb'
          const hint=walker.stairs?(abs(foot.y)>.26?toward+' to the middle pavement':'Step off to the south'):'Find the spiral on the south walk'
          if(walker.stairs||near==='stairs')return {dx:0,dz:1,hint:walker.stairs?hint:toward+' the spiral',stop:true,dest,title}
          if(!find||change)find=bearings(h,space,{x:stair.x,z:21.3},0,x,z)
          const {to}=find(x,z)
          return {dx:to.x-x,dz:to.z-z,hint,dest,title}
       }
    }
    if(!exit&&!point)return
    // The ebb can set a swimmer down halfway up a side stair.
    // Go down the treads and clear the newel before turning off.
    if(!walker.swim&&abs(abs(x)-16)<1.94&&z<20.64&&
       (stairHeight(h,x,z,foot.y)!==null||z>=20&&sideStair(h,x))){
       return {dx:Math.sign(x)*16-x,dz:21-z,hint:'Down the stairs',dest,title}
    }
    if(!walker.swim&&z>=20.64&&abs(abs(x)-16)<2.54&&sideStair(h,x)){
       // The hidden shelter closes the outside passage in the First.
       const outer=h.kind!=='bulls'&&(exit&&x*exit.x>0||!exit&&point===niche)
       return {dx:Math.sign(x)*(outer?19:13)-x,dz:21.11-z,hint:'Round the rail',dest,title}
    }
    // Rebuild only when the rise is large enough to change headroom.
    let level=walker.swim&&(sideStair(h,-1)||space.decks().length)?max(2,2*Math.ceil(foot.y/2)):0
    // A breaker can lift the shoulders twice in one stroke. Keep
    // the higher mark until the water settles below the last course.
    if(level&&level<water&&foot.y>water-3.6)level=water
    if(level!==water){
       previous=null;water=level
       find=bearings(h,space,exit||point,water,x,z)
    }
    if(!previous||hypot(previous.x-x,previous.z-z)>.24)previous={x,z,...find(x,z)}
    const {to,gap}=previous
    const dx=to.x-x,dz=to.z-z
    const range=!exit&&hypot(point.x-x,point.z-z)
    let hint,stop=false
    if(!exit&&point===niche&&(foot.y<16||walker.swim)&&range<3.5&&abs(z-niche.z)<1.41){
       hint=walker.swim&&foot.y>=niche.height-.1?'Swim to the hive':'Climb the western wall'
       stop=!!(walker.grip||walker.approach||walker.mantle)
    }else if(foot.y<-.3)hint=near==='rim'?'Climb over the edge':'Return to the pavement above'
    else if(foot.y>2.8&&!walker.swim&&!space.terrain())hint='Return to the pavement below'
    else if(walker.swim&&(water&&gap>2||!exit&&point===beach&&range<4.91&&foot.y>=2)){
       hint='Wait for the ebb';stop=true
    }else if(!exit){
       const here=point===visitor?'talk':point===rooks?'chalk':'pebbles'
       stop=near===here
       if(stop)hint=goal===clues[3]?'Ask about the name':dest.name
       else hint=(point===visitor?'Empty plinth':point===rooks?'North door':point===beach?'Marble beach':'Western wall')+' · '+round(range)+' m'
    }else{
       const left=exit.remaining
       hint=exit.name+' · '+(gap>1.4&&space.terrain()?'Climb the rubble':left===1?'Last crossing':left+' halls to go')
    }
    return {dx,dz,hint,dest,title,stop}
 }
 return {guide}
}
