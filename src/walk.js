// Camera studies. Each is a continuous move through the live world, measured
// in local metres and radians. The two times are tide phase and animal clock.
import {tide} from './atlas.js'
export const passages=[
 // title, hall, seconds, initial phase, animation time, camera from, camera to
 ['Threshold',0,6,71,5.5,[-.65,1.36,17.74,.083,.031],[.22,2.39,11.62,.241,-.045]],
 ['Pinions',0,5,74,7.3,[-5.36,6.45,3.53,.267,.801],[-6.88,8.56,2.01,-.014,.918]],
 ['The steps',0,4,63,13.7,[-2.22,1.92,12.04,-.42,.354],[-2.58,.762,8.92,-.216,-.015]],
 ['The shoal',0,5,44,5.41,[-1.57,-4.26,-9.13,.008,3.39],[.71,-3.21,-7.91,.14,3.077]],
 ['The watchers',1,4,69,14,[-1.51,1.48,2.81,.318,-3.025],[.621,3.36,6.18,.16,-3.195]],
 ['The Faun',8,4,71,16.8,[-15.42,3.31,6.49,.134,1.883],[-18.74,4.89,8.31,.065,1.191]],
 ['Antlers',19,4,13,4.3,[-7.97,6.86,3.485,.098,.295],[-5.918,7.711,1.46,-.178,1.166]],
 ['The garden',4,4,57,9.3,[17.67,3.016,-17.016,.063,-.72],[16.56,5.42,-16.33,.174,-.746]],
 ['The nest',20,5,9,14.15,[-6.69,.875,14.82,-.155,-.422],[-5.86,1.13,16.612,-.109,.046]],
 ['The lake',17,6,74,4.62,[.019,1.873,16.87,.011,.21],[-1.85,2.88,11.03,.253,.264]],
 ['The bees',0,5,109,9.8,[-16.63,17.882,9.91,.178,1.812],[-18.46,19.185,11.694,.04,1.256]],
 ['The rising sea',0,7,111.75,13.4,[-1.,1.08,15.11,.074,.023],[1.351,1.54,14.022,.098,-.072],true],
 ['Mist',0,4,119,16.7,[-14.67,25.77,14.46,-.142,-.579],[-10.367,29.903,10.166,.052,-.721]],
 ['The lantern',0,5,120,5.3,[-.86,34.67,2.97,1.066,-.083],[.58,38.83,.46,1.478,.437]],
 ['A crowd',23,5,68,8.9,[-8.39,3.29,-2.493,.139,1.83],[-5.26,4.69,.037,.156,1.57]],
 ['The east door',23,7,73,10.6,[-6.91,1.08,-.81,.092,-1.599],[-.531,2.046,0,.171,-1.57]]
]
export const length=passages.reduce((t,shot)=>t+shot[2],0)
export function pose(i,elapsed){
 const [,room,duration,start,clock,a,b,afloat]=passages[i]
 const t=Math.max(0,Math.min(1,elapsed/duration))
 const u=t-.55*Math.sin(2*Math.PI*t)/(2*Math.PI)
 const q=a.map((x,k)=>x*(1-u)+b[k]*u)
 const phase=start+elapsed
 if(afloat)q[1]+=tide(phase).height
 return [room,...q,phase,clock+elapsed]
}
export const focus=passages.map((p,i)=>pose(i,p[2]/2).slice(1,4))
export function chapter(seconds){
 let i=0
 while(i<passages.length-1&&seconds>=passages[i][2]){
   seconds-=passages[i][2];i++
 }
 return i
}
export function walk(seconds){
 let i=0
 while(i<passages.length-1&&seconds>=passages[i][2]){
   seconds-=passages[i][2];i++
 }
 return pose(i,Math.min(seconds,passages[i][2]))
}
