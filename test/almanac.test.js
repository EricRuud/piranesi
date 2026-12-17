import {test} from 'node:test'
import assert from 'node:assert/strict'
import {atlas,cycle,tide,span} from '../src/atlas.js'
import {period,secondsAt,phaseAt,advanceTide,forecast,remaining} from '../src/almanac.js'
import {floodPull,visitorFlood,floodExposure,floodLimit} from '../src/breaker.js'
import {active} from '../src/basin.js'

const here=(room,y=0)=>({x:room.x*span,z:room.z*span,y})
test('the flood repeats in thirteen and a half minutes with uncompressed breaking fronts',()=>{
 assert.equal(period,13*60+30)
 assert.equal(secondsAt(108)-secondsAt(73),240)
 assert.equal(secondsAt(cycle),period)
 for(let t=0;t<=period;t+=.25)assert.ok(Math.abs(secondsAt(phaseAt(t))-t)<1e-8)
 for(const t of [54,84,109,113,126])assert.ok(Math.abs(advanceTide(t,.04)-t-.04)<1e-8)
 assert.ok(Math.abs(advanceTide(121,period)-121)<1e-8)
 let t=0,high=0,dry=0
 for(let i=0;i<period*30;i++){
   const h=tide(t).height
   if(h>10)high++
   if(h<0)dry++
   t=advanceTide(t,1/30)
 }
 assert.ok(high/30<40&&high/30>10)
 assert.ok(dry/30>period*.65)
 assert.ok(Math.min(t,cycle-t)<1e-6)
})
test('forecasts use local sills, climb height, clock wrap and severity',()=>{
 const hall=atlas[0],bed=atlas[5],meeting=atlas[13]
 assert.equal(forecast(51,hall,here(hall)).danger,1)
 assert.equal(forecast(82,hall,here(hall)).danger,2)
 const a=forecast(102.2,hall,here(hall))
 assert.equal(a.danger,3)
 assert.equal(remaining(a.flood.seconds),'0:44')
 assert.equal(remaining(forecast(advanceTide(102.2,8),hall,here(hall)).flood.seconds),'0:36')
 assert.ok(forecast(122,hall,here(hall)).retreat)
 assert.equal(forecast(110,hall,here(hall,24)).danger,0)
 assert.equal(forecast(170,hall,here(hall)).flood.seconds,period-secondsAt(170)+secondsAt(108))
 assert.equal(forecast(90,bed,here(bed)).next.rank,3)
 assert.ok(forecast(90,meeting,here(meeting)).next.crest>15)
 for(const room of atlas.filter(h=>['lake','coral','court'].includes(h.kind)))
    assert.ok(!forecast(110,room,here(room)).visible)
})
test('birds lead the caption by six seconds and signal local danger',()=>{
 const bed=atlas[5],nest=atlas.find(h=>h.kind==='nest')
 const before=seconds=>forecast(phaseAt(secondsAt(108)-seconds),bed,here(bed))
 assert.equal(before(157).sign,null)
 assert.equal(before(153).sign.rank,3)
 assert.equal(before(153).visible,false)
 assert.equal(before(150).visible,true)
 assert.match(before(150).sign.caption,/birds spiral/)
 assert.ok(before(8).sign.lift>0)
 assert.match(before(0).sign.caption,/high/)
 assert.match(forecast(126,bed,here(bed)).sign.caption,/lower/)
 assert.equal(forecast(120,nest,here(nest)).sign.rank,1)
 for(const h of atlas.filter(h=>['lake','coral','court','tin'].includes(h.kind)))
    assert.ok(!forecast(120,h,here(h)).sign)
})
test('water tugs at the knees, runs hardest in the open, and reverses on the ebb',()=>{
 const room=atlas[0],p=here(room)
 assert.equal(floodPull(room,115,p,.13),null)
 assert.ok(floodPull(room,115,p,.52).z>.8)
 assert.ok(floodPull(room,115,p,1.2).z>4)
 assert.ok(floodPull(room,128,p,1.2).z< -4)
 assert.equal(floodPull(room,115,{...p,x:p.x+17},1.2).z,0)
 assert.equal(floodPull(atlas[17],115,here(atlas[17]),1.2),null)
})
test('only swimming in a running Great Flood spends strength, including across doors',()=>{
 const bed=atlas[5],hall=atlas[0],water={height:3.5},swimmer={swim:true}
 for(const fps of [15,30,60,120]){
   const p=floodExposure()
   const swim=(room,phase,seconds,body=swimmer,running=true)=>{
      for(let i=0;i<seconds*fps;i++)p.update(room,phase,water,body,1/fps,running)
   }
   swim(hall,98,16)
   swim(hall,119,14,swimmer,false)
   for(const room of [...atlas.filter(h=>['court','coral','nest','lake'].includes(h.kind)),{kind:'lantern'}])
      swim(room,119,15)
   assert.equal(p.origin,null)
   swim(bed,117,5)
   swim(hall,119,1,{swim:true,grip:{}})
   assert.ok(Math.abs(p.remaining-(floodLimit-1))<1e-6)
   swim(hall,120,10)
   assert.equal(p.origin,bed)
   assert.ok(p.remaining>0)
   swim(hall,121,1)
   assert.equal(p.remaining,0)
   p.reset()
   swim(hall,124,4)
   swim(hall,125,2,{swim:false})
   assert.equal(p.remaining,floodLimit)
   assert.equal(p.origin,null)
 }
})
test('the visitor leaves the plinth during the conjunction and returns after the flood',()=>{
 const hall=atlas[13]
 assert.ok(!active(hall,85)&&active(hall,111))
 assert.equal(visitorFlood(90),null)
 assert.ok(visitorFlood(108).x<0&&visitorFlood(119).z>18)
 assert.ok(visitorFlood(132).z< -24&&visitorFlood(132).hidden)
 assert.equal(visitorFlood(145),null)
})
