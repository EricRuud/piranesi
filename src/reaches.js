import {pipeWalls} from './organ.js'
import {elevation,arcadePlan} from './arcades-west.js'
import {grandLanding,grandBay} from './grand.js'
// Seven-bay spans continue west from the lakes. Keep the horizontal
// address unwrapped. Only a builder's local frame repeats.
const {floor,abs,max,min,sin,cos,PI}=Math
export const western=(x,z)=>x<=-8&&z>=-9&&z<=-3
export const station=x=>floor((-8-x)/7)
export const axis=i=>-11-7*i
export const interior=(x,z)=>western(x,z)&&max(abs(x-axis(station(x))),abs(z+6))<3

// Each volume has its own proportions, order and transverse walks.
// The upper openings line up with clear air between decks of cloud.
export function volume(n){
 if(n>=7)return 7+11*floor((n-7)/11)
 return n>=0?0:11*floor((n+1)/11)-1
}
export const principal=n=>n===volume(n)
export const singular=[
 [-53,-6,7,'The House of Stars','There were eight rows of stars and twenty-four stars in a row. In the empty place in the middle a real bird went by. I made a note of this.'],
 [-25,-6,0,'The Organ of the Three Tides','On the flood the western pipes sang. I waited, thinking I should hear the same tune on the ebb. The answer came from the other side and in a deeper voice.'],
 [-46,-6,-34,'The Southern Sky','The stars followed one another above my head. I put out the lamp. There were seven great fishes. The spots on the smallest were the colour of honey.'],
 [-39,-6,7,'The Six Turns','I counted two hundred and twenty steps in a turn of the stair. The silver weight was still swinging when I came round for the second time.'],
 [-39,-6,18,'The Ring of Hours','Halfway up there was a hole in the middle of the clock. The wire passed through it without once brushing the marble.'],
 [-39,-6,29,'The Pin of the Sky','Below the pavement my finger touched the roof of a clock. The wire seemed thinner than a hair where it met the swinging weight below.'],
 [-32,-6,7,'The Rose of the Afternoon','The window had fallen out of the sky and been caught in eight threads. On the white pavement I saw the red of a flower pass through the foot of an Angel.'],
 [-18,-6,-23,'The Rib Vault','At first I counted fifteen arches. When the little lights passed over them I saw that the arches were ribs, and that I had swum the length of a great body.'],
 [-18,-6,18,'The Whale above the Orchard','The shadow that crossed the road was the shadow of a whale. A hundred birds were swimming in the air above its back.'],
 [-18,-5,20,'The Eye Gallery','From the second gallery I looked into its eye. The whole of the eastern sky was contained in a small piece of clear glass.'],
 [-11,-6,7,'The Engine of Heaven','I saw a little grey world turn in three circles of silver. The smallest moon travelled very quickly. Its shadow ran over my hands.'],
 [-11,-6,-12,'The Inverted Bell','There was no tongue in the great bell. A cloud of small lights rose through the place where the sound should have been.'],
 [-18,-6,7,'The Orchard of Gulls','All the trees leaned to the east. I thought the white fruit was nodding in the wind until one fruit opened its wings.'],
 [-25,-6,7,'The Loom of the Wind','A wind moved from one curtain to the next. I could follow its passage all the way across the Hall.'],
 [-11,-6,0,'The Nine Soundings','When the sea was low there were nine little islands. Later I found only the tops of the pillars.']
]
const names=['The Meridian','The Cypress Walk','The Silk Galleries','The Star of the Sea','The Listening Hall']
export function orderAt(i,base){
 if(i===6&&base===7)return 4
 if(i===5&&base===-34)return 4
 if(base===0)return 3
 if(base===-1)return 4
 if(!i&&base===-12)return 4
 if(i===4&&base>=7&&base<=29)return 4
 if(base===7&&i<3)return i
 if(base===7&&i===3)return 4
 const a=Math.imul(i+109,0x45d9f3b)^Math.imul(base,0x27d4eb2d)
 return ((a^(a>>>15))>>>0)%5
}
export function reach(x,z,n){
 const i=station(x),u=x-axis(i),v=z+6,base=volume(n),order=orderAt(i,base)
 return {i,u,v,base,order,main:n===base,centre:!u&&!v,rim:max(abs(u),abs(v))===3}
}
export function westernName(x,z,n){
 const {u,v,base,order,rim,main}=reach(x,z,n)
 const name=names[order]
 if(rim)return {name:(abs(u)===3?(u>0?'East':'West'):(v>0?'South':'North'))+' Stair · '+name,
    note:'The spirals meet the long crossings on the broad landings. The way back to the river lies east.'}
 return {name:main?name:n<0?'The Sunken Gallery · '+name:'The High Gallery · '+name,
    note:main?'The central road runs all the way to the next group of stairs.':
      'Follow a balcony to the outer courts. The long crossing lies '+(n-base)+' flights below.'}
}
// Construct an octagonal road from separate boards. Both sides of a
// boundary use the same centre line and meet at right angles to the cut.
function circuit(u,v,offset,width,walk){
 const a=abs(u),b=abs(v),d=offset-48
 if(a>1||b>1||!a&&!b)return
 if(!a)walk(-24,d*v,24,d*v,width)
 else if(!b)walk(d*u,-24,d*u,24,width)
 else{
   walk(-24*u,d*v,(d-6)*u,d*v,width)
   walk((d-6)*u,d*v,d*u,(d-6)*v,width)
   walk(d*u,(d-6)*v,d*u,-24*v,width)
 }
}
export function westernPlan(h,slab,piers,walk){
 const {u,v,main,base,centre,order,rim,i}=reach(h.x,h.z,h.storey)
 const n=h.storey,k=n-base
 if(rim){
    slab(0,22,48,4);slab(0,-21.5,48,5)
    for(const s of [-1,1])slab(s*21.5,.5,5,39)
    slab(0,0,38,main?6.4:3.5)
    slab(0,.5,main?6.4:3.5,39)
    piers.push({x:10,z:14,r:1.27,height:12})
    if(n%2===0)slab(-16.7,12,4.9,3.65)
    for(const x of [-17,17])for(const z of [-16,16])piers.push({x,z,r:1.15,height:12})
    if(!v&&main){
       // Squeeze the approach down to a human scale before the vast crossing.
       slab(0,0,30,10)
       slab(0,0,30,10,0,4.86,1.46)
       for(const s of [-1,1])for(let j=-2;j<=2;j++)piers.push({x:j*6.77,z:3.18*s,r:.64,height:3.6})
    }
    return
 }
 if(centre&&i===2)pipeWalls(n,piers)
 arcadePlan(elevation(i,u,v,base),k,piers,slab)
 if(abs(u)===2&&abs(v)===2)piers.push({x:u*6,z:v*6,r:5.6,height:12})
 if(abs(u)===2)slab(21.2*Math.sign(u),0,5.6,48)
 if(abs(v)===2)slab(0,21.2*Math.sign(v),48,5.6)
 if(!main){
    // A single crossing between the two spiral courts, with two
    // narrow returns running along the cheeks of the marble whale.
    if(i===1&&n===20){
       if(v===1)slab(0,0,48,4.8,0,0,1.08)
       // The eastern approach follows the initial line of sight to the
       // eye. Split the slant at the bay boundaries. Small square flags
       // keep both feet on the stone through the oblique joins.
       if(v===1&&u>=0){
          const at=x=>.55+(48*u+x-99)*Math.tan(PI/2-1.287)
          const a=u===0?19.41:-24,b=u===2?3:24
          walk(a,at(a),b,at(b),3.36,0,.94)
          for(const x of [a,b])slab(x,at(x),2.38,3.5,0,0,.92)
       }
       if(!u)for(const s of [-1,1]){
          if(v===1)slab(s*19.41,-12,4.19,24)
          if(!v){
             slab(s*19.41,21,4.19,6)
             slab(s*17.82,20.8,7.4,5.6)
             // A waist-high coping directly in front of each eye.
             slab(s*14.38,20.8,.48,5.6,0,1.08,1.08)
          }
       }
    }
    // Single-sided balconies never cut through the central void.
    if(abs(u)===2&&k%3===1)slab(12*Math.sign(u),0,15,6.2)
    if(abs(v)===2&&k%3===2)slab(0,12*Math.sign(v),6.2,15)
    if(k===4||k===8){
       const lane=((order+i+k)%2?1:-1)*2
       if(k===4&&v===lane)slab(0,0,48,3.2)
       if(k===8&&u===lane)slab(0,0,3.2,48)
    }
    return
 }
 if(grandBay(h)&&n>=7&&n<=29){
    grandLanding(n,slab)
    return
 }
 const w=[5.4,7.4,4.5,3.6,4.2][order]
 if(!v)slab(0,0,48,w,0,0,1.24)
 if(!u)slab(0,0,w,48,0,0,1.24)
 circuit(u,v,[66,54,59,48,63][order],w*.77,walk)
 if(centre){
    if(i===1&&n===18)for(const s of [-1,1])for(const z of [-14,14]){
       slab(s*5.6,z,4.2,4.2,0,0,1.87)
       piers.push({x:s*5.6,z,r:1.88,height:12})
    }
    const r=[17,14,16,12,18][order]
    for(let j=0;j<24;j++){
       const a=j*PI/12
       slab(r*sin(a),r*cos(a),2*(r+2.5)*Math.tan(PI/24)+.06,4.8,a,0,1.44)
    }
    slab(0,0,12,12,PI/4,0,2.15)
 }
 if(order===3&&abs(u)<=1&&abs(v)<=1)slab(0,0,13,13,PI/4,0,2.4)
 if(order===2&&abs(u)===abs(v)){
    // The loom carries two bias walks in addition to the warp and weft.
    if(u)walk(-24,-24*Math.sign(u*v),24,24*Math.sign(u*v),3.4)
    else for(const s of [-1,1])walk(-24,-24*s,24,24*s,3.4)
 }
 if(n>0&&order===1&&max(abs(u),abs(v))<=1){
    // Paired islands of planted stone, reached directly from the road.
    for(const s of [-1,1]){
       if(!u||!v){
          const x=!v?s*12:7*s,z=!v?7*s:s*12
          slab(x,z,9,9,PI/4,0,2.1)
          piers.push({x,z,r:1.13,height:9,tree:true})
       }
    }
 }
 if(abs(u)===2&&abs(v)===2){
    slab(u*6,v*6,17,17,0,0,3)
 }
}
