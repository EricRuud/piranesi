// The remaining pavement above the Nineteenth Eastern Hall. All distances
// are local to this bay. The same cut drives the mesh, the feet and the lens.
export const aboveLake=h=>h.x===19&&h.z===0
export const lip=32,palm=30.76
export const approach=[-13.16,lip,-15.37,-.094,-Math.PI/2]
const slabs=[
 [-24,24,-24,-16.91],[-24,-1.94,-16.91,-13.57],[7.42,24,-16.91,-13.57],
 [-24,-9.58,-13.57,14.5],[12.27,24,-13.57,14.5],[-24,24,14.5,24]
]
function margin(x,z){
 let d=Infinity
 for(const [l,r,n,s] of slabs)d=Math.min(d,Math.max(l-x,x-r,n-z,z-s))
 return d
}
export function fractureGap(h,x,y,z){
 if(y<30||y>33||!aboveLake(h))return Infinity
 return Math.max(margin(x,z),y-lip,lip-.91-y)
}
export function cloudFloor(h,x,y,z){
 if(y<palm-.35||!aboveLake(h))return -8
 if(y>=lip-.26&&margin(x,z)<=0)return lip
 // Palms and the curls of the fingers. Boots can straddle the thumbs.
 return Math.abs(z+15.37)<.47&&Math.abs(x)<.99?palm:-8
}
export function climbFromHand(h,p,y){
 if(y!==palm||!aboveLake(h))return
 return {palms:true,x:-2.54,z:-15.37,height:lip,heading:-Math.PI/2,lip:p.x+1.94,shore:true,tuck:.13}
}
export function cloudWall(h,p,old,y){
 if(y<29||!aboveLake(h))return
 p.x=Math.max(-21.8,Math.min(21.8,p.x))
 p.z=Math.max(-21.8,Math.min(21.8,p.z))
 // Do not walk back through the thickness of the broken slab.
 if(y<lip-.26&&margin(old.x,old.z)>0&&margin(p.x,p.z)<=0){
   if(margin(p.x,old.z)<=0)p.x=old.x
   if(margin(p.x,p.z)<=0)p.z=old.z
 }
}

