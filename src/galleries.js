import {drumLips} from './courses.js'
import {well} from './wells.js'
import {fountain} from './springs.js'
// The connective galleries are conjectural. Stay inside the same outer
// envelope and preserve all four thresholds and the open axis of a stair.
import * as T from '../vendor/three.module.min.js'
import {foliage} from './orders.js'
import {landing} from './arcades.js'
import {shellPoint,firstLip,courseHeight} from './rounds.js'
import {Surface} from './natural.js'
import {emblem} from './carvings.js'
const {PI,sin,cos}=Math
const tau=PI*2
const profiles={
 rotunda:['nw','s1','court'],
 bridges:['ten','sw','twentytwo','n8'],
 vault:['nw2','sw1','flight','east'],
 aisles:['s2','twelve','nw5'],
 spring:['water'],
 loggia:['six','flock','gold']
}
export const orders=Object.keys(profiles)
const designed=new Map(orders.flatMap(key=>profiles[key].map(k=>[k,key])))
function bayIndex(h){
 const k=Math.imul(h.x+715,1299721)^Math.imul(h.z-7919,48017)
 return ((k^(k>>>17))>>>0)%13
}
export function order(h){
 if(h.kind==='hall'){
   // A stable sequence, with pauses of plain, open nave between complex bays.
   const bay=bayIndex(h)
   // Two formerly open bays, including the First Eastern and Fourth
   // Northern Halls. Keep the six baked lighting profiles in their order.
   if(bay===7||bay===9)return 'antechamber'
   return bay<6?orders[bay]:null
 }
 return designed.get(h.kind)
}
const limestone=0xfff7e4,porphyry=0x924d42,vein=0xbc995f,verde=0x628181,pearl=0xddd3c8
const pieces=new Map()
function lathe(points,n=96){
 const id=JSON.stringify(points)+n
 if(!pieces.has(id))pieces.set(id,new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),n))
 return pieces.get(id)
}
function spandrel(radius,height,edge){
 const key='span'+radius
 if(pieces.has(key))return pieces.get(key)
 const path=new T.Shape()
 path.moveTo(-edge,0)
 path.lineTo(-edge,height)
 path.lineTo(edge,height)
 path.lineTo(edge,0)
 path.absarc(0,0,radius,0,PI,false)
 path.closePath()
 const g=new T.ExtrudeGeometry(path,{depth:1,bevelEnabled:false,curveSegments:32})
 g.translate(0,0,-.5)
 pieces.set(key,g)
 return g
}
function annulus(outer,inner,h){
 return lathe([[inner,0],[outer,0],[outer,h],[inner,h],[inner,0]])
}
// A staggered bond of overlapping stones. Put a bevel just under each
// half-metre purchase. The darker beds are visible even in direct sun.
function scales(){
 if(pieces.has('scales'))return pieces.get('scales')
 const g=new Surface()
 for(let k=0;k<19;k++){
   const n=k<10?48:36,lip=firstLip+k*courseHeight
   for(let i=0;i<n;i++){
     const t=i+17*k,wear=.5+.5*sin(176.25*t)
     const moulding=k%5===0
     const high=(moulding?.064:.039)+.014*wear
     const profile=[[-.486,-.021,.33],[-.454,.022,.77],[-.113,.029,.97],
       [-.086,high,.62],[-.018,high,.93],[.014,-.019,.44]]
     const points=profile.map(([h,r])=>shellPoint(lip+h,r))
     g.grid(profile.length-1,4,(u,v)=>{
       const j=Math.round(v*(profile.length-1))
       let [r,y]=points[j]
       const edge=u===0||u===1
       const along=edge||u===.5?u:u<.5?.021:.979
       const a=(i+(k%2)*.5+along)*tau/n
       const l=(edge?.39:profile[j][2])*(.79+.21*wear)
       if(edge)r-=.034
       return [[r*sin(a),y,r*cos(a)],[l,l*(moulding?.84:.96),l*(moulding?.62:.87)]]
     })
   }
 }
 const geometry=g.geometry()
 pieces.set('scales',geometry)
 return geometry
}
// Project the moulding onto the same curve as the bed joints. The
// scallops on the paving indicate the twelve ribs that end at piers.
function rib(){
 if(pieces.has('rib'))return pieces.get('rib')
 const g=new Surface()
 const stone=(s,w,h,tone)=>{
   const [r,y]=shellPoint(s,h)
   return [[r*sin(w/r),y,r*cos(w/r)],[tone,tone*.91,tone*.737]]
 }
 const bead=[[0,.073,.81],[.054,.083,.97],[.081,.076,.63],[.089,.054,.26],
    [.107,.067,.82],[.132,.069,.99],[.143,.034,.39],[.164,.014,.29]]
 g.grid(45,14,(u,v)=>{
   const q=Math.round(14*u)-7
   const [w,h,l]=bead[Math.abs(q)]
   return stone(11.5+9.27*v,Math.sign(q)*w*(1-.27*v),h,l)
 })
 for(let i=0;i<4;i++){
   const joint=12.09+2.5*i
   g.grid(4,32,(u,v)=>{
     const a=tau*u,k=.5+.5*cos(8*a)
     const w=.247*(.04+.96*v)*(.68+.32*k)
     const h=.081+.049*sin(PI*v)*(.32+.68*k)-.07*v**6
     return stone(joint+sin(a)*w,w*cos(a),h,.37+.48*k+.13*sin(PI*v))
   },true,true)
 }
 const geometry=g.geometry()
 pieces.set('rib',geometry)
 return geometry
}
// Individual masonry coffers in a cylindrical or hemispherical shell.
// The recessed panels, beads and lips form a continuous vault below the roof.
function coffers(spherical,detailed){
 const key='coffers'+spherical+detailed
 if(pieces.has(key))return pieces.get(key)
 const g=new T.BufferGeometry(),points=[],ix=[]
 const sectors=spherical?32:18,bands=spherical?5:16
 const fn=(u,v,r)=>{
    if(spherical){
       let a=u*tau,b=v*1.192
       return [r*cos(b)*sin(a),r*sin(b)*.721,r*cos(b)*cos(a)]
    }
    return [-r*cos(PI*u),r*sin(PI*u),17.96-v*35.92]
 }
 for(let i=0;i<sectors;i++)for(let j=0;j<bands;j++){
    if(!spherical&&Math.abs(i-8.5)<2.4&&Math.abs(j-7.5)<3.6)continue
    const ring=(shrink,depth)=>{
      const pts=[[0,0],[.5,0],[1,0],[1,.5],[1,1],[.5,1],[0,1],[0,.5]]
      const ids=[]
      for(let [a,b] of pts){
        const u=(i+a+(.5-a)*shrink)/sectors,v=(j+b+(.5-b)*shrink)/bands
        ids.push(points.length/3)
        points.push(...fn(u,v,(spherical?8.94:11.09)+depth))
      }
      return ids
    }
    const join=(a,b)=>{
      for(let k=0;k<8;k++){
        const t=(k+1)%8
        ix.push(a[k],b[k],a[t],b[k],b[t],a[t])
      }
    }
    const inner=ring(0,0)
    let rim=inner
    for(let [inset,up] of (detailed?[[.091,0],[.133,-.08],[.168,-.073],[.231,.184],[.361,.207],[.401,.29],[.671,.309],[.791,.23],[.998,.18]]:[[.19,0],[.31,.25],[.998,.257]])){
       const next=ring(inset,up)
       join(rim,next)
       rim=next
    }
    // Close each stone on its outer side to catch shadow and bounce rays.
    const outer=ring(0,.481)
    for(let k=0;k<8;k++){
       const t=(k+1)%8
       if((k<2&&j===0)||(k>=4&&k<6&&j===bands-1)||!spherical){
          ix.push(inner[k],inner[t],outer[k],outer[k],inner[t],outer[t])
       }
    }
    for(let k=1;k<7;k++)ix.push(outer[0],outer[k],outer[k+1])
 }
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(ix)
 g.computeVertexNormals()
 pieces.set(key,g)
 return g
}
export function galleryParts({kind,h,near,put,M,column,box,round,arc,statue,blocks,decks}){
 const style=order(h)
 if(!style)return
 const stone=(g,...args)=>put(g,M.stone,...args)
 function pillar(x,z,y,height,r,c,accent=limestone){
   stone(column,x,y+height*.501,z,r,height*.953,r,c)
   box(x,y+.16,z,r*2.71,.32,r*2.71,accent)
   box(x,y+height-.1,z,r*2.77,.223,r*2.77,accent)
   if(near){
      drumLips(put,M.stone,x,z,y,height,r)
      for(let [dy,w,d] of [[.34,1.32,.106],[.448,1.116,.158],[height-r*1.61,.986,.128],[height-.24,1.186,.103]])
         round(x,y+dy,z,r*w,d,accent)
      if(r>.39)put(foliage,M.statue,x,y+height-r*1.435,z,r*.939,r*.924,r*.939,accent)
   }
   const pier={x,z,r:1.27*r,min:y||-.12,max:y+height,climb:y+height}
   blocks.push(pier)
   return pier
 }
 const roundel=(o,i,b,y,c)=>stone(annulus(o,i,b),0,y,0,1,1,1,c)
 function arcade(x,y,z,r,angle=0,shade=vein){
    stone(arc(r,.514),x,y,z,1,1,.919,limestone,angle)
    if(near){
       stone(arc(r+.051,.081),x,y,z,1,1,1.077,shade,angle)
       stone(arc(r+.312,.142),x,y,z,1,1,1.016,shade,angle)
       box(x,y+r+.279,z,.416,.687,1.197,shade,angle)
    }
 }
 if(style==='antechamber'){
    // Four low passages through thick, round masses of stone. The small
    // opening over the centre widens just enough to clear a spiral stair.
    const pit=well(h)
    const R=pit?8.22:6.96,half=R*sin(PI/8),chord=R*cos(PI/8)
    const inner=pit?pit.r+.88:3.18,outer=pit?10.38:8.54
    const base=3.94,radius=half-.74,bottom=base+radius+.56
    const deck={inner,outer,bottom,top:bottom+.78,walk:outer-.86}
    const arch=deck.arch={angle:PI/2,half,chord,radius,base,filled:true}
    const span=spandrel(arch.radius+.1,deck.bottom-arch.base,half)
    for(let i=0;i<8;i++){
       const a=i*PI/4,t=a+PI/8
       const post=pillar(R*sin(t),R*cos(t),0,arch.base,.73,verde)
       landing(post,deck,deck.outer*sin(t),deck.outer*cos(t),-sin(t),-cos(t),deck.outer-deck.walk)
       if(i%2){
          const r=pit?2.34:2.03,centre=outer-r-.07
          const x=centre*sin(a),z=centre*cos(a)
          round(x,bottom/2,z,r,bottom,pearl)
          blocks.push({x,z,r,min:-.12,max:bottom})
          if(near){
             for(const y of [.22,.51,3.84,bottom-.21])round(x,y,z,r+.09,.196,verde)
             put(emblem(i>>1),M.statue,x-r*sin(a),2.4,z-r*cos(a),1.17,1.46,.7,limestone,a+PI)
          }
       }else{
          const x=chord*sin(a),z=chord*cos(a)
          stone(span,x,arch.base,z,1,1,.94,pearl,a)
          arcade(x,arch.base,z,arch.radius,a,verde)
       }
    }
    roundel(outer,inner,deck.top-bottom,bottom,pearl)
    if(near){
       // Inlaid rings trace the light on the pavement and the way back
       // down from the roof. Leave the middle of a well completely open.
       for(const r of [inner,inner+.22]){
          roundel(r+.084,r,.015,0,verde)
          roundel(r+.084,r,.014,deck.top,verde)
       }
       for(const r of [inner+.16,inner+.41,chord-.33,outer-.3])roundel(r,r-.096,.08,bottom-.074,vein)
       for(let i=0;i<8;i++){
          const a=(i+.5)*PI/4
          round(deck.walk*sin(a),deck.top+.003,deck.walk*cos(a),.25,.012,verde)
       }
    }
    // Carry the low sightline almost to the two opposite sills. The
    // cross passage stays open to the side galleries and their shafts.
    const east=bayIndex(h)===9
    const start=outer+2.85,end=20.44,length=(end-start)/2,width=3.13
    for(const sign of [-1,1]){
       const mid=sign*(start+length)
       const roof={x:east?mid:0,z:east?0:mid,w:east?length:width,d:east?width:length,bottom:4.36,top:5.12}
       decks.push(roof)
       for(const side of [-1,1])for(const offset of [.85,length,2*length-.85]){
          const along=sign*(start+offset),across=2.41*side
          const post=pillar(east?along:across,east?across:along,0,roof.bottom,.455,verde)
          if(east)landing(post,roof,along,width*side,0,-side)
          else landing(post,roof,width*side,along,-side,0)
       }
       box(roof.x,4.46,roof.z,2*roof.w,.2,2*roof.d,pearl)
       box(roof.x,4.76,roof.z,2*roof.w-.16,.4,2*roof.d-.16,verde)
       box(roof.x,5.04,roof.z,2*roof.w,.16,2*roof.d,limestone)
    }
    decks.push(deck)
 }else if(style==='rotunda'){
    const n=12,R=9.42
    const deck={inner:8.258,outer:10.19,bottom:10.021,top:11.51,walk:9.784,dome:true,crown:4.22,peak:18.05,oculus:3.67}
    const half=R*sin(PI/n),chord=R*cos(PI/n)
    const arch=deck.arch={angle:tau/n,half,chord,radius:half-.449,base:7.61}
    decks.push(deck)
    for(let j=0;j<n;j++){
       const a=tau*j/n,t=a+PI/n
       const post=pillar(R*sin(t),R*cos(t),0,arch.base,.538,porphyry)
       landing(post,deck,deck.outer*sin(t),deck.outer*cos(t),-sin(t),-cos(t),deck.outer-deck.walk)
       arcade(chord*sin(a),arch.base,chord*cos(a),arch.radius,a)
       box(R*sin(t),9.26,R*cos(t),.71,3.2,.71,pearl,t)
    }
    for(const [outer,inner,y,d,c] of [[10.025,8.356,10.021,.257,pearl],[9.85,8.58,10.277,.58,porphyry],[10.19,8.258,10.836,.21,limestone],[10.08,8.344,11.017,.266,vein],[9.686,8.661,11.27,.24,pearl]]){
       roundel(outer,inner,d,y,c)
    }
    roundel(10.115,9.67,.223,11.283,pearl)
    stone(coffers(true,near),0,11.49,0,1,1,1,limestone)
    roundel(3.78,3.12,.32,17.34,vein)
    roundel(3.64,3.245,.44,17.61,pearl)
    roundel(deck.crown,3.58,.267,deck.peak-.267,pearl)
    if(near){
       put(scales(),M.statue,0,0,0,1,1,1,limestone)
       // The same shell on both rims marks a pier to descend by.
       for(let i=0;i<n;i++){
         const a=tau*(i+.5)/n
         put(rib(),M.statue,0,0,0,1,1,1,pearl,a)
         for(const [r,y] of [[deck.walk,deck.top],[deck.oculus,deck.peak]]){
           const x=r*sin(a),z=r*cos(a)
           round(x,y+.003,z,.298,.012,porphyry)
           put(emblem(0),M.statue,x,y+.008,z,.41,.463,.064,pearl,a,-PI/2)
         }
       }
       for(let i=0;i<76;i++){
         const a=tau*i/76
         box(9.217*sin(a),10.489,9.217*cos(a),.336,.654,1.487,limestone,a)
       }
       for(const r of [2.52,5.87,6.14,7.69])if(r>(well(h)?.r??0))roundel(r,r-.096,.024,.001,porphyry)
    }
 }else if(style==='vault'){
    stone(coffers(false,near),0,16.668,0,1,1,1,pearl)
    for(let s of [-1,1]){
       box(11.171*s,16.391,0,1.36,.595,36.8,limestone)
       box(11.17*s,15.982,0,1.28,.22,36.8,vein)
       for(let t of [-1,1]){
          const x=s*6.26
          const deck={x,z:10.635*t,w:.555,d:6.635,bottom:9.027,top:9.571}
          decks.push(deck)
          for(let j=1;j<=4;j++){
             const z=4.14*j*t
             const post=pillar(x,z,0,6.96,.397,verde)
             landing(post,deck,x-s*.6,z+(j===1?t*.58:0),s,0,.6)
             box(x,7.99,z,1.02,2.086,.94,verde)
             if(j<4)arcade(x,6.96,z+2.07*t,1.613,PI/2,verde)
          }
          box(x,9.299,deck.z,2*deck.w,.544,2*deck.d)
       }
       arcade(s*6.26,6.96,0,3.76,PI/2,verde)
    }
 }else if(style==='bridges'){
    for(const [z,y] of [[-13,10.6],[.15,6.87],[13,13.53]]){
       const deck={x:0,z,w:12.615,d:1.528,bottom:y+6.509,top:y+7.531,rail:1.2245,spring:y,stop:y>10?10.12:12.09}
       decks.push(deck)
       for(let s of [-1,1]){
         box(s*6.48,y/2,z,1.56,y,2.33,pearl)
         box(s*6.48,y-.14,z,1.92,.36,2.83,vein)
         box(s*6.48,.321,z,2.08,.641,2.88,limestone)
         const pier={x:s*6.48,z,r:1.116,min:0,max:y,square:true}
         blocks.push(pier)
         const post=pillar(12.07*s,z,0,y,.741,pearl)
         landing(pier,deck,s*5.17,z+deck.d,0,-1,deck.d-.21)
         landing(post,deck,s*(deck.stop-.842),z+deck.d,0,-1,deck.d-.21)
         stone(arc(2.43,.621),s*9.22,y,z,1,1,2.206,pearl)
         stone(spandrel(2.55,6.52,2.9),s*9.22,y,z,1,1,2.086,pearl)
         if(near){
            for(let r of [2.48,2.81])stone(arc(r,.186),s*9.22,y,z,1,1,2.441,vein)
            for(let t of [-1,1]){
               stone(lathe([[0,0],[.62,.02],[.491,.219],[.051,.286]]),s*9.23,y+4.872,z+1.043*t,1,1,1,limestone,0,t*PI/2)
               stone(annulus(.907,.68,.255),s*9.23,y+4.872,z+1.032*t,1,1,1,vein,0,t*PI/2)
            }
         }
       }
       stone(spandrel(5.81,6.52,6.32),0,y,z,1,1,2.086,pearl)
       stone(arc(5.63,1.01),0,y,z,1,1,2.267)
       box(0,y+6.914,z,25.02,.81,2.767,vein)
       box(0,y+7.409,z,25.23,.244,3.056)
       if(near){
          for(const r of [5.72,6.378])stone(arc(r,.14),0,y,z,1,1,2.69,vein)
          for(let s of [-1,1]){
             box(0,y+8.64,z+s*1.182,24,.231,.335)
             for(let j=-20;j<=20;j++)round(.59*j,y+8.045,z+s*1.182,.102,1.067,pearl)
             box(s*deck.stop,y+8.64,z,.335,.231,2.61)
             for(let j=-2;j<=2;j++)round(s*deck.stop,y+8.045,z+.513*j,.102,1.067,pearl)
          }
          // The figures stand in the balustrade, leaving the middle
          // open from one end of the stone bridge to the other.
          for(let s of [-1,1]){
             box(s*6.48,y+7.41,z+1.124*s,1.65,.262,1.58,pearl)
             statue(s<0?'gardener':'sage',6.48*s,deck.top,z+1.124*s,2.628,s<0?0:PI,.42,.56)
          }
       }
    }
 }else if(style==='aisles'){
    for(const b of blocks)if(b.column)b.deckTop=8.1075
    for(let s of [-1,1])for(let t of [-1,1]){
       const x=s*5.53
       const deck={x:8.69*s,z:11.38*t,w:3.735,d:8.045,bottom:7.405,top:8.1075}
       decks.push(deck)
       for(let j=0;j<4;j++){
         const z=t*(3.64+j*5.17)
         const post=pillar(x,z,0,4.937,.481,0x797b73)
         const side=t*(j===0?1:-1),flank=z+side*1.03
         landing(post,deck,4.875*s,flank,s,0)
         // A fluted corbel carries the edge beside the transverse arch.
         // Each course projects farther than the last, making a diagonal
         // purchase from the capital to the small shaft under the deck.
         for(let n=0;n<8;n++){
            const width=.49+n*.153
            box(5.47*s,3.834+n*.145,z+side*width*.5,1.138,.15,width,n%3?pearl:vein)
         }
         stone(column,5.321*s,6.139,flank,.441,2.572,.441,limestone)
         for(const y of [4.965,5.1,6.203,7.085,7.222])round(5.321*s,y,flank,.462,.103,pearl)
         box(5.321*s,7.341,flank,.97,.159,1.04,pearl)
         if(j<3)arcade(x,4.937,z+t*2.585,2.071,PI/2)
         if(j>0&&s>0)arcade(0,4.937,z,5.069)
       }
       box(deck.x,deck.top-.2905,deck.z,2*deck.w,.581,2*deck.d,pearl)
       box(deck.x,deck.bottom+.084,deck.z,2*deck.w+.16,.168,2*deck.d+.16,vein)
       // The return arches carry each gallery onto the outer piers.
       for(let j=0;j<4;j++){
          const z=t*(3.64+5.17*j)
          const post=pillar(11.88*s,z,0,4.937,.486,0x797b73)
          if(j===3){
             // The last pier is engaged in the shaft. A climber going
             // round the end of the aisle must step over its capital.
             const shaft=blocks.find(b=>b.column&&b.x===12*s&&b.z===18*t)
             if(shaft)shaft.engaged=post
             landing(post,deck,9.96*s,19.505*t,0,-t)
          }else landing(post,deck,12.505*s,z,-s,0)
          stone(arc(2.762,.494),8.708*s,4.937,z,1,.812,.914,pearl)
          if(near)stone(arc(2.819,.106),8.708*s,4.937,z,1,.812,1.098,vein)
       }
       if(near)for(let j=0;j<28;j++)box(x,7.51,t*(3.88+.543*j),1.371,.28,.31,0xe0cbae)
    }
    for(let s of [-1,1])arcade(s*5.53,4.937,0,3.18,PI/2)
 }else if(style==='spring'){
    const deck={inner:6.76,outer:8.177,bottom:10.813,top:11.682,walk:7.49}
    decks.push(deck)
    for(let i=0;i<8;i++){
       const a=i*PI*.25+PI*.125
       const post=pillar(7.53*sin(a),7.53*cos(a),0,10.83,.437,verde)
       landing(post,deck,deck.outer*sin(a),deck.outer*cos(a),-sin(a),-cos(a),deck.outer-deck.walk)
       if(near)round(7.53*sin(a),11.026,7.53*cos(a),.783,.34,pearl)
    }
    roundel(7.989,6.987,.637,10.813,pearl)
    roundel(8.177,6.76,.243,11.439,verde)
    roundel(3.328,3.019,.557,.014,verde)
    roundel(3.389,2.931,.125,.544,pearl)
    round(0,.21,0,3.019,.408,verde)
    statue('dish',0,.416,0,5.33,0,1.038,1.48)
    if(near)fountain({put,round,box,M})
 }else if(style==='loggia'){
    for(let s of [-1,1]){
       const x=s*8.39
       for(let t of [-1,1]){
         // Stop short of the four great shafts and their stacked figures.
         // Above them, the higher course follows the inside of the vault.
         const low={x:8.55*s,z:12.18*t,w:1.38,d:6.67,bottom:12.6165,top:13.1755}
         const high={x:8.023*s,z:12.18*t,w:.74,d:6.67,bottom:20.596,top:21.024}
         for(const deck of [low,high]){
            decks.push(deck)
            box(deck.x,(deck.bottom+deck.top)/2,deck.z,2*deck.w,deck.top-deck.bottom,2*deck.d,pearl)
         }
         for(let j=1;j<=3;j++){
            const z=t*6*j
            const first=pillar(x,z,0,9.829,.491,0xb79377)
            const next=pillar(x,z,low.top,17.804-low.top,.33,0xb79377)
            const offset=t*(j===3?-1:1)
            landing(first,low,7.14*s,z+offset*.94,s,0,.435)
            landing(next,high,7.23*s,z,s,0,.795)
            first.landing.above=next
            next.landing.below=first.landing.end
            for(const [y,deck] of [[9.829,low],[17.804,high]]){
               const edge=deck.x-s*deck.w
               box(x,y+(deck.bottom-y)*.5,z,.873,deck.bottom-y,.93,pearl)
               // Stepped brackets carry the projecting lip.
               for(let k=0;k<7;k++){
                  const length=(Math.abs(x-edge)-.4)*k/6+.4
                  const side=deck===low?offset*.94*k/6:0
                  box(x-s*(length-.4)*.5,y+.09+.183*k,z+side/2,length+.4,.197,1.03+Math.abs(side),k%2?vein:pearl)
               }
               box(edge+s*.229,(y+1.22+deck.bottom)/2,deck===low?z+offset*.94:z,.46,deck.bottom-y-1.22,.864,pearl)
            }
            if(j<3){
               arcade(x,9.83,z+t*3,2.499,PI/2)
               arcade(x,17.804,z+t*3,2.553,PI/2)
            }
         }
       }
       arcade(x,9.83,0,5.49,PI/2)
       arcade(x,17.804,0,5.49,PI/2)
    }
 }
}
