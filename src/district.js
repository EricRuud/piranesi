import {western,interior,westernName,westernPlan,singular} from './reaches.js'
// A 5 by 5 district of previously unnamed bays. The central nine share a
// single void. Only the outer ambulatory carries a continuous spiral.
const {abs,max,min,hypot,atan2,PI,sin,cos}=Math
export const district=(x,z)=>western(x,z)||x>=-7&&x<=-3&&z>=-7&&z<=-3
export const nave=(x,z)=>interior(x,z)||max(abs(x+5),abs(z+5))<=1
export const heart=h=>h.x===-5&&h.z===-5
export const highRoad=n=>n===0||(n-2)%5===0
const mod=(a,b)=>(a%b+b)%b
const courts=[
 ['The Court of the Spring','The Red Cloister','The Stair of the Moon','The Aviary','The White Chimney'],
 ['The Upper Lake','The North-Western Transept','The Way of the Sun','The North-Eastern Transept','The Rook Stair'],
 ['The Hanging Lake','The West Choir','The Nave of the Hours','The East Choir','The Gate of Noon'],
 ['The Lower Lake','The South-Western Transept','The Way of the Stars','The South-Eastern Transept','The Stair of the Wind'],
 ['The Mouth of the River','The Porphyry Stair','The Stair of Ivy','The Well of the Swifts','The Gate of Shells']
]
// Singular ensembles have one address and an observation of their own.
// Each feature is placed by the builder that owns that bay.
export const wonders=[
 [-5,-5,7,'She Who Carries the Day','The woman was holding up the day in one hand. I saw a flight of birds pass between her fingers.'],
 [-5,-5,10,'The Open Hand','A little road runs along the arm. I counted forty-seven slate and white bars on the clasp.'],
 [-5,-5,12,'The Gate in the Crown','The points of her crown are doors. As I went through one of them the shadow of my head fell on a cloud.'],
 [-5,-5,-8,'The Drowned Choir','Seven heads are bowed towards an empty place. The current sings in the hollow horns.'],
 [-5,-7,17,'The Moon in the Cage','There is a second moon in the House. It hangs on four chains and is slightly green on the underside.'],
 [-7,-6,5,'The Unstill Lake','Though I could hear the sea far below me, the lake at my feet was rising.'],
 [-3,-5,7,'The Gate of Noon','I went in stooping. On the other side I had to shade my eyes with both hands.'],
 [-3,-7,22,'The Winged Clock','The two wings are folded about a circle of silver. The whole instrument tells only one hour.'],
 [-7,-3,0,'The Mouth of the River','I followed the sound of falling water until I found the last step of a river.']
]
const index=new Map([...wonders,...singular].map(w=>[w.slice(0,3).join(','),w]))
export const wonder=h=>index.get([h.x,h.z,h.storey].join(','))
export function location(x,z,n){
 const special=index.get([x,z,n].join(','))
 if(!special&&western(x,z))return westernName(x,z,n)
 return {name:special?.[3]||courts[z+7][x+7],note:special?.[4]||
   (nave(x,z)?'The four stairs lie beyond the ends of the long bridges. Listen for the river to the west.':
   'One of the sixteen spiral courts around the great nave. Follow the water south or the gulls up.')}
}
export const hand=[
 // The face of the cuff, followed by the clasp above the shoulder.
 {x:18.8,z:-2.86,base:120,height:132,end:{x:18.8,z:-4.01}},
 {x:5.46,z:-7.4,base:132,height:144,end:{x:5.46,z:-8.61}}
]
export function clasp(h,p,y){
 if(!heart(h))return
 for(const r of hand){
   const top=y>=r.height-.12&&y<=r.height+.21
   const gap=p.z-r.z
   if(abs(p.x-r.x)>1.08||y<r.base-.16||y>r.height+.21||gap>(top?.2:1.78)||gap<(top?-1.89:.05))continue
   return {...r,dx:0,dz:-1,width:.58,ladder:true,clasp:true}
 }
}
// A walk is cut at its actual ends. All slab queries use the same positive
// Y rotation as Three. Neighbours meet at the same point even after unloading.
export function precinct(h,slab,piers){
 const {x,z,storey:n,seed}=h,centre=heart(h)
 const inner=nave(x,z),major=highRoad(n)
 function walk(a,b,c,d,w,top=0,t=.74){
    const q=atan2(b-d,c-a)
    slab((a+c)/2,(b+d)/2,hypot(a-c,b-d)+.03,w,q,top,t)
 }
 if(western(x,z))return westernPlan(h,slab,piers,walk)
 if(!inner){
    // The ring can be walked all the way round at every altitude.
    slab(0,22,48,4);slab(0,-21.5,48,5)
    for(const s of [-1,1])slab(s*21.5,.5,5,39)
    slab(0,0,38,major?5.4:3.2)
    slab(0,.5,major?5.4:3.2,39)
    if(major)for(const s of [-1,1])if(x!==-7||s===1)slab(s*13,-15,4.8,9)
    if(x===-5&&z===-7&&n===17)walk(0,14,-21.5,3.68,3.74)
    if(x===-3&&z===-7&&n===22){
       // The statue draws the eye off the central walk. Carry the
       // diagonal right through its plinth and onto the north rim.
       walk(0,5,-16.82,-21.27,3.63)
       slab(-9,-9,10,9,0,0,1.65)
       walk(-21,-7.7,-9,-7.7,4.04)
       walk(-9,-9,0,-9,3.2)
    }
    if(seed%3===0&&x!==-7)walk(-19,17.8,-2,0,2.33)
    if(n%2===0)slab(-16.7,12,4.9,3.65)
    piers.push({x:10,z:14,r:1.27,height:12})
    for(const s of [-1,1])for(const f of [-1,1]){
       piers.push({x:17.8*s,z:17.8*f,r:1.1,height:12})
       if((x+z)%2&&(x!==-7||s===1))piers.push({x:s*6.3,z:f*6.3,r:.73,height:12})
    }
    // A low vestibule, then a sudden view of the whole nave.
    if(x===-3&&z===-5||x===-7&&z===-5&&n!==3){
       const sign=x===-3?1:-1
       slab(sign*9,0,13,8.4)
       slab(sign*9,0,13,7.6,0,4.1,.83)
       for(const side of [-1,1])for(const u of [3.2,9.1,15])
          piers.push({x:sign*u,z:side*3.47,r:.55,height:3.9})
    }
    if(x===-7)reservoirStone(z,n,slab)
    return
 }
 const u=x+5,v=z+5
 if(suspended(h)&&n>=7&&n<=12){
    const end=(n%2?-1:1)*u
    slab(end*17,10.5*u,4.15,8.92)
    if(n===7||n===12)slab(end*17,3.76*u,4.12,6)
 }
 if(u)slab(u*21.8,0,4.4,48)
 if(v)slab(0,v*21.8,48,4.4)
 if(major){
    slab(0,0,48,5.2)
    if(centre&&n===7){
       // The processional way parts around the feet and rejoins behind.
       slab(0,-11,29,23,0,0,2.1)
       slab(0,11,5.2,26)
       slab(0,-22,5.2,4)
    }else slab(0,0,5.2,48)
    if(!centre&&((seed%4===1)||!n))slab(0,0,10.4,10.4,PI/4)
 }else if(n>=8&&n<=11){
    // Leave the height of the central figure clear. The eastern spur
    // reaches the hanging cuff and the western spur leaves the crown.
    if(n===10&&z===-5&&x>=-5)walk(centre?16:-24,0,24,0,5.8)
    if(n===11&&centre){
       walk(18.8,-4.21,5.46,-6.09,2.36)
       slab(18.8,-4.34,3.6,2.96)
       slab(5.46,-6.18,3.08,2.44)
    }
    if(n===11&&z===-5&&x===-6)walk(-24,0,24,0,3.6)
    if(n===11&&centre){walk(-24,0,-13,0,3.6);walk(-13,0,4,-5.76,2.52)}
 }else{
    // The intermediate spans zigzag through the void. The sign alternates
    // with each bay. A turn in one span is the start of the next.
    const lane=mod(Math.floor(n/5),3)-1,even=n%2===0
    const i=even?u:v,offset=(i===0?-1:1)*(8+mod(n,8))
    if((even?v:u)===lane){
       if(even)walk(-24,offset,24,-offset,3.16)
       else walk(offset,-24,-offset,24,3.16)
    }
 }
 if(centre){
    if(n===-8)for(let j=0;j<16;j++){
       const a=j*PI/8
       slab(15.2*sin(a),15.2*cos(a),7.74,7.6,a,0,1.62)
    }
    if(n===10)slab(18.8,-1.6,3.4,3.1)
    if(n===12){
       slab(0,-9.6,16,6)
       for(const s of [-1,1])for(const u of [-6,-3,3,6])
          piers.push({x:u,z:-9.6+s*2.73,r:.35,height:3.28})
    }
    for(const r of hand)if(n*12===r.base)slab(r.x,r.z-.36,1.82,.72,0,12,12)
 }
 if(u||v){
    for(const s of [-1,1]){
       if(u)piers.push({x:u*18.14,z:13*s,r:1.58,height:12})
       if(v)piers.push({x:13*s,z:v*18.14,r:1.58,height:12})
    }
 }
}

