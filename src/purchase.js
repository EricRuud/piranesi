// Keep climbing targets on the same triangles seen by the player.
// X points to the player's left. Z is into the face. The nominal
// positions come from the gait and the final positions feed the IK.
import {digitTarget} from './statue.js'
import {ease} from './motion.js'
const {sin,cos,abs,min,max}=Math

// Find the outer edge first. Starting a vertical ray just behind
// that edge avoids targeting a shelf hidden behind the visible stone.
export function findHold(cast,x,y,z,dx,dz,depth,hand,wall=false){
 const height=hand?.13:.108
 const range=min(hand?.77:.65,depth+(wall?.368:.296))
 let best=null,cost=Infinity,face=null
 for(const offset of [-.026,-.089,.046]){
   const edge=cast(x,y+offset,z,dx,0,dz,range)
   if(!edge||edge.distance<.128||edge.normal.y<-.82)continue
   if(!face)face=edge
   const back=edge.distance+(hand?.032:.045)
   const top=cast(x+dx*back,y+height,z+dz*back,0,-1,0,height*2)
   if(!top||top.normal.y<.55||top.y<edge.y-.01)continue
   const score=abs(top.y-y)+abs(edge.distance-depth)*.28
   if(score>=cost)continue
   cost=score
   best={x:edge.x,y:top.y,z:edge.z,normal:edge.normal,lip:true}
   if(cost<.043)break
 }
 if(best)return best
 // Along a vertical cut the toe bears against the side and the
 // fingers brace. A flat patch cannot by itself start a new route.
 if(face&&abs(face.normal.y)<.82)return {x:face.x,y,z:face.z,normal:face.normal,lip:false}
 return null
}

export function stoneContacts(){
 const marks=new Array(4)
 let route,last
 function reset(){route=last=null;marks.fill(null)}
 function begin(index,grip,time,position,y,heading,recovery,progress){
   if(!index||!grip){reset();return}
   if(grip!==route||time<last||time-last>.21)reset()
   route=grip;last=time
   const dx=sin(heading),dz=cos(heading)
   return function plant(target,hand,side,lift,weight,level){
      if(grip.sculpture&&weight>0){
         let mark=digitTarget(index,grip,side,hand,level)
         if(hand&&recovery?.side===side){
            // The first hand takes the fall while the free arm swings
            // in. Only then change from that hold to the next one.
            const u=ease((progress-.57)/.43),q=recovery.mark
            lift*=u
            mark=mark?{x:q.x+(mark.x-q.x)*u,y:q.y+(mark.y-q.y)*u,z:q.z+(mark.z-q.z)*u}:{...q,fade:1-u}
         }
         if(mark){
            weight*=mark.fade??1
            const a=mark.x-position.x,b=mark.z-position.z
            const x=a*dz-b*dx
            const depth=a*dx+b*dz-(hand?.008:.216)
            const height=mark.y-y+(hand?.004:.084)
            target.x+=(x-target.x+side*.056*lift)*weight
            target.y+=((hand?height:Math.max(.082,height))-target.y+.03*lift)*weight
            target.z+=(depth-target.z-(hand?.133:.083)*lift)*weight
            return mark
         }
         return
      }
      const slot=(hand?0:2)+(side>0?1:0)
      if(lift>.01||weight<.94)marks[slot]=null
      if(weight<=0||lift>.99)return
      const reach=target.z+(hand?.012:.214)
      const high=y+target.y-(hand?0:.091)
      const x=position.x+target.x*dz,z=position.z-target.x*dx
      let mark=marks[slot]
      if(mark){
         // Allow the trunk to roll over a fixed wrist. On a traverse
         // a contact may slide along the moulding, never through it.
         const across=(mark.x-x)*dz-(mark.z-z)*dx
         const depth=(mark.x-x)*dx+(mark.z-z)*dz
         const sideways=grip.wall?.173:.042
         if(abs(high-mark.nominal)>.012||abs(across)>sideways||abs(depth-reach)>.215)mark=null
      }
      if(!mark){
         mark=findHold(index.cast,x,high,z,dx,dz,reach,hand,grip.wall)
         if(!mark&&(grip.rock||grip.wall)){
            // A chisel cut can face sideways in a cleft. Search out
            // to the side of the nominal palm before giving up.
            const near=index.nearest(x+dx*.395,high,z+dz*.395,.355)
            if(near){
               const d=(near.x-x)*dx+(near.z-z)*dz
               const across=(near.x-x)*dz-(near.z-z)*dx
               if(d>.102&&d<.714&&abs(across)<.246)mark=near
            }
         }
         if(!mark)return
         mark.nominal=high
         if(lift<.005&&weight>.985)marks[slot]=mark
      }
      const d=(mark.x-x)*dx+(mark.z-z)*dz
      const blend=weight*(1-ease(lift))*(1-ease((abs(d-reach)-(grip.wall?.302:.201))/.115))
      target.x+=blend*((mark.x-x)*dz-(mark.z-z)*dx)
      target.y+=blend*(mark.y-high+(hand&&mark.lip?.005:0))
      // Curl the fingertips over the edge. Keep the boot's toe
      // just on the shelf, or flush to the wall if it has no lip.
      const press=hand?(mark.lip?.008:-.012):(mark.lip?.037:-.004)
      target.z+=blend*(d-reach+press)
      return mark
   }
 }
 return {begin,reset}
}

// A rubble field's lip is the projection of its highest corner. The
// face below can be recessed by a handspan or more. Follow the stone
// at chest height, easing in rather than jumping at each change of cut.
export function roughFace(index,r,foot,y,dt){
 const {dx,dz}=r
 let desired=0,nearest=Infinity
 for(const h of [.52,1.24,1.64]){
   const face=index.cast(foot.x-dx*.25,y+h,foot.z-dz*.25,dx,0,dz,1.42)
   if(!face||abs(face.normal.y)>.85)continue
   nearest=min(nearest,face.distance-.25)
 }
 if(nearest<Infinity)desired=max(-.38,min(.287,nearest-.372))
 if(r.shore){
    const under=1-ease((y+1.05)/1.21)
    desired+=(r.shore-desired)*under
 }
 const old=r.shift??desired
 const shift=old+max(-dt*1.7,min(dt*1.7,(desired-old)*(1-Math.exp(-13*dt))))
 r.shift=shift
 foot.x+=shift*dx;foot.z+=shift*dz
}
