import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Object3D,Vector4} from '../vendor/three.module.min.js'
import {brine,sampleCount} from '../src/brine.js'

function costume(){
 const at=(x,y)=>{const joint=new Object3D();joint.position.set(x,y,0);return joint}
 const rig={hip:at(0,.87),chest:at(0,.94),neck:at(0,1.51),sides:[-1,1].map(x=>({
    arm:at(x,1.27),fore:at(x,1.15),thigh:at(x,.95),shin:at(x,.52),foot:at(x,.12)
 }))}
 const coat=Array.from({length:sampleCount},()=>new Vector4())
 return {rig,coat,...brine(rig,coat)}
}
test('a crest wets one sleeve, then the wet patch follows the hand and dries before linen',()=>{
 const {rig,coat,update,reset}=costume()
 update(0,.3,{sample:x=>({rise:x<0?.91:0,air:0})})
 assert.ok(coat[5].w>.96&&coat[6].w>.96)
 assert.ok(coat[10].w===0&&coat[11].w===0)
 assert.ok(coat[3].w===0)
 const before=coat.map(q=>q.w)
 update(0,2)
 assert.deepEqual(coat.map(q=>q.w),before,'shadow pass must not soak twice')
 rig.sides[0].fore.position.x=1.5
 for(let t=1;t<=60;t++)update(t/10,-9)
 assert.equal(coat[6].x,1.5)
 assert.ok(coat[6].w<.25&&coat[5].w>.63)
 reset()
 assert.ok(coat.every(q=>q.w===0))
})
test('the spray zone wets the coat above the water surface and only in breaking water',()=>{
 const {coat,update}=costume()
 update(0,.68)
 assert.equal(coat[1].w,0)
 update(.05,.68,{sample:()=>({rise:.18,air:1})})
 assert.ok(coat[1].w>.15&&coat[1].w<.9&&coat[3].w===0)
})

test('a wrist casts a fan where it crosses the local surface and only once per entry',()=>{
 const {rig,update,contact}=costume(),events=[]
 const cast=(...args)=>events.push(args)
 update(0,.755,null,cast)
 rig.sides[1].fore.position.y-=.099
 update(.05,.755,null,cast)
 update(.05,.755,null,cast)
 assert.equal(events.length,1)
 assert.equal(events[0][1],1)
 assert.ok(Math.abs(events[0][2]-.755)<.00001)
 assert.equal(events[0].at(-1),true)
 assert.equal(contact(.06,1).x,1)
 assert.equal(contact(.26,1),undefined)
 update(.15,.755,null,cast)
 rig.sides[1].fore.position.y+=.12
 update(.21,.755,null,cast)
 assert.equal(events.length,2)
 assert.equal(events[1].at(-1),false)
})
