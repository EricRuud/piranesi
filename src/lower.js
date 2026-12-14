// The sea stairs descend through the middle pavement. Only the Ninth
// Vestibule has three flights, with a narrow causeway between each pair.
import {radiusAt} from './grips.js'
const {abs,max,min,hypot,sign,atan2}=Math
const single=[0],triple=[-8,0,8],none=[]
export function seaStairs(h){
 return h.kind==='tides'?triple:h.name.includes('Vestibule')?single:none
}

const half=2.96
function channel(h,x,z){
 if(abs(z)>=10)return
 for(const centre of seaStairs(h))if(abs(x-centre)<half)return centre
}
export function lowerPaving(h,x,z){
 return channel(h,x,z)===undefined?0:.4*(z-10)
}

// A stroke into a submerged wall still travels along the wall. Preserve
// that component while the player finds a handhold or swims up the steps.
export function lowerBounds(h,old,p,y){
 if(y>=-.095||p.z>=10)return false
 const c=channel(h,old.x,old.z)
 if(c===undefined)return false
 const side=abs(p.x-c)>=half,end=p.z<=-10
 if(side)p.x=c+sign(p.x-c)*(half-.01)
 if(end)p.z=-9.99
 return side||end
}

// The thick edge of the paving gives the swimmer a purchase along
// three sides. Avoid directing a pull-up into a statue or a column.
export function lowerExit(h,p,y,blocks,terrain){
 if(y>=-.095||y< -3.38)return null
 const centre=channel(h,p.x,p.z)
 if(centre===undefined)return null
 const end=p.z+10,side=half-abs(p.x-centre)
 const lip=min(end,side)
 if(lip>.87)return null
 const dx=side<=end?sign(p.x-centre):0,dz=dx?0:-1
 let x=p.x+(lip+.57)*dx,z=p.z+(lip+.57)*dz
 if(terrain&&terrain.summit(p,{x,z})>.09){
    x=p.x+(lip+.24)*dx;z=p.z+(lip+.24)*dz
    if(terrain.summit(p,{x,z})>.09)return null
 }
 let tuck=max(0,.39-lip)
 for(const b of blocks){
    if(b.min>1.74||b.max<y)continue
    const radius=radiusAt(b,0)+.31
    if((x-b.x)**2+(z-b.z)**2<radius**2)return null
    tuck=min(tuck,max(0,hypot(p.x-b.x,p.z-b.z)-radius))
 }
 return {x,z,height:0,heading:atan2(dx,dz),lip,shore:true,tuck}
}
