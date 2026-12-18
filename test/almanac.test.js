import {test} from 'node:test'
import assert from 'node:assert/strict'
import {atlas,cycle,tide,span,at} from '../src/atlas.js'
import {period,secondsAt,phaseAt,advanceTide,forecast,remaining} from '../src/almanac.js'
import {floodPull,visitorFlood,sweptOut} from '../src/breaker.js'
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
test('the last ebb takes a moving swimmer in the main stream, sparing the piers and a blocked swimmer',()=>{
 const h=atlas[0],centre=here(h)
 function caught(p,t,motion=.1){
    return sweptOut(h,t,p,{z:p.z+motion},floodPull(h,t,p,1.2))
 }
 assert.ok(caught(centre,136))
 assert.ok(caught({...centre,z:centre.z-22},131))
 assert.ok(!caught(centre,130))
 assert.ok(!caught(centre,136,0))
 assert.ok(!caught(centre,136,-.1))
 assert.ok(!caught({...centre,x:centre.x+5},136))
 assert.ok(!caught(centre,140))
 assert.ok(!caught(centre,118))
})
test('the visitor passes through the northern doors to the sea stair in the Ninth Vestibule',()=>{
 const hall=atlas[13]
 assert.ok(!active(hall,85)&&active(hall,111))
 assert.equal(visitorFlood(90),null)
 assert.ok(visitorFlood(108).x<0&&visitorFlood(119).z>18)
 const route=[]
 let previous=19.3
 for(let s=secondsAt(122);s<secondsAt(139);s+=1/30){
    const {x,z,hidden}=visitorFlood(phaseAt(s))
    assert.ok(z<=previous+.001&&previous-z<.29)
    previous=z
    if(hidden)break
    const h=at(hall.x*span+7.055+x,hall.z*span+z)
    if(route.at(-1)!==h.name)route.push(h.name)
 }
 assert.deepEqual(route,[hall.name,'Second Western Hall','Second North-Western Hall','Ninth Vestibule'])
 assert.ok(visitorFlood(145).hidden)
 assert.equal(visitorFlood(155),null)
})
