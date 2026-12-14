import {traversal} from './traversal.js'
import {well} from './wells.js'
import {faces} from './travellers.js'
import {expedition,visitor} from './expedition.js'
import {exchange,reading} from './voices.js'
import {weather} from './vapour.js'
import {arrival,viewpoints,bedside} from './arrival.js'
import {plates as views} from './plates.js'
import {folio} from './folio.js'
import {walk,chapter,focus,length as walkDuration} from './walk.js'
import {ambience} from './sound.js'
import * as T from '../vendor/three.module.min.js'
import {at,hall,atlas,cycle,span,tide,localTide,sideStair} from './atlas.js'
import {world} from './house.js'
import {life} from './life.js'
import {lightField,setupLight,uniforms as U} from './light.js'
import {loadStone,replacements} from './load.js'
import {sea} from './sea.js'

const $=id=>document.getElementById(id),canvas=$('world'),book=$('book')
const key=new Set(),cam=new T.PerspectiveCamera(67,1,.065,245),scene=new T.Scene()
const p=cam.position,previous=new T.Vector3(),stick={x:0,y:0}
let path
let afloat=true,deck=1.95,hatched=false
let yaw=0,pitch=0,time=0,phase=73,paused=false,h,space,animals,water,renderer,shadow,shadowDirty=true,selected
let budget=2500000,winter=false
let still=null,lastWater,walker,walking=true,tracking=false,choices=[]
const plates={...views,...folio},plateNames=Object.keys(plates)
const collections=[Object.keys(views),Object.keys(folio)]
let bookmark=0,captionUntil=0
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
function setImpression(mode){
 if(![0,1,2].includes(mode))return
 U.engraved.value=mode
 $('impression').value=String(mode)
 if(still)still.dirty=true
}
function setLens(){
 const portrait=innerWidth<innerHeight
 cam.fov=walker?.active?(portrait?65:52):(portrait?78:67)
 cam.updateProjectionMatrix()
}
function resize(){
 const w=innerWidth,d=innerHeight
 const ratio=still?Math.min(2*devicePixelRatio,4096/Math.max(w,d),Math.sqrt(8294400/(w*d))):
   Math.min(devicePixelRatio,1.65,Math.sqrt(budget/(w*d)))
 renderer.setSize(Math.floor(w*ratio),Math.floor(d*ratio),false)
 cam.aspect=w/d;setLens()
 water.resize(canvas.width,canvas.height)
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
function enter(room,afterHatching=false){
 hatched=afterHatching
 h=room;space.enter(h);animals.enter(h,hatched);shadowDirty=true
 $('room').textContent=h.name
 $('hud').classList.toggle('arrived',true)
 clearTimeout(quiet);quiet=setTimeout(()=>($('hud').classList.toggle('arrived',false)),4700)
 U.field.value=lightField(h)
 U.night.value=+(h.kind==='moon');U.lake.value=+(h.kind==='lake')

}
function hideSpeech(){
 $('speech').hidden=true
 $('hud').classList.toggle('reading',false)
 walker.topic=''
 choices=[]
 key.clear()
}
function follow(on){
 path.reset()
 key.delete('Space');key.delete('KeyE');key.delete('Grab')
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
 walker.start(h,x,z,yaw,altitude,phase)
 follow(true)
 pitch=-.055;shadowDirty=true
}
function switchMode(){
 endTour()
 walking=!walker.active
 if(walking){
   const x=p.x-h.x*span,z=p.z-h.z*span
   onFoot(clamp(x,-20.75,20.75),clamp(z,-20.75,20.75),p.y>=23?24:0)
 }else{
   p.copy(walker.foot);p.y+=1.67
   deck=p.y;afloat=false;follow(false)
 }
}
function home(){
 const [x,y,z,tilt,bearing]=bedside
 endTour()
 walking=true
 travel(atlas.find(room=>room.kind==='bed'))
 yaw=bearing
 onFoot(x,z,y)
 pitch=tilt
}
function sceneLink(){
 const name=window.location?.hash.slice(1)
 if(openPlate(name))return
 const walks={
   DomeWalk:[26,11.78*Math.sin(Math.PI/12),11.78*Math.cos(Math.PI/12),Math.PI/12],
   BridgeWalk:[30,6.48,3.12,0],
   TwoStoreys:[12,-6.2,-6,Math.PI/2],
   ArcadeWalk:[33,2.8,8.81,-Math.PI/2],
   NarrowWalk:[25,3.6,4.14,-Math.PI/2]
 }
 if(Object.hasOwn(walks,name)){
    const [i,x,z,bearing]=walks[name]
    walking=true;phase=14
    travel(atlas[i])
    yaw=bearing;onFoot(x,z);pitch=-.1
    return
 }
 const index={EastWash:0,Breaker:0,Blast:0,SeaStairs:0,Shaft:40,Ruins:16,Visitor:13,Ascent:0,Chalk:9,Stones:10,Niche:0}
 if(Object.hasOwn(index,name)){
   walking=true;phase=14
   travel(atlas[index[name]])
   if(name==='Shaft'){yaw=0;onFoot(0,7.22);pitch=-.974}
   if(name==='SeaStairs'){yaw=0;onFoot(-9,2.21);pitch=.225}
   if(['EastWash','Breaker','Blast'].includes(name)&&paused)$('pause').onclick()
   if(name==='EastWash'){phase=56;yaw=0;onFoot(-.35,14.5);pitch=-.279}
   if(name==='Breaker'){phase=85;yaw=.883;onFoot(6.75,13.36);pitch=-.164}
   if(name==='Blast'){phase=108;yaw=0;onFoot(-.35,14.5);pitch=-.033}
   if(name==='Ruins'){yaw=Math.PI/2;onFoot(-1.17,-2.4);pitch=-.11}
   if(name==='Ascent'){yaw=0;onFoot(3.52,-16.2)}
   if(name==='Niche'){yaw=Math.PI/2;onFoot(-16.37,8.87)}
   if(name==='Chalk'){yaw=0;onFoot(5.41,-17.43)}
   if(name==='Stones'){yaw=-.801;onFoot(5.02,-12.58);pitch=-.397}
   if(name==='Chalk')pitch=-.575
 }else home()
}
function travel(room,view='middle'){
 captionUntil=0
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
 winter=value
 $('winter').setAttribute('aria-pressed',String(winter))
 $('winter').textContent=winter?'Leave winter':'Enter winter'
 shadowDirty=true
}
let tour=null,quiet
function endTour(restore=false){
 if(!tour)return
 shadowDirty=true
 if(restore){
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
 tour=null
 $('tour').setAttribute('aria-pressed','false')
 $('tourIcon').setAttribute('d','M6 4l13 8-13 8z')
 $('tour').title='Guided visit (V)'
 $('hud').classList.toggle('visiting',false)
}
function toggleTour(){
 hideSpeech()
 if(tour){endTour(true);return}
 key.clear()
 tour={walking:walker.active,elapsed:0,position:p.clone(),phase,time,yaw,pitch,deck,afloat,h,hatched}
 follow(false)
 $('tour').setAttribute('aria-pressed','true')
 $('tourIcon').setAttribute('d','M6 6h12v12H6z')
 $('tour').title='Return to where you started (V)'
 $('hud').classList.toggle('visiting',true)
}
function visit(dt){
 const [index,x,y,z,angle,bearing,level,t]=walk(tour.elapsed)
 const mid=focus[chapter(tour.elapsed)]
 if(tour.mid!==mid){tour.mid=mid;shadowDirty=true}
 if(h!==atlas[index])enter(atlas[index])
 p.set(h.x*span+x,y,h.z*span+z)
 pitch=angle;yaw=bearing;phase=level;time=t
 cam.rotation.set(pitch,yaw,0,'YXZ')
 tour.elapsed+=dt
 if(tour.elapsed>=walkDuration)endTour(true)
 return tide(phase,h.kind)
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
 if(interact&&['talk','chalk','pebbles','home'].includes(a)){interaction(a==='talk'?'ask':a);return}
 if(interact)return
 if(walker.grip||walker.stairs||walker.approach){
   key.delete('Space');key.delete('KeyE');key.delete('Grab')
 }
 path.act(yaw,pitch)
}
const labels={
 toHive:'Space  ·  Swim to the hive',approaching:'Space  ·  Stop',besideHive:'Space  ·  Look up at the hive',
 home:'F  ·  Listen',talk:'F  ·  Talk',chalk:'F  ·  Read chalk',pebbles:'F  ·  Read stones',
 rail:'Space  ·  Hang from rail',traverse:'A / D  ·  Traverse     W / S  ·  Up / Down     Space  ·  Drop',
 storey:'E  ·  Climb higher     Space  ·  Descend',
 dome:'Space  ·  Climb the dome',sliding:'Space  ·  Catch the stone',
 descend:'Space  ·  Descend',leap:'Space  ·  Leap and catch',grapple:'Space  ·  Take hold',
 wall:'Space  ·  Climb',climbing:'W / S  ·  Climb     Space  ·  Drop',stairs:'Space  ·  Take the stairs',
 downFlight:'W  ·  Down    S  ·  Up    Space  ·  Step off',upFlight:'W  ·  Up    S  ·  Down    Space  ·  Step off',
 rim:'Space  ·  Climb out',rubble:'Space  ·  Scramble up',step:'Space  ·  Vault',vault:'Pulling up'
}
const touchLabels={
 toHive:'Swim to the hive',approaching:'Stop',besideHive:'Look up at the hive',
 rail:'Hang from rail',traverse:'Let go',storey:'Descend',dome:'Climb dome',sliding:'Catch',
 home:'Listen',talk:'Talk',chalk:'Read chalk',pebbles:'Read stones',descend:'Descend',leap:'Leap and catch',
 grapple:'Take hold',wall:'Climb',climbing:'Let go',stairs:'Take the stairs',downFlight:'Step off',upFlight:'Step off',
 rim:'Climb out',rubble:'Scramble',step:'Vault',vault:'Pulling up'
}
function route(){
 const a=walker.near(yaw)
 const touch=window.matchMedia?.('(pointer:coarse)').matches
 const seeking=!a&&(path.seeking()||key.has('KeyE')||key.has('Grab'))
 const button=$('action')
 const slide=walker.grip?.dome&&(touch?'Slide':'W / S  ·  Climb     Space  ·  Slide')
 const label=slide||(touch?touchLabels:labels)[a]||(seeking?'Move closer to the stone':touch?'Jump':'Space  ·  Jump')
 if(button.textContent!==label)button.textContent=label
 button.hidden=!!walker.topic||!a&&!seeking&&(!!walker.swim||innerWidth>820&&!touch)
 const holding=key.has('Grab')
 const canGrab=['grapple','leap','wall','climbing','traverse','rim','rubble','step','storey','dome','sliding'].includes(a)||a==='home'&&walker.canReach(yaw)
 $('hand').hidden=!!walker.topic||!(canGrab||holding)
 $('objective').hidden=!tracking||!!walker.topic
 if(!tracking)return
 const seen=walker.visited
 const [i,x,z,title]=!seen.has('met')?[13,visitor.x,visitor.z,'Find the visitor']:!seen.has('chalk')?[9,5.47,-19.83,'Read the chalk']:!seen.has('pebbles')?[10,7.56,-15.34,'Find the stones']:!seen.has('promise')?[13,visitor.x,visitor.z,'Return to the visitor']:[0,-19.73,8.87,'Reach the western niche']
 if(i===0&&seen.has('hive')){$('objective').hidden=true;return}
 const dest=atlas[i]
 let dx=dest.x*span+x-walker.foot.x,dz=dest.z*span+z-walker.foot.z
 const range=Math.round(Math.hypot(dx,dz))
 if(dest!==h){
   const horizontal=dest.x!==h.x
   dx=(h.x*span-walker.foot.x)+(horizontal?24*Math.sign(dest.x-h.x):0)
   dz=(h.z*span-walker.foot.z)+(horizontal?0:24*Math.sign(dest.z-h.z))
 }
 $('arrow').style.transform='rotate('+(Math.atan2(dx,-dz)+yaw)+'rad)'
 $('aim').textContent=title+'  ·  '+range+' m'
 $('destination').textContent=dest.name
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
      sprint:key.has('ShiftLeft')||key.has('ShiftRight'),grapple:key.has('KeyE')||key.has('Grab'),
      catching:key.has('Space'),phase,time,collision:space.collide,change:enter})
   yaw=step.yaw;pitch=step.pitch
   walker.pose(time,cam,yaw,pitch,space.clip,phase)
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
 p.y=clamp(p.y+speed*up,1.17-(well(h)?.depth??8),39)
 if(right||forward||up)space.collide(p,previous)
 const next=at(p.x,p.z)
 if(next.x!==h.x||next.z!==h.z)enter(next)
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
 $('referenceNote').textContent=same?'One cycle takes three minutes.':
   'The dashed line and tide buttons follow the three-minute cycle in the Ninth Vestibule.'
 refresh(chartTide(phase))
}
function refresh(w){
 const dirs=['N','NW','W','SW','S','SE','E','NE']
 $('bearing').textContent=dirs[(Math.round(yaw*4/Math.PI)%8+8)%8]
 const name=plateNames[bookmark]
 const label=performance.now()<captionUntil&&!tour&&atlas[plates[name][1][0]]===h
 $('level').textContent=label?plates[name][0]:(walker.active?'On foot · ':'The House · ')+(p.y<0?'Lower':p.y>22?'Upper':'Middle')+' Halls'
 $('stage').textContent=w.name
 $('height').textContent=(h.kind==='coral'?'Coral':(w.height<0?'−':'+')+Math.abs(w.height).toFixed(1)+' m')+'  ·  '+(tour?'Guided visit':paused?'Paused':'Tides ↗')
 $('clock').value=phase
 $('needle').setAttribute('transform','translate('+phase*2+' 0)')
 $('reading').setAttribute('transform','translate('+phase*2+' '+chartY(w.height)+')')
 $('reading').style.display=h.kind==='coral'?'none':''
 $('status').textContent=w.name+' · '+(h.kind==='coral'?'No seawater':Math.abs(w.height).toFixed(1)+' m '+(w.height<0?'below':'above')+' the pavement')
}
function show(which){
 path.reset()
 hideSpeech()
 endTour()
 if(book.open){book.close();return}
 key.clear()
 for(const s of ['table','keys','map'])$(s).hidden=s!==which
 if(which==='map')select(h)
 if(which==='keys')$('pictures').value=plateNames[bookmark]
 if(which==='table')tideChart()
 book.showModal()
 if(which==='map')$('list').querySelector('.selected')?.scrollIntoView({block:'nearest'})
}
function select(room){
 selected=room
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
   let named=atlas.some(a=>a.x===room.x+i&&a.z===room.z+j)
   svg+='<g data-dx="'+i+'" data-dz="'+j+'" transform="translate('+x+' '+z+')" stroke="'+(active?'#902e16':named?'#302414':'#9a8967')+'"><rect x="-14" y="-13" width="28" height="26" fill="transparent" stroke="none"/><path d="M-11 -10h7v-4m8 0v4h7v6h4m0 8h-4v6H4v4m-8 0v-4h-7V4h-4m0-8h4v-6"/>'+(active?'<path d="M0 -6 5 0 0 6 -5 0Z M-9 -8l6 -2m-6 5 6 -2M3 9l6 -2M3 6l6 -2" stroke-width="1.5"/>':'')+(here?'<circle r="2.6" fill="#21160d"/>':'')+'</g>'
 }
 $('plan').innerHTML='<svg viewBox="0 0 220 158">'+svg+'</svg>'
 Array.from($('list').children).forEach((btn,i)=>btn.classList.toggle('selected',room===atlas[i]))
}
function controls(){
 let drag=null
 canvas.onpointerdown=e=>{
   if(walker.topic)return
   if(still){releaseView();return}
   endTour();drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
   if(!drag)return
   path.cancelLook()
   yaw-=(e.clientX-drag[0])*.0043
   pitch=clamp(pitch-(e.clientY-drag[1])*.0043,-1.48,1.48)
   drag=[e.clientX,e.clientY]
 }
 canvas.onlostpointercapture=()=>drag=null
 const pad=$('stick')
 pad.onpointerdown=e=>{endTour();pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
 pad.onpointermove=e=>{
   if(!pad.hasPointerCapture(e.pointerId))return
   const r=pad.getBoundingClientRect()
   stick.x=clamp((e.clientX-r.left-47)/36,-1,1);stick.y=clamp((e.clientY-r.top-47)/36,-1,1)
   pad.firstChild.style.transform='translate('+stick.x*29+'px,'+stick.y*29+'px)'
 }
 pad.onlostpointercapture=()=>{stick.x=stick.y=0;pad.firstChild.style.transform=''}
 const hold=e=>{
   key.add(e)
   path.act(yaw,pitch,'grab')
 }
 for(const id of ['hand','grapple']){
   const control=$(id)
   control.onpointerdown=e=>{
     control.setPointerCapture(e.pointerId)
     hold('Grab')
   }
   control.onlostpointercapture=()=>key.delete('Grab')
   control.onclick=e=>{if(e.detail===0)path.act(yaw,pitch,'grab')}
 }
 for(const [id,code] of [['up','KeyE'],['down','KeyQ'],['sprint','ShiftLeft']]){
   $(id).onpointerdown=e=>{endTour();$(id).setPointerCapture(e.pointerId);key.add(code)}
   $(id).onlostpointercapture=()=>key.delete(code)
 }
 window.onkeydown=e=>{
   if(!book.open&&e.code==='KeyI'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
     if(!e.repeat)setImpression((U.engraved.value+2)%3)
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
   if(book.open&&(e.target===$('impression')||e.target===$('vantage')||e.target===$('pictures')))return
   if(!book.open&&e.code==='Space'){
     e.preventDefault?.()
     if(!walker.active&&!e.repeat)switchMode()
   }
   if(!e.repeat){
     if(!book.open&&e.code==='KeyC'){switchMode();return}
     if(!book.open&&e.code==='KeyG'){tracking=!tracking;return}
     if(!book.open&&walker.active){
       if(e.code==='KeyF'){perform(true);return}
       if(e.code==='Space'){
         if(!walker.grip&&!walker.stairs)key.add('Space')
         perform(false);return
       }
       if(e.code==='KeyE'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){hold('KeyE');return}
       if(e.code==='KeyQ')return
     }
     if(!book.open&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.code==='KeyP'){holdView();return}
     if(!book.open&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&(e.code==='BracketLeft'||e.code==='BracketRight')){
       const step=e.code==='BracketLeft'?-1:1
       const name=plateNames[bookmark]
       const series=collections[+Object.hasOwn(folio,name)]
       choosePlate(series[(series.indexOf(name)+step+series.length)%series.length])
       return
     }
     if(!book.open&&e.code==='KeyV'){toggleTour();return}
     if(!book.open&&tour&&e.code==='Escape'){endTour(true);return}
     if(tour&&/^(Key[WASDQEFR]|Arrow)/.test(e.code))endTour()
     if(e.code==='KeyM')show('map')
     if(e.code==='KeyT')show('table')
     if(e.code==='Slash')show('keys')
     if(!book.open&&e.code==='KeyH')$('hud').hidden=!$('hud').hidden
     if(!book.open&&e.code==='KeyR')home()
     if(!book.open&&e.code==='KeyF'){afloat=true;deck=1.92}
   }
   if(!book.open&&!e.repeat)key.add(e.code)
 }
 window.onkeyup=e=>key.delete(e.code)
 window.onblur=()=>{key.clear();drag=null;path.reset()}
 $('mode').onclick=switchMode
 $('action').onclick=()=>perform(['chalk','pebbles','talk','home'].includes(walker.near(yaw)))
 $('objective').onclick=()=>{show('map');const dest=atlas.find(a=>a.name===$('destination').textContent);if(dest)select(dest)}
 $('leave').onclick=hideSpeech
 $('tour').onclick=toggleTour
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
 for(const [i,name] of plateNames.entries()){
   const opt=document.createElement('option')
   opt.value=name
   const number=Object.hasOwn(folio,name)?'Hall '+name.slice(4):'Plate '+String(i+1).padStart(2,'0')
   opt.textContent=number+' · '+plates[name][0]
   $('pictures').append(opt)
 }
 $('picture').onclick=()=>choosePlate($('pictures').value)
 const choice=new URLSearchParams(window.location?.search).get('ink')
 setImpression(({'sea':2,'stone':1,'off':0})[choice]??2)
 $('impression').onchange=()=>setImpression(Number($('impression').value))
 $('seePrint').onclick=()=>{setImpression(Number($('impression').value));book.close()}
 $('still').onclick=holdView
 const seek=t=>{phase=+t;refresh(chartTide(phase))}
 $('clock').oninput=e=>seek(e.target.value)
 for(let b of book.querySelectorAll('[data-time]'))b.onclick=()=>seek(b.dataset.time)
 $('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume tide':'Pause tide'}
 $('winter').onclick=()=>setWinter(!winter)
 $('sound').onclick=toggleSound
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
 renderer.debug.onShaderError=(gl,program,vs,fs)=>{throw Error(gl.getProgramInfoLog(program)+gl.getShaderInfoLog(vs)+gl.getShaderInfoLog(fs))}
 const [drawShadow,,heads]=await Promise.all([setupLight(scene),loadStone().then(replacements),faces()])
 shadow=drawShadow
 space=world(scene);animals=life(scene);water=sea(renderer,scene,cam)
 walker=expedition(scene,heads,space)
 path=traversal(walker)
 window.onresize=resize;resize();controls()
 sceneLink()
 window.onhashchange=()=>{
   releaseView()
   hideSpeech()
   if(book.open)book.close()
   endTour()
   sceneLink()
 }
 let last=performance.now(),frame=0,average=.017
 function render(now){
   const dt=Math.min(.08,(now-last)*.001);last=now
   if(still){
     if(still.dirty){water.draw(lastWater,h);still.dirty=false}
     requestAnimationFrame(render)
     return
   }
   time+=dt
   average+=.045*(dt-average)
   if(frame>90&&frame%150===0&&average>.037&&budget>850000){
     budget=Math.max(850000,budget*.73);resize()
   }
   if(!tour&&!walker.topic&&!paused&&(!book.open||!$('table').hidden))phase=(phase+dt)%cycle
   const w=tour?visit(dt):update(dt)
   U.mist.value=clamp((p.y-16)/14,0,1)
   const air=weather(h,time,winter)
   U.cold.value=air.cold
   space.season(air.cold)
   U.low.value=air.low;U.overcast.value=air.overcast
   U.time.value=time;U.phase.value=phase
   space.adjust(p,tour?.mid)
   if(animals.update(time,w,air.cold,phase))shadowDirty=true
   if(shadowDirty){
     const shown=walker.active
     if(shown)walker.display(false)
     animals.visible(false);shadow(renderer,new T.Vector3(h.x*span,8,h.z*span));animals.visible(true)
     if(shown){walker.display(true);walker.pose(time,cam,yaw,pitch,space.clip,phase)}
     shadowDirty=false
   }
   if(audio&&walker.active&&walker.impact)audio.step(walker.impact)
   audio?.update(w,p,h,time,yaw,phase)
   lastWater=w
   water.draw(w,h)
   if(frame++%5===0)refresh(w)
   requestAnimationFrame(render)
 }
 render(last)
 $('loading').style.opacity=0
 setTimeout(()=>$('loading').remove(),900)
}
init().catch(e=>{console.error(e);$('loading').querySelector('p').textContent='Unable to open the House. '+e.message})
