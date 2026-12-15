// Blocks with a broken corner, dislodged voussoirs and fractured piers.
// Reuse the same small set of chisel cuts throughout the eastern galleries.
import * as T from '../vendor/three.module.min.js'
import {brokenPier} from './grips.js'
import {foliage,distantFoliage} from './orders.js'
import {emblem,festoon} from './carvings.js'
import {wrack} from './wrack.js'
const {PI,sin,cos}=Math
const stones=[0xb9ad94,0x918a79,0x988f75,0xc4b8a1,0xdad1b6,0xd8cbb2]
export const shards=Array.from({length:8},(_,i)=>{
 const bevel=.012+.029*(i%3)
 const s=new T.Shape()
 s.moveTo(-.5,-.42);s.lineTo(.31,-.5);s.lineTo(.5,-.39)
 s.lineTo(.5,.18+.2*sin(4*i));s.lineTo(.45,.226+.17*sin(4*i))
 s.lineTo(.28,.31+.08*cos(4*i));s.lineTo(.23,.46)
 s.lineTo(-.21,.51);s.lineTo(-.29,.43);s.lineTo(-.49,.47)
 s.lineTo(-.5,-.42)
 let g=new T.ExtrudeGeometry(s,{depth:.96,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1})
 g.translate(0,0,-.48)
 const p=g.attributes.position
 for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
   p.setZ(j,z*(.84+.16*cos(i+3.*y))+.04*sin(i+x*5.3))
   p.setX(j,x+.081*sin(3.*z+i)*(.8+y))
 }
 g.computeVertexNormals()
 return g
})

let bladderwrack

// A hall becomes solid at its threshold. A tilted shard can project
// several metres beyond its centre and appear around the walker there.
// Set each fallen stone and its support together behind the doorway,
// or fan them out to the nearer jamb. Keep the same seeded chisel cuts.
const transform=new T.Object3D(),bounds=new T.Box3(),extent=new T.Box3()
function settle(pieces,ground){
 const x=pieces[0][2],z=pieces[0][4]
 if(Math.max(Math.abs(x),Math.abs(z))>15){
    bounds.makeEmpty()
    for(const [g,,u,y,v,w,h,d,,ry,rx,rz] of pieces){
       if(!g.boundingBox)g.computeBoundingBox()
       transform.position.set(u,y,v);transform.rotation.set(rx,ry,rz,'YXZ')
       transform.scale.set(w,h,d);transform.updateMatrix()
       bounds.union(extent.copy(g.boundingBox).applyMatrix4(transform.matrix))
    }
    const axis=Math.abs(x)>Math.abs(z)?'x':'z',side=axis==='x'?'z':'x'
    const out=Math.sign(axis==='x'?x:z),across=Math.sign(side==='x'?x:z)||1
    const back=out*(out>0?bounds.max:bounds.min)[axis]-20.88
    const aside=7.06-across*(across>0?bounds.min:bounds.max)[side]
    if(back>0&&aside>0){
       const index=(back<aside?axis:side)==='x'?2:4
       for(const p of pieces)p[index]+=back<aside?-out*back:across*aside
    }
 }
 for(const p of pieces)ground(...p)
}