export function cloudHall({shards,box,tile,round,put,M,models,blocks,near,column,arc,rnd}){
 const grey=0xaca696,ivory=0xf6f1e3
 for(const [l,r,n,s] of slabs){
   tile((l+r)/2,lip-.455,(n+s)/2,r-l,.91,s-n,ivory)
 }
 for(const s of [-1,1]){
    box(0,40,23.52*s,48,19,1.16,grey)
    box(23.52*s,40,0,1.16,19,48,grey)
    for(let i=-2;i<=2;i++){
       const x=i*9.7
       box(x,26.36,s*22.8,2.4,9.52,2.39)
       box(s*22.8,26.36,x,2.39,9.52,2.4)
       for(const [y,w,d] of [[30.87,.42,4.2],[30.32,.59,3.69],[29.87,.37,3.28]]){
          box(x,y,s*22.8,d,w,d,grey)
          box(s*22.8,y,x,d,w,d,grey)
       }
    }
 }
 if(!near)return
 const figure=(name,x,y,z,scale,turn=0,lean=0,tilt=0,fine=false)=>
   put(models[name][fine?0:1],M.statue,x,y,z,scale,scale,scale,ivory,turn,lean,tilt)
 const obstacle=(x,z,r,max=40)=>blocks.push({x,z,r,min:31.36,max})
 // The far hoof pins the drapery. The hands are out beyond the pavement.
 figure('trampled',0,32.55,-20.2,4,0,0,0,true)
 box(-2.56,32.46,-20.72,4.47,.91,2.84,grey,.26)
 box(-2.56,33.02,-20.72,4.69,.22,2.98,ivory,.26)
 figure('centaur',-1.15,33.14,-20.53,3.47,1.22,0,0,true)
 obstacle(-2.73,-20.63,1.49)
 obstacle(0,-19.82,1.68)
 obstacle(0,-17.83,1.18,33.51)
 for(let side=0;side<4;side++){
   const a=side*Math.PI*.5,c=Math.cos(a),s=Math.sin(a)
   const xy=(u,v)=>[c*u-s*v,-s*u-c*v]
   for(const [y,d,h] of [[32.46,1.16,.83],[33.04,1.38,.22],[42.37,1.48,.54],[43,2,.44],[47,.79,.26]]){
     const [x,z]=xy(0,22.55)
     box(x,y,z,47.5,h,d,grey,a)
   }
   for(let j=-2;j<=2;j++){
     const [x,z]=xy(j*9.61,21.16)
     put(column,M.stone,x,37.51,z,.89,9.93,.89,ivory)
     obstacle(x,z,1.06)
     for(const [y,w,h] of [[32.31,1.27,.62],[32.76,1.14,.28],[41.68,1.11,.28],[42.02,1.24,.31]])round(x,y,z,w,h,grey)
   }
   for(let j=0;j<4;j++){
     const [x,z]=xy((j-1.5)*9.61,21.44)
     put(arc(4.01,.84),M.stone,x,42.6,z,1,1,2.27,grey,a)
     for(let k=0;k<3;k++){
       const u=(j-1.5)*9.61+(k-1)*2.18
       const [x,z]=xy(u,20.16+rnd()*.84)
       const turn=a+.94*(1-k)+.48*(rnd()-.5)
       if(side===0&&u<3&&u> -6.4)continue
       const scale=2.34+rnd()*.97
       box(x,32.36,z,2.12,.76,2.05,grey,turn)
       obstacle(x,z,1.04)
       if((side*4+j)%3===2&&k===1){
         figure('centaur',x,32.73,z,2.55,turn)
       }else{
         figure(k===1?'aurochs':k===0?'giant':'bull',x,32.59-(k===0?1.66:0),z,scale,turn,.13+rnd()*.21,(k-1)*.23)
       }
       // A second tangle of arms projects out of the frieze.
       const [u2,v2]=xy(u,21.83)
       figure(k===1?'outstretched':'giant',u2,36.1+rnd()*1.36,v2,2.57,a+.3-turn*.09,.61,(rnd()-.5)*1.35)
     }
   }
 }
 // Broken voussoirs and exposed bedding along the torn edge.
 for(const [l,r,n,s] of slabs){
   for(const [x,z,dx,dz] of [[l,n,r-l,0],[l,s,r-l,0],[l,n,0,s-n],[r,n,0,s-n]]){
     const count=Math.ceil((dx+dz)/.57)
     for(let i=0;i<count;i++){
       const u=x+dx*(i+.5)/count,v=z+dz*(i+.5)/count
       if(Math.max(margin(u+.18,v),margin(u-.18,v),margin(u,v+.18),margin(u,v-.18))<.01)continue
       put(shards[i%8],M.stone,u,31.47-rnd()*.27,v,.33+rnd()*.47,.37+rnd()*.45,.4+rnd()*.39,grey,rnd(),rnd()*.42,rnd()*.3)
     }
   }
 }
 figure('giant',-6.8,32.37,-18.91,1.78,.75,1.48,-.47,true)
 obstacle(-5.33,-17.11,.96,33.67)
 for(let i=0;i<81;i++){
    const d=.07+rnd()**3*.48
    put(shards[i%8],M.stone,-5.96+(rnd()-.5)*5,32+d*.11,-16.91+(rnd()-.5)*2.52,d,.39*d,d*.65,grey,rnd()*5,rnd()*.37)
 }
}

// Living studies, separate from the two numbered albums of still prints.
export const studies={
 ClearAir:['Looking south to the Minotaurs',[3,-.65,1.82,17.75,.085,Math.PI,14,6]],
 SeaMist:['The same arch in a passing mist',[3,-.65,1.82,17.75,.085,Math.PI,14,45]],
 Lightwell:['Light passing through the breach',[17,-1.25,2.7,16,.08,.11,73,28]],
 Hands:['Beneath the outstretched hands',[17,-1.12,29.37,-12.34,.61,-.21,73,20.24]],
 Whiteout:['A forest of marble arms',[17,-8.38,33.41,-15.90,.119,-1.04,14,7.6]],
 Centaur:['The wind carries the cloud west',[17,-3.31,34.12,-8.92,.077,-.21,14,28]],
 Chasm:['The water far below',[17,-2.18,33.51,-14.48,-1.13,-2.34,14,28]],
}
