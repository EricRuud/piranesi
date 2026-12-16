import {test} from 'node:test'
import assert from 'node:assert/strict'
import {atlas,hall,at,address,span,cycle,tide,localTide} from '../src/atlas.js'
import {crossing,plan,rise,turn,spiralPoint,spiral,stone,storeyAt,bounds,region} from '../src/vertical.js'
import {notebook} from '../src/notebook.js'
import {cistern,flux} from '../src/cistern.js'
import {passages} from '../src/passages.js'
import {plates} from '../src/plates.js'
import {folio} from '../src/folio.js'
import {studies} from '../src/gash.js'
import {weather} from '../src/vapour.js'

test('the new precinct does not replace any named hall or picture link',()=>{
 assert.equal(atlas.length,50)
 for(const h of atlas){
    assert.equal(hall(h.x,h.z,0),h)
    assert.equal(at(h.x*span,h.z*span),h)
    assert.notEqual(h.kind,'lantern')
 }
 for(const key in passages)assert.ok(!(key in {...plates,...folio,...studies}),key)
 assert.equal(hall(-1,-3).name,'The Lantern Stair')
 assert.throws(()=>hall(-1,-3,1.4))
 assert.equal(storeyAt(hall(0,-3),{y:48}),0)
})
test('both bays cut the same bridge and keep an alternate route across broken floors',()=>{
 for(let n=-140;n<=140;n++){
    const west=hall(-2,-3,n),east=at(-48,-144,n),cut=crossing(west)
    assert.deepEqual(cut,crossing(east))
    assert.notEqual(address(west),address(east))
    assert.deepEqual(plan(west),plan(hall(-2,-3,n)))
    for(const h of [west,east]){
       assert.equal(stone(h,0,21,n*rise).floor,n*rise)
       assert.equal(stone(h,0,-20,n*rise).floor,n*rise)
       if(cut.open)assert.equal(stone(h,h===west?18:-18,cut.z,n*rise).floor,n*rise)
    }
 }
})
test('the stair treads, angular motion and landings agree at a million turns',()=>{
 for(const n of [-1000000,-7,-1,0,1,2,8,1000000]){
    const h=hall(-1,-3,n)
    for(let j=0;j<240;j++){
       const d=-(n+j/240)*turn,p=spiralPoint(d)
       assert.ok(Math.abs(spiral(p,p.y).d-d)<1e-6)
       assert.ok(Math.abs(stone(h,p.x,p.z,p.y).floor-p.y)<.101)
    }
    assert.equal(storeyAt(h,{y:(n+1)*rise}),n+1)
    assert.equal(storeyAt(h,{y:n*rise-.28}),n-1)
 }
})
test('a swimmer can go beneath a bridge but cannot rise through the stone or leave by a dry door',()=>{
 const h=hall(-1,-3)
 assert.equal(stone(h,5,0,-3).ceiling,-.64)
 assert.ok(stone(h,5,6,-3).ceiling>3)
 const p={x:23.1,z:0}
 bounds(h,p,{x:22.7,z:0},-3)
 assert.ok(p.x<23)
 const q={x:-24.1,z:0}
 bounds(h,q,{x:-23.9,z:0},-3)
 assert.equal(q.x,-24.1)
 for(const t of [0,55,86,121,140]){
    const p={x:-72,z:-144,y:-4}
    assert.equal(localTide(t,h,p).height,localTide(t,hall(-2,-3,-1),p).height)
 }
})
test('the cistern fills through a submerged opening, drains over the sill and rejoins the same clock',()=>{
 assert.equal(Math.abs(flux(1,0,2,3,1)),0)
 assert.equal(flux(12,10,2,4,1),-flux(10,12,2,4,1))
 assert.equal(flux(12,10,2,4,1),flux(4,2,0,2,1))
 assert.equal(cistern(121).y,tide(121).height)
 assert.ok(cistern(142).flow>1)
 assert.ok(cistern(155).y<cistern(142).y)
 assert.equal(cistern(165).flow,0)
 assert.deepEqual(cistern(cycle+142),cistern(142))
 for(let t=0;t<cycle;t+=.125){
   assert.ok(Math.abs(cistern(t).y-cistern(t+.125).y)<.27,t)
 }
})
test('clouds recur above the daylight and the abyss continues below the sea',()=>{
 const atHeight=y=>weather(hall(-1,-3,Math.floor(y/12)),7,false,{x:-48,z:-144,y})
 assert.ok(atHeight(47).bank>.4)
 assert.equal(atHeight(83).bank,0)
 assert.ok(atHeight(162).bank>.4)
 assert.equal(region(-1000),'Abyssal Halls')
})
test('field notes and chalk survive re-entry under separate addresses, even without browser storage',()=>{
 let data
 const storage={setItem(_,value){data=value},getItem(){return data}}
 const first=notebook(storage),a=hall(-2,-3,7),b=hall(-2,-3,6),pose={x:1,y:84,z:2,yaw:1}
 first.visit(a);first.visit(b);first.mark(a,pose)
 const next=notebook(storage)
 next.visit(hall(-2,-3,7))
 assert.equal(next.entries().length,2)
 assert.match(next.entries()[0].note,/crown/)
 assert.deepEqual(next.sign(a),pose)
 assert.equal(next.sign(b),undefined)
 next.mark(a,pose)
 assert.equal(notebook(storage).sign(a),undefined)
 const memory=notebook({getItem(){throw new Error()},setItem(){throw new Error()}})
 memory.mark(b,pose)
 assert.equal(memory.saved,false)
 assert.deepEqual(memory.sign(b),pose)
})
