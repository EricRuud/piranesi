// Frame a 240 m crossing with four independent elevations. Upper and
// lower openings share their jambs. Keep the continuous promenade
// behind the piers, clear of the narrow returning balconies.
const {abs,max,min,imul}=Math
export function elevation(i,u,v,base){
 if(max(abs(u),abs(v))!==2||min(abs(u),abs(v))===2)return
 const across=abs(v)===2,side=across?(v>0?0:1):(u>0?2:3)
 const aisle=across?u:v
 // The foot of a pier remains directly beneath its capital even
 // where the order changes. Carry its line all the way into the sea.
 const bearing=imul(i+28,73856093)^imul(side+7,83492791)
 if(aisle&&((bearing>>>5)&3)===(aisle<0?1:2))return
 let seed=bearing^imul(base,19349663)
 seed=imul(seed^(seed>>>15),0x45d9f3b)
 seed=(seed^(seed>>>16))>>>0
 const kind=seed%4
 // Some of the end bays are entirely open. The collected vault
 // has a different silhouette from each of its four approaches.
 const lower=base>=7&&(kind===3||kind===1&&aisle!==0||kind===0&&!aisle)
 const offset=(across?v:u)*(4.9+(bearing>>>9)%2)
 return {across,offset,kind,lower,aisle,side,upper:base>=7,gilt:(seed>>>11)%5}
}
export function arcadePlan(e,k,piers,slab){
 if(!e)return
 const {across,offset,lower}=e
 for(const sign of [-1,1]){
    const x=across?sign*16:offset,z=across?offset:sign*16
    piers.push({x,z,r:k===0&&e.upper?4.91:3.93,height:12,arcade:true})
    if(!k&&e.upper)slab(x,z,9,9,0,0,2.74)
 }
 // The lower arch carries an additional balcony on the fourth
 // landing. A spur joins the promenade behind the pillars.
 if(lower&&k===4){
    const d=offset*.5+Math.sign(offset)*10.6
    if(across){
       slab(0,offset,28,5.6,0,0,1.46)
       slab(0,d,4.1,21.2-abs(offset)+.4)
    }else{
       slab(offset,0,5.6,28,0,0,1.46)
       slab(d,0,21.2-abs(offset)+.4,4.1)
    }
 }
}