// The three basins are open above their beds. A narrow channel pierces
// each south wall and runs past the outside edge of the balcony.
export const lakes=[
 {z:-6,n:5,depth:5.18,lip:3.14},
 {z:-5,n:3,depth:5.18,lip:3.14},
 {z:-4,n:1,depth:5.18,lip:3.14}
]
export const riverX=-11
function reservoirStone(z,n,slab){
 // Continue the trough on the receiving side of the shared arch.
 const prior=lakes.find(l=>l.z+1===z&&l.n===n)
 if(prior){
    slab(riverX,-18,3.6,12,0,prior.lip,.52)
    for(const s of [-1,1])slab(riverX+s*1.65,-18,.3,12,0,prior.depth,prior.depth-prior.lip)
 }
 const lake=lakes.find(l=>l.z===z&&l.n===n)
 if(!lake)return
 slab(riverX,-9,12,16,0,0,1.55)
 slab(riverX,11.5,3.6,25,0,lake.lip,.52)
 for(const s of [-1,1])slab(riverX+s*1.65,11.5,.3,25,0,lake.depth,lake.depth-lake.lip)
 for(const s of [-1,1]){
    slab(riverX+s*6,-9,.46,16,0,lake.depth,lake.depth)
    slab(riverX+s*3.76,-1,4.5,.5,0,lake.depth,lake.depth)
 }
 slab(riverX,-17,12,.52,0,lake.depth,lake.depth)
 slab(riverX,-1,3,.58,0,lake.lip,lake.lip)
 // Broad steps on the east side permit entrance to and exit from the pool.
 for(let i=0;i<24;i++){
    const t=(i+1)*lake.depth/24
    for(const s of [-1,1])slab(-5+s*(23.5-i)*.31,-11,.32,3,0,t,t+.28)
 }
}

