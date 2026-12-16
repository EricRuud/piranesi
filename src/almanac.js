import {cycle,localTide} from './atlas.js'

// The 180 divisions are shared with the water solver, sketches and walk
// links. Stretch the calms, never the few seconds in which a breaker
// crosses the room. Use the same mapping in both directions for forecasts.
const marks=[[0,0],[53,300],[73,320],[75,330],[83,660],[101,678],
 [103,775],[120,792],[122,802],[144,824],[154,842],[162,1140],[cycle,1440]]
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
 const {name,seconds,active,crest,rank}=event
 const retreat=active&&rank===3&&phase>=122
 const high=pos.y>=crest+(rank===3?2:rank===2?1.25:.5)
 const danger=high?0:rank
 const title=high?'Above the tide':rank===3?'Extreme danger':rank===2?'Danger':'Caution'
 let advice=high?'Stay on high ground':rank===3?'Climb to an upper gallery':rank===2?'Leave the pavement':'Keep clear of the sea stairs'
 if(!high&&active&&rank>=2){
    advice=retreat?'Backwash · swim across the pull':pos.y<crest-1?'Seize a hold or climb higher':'Keep climbing'
 }
 return {list,flood,next,event,danger,high,title,advice,retreat,
    label:name+(active?retreat?' · ebb':' · now':' in '+remaining(seconds)),
    visible:seconds<=event.notice}
}
