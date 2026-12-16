// Six turns, 1,320 treads. The two long flights meet on the annular
// landing. Flatten seven steps either side of each approach and share
// the remaining rise equally among the other treads.
const {PI,sin,cos,atan2,round,hypot,abs,min,max,sign}=Math
const tau=2*PI
export const grandBay=h=>h.x===-39&&h.z===-6
export const wellRadius=19,wellWidth=3.34,wellAngle=tau/220
export const pitchLength=wellAngle*wellRadius
export const grandLength=pitchLength*1320
export function altitude(i){
 const upper=i>=660
 return (upper?216:84)+132*min(1,max(0,(i-(upper?667:7))/646))
}
function index(x,z,y){
 const a=atan2(x,z)/tau
 return 220*(a+round((y-84)/44-a))
}
export function wellTread(x,z,y,margin=0){
 if(y<38||y>394||abs(hypot(x,z)-wellRadius)>wellWidth*.5+margin)return
 const i=round(index(x,z,y))
 if(i>=0&&i<=1320)return altitude(i)
}
export function grandGrip(p,y){
 const i=index(p.x,p.z,y)
 if(abs(hypot(p.x,p.z)-wellRadius)>wellWidth*.5+.67||i< -1||i>1321)return
 if(abs(altitude(i)-y)>.36)return
 return {spiral:true,grand:true,d:-pitchLength*min(1320,max(0,i)),direction:-1}
}
export function grandPoint(d){
 const a=-d/wellRadius
 return {x:wellRadius*sin(a),z:wellRadius*cos(a),y:altitude(-d/pitchLength)}
}
export function grandFeet(p,y,heading){
 const i=index(p.x,p.z,y)
 const level=wellTread(p.x,p.z,y,.09)
 if(level===undefined||abs(level-y)>.23)return
 const a=i*wellAngle
 const gradient=(altitude(i+.5)-altitude(i-.5))/pitchLength*sin(heading-a)
 return {...p,y,gradient,tread:(x,z)=>altitude(round(index(x,z,y))),ramp:(x,z)=>altitude(index(x,z,y)),
   dx:sin(heading),dz:cos(heading),weight:.42,edge:sign(cos(heading-a)),span:.88,crown:0}
}
export function grandLanding(n,slab){
 const cut=n===18
 const w=5.42
 // On the middle road the pendulum must swing through the floor.
 // Four approaches meet a continuous ring, without a central flag.
 if(!cut){
    slab(0,0,w,48);slab(0,0,48,w)
    slab(0,0,15.4,15.4,PI/4,0,1.73)
 }else for(const s of [-1,1]){
    slab(0,s*17.9,w,12.2)
    slab(s*17.9,0,12.2,w)
 }
 for(let i=0;i<40;i++){
    const a=i*tau/40
    slab(12*sin(a),12*cos(a),2*14.29*Math.tan(PI/40)+.03,4.52,a,0,1.15)
 }
}
// A small-amplitude spherical pendulum turns through a slow full circle
// of bearings. Re-entering the chamber resumes the same swing.
export const arm=250,frequency=Math.sqrt(9.81/arm),pin=346.2
export function motion(clock){
 const angle=.038*sin(frequency*clock)
 const azimuth=.31+clock*.0039,d=arm*sin(angle)
 return {angle,azimuth,x:d*cos(azimuth),z:-d*sin(azimuth),y:pin-arm*cos(angle),
    speed:abs(cos(frequency*clock)),strike:Math.floor(frequency*clock/PI)}
}

// The transverse walk is 5.42 m wide. Leave room at the sides to turn
// away from the tread before calling a crossing safe.
export function dial(flight){
 if(!flight?.grand)return
 const j=round(-flight.d*2/grandLength)
 if(abs(flight.d+j*grandLength/2)<2.12)return ['Six Turns','Ring of Hours','Pin of the Sky'][j]
}