export function ruins({h,ashlar,ground,put,box,round,arc,column,M,models,blocks,rnd,near,adjacent,lake}){
 const stair=h.name.includes('Vestibule')
 const collapse=stair?2:h.z===-20?1:h.z===-21?3:Math.abs(h.x*13+h.z*7+2)%4
 const fragment=(x,y,z,w,h,d,a=0,b=0,c=0,color=stones[Math.floor(rnd()*6)])=>
   [shards[Math.floor(rnd()*8)],M.stone,x,y,z,w,h,d,color,a,b,c]
 const chip=(...args)=>put(...fragment(...args))
 const floor=lake?-6:0
 function slope(x,z,w,h,d,steps){
    for(let i=0;i<steps;i++){
      const a=rnd()*6.28,r=Math.sqrt(rnd())
      const y=(1-r*r)*h
      const size=.19+Math.pow(rnd(),1.78)*2.68
      const blockWidth=size*(1.22+rnd())
      const u=x+r*w*sin(a),v=z+r*d*cos(a)
      const pieces=[fragment(u,floor+y-.13*size,v,blockWidth,size*.89,size*1.46,rnd()*PI,.84*rnd(),rnd()*.88)]
      if(y>1.1&&i%2===0)pieces.push(fragment(u,floor+.45*y,v,blockWidth*1.08,y+.42,size*1.55,rnd()*PI,.11))
      // A chip without a supporting block must fall to the ground.
      // Keep the stream of larger fractured stones unchanged.
      if(pieces.length===1&&y>size*1.48&&size<.92)pieces[0][3]=floor+.13*size
      // Draw the collapse through the arch before entering the hall.
      // Keep the random stream identical even when omitting small chips.
      if(!near&&size<.46&&pieces.length===1)continue
      settle(pieces,ground)
    }
 }
 if(lake){
   // A girdle of half-fallen vaults shades the lake. Break the spine at
   // the south end to leave a high shaft over the largest surviving angel.
   for(const side of [-1,1]){
     box(side*18.21,20.91,0,12,1.88,48,0x989486)
     box(side*12.23,20.63,0,1.41,2.8,48,0x978876)
     box(side*12.26,19.18,0,1.98,.34,48,0xdbcab0)
     for(let j of [-18,-6,6,18]){
       box(side*12,17.59,j,2.65,3.42,2.67,0xb0a581)
       for(let k=0;k<3;k++)round(side*12,15.72-.51*k,j,1.63-.27*k,.58,0x8f8c73)
     }
     for(let v of [-18,-6,6,18]){
       put(arc(5.41,.9),M.stone,side*17.69,14.03,v,.94,1,1.1,0xcbc7b2)
     }
     for(let v of [-12,0,12]){
       put(arc(5.21,1.09),M.stone,side*12.11,14.18,v,1,1,1.69,0xcac4b6,PI/2)
     }
     box(side*8.99,21.26,-13.06,6.61,1.26,21.89,0xb4b4a4)
     for(let i=0;i<8;i++)chip(side*(6.16+1.54*rnd()),21.16,-22+i*2.47,5.49,1.32,3.62,rnd()*.3,0,side*(.13+.3*rnd()))
     for(let v of [-16,16]){
       for(let j=0;j<(v===16?(side>0?3:4):5);j++){
         const a=(.48+j)*PI/11,dx=11.61*cos(a)
         box(dx*side,11.83+11.61*sin(a),v,3.42,1.68,1.94,0xcac2af,0,0,side*(a+PI*.5))
       }
     }
   }
   // The high eastern and western apertures are partly filled with debris.
   // Keep a route between the central piers at water level.
   for(const s of [-1,1]){
     box(s*23,14.37,0,1.85,12.73,14.12,0x7b8177)
     put(arc(5.43,1.64),M.stone,s*22.73,2.1,0,1,1,2.06,0xadb1a0,PI/2)
     for(const t of [-1,1]){
       box(s*22.77,0,6.28*t,1.97,5.11,1.57,0x979787)
       box(s*22.67,2.1,6.24*t,2.19,.32,2.07)
     }
   }
   box(0,18.11,-23.39,16.11,6.21,1.29,0x888774)
   put(arc(6.42,1.21),M.stone,0,8.69,-22.91,1,1,1.96,0xb9b3a2)
   for(let x=-5;x<6;x+=2){
     put(column,M.stone,x,3.16,-22.65,.28,12,.28,0x999986)
     put(arc(.79,.246),M.stone,x+1,9.12,-22.65,1,1,.61,0xbab398)
   }
   put(arc(2.56,.51),M.stone,0,11.16,-22.66,1,1,1.15,0xdbc28d)
   for(let t of [-1,1]){
      box(t*4.84,12.18,-22.89,4.34,5.17,1.21,0x928b76)
      box(t*1.31,12.2,-22.67,.174,2.99,.33)
   }
   box(0,14.3,-22.89,6.7,1.92,1.21,0x928b76)
   box(0,10.12,-22.73,13.52,1.67,1.22,0xb8ad94)
   // A narrow cap over the door which the shafts pass through.
   box(0,22.94,-20,18,1.35,8.05,0x9f947f)
 }
 if(!near&&!adjacent)return
 if(lake){
   slope(13.87,-14,9,14.84,8.17,119)
   slope(-17.,-6,6.4,11.91,14.21,116)
   slope(-6.38,-20.61,10.71,8.68,5,102)
   slope(18.25,11.63,6.26,10.82,9.92,96)
   slope(-15.64,18.52,8.45,9.56,5.62,93)
   ground(models.king[near?0:1],M.statue,17.42,.41,-12.64,5.82,5.82,5.82,0xb6b4a6,-1.35,.81,.62)
   ground(models.giant[1],M.statue,-12.85,-7.88,-9.63,6.,6.,6.,0x8a8872,1.08,.28,-.21)
 }else{
   slope(-13.42,-7.26,9.4,5.61,12.22,87)
   slope(14.63,8.36,8.41,4.49,13.67,83)
   if(!collapse)slope(-7.66,15.84,3.62,1.97,7.2,63)
   else if(collapse===1)slope(11.6,-14.7,6.28,7.1,6.2,107)
   else if(collapse===2)for(const s of [-1,1])slope(s*8.7,11.62,3.36,2.61,4.21,53)
   else slope(-11.97,17.35,7.21,4.08,3.79,101)
   slope(7.42,-19.82,9.01,3.91,3.,81)
   box(-15.5,17.61,-17,15.66,1.5,11.7,0xa59e88,0,.11,.36)
   for(let i=0;i<8;i++)chip(-17.8+1.29*i,17.31+i*.37,-11,2.43,1.4,4.26,.04,.23,.28)
   if(h.x===2&&h.z===0){
      // A spur of the jamb survives under the tilted cornice in the
      // first derelict hall. Each stone bears a little more of the
      // overhang and leaves a chipped edge for fingers and boot toes.
      const a=.564,dx=sin(a),dz=cos(a)
      for(let i=0;i<9;i++){
         const top=.136+.5*i,front=.175+.028*sin(2.36*i)
         const off=.059*cos(3.1*i),width=1.36+.081*cos(i*2.1)
         const block=(depth,y,w,b,d,c)=>ground(ashlar,M.stone,
            -4.321-dx*depth+dz*off,y,-4.629-dz*depth-dx*off,w,b,d,stones[c],a)
         block(front+.624,top-.246,width,.484,1.242,(i+1)%6)
         block(front+.088,top-.043,width+.04,.084,.287,(i+4)%6)
      }
   }
   // The fallen Gardener bears on a fragment of the old arcade.
   // Leave room in the cleft between the pier and the tilted blocks.
   for(let i=0;i<11;i++){
      const top=.136+.5*i,face=-7.398+.027*cos(3.6*i)
      const w=1.63+.089*sin(1.73*i)
      ground(ashlar,M.stone,face-.925,top-.247,-8.34,1.82,.486,w,stones[(i+1)%6])
      ground(ashlar,M.stone,face-.148,top-.041,-8.34,.422,.081,w+.076,stones[(i+3)%6])
   }
   ground(models.gardener[near?0:1],M.statue,-12.94,4.84,-8.41,3.41,3.41,3.41,0xc8c6b8,1.84,1.39,.32)
   ground(models.sage[1],M.statue,12.93,4.67,6.22,2.98,2.98,2.98,0xada48d,-.65,1.25,.11)
   // A broken arch is still keyed into one pier. Leave successive rings
   // of the facing exposed at its end. The stepped fragments overhang
   // the water, never the route down the stair.
   const [s,z,spring,radius,steps]=[
     [-1,-5.84,7.26,7.43,5],[1,-12.73,13.13,8.1,9],
     [-1,6.62,5.78,7.23,7],[1,4.57,8.86,7.34,4]
   ][collapse]
   const x=s*radius
   box(x,spring*.492,z,1.84,spring,2.07,0x9d917a)
   const pier=brokenPier(x,z,spring,radius,steps)
   blocks.push(pier)
   for(const [y,w,b] of [[.39,2.51,.78],[.96,2.26,.31],[spring-.48,2.07,.44],[spring-.21,2.61,.19]]){
     box(x,y,z,w,b,w+.22,0xe6dbc3)
   }
   if(near)for(const side of [-1,1]){
     put(festoon(collapse%3),M.statue,x,spring-1.45,z+side*1.039,.823,.91,1.12,0xdfceab,side<0?PI:0)
     put(emblem(collapse),M.statue,x,spring-1.45,z+side*1.097,.73,.73,.67,0xfff3dc,side<0?PI:0)
   }
   const inc=1.37/radius
   for(let i=0;i<steps;i++){
     const a=pier.arch.wedges[i].angle
     const part=(r,w,d,offset,tint)=>box(s*r*cos(a),spring+r*sin(a),z+offset,w,inc*r*1.04,d,tint,0,0,a*s)
     part(radius,1.972,2.12,0,i%3?0xab9d85:0x918673)
     if(i<steps-1){
       part(radius-.79,.173,2.52,0,0xeee0c3)
       part(radius+.64,.284,2.37,0,0xbeb098)
     }
     if(i<steps-2)part(radius,.96,.18,1.10,i%2?0xc9b992:0xeddec5)
     if(i>steps-3)for(let k=0;k<6;k++){
       const u=radius+.67*rnd()
       chip(s*u*cos(a),spring+u*sin(a),z+1.03-rnd()*.48,.68,.82,.65,rnd(),a*rnd(),s*a)
     }
   }
   // Beach combing scale. Chips shelter colonies in the broken joints.
   if(near){
     bladderwrack??=wrack()
     for(const side of [-1,1])for(let k=0;k<11;k++){
       const u=side*(4.42+2.36*rnd()),v=-17.1+k*3.21+rnd()
       for(let j=0;j<10;j++){
         const r=.066+.43*rnd()**3
         ground(...fragment(u+rnd()-.5,.29*r,v+2*rnd()-1,r*1.51,r,r*.83,rnd()*6.28,rnd(),rnd()))
       }
       if(k%3===collapse%3)for(let j=0;j<4;j++){
         const r=.31+.56*rnd()
         put(bladderwrack,M.kelp,u+rnd()*.38,.012,v+.76*rnd(),r,r,r,0x786637,rnd()*6.28,.39)
       }
     }
   }
 }
 // The fractured shafts still share the taper of their upright neighbours.
 for(const [x,y,z,a,rx,r] of (lake?[[9.8,4.23,-8.62,-1.24,1.32,1.32],[-12.94,2.3,-4.2,.2,1.76,1.5],[15.86,2.08,11.46,-2.53,1.87,1.28]]:[[-8.62,2.09,-2.12,2.47,1.31,1.1],[7.84,1.82,5.2,-2.91,1.84,.97],[-6.56,1.26,12.31,1.2,1.52,.91]])){
   if(!lake&&z>10&&collapse!==0)continue
   ground(column,M.stone,x,y,z,r,8.63,r,0xc8bda7,a,rx)
   const dx=sin(a)*sin(rx),dy=cos(rx),dz=cos(a)*sin(rx)
   ground(near?foliage:distantFoliage,M.statue,x+dx*4.18,y+dy*4.18,z+dz*4.18,r,r,r,0xebe1c8,a,rx)
   for(const [d,b,k] of [[4.19,.21,1.17],[5.34,.35,1.4],[-4.17,.32,1.24]]){
     ground(shards[0],M.stone,x+dx*d,y+dy*d,z+dz*d,k*r*2,b,k*r*2,0xb1ac98,a,rx)
   }
 }
}
