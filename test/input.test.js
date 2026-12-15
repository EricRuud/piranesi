import test from 'node:test'
import assert from 'node:assert/strict'
import {controlsState} from '../src/input.js'

const pointer=(pointerId,clientX=0,clientY=0)=>({pointerId,clientX,clientY})
const element=()=>({setPointerCapture(){}})
const start=()=>{}

test('a camera drag keeps its own finger when a second one touches or leaves the view',()=>{
 const input=controlsState(),canvas=element(),moves=[]
 input.look(canvas,()=>true,(x,y)=>moves.push([x,y]))
 canvas.onpointerdown(pointer(1,130,207))
 canvas.onpointerdown(pointer(2,400,310))
 canvas.onpointermove(pointer(2,500,350))
 canvas.onlostpointercapture(pointer(2))
 canvas.onpointermove(pointer(1,152,191))
 canvas.onpointercancel(pointer(1))
 canvas.onpointermove(pointer(1,290,320))
 assert.deepEqual(moves,[[22,-16]])
})

test('centre the thumb from the live pad size, ignore resting drift and cancel on focus loss',()=>{
 const input=controlsState(),pad=element(),knob={style:{}}
 const {stick}=input
 pad.firstElementChild=knob
 pad.getBoundingClientRect=()=>({left:10,top:20,width:88,height:88})
 input.pad(pad,start)
 pad.onpointerdown(pointer(6,57,66))
 assert.equal(Math.hypot(stick.x,stick.y),0)
 pad.onpointerdown(pointer(3,54,24))
 pad.onpointermove(pointer(3,54,24))
 assert.equal(stick.y,0)
 pad.onpointermove(pointer(6,54,24))
 assert.equal(stick.y,-1)
 pad.onlostpointercapture(pointer(3))
 assert.equal(stick.y,-1)
 pad.onpointermove(pointer(6,132,142))
 assert.ok(Math.abs(Math.hypot(stick.x,stick.y)-1)<1e-6)
 input.clear()
 pad.onpointermove(pointer(6,132,142))
 assert.deepEqual(stick,{x:0,y:0})
 assert.equal(knob.style.transform,'')
 pad.onpointerdown(pointer(9,74,64))
 assert.ok(stick.x>.4&&stick.x<.6)
 pad.onpointerup(pointer(9))
 assert.equal(stick.x,0)
})

test('a second pointer can sustain a grip, while a deliberate drop cancels both',()=>{
 const input=controlsState(),hand=element()
 input.button(hand,'Grab',start)
 hand.onpointerdown(pointer(2))
 hand.onpointerdown(pointer(5))
 hand.onpointerup(pointer(2))
 hand.onlostpointercapture(pointer(2))
 assert.ok(input.has('Grab'))
 input.cancel('Grab')
 assert.ok(!input.has('Grab'))
 hand.onpointerdown(pointer(8))
 hand.onlostpointercapture(pointer(5))
 assert.ok(input.has('Grab'))
 hand.onpointercancel(pointer(8))
 assert.ok(!input.has('Grab'))
})

test('touch and keyboard sprint can be released independently in either order',()=>{
 const input=controlsState(),sprint=element()
 input.button(sprint,'ShiftLeft',start)
 input.add('ShiftLeft')
 sprint.onpointerdown(pointer(4))
 input.lift('ShiftLeft')
 assert.ok(input.has('ShiftLeft'))
 input.add('ShiftLeft')
 sprint.onlostpointercapture(pointer(4))
 assert.ok(input.has('ShiftLeft'))
 input.lift('ShiftLeft')
 assert.ok(!input.has('ShiftLeft'))
})

test('a shifted direction starts the crawl even when Shift was already held on focus',()=>{
 const input=controlsState()
 input.add('KeyW',true)
 assert.ok(input.has('ShiftLeft'))
 input.lift('ShiftRight')
 assert.ok(!input.has('ShiftLeft')&&input.has('KeyW'))
 input.add('KeyD',true)
 input.lift('KeyD')
 assert.ok(!input.has('ShiftLeft'))
 input.add('KeyA',true)
 input.clear()
 assert.ok(!input.has('ShiftLeft'))
})
