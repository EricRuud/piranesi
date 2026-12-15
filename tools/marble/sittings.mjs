// Reassemble the in-game garments, hair ornaments and articulated casts
// for editing alongside one another in Blender. Run from the project root.
import * as T from '../../vendor/three.module.min.js'
import {faces,traveller} from '../../src/travellers.js'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
global.window={assets:{'travellers.gz':'data:application/gzip;base64,'+readFileSync(process.env.HOUSE_CASTS||'assets/travellers.gz').toString('base64')}}
const casts=await faces()
function fitting(head,i){
 const actor=traveller(new T.Scene(),head,!!i)
 actor.root.position.x=i?.50:-.44
 actor.root.rotation.y=i?-.19:.18
 actor.pose({time:1.12,turn:i?-.09:.02})
 actor.root.updateMatrixWorld()
 const {root,hip,chest,neck,sides}=actor
 const joints=new Map(),parts=[]
 const point=(obj,x=0,y=0,z=0)=>obj.localToWorld(new T.Vector3(x,y,z)).toArray()
 function bone(obj,name,next){
   const end=Array.isArray(next)?point(obj,...next):point(next)
   joints.set(obj,{name,parent:joints.get(obj.parent)?.name,at:point(obj),end})
 }
 bone(hip,'Pelvis',[0,.13,0])
 bone(chest,'Trunk',neck)
 bone(neck,'Head',[0,.227,0])
 for(const {arm,fore,s,foot,shin,thigh} of sides){
   const side=s>0?'.L':'.R'
   bone(arm,'Shoulder'+side,fore)
   bone(fore,'Forearm'+side,[0,-.26,0])
   bone(thigh,'Thigh'+side,shin)
   bone(shin,'Shin'+side,foot)
   bone(foot,'Shoe'+side,[0,-.057,.149])
 }
 root.traverse(obj=>{
   if(!obj.isMesh)return
   const g=obj.geometry,owner=joints.get(obj.parent)
   const {position:p,color,uv}=g.attributes
   const tag=uv.getX(0),face=g===head
   const part={name:owner.name,face,vertices:[],colors:[],indices:[...g.index.array],weights:{}}
   part.label=tag>=12?'Trouser seat':face?'Portrait':tag===-7&&owner.name!=='Head'?'Shining device':tag===-6?'Hand':tag===-5?'Curl and ornaments':owner.name==='Head'?'Repaired glasses':owner.name
   const v=new T.Vector3(),q=new T.Quaternion(),joint=new T.Vector3(0,-.308,0)
   function smooth(a,b,x){const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
   for(let k=0;k<p.count;k++){
     v.fromBufferAttribute(p,k)
     const add=(bone,w)=>{if(w>.0001)(part.weights[bone]??=[]).push([k,w])}
     if(tag>=12){
       const a=uv.getX(k)-12-2*i,b=uv.getY(k)
       const [right,left]=sides.map(({thigh})=>v.clone().sub(thigh.position).applyQuaternion(thigh.quaternion).add(thigh.position))
       v.multiplyScalar(1-a-b).addScaledVector(right,a).addScaledVector(left,b)
       add('Pelvis',1-a-b);add('Thigh.R',a);add('Thigh.L',b)
     }else if(tag>=2){
       const {arm,fore}=sides[+(tag>=(i?7.5:3.5))]
       const e=1-smooth(-.39,-.235,v.y),h=smooth(-.096,.055,v.y)
       v.sub(joint).applyQuaternion(q.identity().slerp(fore.quaternion,e)).add(joint)
       v.applyQuaternion(q.identity().slerp(arm.quaternion,h).invert())
       add('Trunk',h);add(joints.get(arm).name,1-e-h);add(joints.get(fore).name,e)
     }
     part.vertices.push(v.applyMatrix4(obj.matrixWorld).toArray())
     part.colors.push([color.getX(k),color.getY(k),color.getZ(k)])
   }
   if(face){part.regions=Array.from({length:p.count},(_,j)=>uv.getY(j));part.local=Array.from(p.array);part.matrix=obj.matrixWorld.elements}
   parts.push(part)
 })
 return {name:i?'The Other':'Matthew',joints:[...joints.values()],parts}
}
const dir=mkdtempSync(join(tmpdir(),'sittings-'))
try{
 const data=join(dir,'model.json')
 writeFileSync(data,JSON.stringify(casts.map(fitting)))
 execFileSync(process.env.BLENDER||'/Applications/Blender.app/Contents/MacOS/Blender',
   ['-b','--factory-startup','--python-exit-code','1','-P','tools/marble/sittings.py','--',data,...process.argv.slice(2)],{stdio:'inherit'})
}finally{rmSync(dir,{recursive:true,force:true})}
