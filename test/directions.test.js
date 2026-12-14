import {test} from 'node:test'
import assert from 'node:assert/strict'
import {atlas,hall} from '../src/atlas.js'
import {errand,crossings,passage} from '../src/directions.js'
import {exchange} from '../src/voices.js'

test('directions count open doors and lead around the blind walls of the moon hall',()=>{
 const moon=atlas[23]
 const rooms=[...atlas,hall(moon.x-1,0),hall(moon.x,-1),hall(moon.x,1),hall(moon.x+1,0)]
 assert.equal(crossings(hall(moon.x,-1),hall(moon.x,1)),4)
 assert.equal(crossings(hall(moon.x-1,0),moon),5)
 for(const from of rooms)for(const to of rooms){
    const n=crossings(from,to)
    const step=passage(from,to,0,-23)
    if(!n){assert.equal(step,undefined);continue}
    const dx=Math.sign(step.x),dz=Math.sign(step.z)
    const next=hall(from.x+dx,from.z+dz)
    assert.equal(crossings(next,to),n-1)
    if(from===moon)assert.equal(dx,1)
    if(next===moon)assert.equal(dx,-1)
 }
})

test('the visitor can hear about the stones without an obligatory promise',()=>{
 const seen=new Set(['chalk','pebbles'])
 exchange('ask',seen)
 assert.equal(errand(seen).dest.kind,'meeting')
 exchange('name',seen)
 exchange('writer',seen)
 assert.ok(!seen.has('promise'))
 assert.equal(errand(seen).dest.kind,'tides')
 seen.add('hive')
 assert.equal(errand(seen),undefined)
})
