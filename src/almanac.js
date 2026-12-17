import {cycle,localTide} from './atlas.js'

// The 180 divisions are shared with the water solver, sketches and walk
// links. Stretch the calms, never the few seconds in which a breaker
// crosses the room. Use the same mapping in both directions for forecasts.
// A new walk starts at division 73, four minutes before the first flood.
// Keep the warning walk (102.2) and the duration of the crest intact.
// Give the draining halls ten more seconds of outflow, borrowed from
// the calm before the shallow tide. The next flood still arrives on time.
const marks=[[0,0],[53,158],[73,178],[75,188],[83,298],[101,316],
 [103,413],[120,430],[122,440],[127,445],[138,466],[144,472],[154,490],[158,612],
 [162,650],[165,666],[cycle,810]]
export const period=marks.at(-1)[1]
function convert(value,i){
 for(let j=1;j<marks.length;j++){
    const a=marks[j-1],b=marks[j]
    if(value<=b[i])return a[1-i]+(b[1-i]-a[1-i])*(value-a[i])/(b[i]-a[i])
 }
 return 0
}
export const secondsAt=phase=>convert(phase,0)
export const phaseAt=seconds=>convert(seconds,1)
export const advanceTide=(phase,dt)=>phaseAt((secondsAt(phase)+dt)%period)
export function remaining(seconds){
 const s=Math.max(0,Math.ceil(seconds-1e-7))
 return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
}

// Start the warning at the first unsafe water, before the high mark.
// Heights are estimates at the walker's position, including at a sill.
const events=[
 {name:'Eastern wash',start:53,until:73,top:73,notice:45,rank:1},
 {name:'Western breaker',start:83,until:98,top:101,notice:90,rank:2},
 {name:'Great Flood',start:108,until:144,top:121,notice:150,rank:3},
 {name:'Shallow tide',start:159.5,until:165,top:162,notice:45,rank:1}
]
export function forecast(phase,h,pos){
 const t=secondsAt(phase)
 const list=events.map(event=>{
    const start=h.kind==='meeting'&&event.rank===3?106.5:event.start
    const active=phase>=start&&phase<event.until
    const delta=secondsAt(start)-t
    const seconds=active?0:delta<0?delta+period:delta
    const crest=localTide(event.top,h,pos).height
    return {...event,active,seconds,crest}
 })
 const flood=list[2]
 const still=h.kind==='lake'||h.kind==='coral'||h.kind==='court'
 const next=list.filter(e=>!still&&e.crest>-.01).sort((a,b)=>a.seconds-b.seconds)[0]
 if(!next)return {list,flood}
 // During the first clash of waters, keep the greater danger in view.
 const event=flood.seconds<=110?flood:next
 const {name,seconds,active,crest}=event
 // Only a film of water can reach the albatross nest.
 const rank=h.kind==='nest'?1:event.rank
 const retreat=active&&rank===3&&phase>=122
 const high=pos.y>=crest+(rank===3?2:rank===2?1.25:.5)
 const danger=high?0:rank
 const title=high?'Above the tide':rank===3?'Extreme danger':rank===2?'Danger':'Caution'
 let advice=high?'Stay on high ground':rank===3?'Climb to an upper gallery':rank===2?'Leave the pavement':'Keep clear of the sea stairs'
 if(!high&&active&&rank>=2){
    advice=retreat?'Backwash · swim across the pull':pos.y<crest-1?'Seize a hold or climb higher':'Keep climbing'
 }
 const untilNotice=seconds-event.notice-1e-7
 const sign=untilNotice<=6?birdSign(rank,seconds,active,retreat,phase):null
 return {list,flood,next,event,danger,high,title,advice,retreat,sign,
    label:name+(active?retreat?' · ebb':' · now':' in '+remaining(seconds)),
    visible:untilNotice<=0}
}

// The first flight precedes the written warning. Use the same signal
// for the flock, the calls, and the description on the tide card.
function birdSign(rank,seconds,active,retreat,phase){
 if(rank===1)return {rank,caption:'Birds skim low over the stone.'}
 if(rank===2)return {rank,caption:'The birds race up through the arches.'}
 const lift=Math.max(0,1-seconds/15)
 const ebb=retreat?(phase-122)/22:0
 const caption=retreat?'The birds circle lower as the sea drains.':
    active?'The flock wheels high above the flood.':
    seconds<=15?'The last birds are fleeing upwards.':'Flocks of birds spiral up to the galleries.'
 return {rank,lift,ebb,caption}
}
