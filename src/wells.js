// The oculus repeated beneath the walk. One revolution drops a storey.
// Radius, angular origin and stair pitch are shared by geometry and footing.
import * as T from '../vendor/three.module.min.js'
import {consoleStone,emblem} from './carvings.js'
const {PI,cos,sin,hypot,atan2,floor,max,min}=Math,tau=2*PI
const tower={r:6.28,depth:32},dry={r:5.29,depth:24},broad={r:5.34,depth:8},small={r:4.18,depth:8}
const named={court:tower,coral:dry,nw:broad,s1:broad,sw:small,n8:broad,east:small,sw1:small}
export function well(h){
 if(h.kind==='hall'&&Math.abs(31*h.x+43*h.z)%7===4)return small
 return named[h.kind]
}
const flight=48,step=8/flight,width=1.63
export function wellFloor(w,x,z,feet){
 const r=hypot(x,z)
 if(r>=w.r)return 0
 if(r<w.r-width)return -w.depth
 const t=(atan2(x,z)/tau+1)%1
 // Select the highest turn accessible from the feet, including on
 // descent. The rounded boundary gives both directions the same risers.
 const k=floor(t*flight)
 const y=-step*k
 const storeys=max(0,Math.ceil((y-feet-.32)/8))
 return max(-w.depth,y-storeys*8)
}
export function wellExit(w,x,z,y){
 if(!w||y>-.36||y< -3.65)return null
 const r=hypot(x,z)
 if(r<w.r-.97||r>w.r)return null
 return {x:x*(w.r+.53)/r,z:z*(w.r+.53)/r,height:0,heading:atan2(x,z),lip:w.r-r}
}
const dies=new Map()
function solid(id,make){
 if(!dies.has(id))dies.set(id,make())
 return dies.get(id)
}
function cut(w){
 const path=new T.Shape()
 path.moveTo(-24,-24);path.lineTo(24,-24);path.lineTo(24,24);path.lineTo(-24,24);path.closePath()
 const hole=new T.Path()
 hole.absarc(0,0,w.r,tau,0,true)
 path.holes.push(hole)
 return new T.ExtrudeGeometry(path,{depth:.78,bevelEnabled:false,curveSegments:72}).rotateX(-PI/2).translate(0,-.78,0)
}
function band(outer,inner,span=tau){
 const path=new T.Shape()
 path.absarc(0,0,outer,-span/2,span/2,false)
 path.absarc(0,0,inner,span/2,-span/2,true)
 path.closePath()
 return new T.ExtrudeGeometry(path,{depth:1,bevelEnabled:false,curveSegments:span>1?64:3}).rotateX(-PI/2).rotateY(-PI/2).translate(0,-1,0)
}
const iron=0x433c36,ash=0x92826a,light=0xe1d6bb
export function buildWell({w,near,M,put,box,round,column,arc,models}){
 const R=w.r
 put(solid('floor'+R,()=>cut(w)),M.pavement,0,0,0,1,1,1)
 const ring=(outer,inner,y,d,tint,n=1,joint=0,start=0)=>{
    const a=tau/n-joint
    const g=solid([outer,inner,a].join(','),()=>band(outer,inner,a))
    for(let i=0;i<n;i++)put(g,M.stone,0,y,0,1,d,1,Array.isArray(tint)?tint[i%tint.length]:tint,start+(i+.5)*tau/n)
 }
 // The upper rim is low enough to walk over. Alternating marble keys and
 // a broken stretch of parapet make the depth visible from the doorway.
 ring(R+.83,R+.71,.016,.032,ash)
 ring(R+.64,R+.56,.021,.034,iron)
 ring(R+.47,R-.008,.048,.26,[0xc4ad8b,light,0xdacdba,0xbba987],72,.003)
 ring(R+.03,R-.12,-.19,.19,ash)
 ring(R+.13,R-.154,-.37,.11,light)
 if(!near)return
 for(let j=0;j<24;j++){
    if(j<4||j>20||j===6||j===12||j===18)continue
    const a=tau*j/24,r=R+.236,x=r*sin(a),z=r*cos(a)
    const broken=j===9||j===16
    for(const [y,b,d,c] of [[.14,.22,.48,ash],[.28,.074,.44,light],[.416,.237,.334,ash]]){
       box(x,y,z,d,b,d,c,a)
    }
    if(broken)continue
    put(column,M.stone,x,.688,z,.153,.424,.153,0xc5b497,a)
    box(x,.91,z,.412,.13,.398,ash,a)
    round(x,1.012,z,.183,.079,light)
    if(j%3===1){
       put(emblem(j%4),M.statue,x+.22*sin(a),.393,z+.22*cos(a),.264,.245,.62,light,a)
    }
 }
 const stepGeo=solid('tread'+R,()=>band(R+.045,R-width,tau/flight+.0006))
 const line=solid('lip'+R,()=>band(R+.036,R-width-.072,tau/flight-.002))
 const link=solid('chain',()=>new T.TorusGeometry(.109,.021,6,14))
 for(let level=0;level<w.depth/8;level++){
    const y=-level*8
    const tint=[0x91826d,0x625847,0x4f4238,0x302c29][level]
    ring(R+.84,R-.071,y-.57,.48,tint)
    ring(R+.74,R-.014,y-1.07,.135,ash)
    // Stacked arcades and shafts against a recessed drum of stone.
    ring(R+1.51,R+1.39,y,8.07,level?0x29251f:0x433b33,24,.001)
    for(let i=0;i<12;i++){
       const a=tau*i/12,b=a+PI/12,r=R+.49,x=r*sin(a),z=r*cos(a)
       put(column,M.stone,x,y-5.09,z,.327,5.74,.327,tint,a)
       for(const [off,d,h] of [[7.7,.96,.66],[7.39,.81,.16],[2.34,.93,.214],[2.08,.78,.32]]){
          box(x,y-off,z,d,h,d,tint,a)
       }
       const radius=r*sin(PI/12)-.34
       put(arc(radius,.33),M.stone,r*cos(PI/12)*sin(b),y-2.15,r*cos(PI/12)*cos(b),1,1,.57,tint,b)
       if(level>0&&i%2===level%2){
          // On the way down, a face appears in alternate recesses.
          const name=['sage','gardener','angel','king','dish','wonder'][(Math.floor(i/2)+level)%6]
          const r=R+.63
          round(r*sin(b),y-7.59,r*cos(b),.734,.82,tint)
          put(models[name][1],M.statue,r*sin(b),y-7.13,r*cos(b),1.67,1.67,1.67,light,b+PI)
       }
       if(i%2===0)put(emblem((i+level)%4),M.statue,R*sin(b),y-2.17,R*cos(b),.9,.9,1,tint,b+PI)
    }
    for(let i=0;i<flight;i++){
       const angle=tau*(i+.5)/flight,top=y-step*i
       put(stepGeo,M.stone,0,top-.052,0,1,.302,1,tint,angle)
       put(line,M.stone,0,top,0,1,.064,1,level?tint:i%3?0xb8a889:light,angle)
       if(i%3===1)put(consoleStone(),M.statue,(R-.83)*sin(angle),top-.32,(R-.83)*cos(angle),.62,.84,1.57,tint,angle+PI)
    }
    for(const j of [5,10,14,19]){
       const r=R-width-.46,a=tau*j/24
       for(let i=0;i<32;i++)put(link,M.stone,r*sin(a),y-1.24-i*.25,r*cos(a),.71,1.31,1,iron,a+i*PI/2)
       if(!level)box((R-.96)*sin(a),-1.11,(R-.96)*cos(a),.232,.256,2.88,iron,a)
    }
 }
 round(0,-w.depth-.25,0,R+1.57,.5,0x37312d)
}

// Optional stair following. Signed distance runs from the lip, down all
// the flights, then towards the centre of the bottom landing.
export function winding(w,x,z,y){
 if(!w||y>.22||y< -w.depth-.12)return null
 const radius=w.r-width/2,length=tau*radius*w.depth/8
 if(Math.abs(x)<1.2&&Math.abs(z-w.r)<1.6&&y>-.28)return {radius,length,d:min(0,radius-z),direction:1}
 if(Math.abs(x)<1.3&&z>radius-1.64&&z<=w.r&&y<=-w.depth+.3)return {radius,length,d:length+min(1.4,max(0,radius-z)),direction:-1}
 if(Math.abs(hypot(x,z)-radius)>.86)return null
 const a=atan2(x,z),turn=Math.round(-y/8-a/tau)
 const d=radius*(a+tau*turn)
 if(d<0||d>length||Math.abs(y+8*d/(tau*radius))>.36)return null
 return {radius,length,d,direction:y< -w.depth/2?-1:1}
}
export function tread({radius,length,d}){
 const arc=min(length,max(0,d)),a=arc/radius
 const x=radius*sin(a),z=radius*cos(a)-(d-arc)
 return {x,z,y:-a*8/tau}
}
