import {bindAlbum} from './excursions.js'
import {beyond,drift} from './beyond.js'
import {cadence,frameMeter,fullPixels} from './pacing.js'
import {advanceTide,forecast,period,remaining} from './almanac.js'
import {dial} from './grand.js'
import {westFrame,westDuration,cuts} from './westward.js'
import {provisions,refuge} from './provisions.js'
import {waterAt} from './river.js'
import {openSketchbook} from './sketchbook.js'
import {vertical,court,storeyAt,rise} from './vertical.js'
import {notebook} from './notebook.js'
import {passages} from './passages.js'
import {traversal} from './traversal.js'
import {controlsState} from './input.js'
import {well} from './wells.js'
import {faces} from './travellers.js'
import {expedition} from './expedition.js'
import {directions,errand,crossings} from './directions.js'
import {manuscripts} from './leaves.js'
import {exchange,reading,delivery} from './voices.js'
import {weather} from './vapour.js'
import {solarAxis,eveningAxis} from './rose.js'
import {arrival,viewpoints,bedside} from './arrival.js'
import {studies} from './gash.js'
import {plates as views} from './plates.js'
import {folio} from './folio.js'
import {walk,chapter,focus,length as walkDuration} from './walk.js'
import {ambience} from './sound.js'
import * as T from '../vendor/three.module.min.js'
import {at,hall,atlas,span,tide,localTide,sideStair,throughArch} from './atlas.js'
import {world} from './house.js'
import {life} from './life.js'
import {lightField,setupLight,uniforms as U} from './light.js'
import {loadStone,replacements} from './load.js'
import {sea} from './sea.js'

