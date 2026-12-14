// The outside of each great transverse arch. The stone joints follow
// equal angles, so the treads narrow towards either springing.
import {ease} from './motion.js'
const {abs,hypot,max,min,sqrt,sign,sin,cos}=Math
const radius=11.96,spring=16.68
const foot=sqrt(radius**2-(24-spring)**2)
const angle=Math.acos((24-spring)/radius)
const tread=angle/39
const half=1.01
// The low ceiling in the moonlit hall cuts through the arch.
export const openArches=h=>h.kind!=='ruin'&&h.kind!=='lake'&&h.kind!=='moon'
const axis=z=>(z<0?-1:1)*(abs(z)>12?18:6)
const rise=x=>sqrt(radius**2-x*x)
export const archLevel=x=>abs(x)<foot?spring+rise(x):24

export function crownStone(z,box,tile){
 for(const s of [-1,1]){
    // Leave the gap beside the transverse gallery open. This is
    // the climbing route around the outside of the end column.
    const w=11.41-foot
    const x=s*(foot+w*.5)
    box(x,23.76,z,w,.48,2*half,0xd3c7ad)
    box(x,23.51,z,w-.12,.18,2*half-.19,0xb0a28d)
    for(let i=0;i<39;i++){
       const a=tread*i,b=tread*(i+1)
       const lo=radius*sin(a),hi=radius*sin(b),y=spring+radius*cos(a)
       const d=i%5?1.94:2.02
       const centre=s*(hi+lo)*.5
       tile(centre,y-.159,z,hi-lo,.318,d,i%5?0xd4c8b8:0xe9dcc7)
       if(i%5===0)for(const side of [-1,1]){
          box(centre,y-.082,z+side*1.017,hi-lo,.137,.038,0xb59c71)
       }
    }
 }
}

// The tops of the blocks, as distinct from the smooth path of the
// hips. Lift the toe just before the higher edge reaches the shoe.
export function archTread(x){
 const u=Math.asin(min(1,abs(x)/radius))/tread
 const i=Math.floor(u)
 if(i>39)return 24
 const high=radius*cos(max(0,i-1)*tread)
 const low=radius*cos(i*tread)
 return spring+low+(high-low)*ease(1-(u-i)/.36)
}
export function archRamp(x){
 const u=min(foot+.24,abs(x))
 return max(24,spring+min(radius,rise(u)*cos(tread)+u*sin(tread)))
}

export function archFloor(h,x,z,y){
 if(y<23.72||!openArches(h)||abs(x)>11.4)return -Infinity
 if(abs(z-axis(z))>half)return -Infinity
 const top=archLevel(x)
 return y>=top-.22?top:-Infinity
}

// Match the speed of a stride along the curve. A slight correction
// keeps a long run centred, but a deliberate turn still goes over.
export function archStride(h,p,y,dx,dz){
 if(y<23.93||!openArches(h)||abs(p.x)>10.34)return
 const z=axis(p.z),side=p.z-z,speed=hypot(dx,dz)
 if(abs(side)>half||speed<.01||abs(y-archLevel(p.x))>.16)return
 const assist=ease((.49-abs(dz)/speed)/.27)
 const along=abs(p.x)<foot?rise(p.x)/radius:1
 return {dx:dx*along,dz:dz+assist*(-side*min(3,speed*1.1)-dz)}
}

// After a slip, clear the side of the ring until both shoulders
// have passed beneath the soffit. Keep the motion along its length.
export function archSide(h,old,p,y,dt){
 if(y<14.62||y>28.63||!openArches(h)||abs(old.x)>11.4)return
 const z=axis(old.z),side=old.z-z
 if(abs(side)<half||abs(side)>1.7||y>=archLevel(p.x)-.22)return
 const under=hypot(old.x,max(0,y+1.94-spring))
 if(under<10.33)return
 const edge=abs(z)===18&&side*z>0?1.39:1.5
 p.z=z+sign(side)*max(sign(side)*(p.z-z),min(edge,abs(side)+dt*2.9))
}

// The two hands often land on different courses. Follow a smooth
// curve with the shoulders, but keep each fingertip on its own block.
export const archHang=x=>max(archLevel(x)-1.965,archRamp(max(0,abs(x)-.365))-2.011)

function handStone(x){
 const i=min(39,Math.floor(Math.asin(abs(x)/radius)/tread))
 const lo=radius*sin(i*tread)+.044
 const hi=radius*sin((i+1)*tread)-.044
 return {x:sign(x)*min(hi,max(lo,abs(x))),height:spring+radius*cos(i*tread),depth:i===39||i%5===0?0:.04}
}
function palm(x,u,span){
 const origin=this.start-this.dz*this.lateral
 const from=origin+this.dz*(x+span*u)
 const a=handStone(from),b=handStone(from-this.dz*span)
 return {x:(a.x+(b.x-a.x)*u-origin)*this.dz,
    height:a.height+(b.height-a.height)*u,depth:a.depth+(b.depth-a.depth)*u}
}
export function archLip(h,p,y){
 if(y<22.04||y>28.56||abs(p.x)>9.29||!openArches(h))return
 const height=archLevel(p.x),z=axis(p.z),dz=sign(z-p.z)
 const d=abs(p.z-z)-half
 if(d<0||d>1.6||y>height-.095||y<height-1.93)return
 // In the hand-wide gap beside the gallery the opposite lip
 // already takes the weight.
 if(abs(z)===18&&z*dz<0&&y<24.11)return
 // At each end of the traverse leave room for both hands to settle.
 const spacing=.135
 const limit=side=>({x:p.x+side*spacing*Math.floor((9.29-side*p.x)/spacing)})
 return {x:p.x,z:z-dz*half,dx:0,dz,width:0,height,transfer:archHang(p.x),end:{x:p.x,z},
    rail:{open:true,arch:true,dz,palm,spacing,low:limit(-1),high:limit(1),centre:0,start:p.x,rate:0,lateral:0,lip:0}}
}

// The end gallery has an open lip. At a side gallery get a boot
// on the coping, then spring past the column, all on the same press.
export function archLeap(h,p,y){
 const u=abs(p.x),v=abs(p.z)
 if(y<23.99||u<8.14-1e-8||u>13.41||!openArches(h))return
 const inner=v<12
 const onto=abs(y-24)<.04&&(inner?u>=11.99&&v>=2.13&&v<=3.53:u<=10.49&&v>=19.8-1e-8&&v<=21.53)
 const off=u<=10.49&&abs(v-(inner?6:18))<=half&&abs(y-archLevel(p.x))<.14
 if(!onto&&!off)return
 const sx=sign(p.x),sz=sign(p.z)
 const x=sx*(inner?(onto?9.08:13.17):(onto?8.92:8.84))
 const z=sz*(inner?(onto?5.88:2.65):(onto?18:20.64))
 const look=onto?sx*Math.PI/2:inner?Math.atan2(-sx*.39,sz):z>0?Math.PI:0
 const cross=onto?'ontoArch':'offArch'
 const end={x,z,lip:.8,height:onto?archLevel(x):24,cross,look}
 if(!inner){
    end.heading=Math.atan2(x-p.x,z-p.z)
    return end
 }
 const rail={x:sx*11.59,z:onto?p.z:z,lip:onto?u-11.83:.8,height:25.614,cross,look}
 rail.heading=Math.atan2(rail.x-p.x,rail.z-p.z)
 end.heading=Math.atan2(x-rail.x,z-rail.z)
 if(onto)rail.mount=true
 else end.drop=true
 // Turn the corner on the free side of the abacus.
 const flight=onto?end:rail
 flight.bend=-sx*.76
 rail.next=end
 return rail
}