// Two opposed five-flight stairs hang in the clear space either side
// of the colossus. Each footfall belongs to a real half-metre tread.
export const suspended=h=>h.x===h.z&&(h.x===-4||h.x===-6)
export function flight(h,n=h.storey){
 if(n<7||n>=12||!suspended(h))return
 const hand=h.x+5,dir=(n%2?1:-1)*hand
 return {dir,z:hand*(n%2?8:13),base:n*12,length:30}
}
export function stepHeight(f,x){
 return f.base+max(0,min(60,Math.floor((x*f.dir+15)*2)+1))*.2
}
export function suspendedGrip(h,p,y){
 if(!suspended(h))return
 for(const n of [h.storey,h.storey-1]){
    const f=flight(h,n)
    if(!f||abs(p.z-f.z)>1.72||abs(p.x)>17.55||abs(stepHeight(f,p.x)-y)>.39)continue
    return {...f,suspended:true,d:max(-31.38,min(1.38,-(15+p.x*f.dir))),direction:-1}
 }
}
export function flightPoint(f,d){
 return {x:(-15-d)*f.dir,y:f.base+max(0,min(12,-.4*d)),z:f.z}
}
export function flightFeet(h,p,y,heading){
 const f=suspendedGrip(h,p,y)
 if(!f)return
 const tread=x=>stepHeight(f,x)
 const ramp=x=>f.base+max(0,min(12,.4*(x*f.dir+15)))
 return {...p,y,tread,ramp,dx:Math.sin(heading),dz:Math.cos(heading),gradient:.4*f.dir*Math.sin(heading),
    weight:.4,edge:0,span:.85,crown:0}
}