const $=id=>document.getElementById(id),canvas=$('world'),book=$('book')
const reader=manuscripts(),notes=notebook(),pack=provisions()
const key=controlsState(),cam=new T.PerspectiveCamera(67,1,.065,245),scene=new T.Scene()
const p=cam.position,previous=new T.Vector3(),stick=key.stick
const bearings=directions()
let path,mark,lookout
let afloat=true,deck=1.95,hatched=false
let yaw=0,pitch=0,time=0,phase=73,paused=false,h,space,animals,water,renderer,shadow,shadowDirty=true,selected
let budget=fullPixels,winter=false
let still=null,lastWater,walker,walking=true,tracking=false,choices=[]
let outside=null,drawBeyond
const worldLabel=canvas.getAttribute('aria-label')
function leaveHouse(immediate=false){
 key.clear()
 outside=immediate?drift():drift(cam,walker.foot)
 outside.hidden=$('hud').hidden
 $('hud').hidden=true
 canvas.setAttribute('aria-label','Beyond the House. Drag to look. Double tap, Escape or R to return to bed.')
 if(immediate)audio?.distant(true)
}
function returnToHouse(atBed=true){
 if(!outside)return
 key.clear()
 $('hud').hidden=outside.hidden
 canvas.setAttribute('aria-label',worldLabel)
 outside.release()
 outside=null
 walker.outside=false
 audio?.distant(false)
 water.reset()
 phase=144
 if(atBed)home()
}
const plates={...views,...folio,...studies},plateNames=Object.keys(plates)
const collections=[Object.keys(views),Object.keys(folio),Object.keys(studies)]
let bookmark=0,captionUntil=0
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const impressions=[3,1,2,0]
let impression=3
function setImpression(mode){
 if(!impressions.includes(mode))return
 impression=mode
 U.byHeight.value=+(mode===3)
 U.engraved.value=mode===3?1:mode
 $('impression').value=String(mode)
 if(still)still.dirty=true
}
function setLens(){
 const portrait=innerWidth<innerHeight
 cam.fov=walker?.active?(portrait?65:52):(portrait?78:67)
 cam.updateProjectionMatrix()
}
function resize(){
 if(book.open&&!$('papers').hidden)reader.resize()
 const w=innerWidth,d=innerHeight
 const ratio=still?Math.min(2*devicePixelRatio,4096/Math.max(w,d),Math.sqrt(8294400/(w*d))):
   Math.min(devicePixelRatio,1.65,Math.sqrt(budget/(w*d)))
 renderer.setSize(Math.floor(w*ratio),Math.floor(d*ratio),false)
 cam.aspect=w/d;setLens()
 water.resize(canvas.width,canvas.height,!!still)
 if(still)still.dirty=true
}
// Re-use the exact current pose, animal transforms and lighting, including
// during a guided move. Draw at higher resolution only once per resize.
function holdView(){
 if(book.open)book.close()
 key.clear()
 still={hidden:$('hud').hidden,dirty:true}
 $('hud').hidden=true
 resize()
}
function releaseView(){
 if(!still)return
 $('hud').hidden=still.hidden
 still=null
 resize()
}
function enter(room,afterHatching=false,from){
 hatched=afterHatching
 h=room;space.enter(h);animals.enter(h,hatched);shadowDirty=true
 $('room').textContent=h.name
 if(walker.active&&!tour&&from)notes.visit(h,from)
 $('hud').classList.toggle('arrived',true)
 clearTimeout(quiet);quiet=setTimeout(()=>($('hud').classList.toggle('arrived',false)),4700)
 U.lantern.value=+vertical(h)
 U.field.value=lightField(h)
 U.night.value=+(h.kind==='moon');U.lake.value=+(h.kind==='lake')

}
function hideSpeech(){
 $('speech').hidden=true
 $('hud').classList.toggle('reading',false)
 walker.topic=''
 walker.reply=null
 choices=[]
 key.clear()
}
function follow(on){
 lookout=null
 path.reset()
 key.cancel('Space');key.cancel('KeyE');key.cancel('Grab')
 if(walker.active!==on)shadowDirty=true
 if(on){
   walker.display(true)
 }else{
   hideSpeech()
   walker.stop()
 }
 setLens()
 $('mode').setAttribute('aria-pressed',String(on))
 $('mode').title=on?'Free camera (C)':'Walk the House (C)'
 $('hud').classList.toggle('walking',on)
 $('action').hidden=!on
 $('hand').hidden=true
 $('objective').hidden=!on||!tracking
 $('walkGuide').hidden=!on
 $('flyGuide').hidden=on
}
function onFoot(x,z,altitude=0){
 pack.cancel()
 notes.visit(h)
 walker.start(h,x,z,yaw,altitude,phase)
 follow(true)
 pitch=-.055;shadowDirty=true
}
function switchMode(){
 endTour()
 walking=!walker.active
 if(walking){
   // Looking around in place leaves the walker on the same tread,
   // in mid-vault or hanging on the same pair of handholds.
   if(lookout?.hall===h&&lookout.eye.distanceToSquared(p)<.000001){
      walker.resume()
      pitch=clamp(pitch,-1.12,1.07)
      follow(true)
      return true
   }
   const x=p.x-h.x*span,z=p.z-h.z*span
   // After flying, test the actual height of the boots. The decks,
   // stepped arches and stair landings lie at different elevations.
   const level=!vertical(h)&&p.y>=23?Math.max(24,p.y-1.67):p.y-1.67
   if(vertical(h))onFoot(x,z,level)
   else onFoot(clamp(x,-20.75,20.75),clamp(z,-20.75,20.75),level)
 }else{
   p.copy(walker.foot);p.y+=1.67
   deck=p.y;afloat=false;follow(false)
   lookout={hall:h,eye:p.clone()}
 }
}
function home(){
 key.clear()
 const [x,y,z,tilt,bearing]=bedside
 endTour()
 walking=true
 travel(atlas.find(room=>room.kind==='bed'))
 yaw=bearing
 onFoot(x,z,y)
 pitch=tilt
}
// Remember the last walk actually begun. Browsing the guide shouldn't
// move the starting point of a retry.
let lastPassage
function beginPassage(name){
 const {hall:index,address,from,phase:start=14}=passages[name]
 const [x,y,z,tilt,bearing]=from
 key.clear()
 walking=true
 phase=start
 if(passages[name].tide&&paused)$('pause').onclick()
 if(passages[name].clock!==undefined)time=passages[name].clock
 if(address){captionUntil=0;enter(hall(...address))}
 else travel(atlas[index])
 yaw=bearing
 onFoot(x,z,y)
 pitch=tilt
 if(!pack.enabled)pack.lamp(!!passages[name].lamp)
 lastPassage=name
 $('album').open=false
 $('passage').value=name
 $('passageNote').textContent=passages[name].note
}
function sceneLink(){
 const name=window.location?.hash.slice(1)
 if(name==='Beyond'){home();leaveHouse(true);return}
 if(name==='Westward'){if(!h)home();toggleTour(true);return}
 if(openPlate(name))return
 if(Object.hasOwn(passages,name))return beginPassage(name)
 const index={EastWash:0,Breaker:0,Blast:0,GreatFlood:13,Undertow:13,Notebooks:4,Visitor:13,Chalk:9,Stones:10,Niche:0}
 if(Object.hasOwn(index,name)){
   walking=true;phase=14
   travel(atlas[index[name]])
   if(['EastWash','Breaker','Blast','GreatFlood','Undertow'].includes(name)&&paused)$('pause').onclick()
   if(name==='GreatFlood'){phase=102.2;yaw=-.82;onFoot(.2,6.4);pitch=-.124}
   if(name==='Undertow'){phase=130.7;yaw=0;onFoot(.2,6.4);pitch=-.124}
   if(name==='EastWash'){phase=56;yaw=0;onFoot(-.35,14.5);pitch=-.279}
   if(name==='Breaker'){phase=85;yaw=.883;onFoot(6.75,13.36);pitch=-.164}
   if(name==='Blast'){phase=108;yaw=0;onFoot(-.35,14.5);pitch=-.033}
   if(name==='Notebooks'){yaw=-.8;onFoot(17.31,-17.29);pitch=.28}
   if(name==='Niche'){yaw=Math.PI/2;onFoot(-16.37,8.87)}
   if(name==='Chalk'){yaw=0;onFoot(5.41,-17.43)}
   if(name==='Stones'){yaw=-.801;onFoot(5.02,-12.58);pitch=-.397}
   if(name==='Chalk')pitch=-.575
 }else home()
}
function travel(room,view='middle'){
 if(view==='cloud')return beginPassage('CloudHall')
 captionUntil=0
 if(vertical(room)){
    const n=view==='upper'?2:view==='lower'?-1:0
    enter(hall(room.x,room.z,n))
    yaw=0;pitch=-.19;afloat=false
    deck=n*rise+1.72
    p.set(h.x*span,deck,h.z*span+21.7)
    if(walking&&view==='middle')onFoot(0,21.7)
    else follow(false)
    cam.rotation.set(pitch,yaw,0,'YXZ')
    return
 }
 const landing=arrival(room,phase,view)
 enter(room,landing.hatched)
 ;({yaw,pitch,afloat,deck,phase}=landing)
 p.set(h.x*span+landing.x,landing.y,h.z*span+landing.z)
 if(walking&&view==='middle')onFoot(landing.x,landing.z)
 else follow(false)
 cam.rotation.set(pitch,yaw,0,'YXZ')
}
function openPlate(name=window.location?.hash.slice(1)){
 if(!Object.hasOwn(plates,name))return false
 follow(false)
 bookmark=plateNames.indexOf(name)
 const [i,x,y,z,angle,bearing,start,clock=7.8,chick=0,snow=0]=plates[name][1]
 setWinter(!!snow)
 if(h!==atlas[i]||hatched!==!!chick)enter(atlas[i],!!chick)
 time=clock;phase=start
 yaw=bearing;pitch=angle
 afloat=['Ninth','West','Surge','Winter','Hall01'].includes(name)
 deck=afloat?2.13:y
 p.set(h.x*span+x,y,h.z*span+z)
 cam.rotation.set(pitch,yaw,0,'YXZ')
 captionUntil=performance.now()+4300
 return true
}
function choosePlate(name){
 if(book.open)book.close()
 endTour()
 key.clear()
 if(!openPlate(name))return
 // The current moment can be revisited by reloading the address. Moving
 // through the collection leaves the browser's Back button free to exit.
 try{window.history?.replaceState(null,'','#'+name)}catch{}
}
function setWinter(value){
 water?.reset()
 winter=value
 $('winter').setAttribute('aria-pressed',String(winter))
 $('winter').textContent=winter?'Leave winter':'Enter winter'
 shadowDirty=true
}
function setEvening(on){
 water?.reset()
 U.sun.value.copy(on?eveningAxis:solarAxis)
 $('evening').setAttribute('aria-pressed',String(on))
 $('evening').textContent=on?'Return to noon':'Golden hour'
 shadowDirty=true
}
let tour=null,quiet
function endTour(restore=false){
 if(!tour)return
 shadowDirty=true
 if(restore){
    if(tour.west)setEvening(tour.evening)
    if(h!==tour.h||hatched!==tour.hatched)enter(tour.h,tour.hatched)
    p.copy(tour.position)
    if(tour.walking){
      walker.active=true
      walker.enter(h);follow(true)
    }
    ;({phase,time,yaw,pitch,deck,afloat}=tour)
    cam.rotation.set(pitch,yaw,0,'YXZ')
 }else{
    afloat=false
    deck=p.y
 }
 space.prepare(null)
 tour=null
 $('tour').setAttribute('aria-pressed','false')
 $('tourIcon').setAttribute('d','M6 4l13 8-13 8z')
 $('tour').title='Guided visit (V)'
 $('hud').classList.toggle('visiting',false)
}
function toggleTour(west=false){
 hideSpeech()
 if(tour){endTour(true);return}
 key.clear()
 tour={west,walking:walker.active,elapsed:0,position:p.clone(),phase,time,yaw,pitch,deck,afloat,h,hatched,
    evening:U.sun.value.y<.5}
 follow(false)
 $('tour').setAttribute('aria-pressed','true')
 $('tourIcon').setAttribute('d','M6 6h12v12H6z')
 $('tour').title='Return to where you started (V)'
 $('hud').classList.toggle('visiting',true)
}
function visit(dt){
 const frame=tour.west&&westFrame(tour.elapsed)
 const [index,x,y,z,angle,bearing,level,t]=frame?frame.args:walk(tour.elapsed)
 if(frame){
    if(tour.cut!==frame.index){
       if((U.sun.value.y<.5)!==frame.evening)setEvening(frame.evening)
       water.reset()
       tour.cut=frame.index;enter(hall(...index))
       const next=cuts[frame.index+1]
       tour.next=next?hall(...westFrame(next.at).args[0]):tour.h
    }
    tour.lamp=frame.lamp
 }else{
    const mid=focus[chapter(tour.elapsed)]
    if(tour.mid!==mid){tour.mid=mid;shadowDirty=true}
    if(h!==atlas[index])enter(atlas[index])
 }
 p.set(h.x*span+x,y,h.z*span+z)
 pitch=angle;yaw=bearing;phase=level;time=t
 cam.rotation.set(pitch,yaw,0,'YXZ')
 tour.elapsed+=dt
 if(tour.elapsed>=(tour.west?westDuration:walkDuration))endTour(true)
 return frame?localTide(phase,h,p):tide(phase,h.kind)
}
function interaction(topic){
 key.clear()
 if(audio&&topic==='home'&&$('sound').getAttribute('aria-pressed')==='true')audio?.rustle()
 if(!topic){hideSpeech();return}
 walker.topic=topic
 $('speech').hidden=false
 $('speech').scrollTop=0
 const read=topic==='chalk'||topic==='pebbles'||topic==='home'
 $('hud').classList.toggle('reading',read)
 if(read)walker.visited.add(topic)
 const [name,text]=read?reading(topic):['The visitor',null]
 const speech=read?{line:text,choices:[['Step back','']]}:exchange(topic,walker.visited)
 walker.reply=read?null:delivery(speech.line,time)
 $('who').textContent=name
 $('words').textContent=speech.line
 choices=speech.choices
 $('answers').innerHTML=''
 for(const [i,[title,next]] of choices.entries()){
    const option=document.createElement('button')
    option.textContent=(i+1)+'   '+title
    option.onclick=()=>interaction(next)
    $('answers').append(option)
 }
}
function perform(interact){
 const a=walker.near(yaw)
 if(interact&&a==='books'){show('papers');return}
 if(interact&&['talk','chalk','pebbles','home'].includes(a)){interaction(a==='talk'?'ask':a);return}
 if(interact)return
 if(walker.grip||walker.stairs||walker.approach){
   key.cancel('Space');key.cancel('KeyE');key.cancel('Grab')
 }
 path.act(yaw,pitch)
}
const labels={
 dive:'X  ·  Dive     Z  ·  Rise     Swim to hold depth',
 books:'F  ·  Read notebooks',
 ontoArch:'Space  ·  Leap to the arch',offArch:'Space  ·  Leap to the gallery',
 toHive:'Space  ·  Swim to the hive',approaching:'Space  ·  Stop',besideHive:'Space  ·  Look up at the hive',
 home:'F  ·  Listen',talk:'F  ·  Talk',chalk:'F  ·  Read chalk',pebbles:'F  ·  Read stones',
 rail:'Space  ·  Hang from rail',traverse:'A / D  ·  Traverse     W / S  ·  Up / Down     Space  ·  Drop',
 catch:'Space  ·  Catch the edge',hanging:'A / D  ·  Traverse     W  ·  Pull up     Space  ·  Drop',
 storey:'E  ·  Climb higher     Space  ·  Descend',
 carving:'E  ·  Climb the carving',dome:'Space  ·  Climb the dome',sliding:'Space  ·  Catch the stone',
 descend:'Space  ·  Descend',leap:'Space  ·  Leap and catch',grapple:'Space  ·  Take hold',
 wall:'Space  ·  Climb',climbing:'W / S  ·  Climb     Space  ·  Drop',stairs:'Space  ·  Take the stairs',
 downFlight:'W  ·  Down    S  ·  Up    Space  ·  Step off',upFlight:'W  ·  Up    S  ·  Down    Space  ·  Step off',
 palms:'Space  ·  Climb back from the hands',rim:'Space  ·  Climb out',rubble:'Space  ·  Scramble up',step:'Space  ·  Vault',vault:'Pulling up'
}
const touchLabels={
 dive:'↓ Dive  ·  ↑ Rise',
 books:'Read notebooks',
 ontoArch:'Leap to arch',offArch:'Leap to gallery',
 toHive:'Swim to the hive',approaching:'Stop',besideHive:'Look up at the hive',
 rail:'Hang from rail',traverse:'Let go',storey:'Descend',carving:'Climb carving',dome:'Climb dome',sliding:'Catch',
 catch:'Catch the edge',hanging:'Let go',
 home:'Listen',talk:'Talk',chalk:'Read chalk',pebbles:'Read stones',descend:'Descend',leap:'Leap and catch',
 grapple:'Take hold',wall:'Climb',climbing:'Let go',stairs:'Take the stairs',downFlight:'Step off',upFlight:'Step off',
 palms:'Climb back',rim:'Climb out',rubble:'Scramble',step:'Vault',vault:'Pulling up'
}
function route(){
 const a=walker.near(yaw)
 $('hud').classList.toggle('diving',vertical(h)&&!!walker.swim)
 const touch=innerWidth<=820||window.matchMedia?.('(pointer:coarse)').matches
 const seeking=!a&&(path.seeking()||key.has('KeyE')||key.has('Grab'))
 const button=$('action')
 const slide=walker.grip?.dome&&(touch?'Slide':'W / S  ·  Climb     Space  ·  Slide')
 const lowering=a==='vault'&&walker.mantle?.down&&'Lowering down'
 // The view turns downhill as S takes hold. W still climbs.
 const flight=walker.stairs,landing=dial(flight)
 const prompt=flight?(flight.direction>0?'downFlight':'upFlight'):a
 const label=landing?landing+(touch?' · Step off':'   ·   Space to step off'):
   lowering||slide||(touch?touchLabels:labels)[prompt]||(seeking?'Move closer to the stone':touch?'Jump':'Space  ·  Jump')
 if(button.textContent!==label)button.textContent=label
 button.hidden=!!walker.topic||!a&&!seeking&&(!!walker.swim||innerWidth>820&&!touch)
 const holding=key.has('Grab')
 const canGrab=['grapple','leap','carving','wall','climbing','traverse','catch','hanging','rim','palms','rubble','step','storey','dome','sliding'].includes(a)||a==='home'&&walker.canReach(yaw)
 $('hand').hidden=!!walker.topic||!(canGrab||holding)
 $('objective').hidden=!tracking||!!walker.topic
 if(!tracking)return
 const step=bearings.guide(h,walker,space,mark||errand(walker.visited),a)
 if(!step){
   mark=null;tracking=false;$('objective').hidden=true
   return
 }
 $('needlePoint').style.visibility=step.stop?'hidden':''
 $('arrow').style.transform='rotate('+(Math.atan2(step.dx,-step.dz)+yaw)+'rad)'
 if($('aim').textContent!==step.title)$('aim').textContent=step.title
 if($('destination').textContent!==step.hint)$('destination').textContent=step.hint
}
function toggleTrail(){
 mark=null
 tracking=!tracking&&!!errand(walker.visited)
}
function update(dt){
 if(walker.active){
   const held=book.open||!!walker.topic
   const turn=+key.has('ArrowLeft')-key.has('ArrowRight')
   const tilt=+key.has('ArrowUp')-key.has('ArrowDown')
   if(!held){
     yaw+=turn*dt*1.94
     pitch=clamp(pitch+tilt*dt*1.24,-1.12,1.07)
   }
   const step=path.move(held?0:dt,{
      yaw,pitch,look:turn||tilt,forward:held?0:+key.has('KeyW')-key.has('KeyS')-stick.y,
      right:held?0:+key.has('KeyD')-key.has('KeyA')+stick.x,
      sprint:pack.canRun&&(key.has('ShiftLeft')||key.has('ShiftRight')),grapple:key.has('KeyE')||key.has('Grab'),
      catching:key.has('Space'),dive:key.has('KeyX')||key.has('KeyQ'),surface:key.has('KeyZ'),phase,time,collision:space.collide,change:room=>enter(room,false,h)})
   yaw=step.yaw;pitch=step.pitch
   if(!held&&pack.enabled)pack.tick(dt,h,walker,waterAt(phase,h,walker.foot))
   walker.pose(time,cam,yaw,pitch,space.clip,phase,!held&&key.has('KeyB'))
   route()
   return step.water
 }
 let w=localTide(phase,h,p)
 if(book.open){
   if(afloat)p.y=Math.max(deck,w.height+.96)
   return w
 }
 let sign=(a,b)=>+key.has(a)-key.has(b)
 yaw+=sign('ArrowLeft','ArrowRight')*dt*1.61
 pitch=clamp(pitch+sign('ArrowUp','ArrowDown')*dt*1.24,-1.48,1.48)
 const right=sign('KeyD','KeyA')+stick.x,forward=sign('KeyW','KeyS')-stick.y,up=sign('KeyE','KeyQ')
 const speed=(key.has('ShiftLeft')||key.has('ShiftRight')?16:5.7)*dt/Math.max(1,Math.hypot(right,forward,up))
 previous.copy(p)
 p.x+=speed*(right*Math.cos(yaw)-forward*Math.sin(yaw))
 p.z-=speed*(right*Math.sin(yaw)+forward*Math.cos(yaw))
 if(up)afloat=false
 p.y=vertical(h)?p.y+speed*up:clamp(p.y+speed*up,1.17-(well(h)?.depth??8),39)
 if(right||forward||up)space.collide(p,previous)
 const inCourt=court(Math.round(p.x/span),Math.round(p.z/span))
 const n=inCourt?storeyAt(vertical(h)?h:at(p.x,p.z),{y:p.y-1.67}):0
 const next=at(p.x,p.z,n)
 if(next.x!==h.x||next.z!==h.z||next.storey!==h.storey)enter(next)
 w=localTide(phase,h,p)
 const x=Math.abs(p.x-h.x*span),z=p.z-h.z*span
 if(afloat){
   const vestibule=h.name.includes('Vestibule')&&h.kind!=='ruin'
   if(x>14&&x<18&&sideStair(h,p.x-h.x*span)&&Math.abs(z)<20&&Math.abs(deck-(20-z)*.6-1.8)<2.35)
     deck=1.8+(20-z)*.6
   else if(vestibule&&(x<2.95||h.kind==='tides'&&Math.abs(x-8)<2.95)&&Math.abs(z)<10&&Math.abs(deck-1.8-(z-10)*.4)<.85)
     deck=1.8+(z-10)*.4
   else if(deck<0)deck=-6.17
   else if(deck<1.8)deck=1.8
   p.y=Math.max(deck,w.height+.96+.046*Math.sin(time*2.38))
 }
 cam.rotation.set(pitch,yaw,0,'YXZ')
 return w
}
const chartY=height=>55-2.82*height
const chartTide=t=>localTide(t,h,walker.active?walker.foot:p)
function tideChart(){
 const path=read=>Array.from({length:361},(_,i)=>
    (i?'L':'M')+i+' '+chartY(read(i/2).height).toFixed(2)).join('')
 const reference=path(tide)
 const local=h.kind==='coral'?'':path(chartTide)
 const same=reference===local
 $('chartRoom').textContent=h.name
 $('plot').setAttribute('d',local)
 $('reference').setAttribute('d',same?'':reference)
 $('referenceNote').textContent=(same?'':'The dashed line follows the Ninth Vestibule. ')+
   'One Great Flood every '+Math.floor(period/60)+' min '+period%60+' sec. The chart stretches the brief rush of each wave. Heights are estimates above the pavement. Allow more for spray.'
 refresh(chartTide(phase))
}
function tideWatch(reading){
 const panel=$('tideWatch')
 const table=book.open&&!$('table').hidden
 if(!table&&(tour||!walker.active||walker.topic||book.open)){panel.hidden=true;return}
 reading??=forecast(phase,h,walker.active?walker.foot:p)
 const from=walker.sweptFrom
 const distance=from&&crossings(h,from)
 const ashore=distance>0&&phase>=144&&phase<154
 panel.hidden=table||!(reading.visible||ashore)
 $('traceBack').hidden=!ashore
 $('escapeTide').hidden=ashore
 if(!panel.hidden&&ashore){
    panel.dataset.risk='0'
    $('danger').textContent='After the flood'
    $('countdown').textContent=distance+(distance===1?' hall away':' halls away')
    const entry='The Tide carried me here from the '+from.name.split(' · ')[0]+'.'
    if($('birdSign').textContent!==entry)$('birdSign').textContent=entry
 }else if(!panel.hidden){
    panel.dataset.risk=String(reading.danger)
    $('danger').textContent=reading.title+(paused?' · paused':'')
    $('countdown').textContent=reading.label
    const caption=reading.sign.caption
    if($('birdSign').textContent!==caption)$('birdSign').textContent=caption
    $('escapeTide').textContent=from&&walker.swim&&reading.retreat?
       'Backwash · Swim across the current or be carried out of the House.':
       distance&&walker.swim?'Swept away · '+distance+(distance===1?' hall':' halls')+' from where I started. Swim across the current.':reading.advice
 }
 if(table){
    $('timeHeld').textContent=paused?' · paused':''
    const html=reading.next?reading.list.filter(e=>e.crest>-.01).sort((a,b)=>a.seconds-b.seconds).map(e=>
       '<div class="'+(e.rank===3?'severe':'')+'"><span>'+e.name+'</span><em>'+
       e.crest.toFixed(1)+' m</em><b>'+(e.active?'Now':remaining(e.seconds))+'</b></div>').join(''):
       'No incoming tide reaches this pavement.'
    if($('tideList').innerHTML!==html)$('tideList').innerHTML=html
 }
}
function refresh(w,reading){
 tideWatch(reading)
 const dirs=['N','NW','W','SW','S','SE','E','NE']
 $('bearing').textContent=dirs[(Math.round(yaw*4/Math.PI)%8+8)%8]
 const name=plateNames[bookmark]
 const label=performance.now()<captionUntil&&!tour&&atlas[plates[name][1][0]]===h
 const mode=innerWidth<=680?'':walker.active?'On foot · ':'The House · '
 $('level').textContent=label?plates[name][0]:mode+(h.region||((p.y<0?'Lower':p.y>22?'Upper':'Middle')+' Halls'))
 $('supplies').hidden=!pack.enabled||!walker.active
 if(pack.enabled)$('supplies').textContent=pack.caption
 $('stage').textContent=w.name
 $('height').textContent=(h.kind==='coral'?'Coral':(w.height<0?'−':'+')+Math.abs(w.height).toFixed(1)+' m')+'  ·  '+(tour?'Guided visit':paused?'Paused':'Tides ↗')
 $('clock').value=phase
 $('needle').setAttribute('transform','translate('+phase*2+' 0)')
 $('reading').setAttribute('transform','translate('+phase*2+' '+chartY(w.height)+')')
 $('reading').style.display=h.kind==='coral'?'none':''
 $('status').textContent=w.name+' · '+(h.kind==='coral'?'No seawater':Math.abs(w.height).toFixed(1)+' m '+(w.height<0?'below':'above')+' the pavement')
}
function provisionsPage(message){
 $('inventory').textContent=pack.enabled?pack.inventory():'Free exploration'
 $('modePack').textContent=pack.enabled?'Return to free exploration':'Begin survival'
 $('lampPack').textContent=(pack.lit?'Put out lamp':'Light lamp')+'  ·  L'
 $('suppliesList').hidden=!pack.enabled
 $('belay').textContent=pack.anchor?'Untie line':'Tie a line'
 $('packNote').textContent=message||(pack.enabled?(refuge(h,walker.foot)?'A refuge. I can rest and fill my bag here.':'Food, lamp oil and cord for the journey.'):'The lamp lights nearby marble, even under the sea.')
}
function show(which,dest=h){
 path.reset()
 hideSpeech()
 endTour()
 if(book.open){book.close();return}
 key.clear()
 for(const s of ['table','keys','map','papers','sketchbook','pack'])$(s).hidden=s!==which
 if(which==='pack')provisionsPage()
 if(which==='sketchbook')openSketchbook($,notes,h)
 if(which==='map')select(dest.storey?hall(dest.x,dest.z):dest)
 if(which==='keys'){
    $('chalkMark').hidden=!walker.active||!!(walker.swim||walker.grip||walker.jump||walker.mantle||walker.stairs)
    $('chalkMark').textContent=notes.sign(h)?'Rub out my cross  ·  K':'Leave a chalk cross  ·  K'
    const pages=notes.entries(),log=$('journey')
    $('journeyTitle').textContent='My walks · '+pages.length+(pages.length===1?' place':' places')+(notes.saved?'':' · this session')
    log.innerHTML=''
    // The full searchable record lives in My Walks. Keep the small
    // index in the Field Guide quick to open on a long journey.
    for(const page of pages.slice(-32).reverse()){
       const line=document.createElement('p')
       line.textContent=(page.mark?'✕  ':'')+page.name+(page.region?' · '+page.region:'')
       log.append(line)
       if(page.note){
          const entry=document.createElement('i')
          entry.textContent=page.note
          log.append(entry)
       }
    }
    $('pictures').value=plateNames[bookmark]
    $('trail').hidden=!walker.active||!tracking&&!errand(walker.visited)
    $('trail').textContent=tracking?'Put away directions':'Follow the trail'
 }
 if(which==='table')tideChart()
 book.showModal()
 if(which==='papers')reader.open()
 book.scrollTop=0
 if(which==='map')$('list').querySelector('.selected')?.scrollIntoView({block:'nearest'})
}
function select(room){
 selected=room
 const goal=mark||errand(walker.visited)
 const active=tracking&&goal&&crossings(room,goal.dest)===0
 const steps=crossings(h,room)
 $('trace').hidden=!walker.active||!steps&&!active
 $('trace').textContent=active?'Put away directions':'Walk here · '+steps+(steps===1?' door':' doors')
 const selector=$('vantage')
 selector.innerHTML=''
 for(const [value,label] of viewpoints(room)){
   const opt=document.createElement('option')
   opt.value=value;opt.textContent=label;selector.append(opt)
 }
 selector.value='middle'
 selector.hidden=selector.children.length<2
  $('title').textContent=room.name;$('notes').textContent=room.note
 let svg='<text x="110" y="11" text-anchor="middle">N</text>'
 for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++){
   let x=110+i*30,z=84+j*27
   let active=!i&&!j,here=room.x+i===h.x&&room.z+j===h.z
   const cell=hall(room.x+i,room.z+j)
   const named=atlas.includes(cell)
   const trace=notes.sign(cell)?'<path d="M-3 -3L3 3M-3 3L3 -3" stroke="#902e16" stroke-width="1.4"/>':
      notes.seen(cell)?'<circle r="2" fill="#902e16"/>':''
   svg+='<g data-dx="'+i+'" data-dz="'+j+'" transform="translate('+x+' '+z+')" stroke="'+(active?'#902e16':named?'#302414':'#9a8967')+'"><rect x="-14" y="-13" width="28" height="26" fill="transparent" stroke="none"/><path d="M-11 -10h7v-4m8 0v4h7v6h4m0 8h-4v6H4v4m-8 0v-4h-7V4h-4m0-8h4v-6"/>'+(active?'<path d="M0 -6 5 0 0 6 -5 0Z M-9 -8l6 -2m-6 5 6 -2M3 9l6 -2M3 6l6 -2" stroke-width="1.5"/>':'')+(here?'<circle r="3.8" fill="none"/>':'')+trace+'</g>'
 }
 $('plan').innerHTML='<svg viewBox="0 0 220 158">'+svg+'</svg>'
 Array.from($('list').children).forEach((btn,i)=>btn.classList.toggle('selected',room===atlas[i]))
}
function chalk(){
 if(!walker.active||walker.swim||walker.grip||walker.jump||walker.mantle||walker.stairs)return
 const {x,y,z}=walker.foot
 notes.mark(h,{x:x-h.x*span,y,z:z-h.z*span,yaw})
 space.mark(h)
}
function controls(){
 $('myPack').onclick=()=>{book.close();show('pack')}
 $('supplies').onclick=()=>show('pack')
 for(const action of ['mode','lamp','meal','eat','cast','gather','braid','belay','rest']){
    const button=action==='mode'||action==='lamp'?action+'Pack':action
    $(button).onclick=()=>{
       const message=pack.act(action,h,walker,waterAt(phase,h,walker.foot))
       provisionsPage(message)
       if(action==='cast'&&pack.fishing)book.close()
    }
 }
 window.onpagehide=()=>{if(pack.enabled)pack.save()}
 $('mySurvey').onclick=$('myMap').onclick=()=>{book.close();show('sketchbook')}
 $('chalkMark').onclick=()=>{book.close();chalk()}
 key.look(canvas,()=>{
    if(outside){outside.drag=0;return true}
    if(walker.topic||book.open)return false
    if(still){releaseView();return false}
    endTour()
    return true
 },(x,y)=>{
    if(outside){
       outside.drag+=Math.hypot(x,y)
       outside.look(x*.003,y*.003)
       return
    }
    path.cancelLook()
    yaw-=x*.0043
    pitch=clamp(pitch-y*.0043,walker.active?-1.12:-1.48,walker.active?1.07:1.48)
 })
 canvas.onclick=()=>{
    if(!outside)return
    if(outside.drag>8){outside.tap=null;return}
    const now=performance.now()
    if(outside.tap!=null&&now-outside.tap<440)returnToHouse()
    else outside.tap=now
 }
 key.pad($('stick'),endTour)
 const centre=()=>{if(walker.active&&!walker.topic&&!book.open&&!still)path.centre(yaw,pitch)}
 $('centre').onclick=centre
 const grab=()=>path.act(yaw,pitch,'grab')
 for(const id of ['hand','grapple']){
    key.button($(id),'Grab',grab)
    $(id).onclick=e=>{if(e.detail===0)grab()}
 }
 for(const [id,code] of [['up','KeyE'],['down','KeyQ'],['surface','KeyZ'],['sprint','ShiftLeft']]){
    key.button($(id),code,endTour)
 }
 window.onkeydown=e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return
   if(outside){
      if(!e.repeat&&(e.code==='KeyR'||e.code==='Escape'))returnToHouse()
      else if(!e.repeat)key.add(e.code)
      return
   }
   if(book.open&&!$('papers').hidden){
     if(e.code==='Escape'||(e.code==='KeyJ'&&e.target!==$('findLeaf')&&!e.repeat)){
       e.preventDefault?.();book.close()
     }else reader.key(e)
     return
   }
   if(!book.open&&!walker.topic&&!still&&e.code==='KeyJ'){
     if(!e.repeat)show('papers')
     return
   }
   if(!book.open&&e.code==='KeyI'){
     if(!e.repeat)setImpression(impressions[(impressions.indexOf(impression)+1)%impressions.length])
     return
   }
   if(walker.topic){
     if(!e.repeat){
       if(e.code==='Escape')hideSpeech()
       const pick=choices[Number(e.code.replace('Digit',''))-1]
       if(pick)interaction(pick[1])
     }
     return
   }
   if(still){
     if(!e.repeat&&['KeyP','Escape'].includes(e.code))releaseView()
     return
   }
   if(book.open&&(e.target?.tagName==='SELECT'||e.target?.tagName==='INPUT'||e.target?.tagName==='TEXTAREA'))return
   if(!book.open&&e.code==='Space'){
     e.preventDefault?.()
     // The press that restores a suspended climb must not release it.
     if(!walker.active&&!e.repeat&&switchMode())return
   }
   if(!e.repeat){
     if(!book.open&&e.code==='KeyC'){switchMode();return}
     if(!book.open&&walker.active&&e.code==='KeyG'){toggleTrail();return}
     if(!book.open&&walker.active){
       if(e.code==='KeyK'){chalk();return}
       if(e.code==='KeyF'){perform(true);return}
       if(e.code==='Space'){
         if(!walker.grip&&!walker.stairs)key.add('Space')
         perform(false);return
       }
       if(e.code==='KeyE'){key.add('KeyE');grab();return}
       if(e.code==='KeyQ'){centre();return}
     }
     if(!book.open&&e.code==='KeyP'){holdView();return}
     if(!book.open&&(e.code==='BracketLeft'||e.code==='BracketRight')){
       const step=e.code==='BracketLeft'?-1:1
       const name=plateNames[bookmark]
       const series=collections[Object.hasOwn(studies,name)?2:+Object.hasOwn(folio,name)]
       choosePlate(series[(series.indexOf(name)+step+series.length)%series.length])
       return
     }
     if(!book.open&&e.code==='KeyV'){toggleTour(!!e.shiftKey);return}
     if(!book.open&&tour&&e.code==='Escape'){endTour(true);return}
     if(tour&&/^(Key[WASDQEFR]|Arrow)/.test(e.code))endTour()
     if(e.code==='KeyL'&&(!book.open||!$('pack').hidden)){
        const message=pack.lamp()
        if(book.open)provisionsPage(message)
        return
     }
     if(e.code==='KeyU')show('pack')
     if(e.code==='KeyN')show('sketchbook')
     if(e.code==='KeyM')show('map')
     if(e.code==='KeyT')show('table')
     if(e.code==='Slash')show('keys')
     if(!book.open&&e.code==='KeyH')$('hud').hidden=!$('hud').hidden
     if(!book.open&&e.code==='KeyR'){
       if(e.shiftKey&&lastPassage)beginPassage(lastPassage)
       else home()
       return
     }
     if(!book.open&&e.code==='KeyF'){afloat=true;deck=1.92}
   }
   if(!book.open&&!e.repeat)key.add(e.code,e.shiftKey)
 }
 window.onkeyup=e=>key.lift(e.code)
 window.onblur=()=>{key.clear();path.reset()}
 $('mode').onclick=switchMode
 $('action').onclick=()=>perform(['chalk','pebbles','talk','home','books'].includes(walker.near(yaw)))
 $('objective').onclick=()=>show('map',(mark||errand(walker.visited))?.dest)
 $('satchel').onclick=()=>{book.close();show('papers')}
 $('trail').onclick=()=>{toggleTrail();book.close()}
 $('trace').onclick=()=>{
   const goal=mark||errand(walker.visited)
   if(tracking&&goal&&crossings(selected,goal.dest)===0)toggleTrail()
   else{mark={dest:selected,title:selected.name};tracking=true}
   book.close()
 }
 $('leave').onclick=hideSpeech
 $('tour').onclick=()=>toggleTour()
 $('goWest').onclick=()=>{book.close();toggleTour(true)}
 $('atlas').onclick=()=>show('map')
 $('water').onclick=()=>show('table')
 $('help').onclick=()=>show('keys')
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 if(!document.fullscreenEnabled)$('full').style.display='none'
 book.querySelector('button.close').onclick=()=>book.close()
 book.onclick=e=>{if(e.target===book)book.close()}
 for(const a of atlas){let b=document.createElement('button');b.textContent=a.name;b.onclick=()=>select(a);$('list').append(b)}
 $('plan').onclick=e=>{
   const cell=e.target.closest('g[data-dx]')
   if(cell)select(hall(selected.x+Number(cell.dataset.dx),selected.z+Number(cell.dataset.dz)))
 }
 $('travel').onclick=()=>{travel(selected,$('vantage').value);book.close()}
 const passage=$('passage')
 for(const [name,{title}] of Object.entries(passages)){
    const opt=document.createElement('option')
    opt.value=name
    opt.textContent=title
    passage.append(opt)
 }
 passage.value='FirstClimb'
 bindAlbum($,passages)
 passage.onchange()
 $('beginWalk').onclick=()=>{
    book.close()
    beginPassage(passage.value)
    try{window.history?.replaceState(null,'','#'+passage.value)}catch{}
 }
 for(const [i,name] of plateNames.entries()){
   const opt=document.createElement('option')
   opt.value=name
   const number=Object.hasOwn(studies,name)?'Study':Object.hasOwn(folio,name)?'Hall '+name.slice(4):'Plate '+String(i+1).padStart(2,'0')
   opt.textContent=number+' · '+plates[name][0]
   $('pictures').append(opt)
 }
 $('picture').onclick=()=>choosePlate($('pictures').value)
 const choice=new URLSearchParams(window.location?.search).get('ink')
 setImpression(({'sea':2,'stone':1,'off':0})[choice]??3)
 $('impression').onchange=()=>setImpression(Number($('impression').value))
 $('seePrint').onclick=()=>{setImpression(Number($('impression').value));book.close()}
 $('still').onclick=holdView
 const seek=t=>{phase=+t;refresh(chartTide(phase))}
 $('clock').oninput=e=>seek(e.target.value)
 for(let b of book.querySelectorAll('[data-time]'))b.onclick=()=>seek(b.dataset.time)
 $('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume tide':'Pause tide'}
 $('winter').onclick=()=>setWinter(!winter)
 $('evening').onclick=()=>setEvening(U.sun.value.y>.5)
 $('sound').onclick=toggleSound
 $('traceBack').onclick=()=>{
    const dest=walker.sweptFrom
    if(!dest)return
    mark={dest,title:dest.name}
    tracking=true
    walker.sweptFrom=null
    $('tideWatch').hidden=true
    route()
 }
}
let audio
function toggleSound(){
 audio??=ambience()
 const on=$('sound').getAttribute('aria-pressed')!=='true'
 $('sound').setAttribute('aria-pressed',on)
 $('speaker').setAttribute('d',on?'M15 8q4 4 0 8m3-11q7 7 0 14':'m16 10 5 5m0-5-5 5')
 audio.enable(on)
}
async function init(){
 renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
 drawBeyond=beyond(renderer)
 renderer.debug.onShaderError=(gl,program,vs,fs)=>{throw Error(gl.getProgramInfoLog(program)+gl.getShaderInfoLog(vs)+gl.getShaderInfoLog(fs))}
 const [drawShadow,,heads]=await Promise.all([setupLight(scene),loadStone().then(replacements),faces()])
 shadow=drawShadow
 space=world(scene,notes);animals=life(scene);water=sea(renderer,scene,cam,space)
 walker=expedition(scene,heads,space,pack)
 path=traversal(walker)
 window.onresize=resize;resize();controls()
 sceneLink()
 window.onhashchange=()=>{
   returnToHouse(false)
   releaseView()
   hideSpeech()
   if(book.open)book.close()
   endTour()
   sceneLink()
 }
 // A western vault can introduce hundreds of instances and several
 // new materials in a single cut. Compile those variants while the
 // previous room is on screen, without adding them to its shadow map.
 const programs=new Set()
 const parallel=renderer.compileAsync&&renderer.extensions?.has('KHR_parallel_shader_compile')
 // On a direct link into a tour the traveller is hidden immediately.
 // Include the return view in the loading screen's compilation work.
 if(parallel&&tour?.west)await renderer.compileAsync(scene,cam)
 function prime(group){
   group.traverse(obj=>{
      if(!obj.isMesh)return
      const key=obj.material.id+':'+!!obj.instanceMatrix+':'+!!obj.instanceColor
      if(programs.has(key))return
      programs.add(key)
      renderer.compileAsync(obj,cam,scene).catch(e=>{programs.delete(key);console.warn(e)})
   })
 }
 const sample=cadence()
 const meter=new URLSearchParams(window.location?.search).get('perf')==='1'?frameMeter(renderer,canvas):null
 let last=performance.now(),frame=0
 function descend(dt){
   const view=outside
   view.advance(dt,key)
   if(view.target){
      time+=dt
      U.time.value=time
      view.plunge(lastWater.height)
      walker.pose(time,cam,yaw,pitch,space.clip,phase,false,view.time)
      view.clearance=p.y-lastWater.height-(space.flood(phase)?.sample(p.x,p.z).rise||0)
      if(!view.submerged&&view.clearance<=0){
         view.submerged=true
         audio?.distant(true,true)
      }
      // Keep enough of the live hall outside the frame for refraction.
      const lens=cam.fov
      cam.fov=Math.atan(view.lens*view.overscan)*360/Math.PI
      cam.updateProjectionMatrix()
      view.target.setSize(canvas.width,canvas.height)
      try{water.draw(lastWater,h,view.target)}
      finally{cam.fov=lens;cam.updateProjectionMatrix()}
   }
   drawBeyond(view,cam)
 }
 function render(now){
   // The first RAF timestamp can predate startup when the loader finishes
   // mid-frame. Never integrate the camera or the walker backwards.
   const elapsed=now-last,dt=clamp(elapsed*.001,0,.08);last=Math.max(last,now)
   if(outside){
      descend(dt)
      requestAnimationFrame(render)
      return
   }
   if(still){
     if(still.dirty){water.draw(lastWater,h);still.dirty=false}
     requestAnimationFrame(render)
     return
   }
   meter?.begin()
   time+=dt
   const nextBudget=sample(elapsed*.001,budget,canvas.width*canvas.height)
   if(nextBudget!==budget){budget=nextBudget;resize()}
   // A cold chart seek can take longer than a breaker to pass. Allow
   // movement and looking around, but start the tide when the wave is ready.
   if(!tour&&!walker.topic&&!paused&&(!book.open||!$('table').hidden)&&
       space.flood(phase)?.ready!==false)phase=advanceTide(phase,dt)
   space.waterway(walker.active?walker.foot:p,phase)
   const w=tour?visit(dt):update(dt)
   U.lamp.value=+(tour?!!tour.lamp:pack.lit)
   U.mist.value=clamp((p.y-16)/14,0,1)
   const air=weather(h,time,winter,walker.active?walker.foot:p)
   if(air.canopy)U.canopy.value.fromArray(air.canopy)
   else U.canopy.value.set(0,0,0,0)
   U.rain.value=air.rain;U.damp.value=air.damp
   U.cold.value=air.cold
   space.season(air.cold)
   U.bank.value=air.bank;U.low.value=air.low;U.overcast.value=air.overcast
   U.time.value=time;U.phase.value=phase
   space.adjust(p,tour?.mid,time,phase)
   const reading=!tour&&walker.active?forecast(phase,h,walker.foot):null
   if(animals.update(time,w,air.cold,phase,air,reading,p))shadowDirty=true
   if(shadowDirty){
     const shown=walker.active
     if(shown)walker.display(false)
     animals.visible(false);shadow(renderer,new T.Vector3(h.x*span,8+h.storey*rise,h.z*span));animals.visible(true)
     if(shown){walker.display(true);walker.pose(time,cam,yaw,pitch,space.clip,phase)}
     shadowDirty=false
   }
   if(audio&&walker.active&&walker.impact)audio.step(walker.impact,walker.heading-yaw)
   audio?.update(w,p,h,time,yaw,phase,air,space.flood(phase),animals.call)
   lastWater=w
   water.draw(w,h)
   if(!outside&&!tour&&walker.active&&walker.outside)leaveHouse()
   // Allow the current view to settle first. On foot, prepare only
   // the next visible opening and abandon it when the walker turns.
   if(performance.now()-now<12){
      const next=tour?.west?tour.next:walker.active&&vertical(h)?
          throughArch(h,walker.foot,()=>7)?.next:null
      space.prepare(next,parallel?prime:null)
   }
   if(frame++%5===0)refresh(w,reading)
   meter?.end(elapsed)
   requestAnimationFrame(render)
 }
 render(last)
 $('loading').style.opacity=0
 setTimeout(()=>$('loading').remove(),900)
}
init().catch(e=>{console.error(e);$('loading').querySelector('p').textContent='Unable to open the House. '+e.message})
