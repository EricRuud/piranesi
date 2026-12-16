import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cadence,fullPixels} from '../src/pacing.js'

function screen(size=fullPixels){
 const sample=cadence()
 let limit=fullPixels
 return (dt,n=1)=>{
    for(let i=0;i<n;i++)limit=sample(dt,limit,Math.min(size,limit))
    return limit
 }
}

test('slow frames at the bed reduce the actual buffer within two seconds and respect the floor',()=>{
 const update=screen()
 assert.ok(update(1/30,60)<1700000)
 assert.equal(update(1/30,300),970000)
 assert.equal(screen(790000)(1/30,300),fullPixels)
 assert.ok(screen(1450000)(1/42,84)<1450000)
})
test('brief interruptions are ignored and sustained headroom restores full detail',()=>{
 const update=screen()
 for(let i=0;i<10;i++){
    update(1/60,65)
    update(1.3)
    assert.equal(update(.1),fullPixels)
 }
 update(1/36,170)
 // Allow the last measurement window with slow frames to close.
 const reduced=update(1/60,90)
 assert.ok(reduced<fullPixels)
 assert.equal(update(1/60,480),reduced)
 assert.equal(update(1/60,6000),fullPixels)
})
test('a failed increase waits longer before trying again',()=>{
 const update=screen()
 const low=update(1/30,300)
 assert.ok(update(1/60,840)>low)
 assert.equal(update(1/30,60),low)
 assert.equal(update(1/60,840),low)
 assert.ok(update(1/60,840)>low)
})
