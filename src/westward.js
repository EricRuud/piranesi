// A second guided visit through the vertical halls. Camera and gaze
// follow separate curves. Each frame is also reproducible off screen.
// Title, address, seconds, tide, wind clock, eye spline, gaze spline, lamp.
import {hall,localTide,span} from './atlas.js'
const chapters=[
 ['The returning sea',[-7,-3,0],7,137,8,[[3,1.38,6],[.7,1.17,-.3],[-4,1.09,-3]], [[-11,3.9,-8],[-11,11,-8]],'float'],
 ['Nine soundings',[-11,-5,0],8,102,11,[[-1,1.63,15],[1,1.15,8],[.33,1.47,-3]], [[0,12,-16],[0,6,-33]],'float'],
 ['Under the crossing',[-5,-5,-8],8,14,13,[[8,-91,8],[7,-91,3],[4,-90,0]], [[-1,-89,-14],[2,-84,-14]],'lamp'],
 ['Glass bells',[-11,-6,-12],9,16,2,[[4,-140,19],[2,-140,12],[-.6,-139.5,6]], [[1,-138,3],[-2,-133,-3]],'lamp'],
 ['The deep',[-11,-6,-12],6,28,19,[[-3,-136,2],[-1,-132,-.5]], [[2,-130,-4],[3,-132,-6]],'lamp'],
 ['The spring',[-7,-6,5],6,79,5,[[-5.8,66.1,-6.1],[-8,65.1,-7.6],[-10.1,65.3,-11.4]], [[-11,64,-16.7],[-13.2,65,-17.3]]],
 ['The white air',[-5,-4,4],6,23,14,[[2,53,5],[4,59,0],[5.3,66,-4]], [[0,66,-22],[1,85,-34]]],
 ['She who carries the day',[-5,-4,7],9,20,8,[[3,85.4,5],[.4,85.82,-7],[-2,87.4,-16]], [[0,104,-58],[2,119,-56]]],
 ['Chains',[-4,-4,7],6,42,8,[[-16.2,85.84,8],[-10,88.38,8],[-5.3,90.3,8]], [[9,94,8],[14,99,8]]],
 ['A second moon',[-5,-7,17],6,31,13,[[5,205.5,16],[1,206.4,14],[-2,208,15]], [[-9,213.2,8],[-9,214.8,8]]],
 ['The clock',[-3,-7,22],8,58,8,[[2,265.8,8],[-2,267,5],[-6,268,5]], [[-9,271,-8],[-9,274,-8]]],
 ['West through the door',[-8,-6,7],9,36,19,[[2,85.62,0],[-14,85.9,0],[-23,86.3,0]],[[-32,86,0],[-144,119,0]]],
 ['The meridian',[-11,-5,7],10,45,4,[[6,85.5,20],[1,86.6,11],[-6,88,3]], [[0,114,-48],[0,119,-48]]],
 ['An orbit',[-11,-6,10],8,66,19,[[24,118,19],[32,125,4],[21.8,129,-18]], [[0,118,0],[0,118,0]]],
 ['Cypresses',[-18,-5,7],8,52,8,[[.4,85.64,21],[-1.3,86.2,6],[-1.9,86.7,-9]], [[-1,91,-20],[7,93,-30]]],
 ['Sails',[-25,-5,7],10,31,9,[[1,85.4,21],[.6,87.5,-1],[-2,92,-14]], [[-.5,95,-20],[-8,103,-39]]],
 ['The far walk',[-25,-6,9],9,93,7,[[-3,110.2,16],[1,111.5,2],[3,117,-12]], [[12,116,11],[12,118,0],[0,119,-38]]],
 ['The whale above the orchard',[-16,-5,20],9,61,15,[[3,241.6,.55],[-10,246,-8],[-23,249,-19]],[[-96,245,-35],[-96,241,-48]]],
 ['The blue eye',[-18,-6,20],7,70,24,[[-19.1,241.7,22],[-15,242,20.9],[-12.4,242.7,20.39]],[[-10,242.8,20.8],[-10,242.7,20.82]]],
 ['The rib vault',[-18,-6,-23],11,81,9,[[.34,-270.84,22],[-1.4,-271.45,7],[.05,-270.65,-4]],[[0,-268,7],[-.5,-267,-14]],'lamp'],
 ['The southern sky',[-46,-6,-34],10,32,9.2,[[0,-404.5,23],[-2,-403,13],[-1,-402,1]],[[1,-398,9],[5,-400,-6]],'lamp'],
 ['The passing shower',[-11,-5,7],7,21,50,[[.1,85.2,-4],[.45,85.38,-11],[1.2,86,-22]],[[0,84,-17],[0,115,-48]]],
 ['The rose of the afternoon',[-32,-5,7],9,35,47,[[.1,85.32,10],[.03,86,-9],[.4,88,-21]],[[1,106,-64],[15.8,115,-60]]],
 ['The coloured floor',[-32,-6,7],7,44,56,[[-6,96,10],[-1,95,10],[4,87,5]],[[0,84,0],[.1,84,0]]],
 ['Six turns',[-39,-6,7],10,19,9,[[-2,85.7,16],[-7,86,13],[-12,91,6]],[[7,92,4],[-3,96,0]]],
 ['The ring of hours',[-39,-6,18],8,29,2,[[0,217.74,9.58],[1,219,8],[1.6,222,5]],[[.6,178,0],[9,96,-3]]],
 // Match the hole at the foot of the lens to the one overhead. The
 // last light enters from the west and carries back to the first gate.
 ['Through the crown',[-53,-6,7],9,40,13,[[4,88,21],[1.2,90,8],[-1,96,1]],[[0,133,0],[-16,141,-1]],'evening'],
 ['The shadow of a wing',[-3,-7,22],7,45,16,[[.3,266.3,4],[-6,267.2,5],[-12.1,269,3]], [[-9,270.2,-9],[-9,276,-7]],'evening'],
 ['The last door',[-8,-6,7],11,58,20,[[7,85.46,.16],[-11,85.74,.24],[-22.16,86.15,.74]],[[-26,85.98,-.8],[-134,99,-21]],'evening']

]
export const westDuration=chapters.reduce((a,c)=>a+c[2],0)
export const cuts=chapters.map(([title,,seconds,phase,, , ,effect],i)=>({title,seconds,phase,effect,
  at:chapters.slice(0,i).reduce((s,c)=>s+c[2],0)}))
function curve(ps,t){
 return ps[0].map((x,i)=>ps.length===2?x+(ps[1][i]-x)*t:
    x*(1-t)**2+2*ps[1][i]*t*(1-t)+ps[2][i]*t*t)
}
export function westFrame(seconds){
 let index=0
 while(index+1<cuts.length&&seconds>=cuts[index+1].at)index++
 const [title,room,length,start,wind,eyes,targets,effect]=chapters[index]
 const elapsed=Math.max(0,Math.min(length,seconds-cuts[index].at)),v=elapsed/length
 const t=v-.6*Math.sin(v*2*Math.PI)/(2*Math.PI),phase=start+elapsed
 const [x,y,z]=curve(eyes,t),[a,b,c]=curve(targets,t)
 const point={x:room[0]*span+x,z:room[1]*span+z,y}
 const height=y+(effect==='float'?localTide(phase,hall(...room),point).height:0)
 const pitch=Math.atan2(b-height,Math.hypot(a-x,c-z)),yaw=Math.atan2(x-a,z-c)
 return {title,index,lamp:effect==='lamp',evening:effect==='evening',args:[room,x,height,z,pitch,yaw,phase,wind+elapsed]}
}
