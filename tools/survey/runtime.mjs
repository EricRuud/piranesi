// Exercise the offline bundle with simulated input, DOM and WebGL. The
// generated shader strings include Three's WebGL2 headers and defines.
import fs from 'node:fs'
import {listen} from './sound.mjs'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const html=fs.readFileSync('The House.html','utf8')
const code=html.split('<script>')[1].split('</script>')[0]
const js=JSON.parse(code.split(';const js=')[1].split(';\nconst imports={}')[0])
const dir=fs.mkdtempSync(join(tmpdir(),'three-house-'))
process.on('exit',()=>fs.rmSync(dir,{recursive:true,force:true}))
const url=pathToFileURL(dir+'/').href
for(const [name,src] of Object.entries(js)){
 assert.match(name,/^(src|vendor)\/[a-zA-Z0-9/._-]+\.js$/)
 assert.ok(!name.includes('..'))
 fs.mkdirSync(dir+'/'+name.slice(0,name.lastIndexOf('/')),{recursive:true})
 fs.writeFileSync(dir+'/'+name,src.replaceAll('"house:', '"'+url))
}
let count=0,prog=[]
let enums=new Map()
const gl=new Proxy({
  getContextAttributes:()=>({alpha:false}),
  getExtension:()=>null,
  getParameter(v){
   if(v===gl.VERSION)return 'WebGL 2.0'
   if(v===gl.SCISSOR_BOX||v===gl.VIEWPORT)return [0,0,1200,800]
   return 16
  },
  getShaderPrecisionFormat:()=>({precision:23}),getProgramParameter(a,p){return p===gl.LINK_STATUS?true:0},
  getProgramInfoLog:()=>'',getShaderInfoLog:()=>'',getShaderParameter:()=>true,
  createProgram(){let p=[];prog.push(p);return p},
  createShader:k=>({k}),shaderSource(sh,s){sh.source=s},attachShader(p,s){p.push(s.source)},
  drawElementsInstanced(){count++},drawElements(){count++},drawArrays(){count++},
},{get(o,k){if(k in o)return o[k];if(k.toUpperCase()===k){if(!enums.has(k))enums.set(k,enums.size+1);return enums.get(k)}
  return ()=>({})}})
class Element{
 set innerHTML(v){this.html=v;this.children=[]}
 get innerHTML(){return this.html}
 constructor(){this.width=1;this.height=1;this.style={};this.classList={toggle(){}};this.children=[];this.dataset={};this.value='';this.hidden=true}
 addEventListener(k,handler){if(k==='load')setTimeout(()=>handler.call(this),1)}
 setPointerCapture(){} removeEventListener(){} getContext(n){return n==='2d'?{createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}:gl}
 attributes=new Map()
 setAttribute(k,v){this.attributes.set(k,String(v))}
 getAttribute(k){return this.attributes.get(k)??null}
 querySelector(){return this} querySelectorAll(){return []} remove(){} append(a){this.children.push(a)} scrollIntoView(){}showModal(){this.open=true}close(){this.open=false}
}
const els=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]))
global.document={getElementById:n=>els[n],createElement:()=>new Element(),createElementNS:()=>new Element()}
Object.assign(global,{self:global,window:global,devicePixelRatio:1,innerWidth:1200,innerHeight:800,ProgressEvent:class{},assets:JSON.parse(code.split(';const js=')[0].slice('window.assets='.length))})
let frame
global.requestAnimationFrame=cb=>frame=cb
await import(url+'src/main.js')
for(let j=0;j<300&&!frame;j++)await new Promise(r=>setTimeout(r,50))
if(!frame){console.log('FAIL',els.loading.textContent);process.exit(1)}
let t=performance.now()
// RAF can deliver the timestamp of the frame that just loaded the game.
frame(0)
function tick(){t+=17;frame(t)}
console.log(els.room.textContent,els.stage.textContent,count)
assert.match(els.room.textContent,/Third Northern Hall/)
press('KeyG')
assert.equal(els.objective.hidden,false)
assert.match(els.aim.textContent,/visitor/)
assert.match(els.destination.textContent,/South door/)
assert.match(els.arrow.style.transform,/rotate\(-?[0-9.]+rad\)/)
els.objective.onclick()
assert.equal(els.title.textContent,els.list.children[13].textContent)
assert.equal(els.trace.textContent,'Put away directions')
els.trace.onclick();tick()
assert.ok(els.objective.hidden)
els.help.onclick();els.trail.onclick();tick()
assert.equal(els.objective.hidden,false)
press('KeyG')
assert.ok(els.objective.hidden)
els.atlas.onclick();els.list.children[4].onclick()
assert.match(els.trace.textContent,/1 door$/)
els.trace.onclick();tick()
assert.match(els.room.textContent,/Third Northern Hall/)
assert.match(els.aim.textContent,/Second Northern Hall/)
els.objective.onclick();els.travel.onclick();tick()
assert.match(els.room.textContent,/Second Northern Hall/)
assert.ok(els.objective.hidden)
press('KeyR')
console.log('keyboard and atlas directions, touch trail and arrival checked')
press('KeyF')
assert.match(els.who.textContent,/Third Northern Hall/)
press('Escape')
press('KeyW',86)
assert.doesNotMatch(els.action.textContent,/Listen/)
press('KeyR')
assert.match(els.action.textContent,/Listen/)
els.action.onclick();tick()
assert.equal(els.speech.hidden,false)
press('Escape')
els.atlas.onclick();els.list.children[0].onclick();els.travel.onclick();tick()
assert.match(els.room.textContent,/Ninth Vestibule/)
window.onkeydown({code:'KeyW'});for(let i=0;i<1650&&els.room.textContent==='Ninth Vestibule';i++)tick()
window.onkeyup({code:'KeyW'})
console.log('walked to',els.room.textContent)
assert.notEqual(els.room.textContent,'Ninth Vestibule')
let total=0
for(let i=0;i<els.list.children.length;i++){
 els.atlas.onclick();els.list.children[i].onclick()
 const views=els.vantage.children.map(child=>child.value)
 assert.equal(views[0],'middle')
 for(const view of views){
   if(!els.book.open){els.atlas.onclick();els.list.children[i].onclick()}
   els.vantage.value=view;els.travel.onclick();tick()
   assert.equal(els.room.textContent,els.list.children[i].textContent)
   total++
 }
}
console.log(total,'atlas views')
els.atlas.onclick();els.list.children[20].onclick()
els.vantage.value=els.vantage.children.find(item=>item.textContent.includes('lowest tide')).value
els.travel.onclick();tick();els.water.onclick()
assert.equal(els.chartRoom.textContent,'Forty-Third Vestibule')
assert.match(els.status.textContent,/Lowest tide/)
assert.match(els.referenceNote.textContent,/dashed line/)
els.clock.oninput({target:{value:'122'}})
assert.match(els.status.textContent,/Shallow wash/)
els.book.close();tick()
els.water.onclick();els.winter.onclick()
assert.equal(els.winter.textContent,'Leave winter')
const {uniforms:lighting}=await import(url+'src/light.js')
const highSun=lighting.sun.value.clone()
els.evening.onclick();tick()
assert.ok(lighting.sun.value.y>0&&lighting.sun.value.y<.2)
assert.equal(els.evening.textContent,'Return to noon')
els.evening.onclick();tick()
assert.ok(lighting.sun.value.equals(highSun))
assert.equal(els.evening.textContent,'Golden hour')
els.book.close()
for(let i of [0,20,3,27,5,23,17,18,48]){
 els.atlas.onclick();els.list.children[i].onclick();els.travel.onclick();tick()
}
els.water.onclick();els.winter.onclick();els.book.close();tick()
assert.equal(els.winter.textContent,'Enter winter')
els.water.onclick();els.clock.value=121;els.clock.oninput({target:els.clock});els.pause.onclick();for(let i=0;i<6;i++)tick()
console.log('rooms',els.list.children.length,'tide',els.stage.textContent,'shaders',prog.length,'draws',count)
els.book.close()
const restored=els.room.textContent
els.tour.onclick()
let visited=new Set()
for(let i=0;i<1100;i++){
 t+=79;frame(t);visited.add(els.room.textContent)
 if(i===460){
   const room=els.room.textContent
   window.onkeydown({code:'KeyP'});tick()
   const draws=count
   for(let j=0;j<220;j++){t+=79;frame(t)}
   assert.equal(count,draws)
   assert.equal(els.room.textContent,room)
   window.onkeydown({code:'Escape'});tick()
   assert.equal(els.room.textContent,room)
   assert.ok(count>draws)
 }
}
if(els.room.textContent!==restored||visited.size<8)throw Error('Tour did not restore the camera')
console.log('guided visit',visited.size,'rooms, restored',restored)
window.onkeydown({code:'KeyV'})
for(let i=0;i<150;i++){t+=78;frame(t)}
window.onkeydown({code:'KeyD'})
for(let i=0;i<90;i++)tick()
window.onkeyup({code:'KeyD'})
if(els.room.textContent!=='Ninth Vestibule')throw Error('Tour failed to yield control')
console.log('exploring after tour',els.room.textContent)
const {plates:views}=await import(url+'src/plates.js')
const {folio}=await import(url+'src/folio.js')
const {studies}=await import(url+'src/gash.js')
const plates={...folio,...views,...studies}
const {atlas}=await import(url+'src/atlas.js')
for(const [name,[,[index,,,,,,,,,snow]]] of Object.entries(plates)){
  window.location={hash:'#'+name}
  window.onhashchange()
  tick()
  assert.equal(els.room.textContent,atlas[index].name,name)
  assert.equal(els.winter.textContent,snow?'Leave winter':'Enter winter',name)
}
console.log(Object.keys(plates).length,'gallery links opened')
assert.equal(els.pictures.children.length,Object.keys(plates).length)
window.location={hash:'#Hall50'}
window.onhashchange();tick()
window.onkeydown({code:'BracketRight'});tick()
assert.equal(els.room.textContent,atlas[0].name)
window.onkeydown({code:'BracketLeft'});tick()
assert.equal(els.room.textContent,atlas[49].name)
window.location={hash:'#Moon'}
window.onhashchange();tick()
window.onkeydown({code:'BracketRight'});tick()
assert.equal(els.room.textContent,atlas[0].name)
window.onkeydown({code:'BracketLeft'});tick()
assert.equal(els.room.textContent,atlas[23].name)
els.help.onclick()
assert.equal(els.pictures.value,'Moon')
els.pictures.value='Nacre'
els.picture.onclick();tick()
assert.equal(els.room.textContent,atlas[1].name)
assert.equal(els.book.open,false)
console.log('picture controls and both wrap directions checked')
const {uniforms:{engraved,byHeight}}=await import(url+'src/light.js')
assert.deepEqual([engraved.value,byHeight.value],[1,1])
assert.equal(els.impression.value,'3')
window.onkeydown({code:'KeyI',ctrlKey:true})
assert.equal(els.impression.value,'3')
window.onkeydown({code:'KeyI'});tick()
assert.equal(els.impression.value,'1')
window.onkeydown({code:'KeyI',repeat:true})
assert.equal(els.impression.value,'1')
els.help.onclick();els.impression.value='0';els.seePrint.onclick();tick()
assert.equal(els.book.open,false)
assert.equal(els.impression.value,'0')
window.onkeydown({code:'KeyI'});tick()
assert.equal(els.impression.value,'3')
const width=els.world.width
for(const touch of [false,true]){
  const hidden=els.hud.hidden
  if(touch){els.help.onclick();els.still.onclick()}
  else window.onkeydown({code:'KeyP'})
  tick()
  assert.ok(els.world.width>width)
  assert.ok(els.hud.hidden)
  const before=count
  for(let i=0;i<30;i++)tick()
  assert.equal(count,before)
  for(const mode of ['1','2','0','3']){
    const prior=count
    window.onkeydown({code:'KeyI'});tick()
    assert.equal(els.impression.value,mode)
    assert.deepEqual([engraved.value,byHeight.value],mode==='3'?[1,1]:[+mode,0])
    assert.ok(count>prior)
    const held=count
    tick();assert.equal(count,held)
    assert.ok(els.hud.hidden)
  }
  if(touch)els.world.onpointerdown({})
  else window.onkeydown({code:'KeyP'})
  tick()
  assert.equal(els.world.width,width)
  assert.equal(els.hud.hidden,hidden)
  assert.ok(count>before)
}
console.log('high-resolution still view holds and resumes by key and touch')
function land(key){
  window.location={hash:'#'+key};window.onhashchange();tick()
}
function press(code,n=1){
 window.onkeydown({code})
 for(let j=0;j<n;j++)tick()
 window.onkeyup({code})
}
// The shader consumes the walker's actual world position. Check displacement,
// rather than accepting a changed caption as proof of a successful catch.
const {uniforms:{walker:position,lamp}}=await import(url+'src/light.js')
const height=()=>position.value.y
function advance(frames,ms=17){
 for(let i=0;i<frames;i++){t+=ms;frame(t)}
}
function down(...codes){for(const code of codes)window.onkeydown({code})}
function up(...codes){for(const code of codes)window.onkeyup({code})}
// The field guide must leave the reader on foot, with the same
// handhold and tide as a direct link, even from a gallery picture.
const {passages:walks}=await import(url+'src/passages.js')
assert.deepEqual(els.passage.children.map(el=>el.value),Object.keys(walks))
const {itineraries}=await import(url+'src/excursions.js')
assert.deepEqual(itineraries.flatMap(([,names])=>names).sort(),Object.keys(walks).sort())
assert.equal(els.itinerary.children.length,7)
els.album.open=true
els.album.ontoggle()
for(const [j,[,names]] of itineraries.entries()){
 els.itinerary.value=String(j)
 els.itinerary.onchange()
 assert.equal(els.thumbnails.children.length,7)
 const where=position.value.clone()
 els.thumbnails.children[2].onclick()
 assert.equal(els.passage.value,names[2])
 assert.equal(els.passageNote.textContent,walks[names[2]].note)
 assert.ok(position.value.equals(where))
}
for(const {value} of els.passage.children){
 land(value)
 const expected=position.value.clone(),hint=els.action.textContent
 land('Hall06')
 els.help.onclick()
 els.passage.value=value
 els.passage.onchange()
 assert.ok(els.passageNote.textContent.length>30)
 els.beginWalk.onclick()
 tick()
 assert.equal(els.book.open,false)
 assert.equal(els.action.textContent,hint,value)
 assert.ok(expected.clone().sub(position.value).length()<.1,value)
 assert.ok(position.value.w>=0)
 // Looking at a different walk and closing the guide leaves this one
 // available to retry. Drop any held inputs, including a midair grab.
 down('KeyW','KeyE')
 advance(22,37)
 els.help.onclick()
 els.passage.value=value==='FirstClimb'?'HighWater':'FirstClimb'
 els.passage.onchange()
 els.book.close()
 down('ShiftRight','KeyW','KeyE')
 window.onkeydown({code:'KeyR',shiftKey:true})
 advance(6)
 up('KeyR','ShiftRight','KeyW','KeyE')
 assert.equal(els.passage.value,value)
 assert.equal(els.action.textContent,hint,value)
 assert.ok(expected.sub(position.value).length()<.15,value)
 assert.ok(Math.abs(Number(els.clock.value)-(walks[value].phase??14))<.12,value)
}
press('KeyR')
assert.match(els.action.textContent,/Listen/)
assert.equal(height(),0)
console.log('all '+Object.keys(walks).length+' walks start and restart at the linked landing and tide, R returns to bed')
{
 const {cuts,westDuration,westFrame}=await import(url+'src/westward.js')
 const {hall}=await import(url+'src/atlas.js')
 land('HighOrchard')
 const from=position.value.clone(),room=els.room.textContent
 els.evening.onclick()
 assert.ok(lighting.sun.value.y<.2)
 window.onkeydown({code:'KeyV',shiftKey:true});tick();up('KeyV')
 assert.match(els.room.textContent,/Mouth of the River/)
 assert.ok(lighting.sun.value.equals(highSun))
 press('Escape')
 assert.ok(lighting.sun.value.y<.2)
 els.evening.onclick()
 assert.equal(els.room.textContent,room)
 assert.ok(from.clone().sub(position.value).length()<.01)
 land('Westward')
 let elapsed=0
 for(const c of cuts){
    const at=c.at+c.seconds/2,n=Math.round((at-elapsed)/.08)
    advance(n,80);elapsed+=.08*n
    const frame=westFrame(at)
    assert.equal(els.room.textContent,hall(...frame.args[0]).name,c.title)
    assert.equal(lamp.value,+frame.lamp,c.title)
    assert.equal(lighting.sun.value.y<.2,c.effect==='evening',c.title)
 }
 advance(Math.ceil((westDuration-elapsed)/.08)+3,80)
 assert.equal(els.room.textContent,room)
 assert.equal(els.tour.attributes.get('aria-pressed'),'false')
 assert.ok(from.clone().sub(position.value).length()<.01)
 assert.equal(lamp.value,0)
 assert.ok(lighting.sun.value.equals(highSun))
 console.log('Westward completed all '+cuts.length+' chapters, with lamp, skip and return checked')
}
land('RibVault')
const entryDepth=height(),jaw=position.value.z
down('KeyW')
advance(65)
assert.ok(Math.abs(height()-entryDepth)<.12&&position.value.z<jaw-.9)
down('KeyZ');advance(32);up('KeyZ')
assert.ok(height()>entryDepth+1)
down('KeyX');advance(75);up('KeyX','KeyW')
assert.ok(height()<entryDepth-.6)
console.log('level strokes and simultaneous ascent and descent controls checked under the rib vault')
land('Choir')
advance(24)
assert.ok(height()<-90)
assert.equal(lamp.value,1)
press('KeyL')
assert.equal(lamp.value,0)
press('KeyU')
assert.equal(els.pack.hidden,false)
assert.equal(els.suppliesList.hidden,true)
els.modePack.onclick()
assert.equal(els.suppliesList.hidden,false)
assert.match(els.inventory.textContent,/coils/)
els.modePack.onclick()
assert.equal(els.suppliesList.hidden,true)
els.book.close()
land('DayBearer')
press('KeyN')
assert.equal(els.sketchbook.hidden,false)
assert.match(els.drawing.innerHTML,/data-place/)
assert.match(els.entryName.textContent,/Stars/)
els.margin.value='The third white wing <b>turns</b>.'
els.margin.oninput()
window.onkeydown({code:'KeyM',target:{tagName:'TEXTAREA'}})
assert.equal(els.sketchbook.hidden,false)
els.findPage.value='third white wing'
els.findPage.oninput()
assert.equal(els.register.children.length,1)
assert.doesNotMatch(els.drawing.innerHTML,/third white wing/)
els.findPage.value=''
els.kindPage.value='margin'
els.kindPage.onchange()
assert.equal(els.register.children.length,1)
els.margin.value=''
els.margin.oninput()
assert.equal(els.register.children.length,0)
els.kindPage.value=''
els.findPage.value='stars'
els.findPage.oninput()
assert.ok(els.register.children.length>0)
els.findPage.value='an impossible sequence of letters'
els.findPage.oninput()
assert.equal(els.register.children.length,0)
els.findPage.value=''
els.kindPage.value='unique'
els.kindPage.onchange()
assert.ok(els.register.children.length>0)
assert.ok(els.register.children.every(el=>el.textContent.includes('✶')))
els.kindPage.value=''
els.kindPage.onchange()
els.cut.onclick()
assert.match(els.drawing.innerHTML,/Vertical section/)
els.planView.onclick()
assert.match(els.drawing.innerHTML,/Plan of this landing/)
els.book.close()
land('Suspended')
press('Space')
down('ShiftLeft','KeyW');advance(115,70);up('ShiftLeft','KeyW')
assert.ok(Math.abs(height()-96)<.001)
console.log('lamp, pack, free exploration, both personal maps and suspended stairs checked')
land('LanternStair')
press('KeyK')
press('Space')
down('ShiftLeft','KeyW');advance(115,70);up('ShiftLeft','KeyW')
assert.ok(height()>12&&height()<15)
assert.match(els.action.textContent,/Step off/)
assert.doesNotMatch(els.room.textContent,/Lantern Stair/)
land('Seven')
assert.equal(height(),84)
down('KeyW');advance(19,70);up('KeyW')
advance(66,70)
assert.ok(height()< -2.5)
down('KeyX','ShiftLeft');advance(48,70);up('KeyX','ShiftLeft')
assert.ok(height()< -19)
advance(85,70)
assert.ok(height()> -3.5)
land('LanternStair')
els.help.onclick()
assert.match(els.chalkMark.textContent,/Rub out/)
els.chalkMark.onclick()
press('KeyR')
console.log('vertical stair, seven-storey plunge, dive, resurfacing and chalk return checked')
els.atlas.onclick();els.list.children[17].onclick()
els.vantage.value='cloud';els.travel.onclick();tick()
assert.equal(height(),32)
down('KeyW');advance(152,37);up('KeyW')
assert.equal(height(),30.76)
assert.match(els.action.textContent,/Climb back/)
advance(16)
els.action.onclick();advance(55,33)
assert.equal(height(),32)
console.log('cloud walk from the atlas, falling into the hands and returning to the lip checked')
land('FirstClimb')
press('KeyE',104)
advance(30)
const suspendedAt=height()
assert.ok(suspendedAt>1)
for(const restore of ['KeyC','Space']){
 press('KeyC')
 press('ArrowRight',38)
 press(restore)
 advance(20)
 assert.match(els.action.textContent,/Drop/)
 assert.ok(Math.abs(height()-suspendedAt)<.01)
}
land('BridgeWalk')
down('ShiftLeft','KeyE')
advance(232,60)
up('ShiftLeft','KeyE')
press('KeyC')
press('KeyD',4)
press('KeyC')
advance(8)
assert.ok(Math.abs(height()-14.401)<.01)
console.log('a suspended grip survives a look around and a short flight lands back on the bridge')
land('')
assert.match(els.action.textContent,/Listen/)
assert.equal(els.hand.hidden,false)
assert.equal(height(),0)
const heard=listen(()=>t/1000)
els.sound.onclick()
assert.equal(els.sound.getAttribute('aria-pressed'),'true')
press('KeyE',126)
assert.match(els.action.textContent,/Drop/)
assert.ok(height()>2)
advance(35)
const palms=()=>heard.filter(b=>b.duration===.53)
const ascent=palms()
assert.ok(ascent.length>4&&ascent.length<16)
for(let i=1;i<ascent.length;i++)assert.ok(ascent[i].at-ascent[i-1].at>.12)
const hang=height()
advance(52)
assert.equal(palms().length,ascent.length)
els.sound.onclick()
assert.equal(els.sound.getAttribute('aria-pressed'),'false')
assert.ok(Math.abs(height()-hang)<.002)
const facing=els.bearing.textContent
for(const centre of [()=>press('KeyQ'),()=>els.centre.onclick()]){
   press('ArrowRight',65)
   assert.notEqual(els.bearing.textContent,facing)
   centre()
   advance(75,40)
   assert.equal(els.bearing.textContent,facing)
   assert.match(els.action.textContent,/Drop/)
   assert.ok(Math.abs(height()-hang)<.002)
}
console.log('keyboard and touch centre on the handhold without releasing it')
down('ShiftLeft','KeyE')
advance(202,60)
up('ShiftLeft','KeyE')
assert.equal(height(),24)
assert.match(els.action.textContent,/Descend/)
press('Space')
advance(26,62)
assert.match(els.action.textContent,/Drop/)
down('ShiftLeft','KeyS')
advance(236,53)
up('KeyS','ShiftLeft')
assert.equal(height(),0)
assert.doesNotMatch(els.action.textContent,/Drop/)
// Drop while still squeezing the grab key. Only a fresh press should
// take the stone again. Include physical key repeats before landing.
land('')
down('KeyE')
advance(99)
assert.ok(height()>1.4)
press('Space')
for(let i=0;i<14;i++){
 window.onkeydown({code:'KeyE',repeat:true})
 advance(6)
}
assert.equal(height(),0)
up('KeyE')
press('KeyE',84)
assert.ok(height()>1)
// The touch button supports grabbing without having to locate a timed prompt.
land('')
els.grapple.onpointerdown({pointerId:1})
advance(50,47)
els.grapple.onlostpointercapture({pointerId:1})
assert.ok(height()>2)
press('Space')
advance(65)
assert.equal(height(),0)
assert.doesNotMatch(els.action.textContent,/Drop/)
// Overlapping thumbs, a camera drag, a browser shortcut and losing
// focus should never steal another input or leave the stick engaged.
land('')
window.onkeydown({code:'KeyE',metaKey:true})
advance(25,41)
assert.equal(height(),0)
const pad=els.stick
pad.firstElementChild=new Element()
pad.getBoundingClientRect=()=>({left:10,top:20,width:88,height:88})
pad.onpointerdown({pointerId:7,clientX:54,clientY:62})
els.grapple.onpointerdown({pointerId:8})
els.world.onpointerdown({pointerId:9,clientX:201,clientY:161})
els.world.onpointermove({pointerId:9,clientX:231,clientY:153})
advance(26,36)
els.grapple.onpointerdown({pointerId:10})
els.grapple.onpointerup({pointerId:8})
els.grapple.onlostpointercapture({pointerId:8})
els.world.onpointercancel({pointerId:9})
const startGrip=height()
advance(33,43)
assert.ok(height()>startGrip+1.39)
els.grapple.onpointercancel({pointerId:10})
pad.onpointermove({pointerId:7,clientX:54,clientY:21})
const moving=height()
advance(26,37)
assert.ok(height()>moving+.95)
window.onblur()
pad.onpointermove({pointerId:7,clientX:54,clientY:21})
// Let the climbing velocity decay over the last fraction of a step.
const released=height()
advance(15,42)
const suspended=height()
assert.ok(Math.abs(suspended-released)<.16)
advance(35,42)
assert.ok(Math.abs(height()-suspended)<.001)
assert.equal(pad.firstElementChild.style.transform,'')
console.log('simultaneous grip, stick, camera and focus loss checked')
// From a picture, Space must return to a body before attempting to jump.
land('Hall06')
assert.ok(els.action.hidden)
press('Space')
assert.equal(position.value.w>=0,true)
for(const step of [17,43,80]){
 land('Ruins')
 down('KeyE','KeyW')
 advance(Math.ceil(4300/step),step)
 up('KeyE','KeyW')
 assert.ok(height()>2.2,'ruin at '+step+' ms · '+height())
}
// Approach first, then start holding E. The broken stones should lead
// onto the arch even after walking up to the first obstruction.
land('Ruins')
down('KeyW')
advance(28,40)
assert.equal(els.hand.hidden,false)
down('KeyE')
advance(311,40)
up('KeyE','KeyW')
assert.ok(Math.abs(height()-13.53)<.01)
assert.match(els.action.textContent,/Descend/)
land('Ruins')
els.grapple.onpointerdown({pointerId:2})
advance(302,40)
els.grapple.onlostpointercapture({pointerId:2})
assert.ok(Math.abs(height()-13.53)<.01)
assert.match(els.action.textContent,/Descend/)
land('Ascent')
down('Space','KeyW')
advance(58,41)
up('Space','KeyW')
assert.ok(height()>2)
assert.match(els.action.textContent,/Drop/)
press('Space')
advance(73)
assert.equal(height(),0)
console.log('bed to gallery and back, touch catch, release, three rubble frame rates and held Space checked')
for(const name of ['ArchWalk','RailVault']){
 land(name)
 assert.match(els.action.textContent,/Leap to the arch/)
 if(name==='ArchWalk')press('Space')
 else els.grapple.onpointerdown({pointerId:2})
 advance(60,40)
 if(name==='RailVault')els.grapple.onlostpointercapture({pointerId:2})
 assert.match(els.action.textContent,/Leap to the gallery/)
 down('ShiftLeft','KeyW')
 advance(44,40)
 assert.ok(height()>28.5,name+' crest at '+height())
 advance(68,40)
 up('ShiftLeft','KeyW')
 assert.ok(position.value.x>9.46)
 assert.match(els.action.textContent,/Leap to the gallery/)
 press('Space')
 advance(70,40)
 assert.equal(height(),24)
 assert.match(els.action.textContent,/Leap to the arch/)
}
console.log('keyboard and touch leaps, gallery vault and return over the keystone checked')
for(const [name,top] of [['ArcadeWalk',8.1075],['NarrowWalk',9.571],['TwoStoreys',21.024],['DomeWalk',18.05],['BridgeWalk',14.401]]){
 land(name)
 assert.equal(els.hand.hidden,false,name)
 down('ShiftLeft','KeyE')
 advance(232,60)
 up('ShiftLeft','KeyE')
 assert.ok(Math.abs(height()-top)<.001,name+' reached '+height())
 assert.match(els.action.textContent,/Descend/)
}
press('KeyW',102)
assert.match(els.action.textContent,/Hang/)
press('Space')
advance(29,60)
assert.match(els.action.textContent,/Traverse/)
const startRail=position.value.x
press('KeyD',69)
assert.ok(Math.abs(position.value.x-startRail)>1)
down('KeyW')
advance(32,60)
up('KeyW')
assert.ok(Math.abs(height()-14.401)<.001)
console.log('both storeys, side galleries, bridge crossing and rail traverse checked')
for(const touch of [false,true]){
 land('HighWater')
 down('KeyW')
 advance(11,40)
 up('KeyW')
 assert.match(els.action.textContent,/Catch the edge/)
 if(touch){
    els.grapple.onpointerdown({pointerId:31})
    tick()
    els.grapple.onpointerup({pointerId:31})
 }else press('KeyE')
 advance(27,40)
 assert.match(els.action.textContent,/Pull up/)
 assert.ok(height()>22&&height()<22.2)
 const x=position.value.x
 press('KeyD',58)
 assert.ok(position.value.x<x-.85)
 press('KeyW',92)
 assert.equal(height(),24)
}
console.log('keyboard and touch catch the open lip above high water, traverse and return to the gallery')
assert.equal(palms().length,ascent.length)
els.sound.onclick()
land('HighWater')
assert.equal(height(),24)
const {uniforms:{plunge}}=await import(url+'src/light.js')
assert.equal(plunge.value.w,0)
down('KeyW','ShiftLeft')
advance(32,40)
assert.equal(plunge.value.w,0)
advance(20,40)
assert.ok(plunge.value.w>.84)
assert.ok(height()<3&&height()>1.2)
up('KeyW','ShiftLeft')
advance(32,40)
assert.equal(heard.filter(b=>b.duration===1.16).length,1)
assert.ok(palms().length>ascent.length)
els.sound.onclick()
console.log('hand contacts, quiet hanging, mute, a single plunge and swimming checked')
for(const [key,pattern] of [['Chalk',/White and blue/],['Stones',/Marble letters/]]){
 land(key);press('KeyF');assert.equal(els.speech.hidden,false,key)
 assert.equal(plunge.value.w,0)
 assert.match(els.who.textContent,pattern);press('Escape')
}
land('Notebooks')
assert.match(els.action.textContent,/notebooks/i)
press('KeyF')
assert.ok(els.book.open&&!els.papers.hidden)
for(let i=0;i<100&&!els.leaf.children.length;i++)await new Promise(r=>setTimeout(r,10))
assert.equal(els.volume.children.length,14)
if(window.assets['folios.bin']){
 assert.ok(!window.assets['leaves.gz'])
 assert.equal(els.leafHeading.textContent,'Index to the Journals')
 assert.equal(els.findLeaf.disabled,true)
 assert.ok(els.leaf.children.some(el=>el.type==='file'&&el.accept.includes('application/pdf')))
 const previous=els.binding.textContent
 els.volume.value=String((Number(els.volume.value)+1)%14)
 els.volume.onchange()
 assert.notEqual(els.binding.textContent,previous)
 console.log('sealed public index and local PDF chooser checked')
}else{
 assert.ok(window.assets['leaves.gz'])
 assert.equal(els.folioNo.textContent,'p. 5')
 press('ArrowLeft');assert.equal(els.folioNo.textContent,'p. 4')
 els.findLeaf.value='Ghanaian';els.findLeaf.oninput()
 assert.equal(els.leafList.children.length,1)
 els.leafList.children[0].onclick()
 assert.equal(els.folioNo.textContent,'p. 164')
}
press('Escape');assert.ok(!els.book.open)
land('Visitor')
down('KeyB');tick();assert.equal(position.value.w,-1)
up('KeyB');tick();assert.equal(position.value.w,0)
press('KeyW',82);press('KeyF')
assert.equal(els.speech.hidden,false,els.action.textContent)
assert.match(els.words.textContent,/echo/)
assert.match(els.answers.children[2].textContent,/name/)
press('Digit3');assert.match(els.words.textContent,/stones/)
press('Digit1');press('Escape')
assert.ok(els.speech.hidden)
land('Ruins')
press('KeyW',19)
assert.match(els.action.textContent,/Scramble/)
press('Space')
assert.match(els.action.textContent,/Pulling/)
press('KeyW',59)
assert.doesNotMatch(els.action.textContent,/Pulling/)
land('SeaStairs')
assert.ok(height()< -3)
assert.match(els.action.textContent,/Take hold/)
down('KeyE')
advance(30,40)
assert.match(els.action.textContent,/Drop/)
advance(96,40)
up('KeyE')
assert.ok(height()>1.8&&height()<1.9)
assert.match(els.action.textContent,/Climb the carving/)
// A second deliberate reach leaves the pedestrian landing. The same
// control works by keyboard and by touch on other marble figures.
for(const [name,top] of [['SeaStairs',9.07],['Carving',5.63],['GreatApe',6.4]]){
 if(name!=='SeaStairs')land(name)
 const touch=name==='GreatApe'
 if(touch)els.grapple.onpointerdown({pointerId:12})
 else down('KeyE')
 advance(235,40)
 if(touch)els.grapple.onlostpointercapture({pointerId:12})
 else up('KeyE')
 assert.ok(Math.abs(height()-top)<.05,name+' stopped at '+height())
 assert.match(els.action.textContent,/Descend/)
 press('Space')
 assert.match(els.action.textContent,/Lowering/)
 down('KeyS')
 advance(152,40)
 up('KeyS')
 assert.ok(height()<top-.32,name+' missed descent')
 assert.match(els.action.textContent,/Climb (the carving|higher)/)
}
console.log('statue climbs and descents by keyboard and touch checked')
land('Shaft')
assert.match(els.action.textContent,/Take the stairs/)
for(const dir of [/Down/,/Up/]){
 press('Space')
 assert.match(els.action.textContent,dir)
 window.onkeydown({code:'ShiftLeft'});window.onkeydown({code:'KeyW'})
 for(let j=0;j<2000&&/Step off/.test(els.action.textContent);j++)tick()
 // An extra second on the key should not lose the return prompt.
 advance(32,32)
 window.onkeyup({code:'KeyW'});window.onkeyup({code:'ShiftLeft'})
 assert.match(els.action.textContent,/Take the stairs/)
}
for(const name of ['EastWash','Breaker','Blast','Impact','Scull']){
 land(name);assert.match(els.room.textContent,/Ninth Vestibule/)
 for(let j=0;j<260;j++)tick()
}
console.log('ruin mantle, descent and return on the spiral, and all three incoming waves checked')
els.hud.hidden=false
land('GreatFlood');advance(7)
assert.match(els.room.textContent,/Second South-Western Hall/)
assert.equal(els.tideWatch.hidden,false)
assert.equal(els.tideWatch.dataset.risk,'3')
assert.match(els.countdown.textContent,/Great Flood in 0:4/)
assert.match(els.birdSign.textContent,/birds spiral up/)
els.water.onclick();els.pause.onclick();els.book.close()
advance(8)
const heldClock=els.clock.value
advance(40,40)
assert.equal(els.clock.value,heldClock)
assert.match(els.danger.textContent,/paused/)
els.water.onclick();els.pause.onclick();els.clock.oninput({target:{value:'108'}})
els.book.close()
advance(75,40)
assert.ok(height()>.4)
assert.match(els.countdown.textContent,/now/)
assert.match(els.birdSign.textContent,/wheels high/)
advance(300,80)
assert.match(els.escapeTide.textContent,/Backwash/)
assert.match(els.birdSign.textContent,/circle lower/)
function checkBeyond(){
   assert.match(els.world.getAttribute('aria-label'),/Beyond the House/)
   assert.ok(els.hud.hidden)
   const dark=count
   press('KeyW',15)
   assert.equal(count-dark,15,'only the volume should render')
   press('KeyM')
   assert.ok(!els.book.open&&els.hud.hidden)
}
advance(430,80)
checkBeyond()
press('KeyR');advance(8)
assert.match(els.room.textContent,/Third Northern Hall/)
assert.ok(!els.hud.hidden&&els.tideWatch.hidden)
els.water.onclick();els.clock.oninput({target:{value:'111'}});els.book.close()
advance(740,80)
checkBeyond()
els.world.onclick();els.world.onclick();advance(8)
assert.match(els.room.textContent,/Third Northern Hall/)
assert.ok(!els.hud.hidden)
const shoreZ=position.value.z
press('KeyW',36)
assert.ok(Math.abs(position.value.z-shoreZ)>.5)
land('Beyond')
checkBeyond()
press('Escape')
assert.ok(!els.hud.hidden)
console.log('strong ebb from the plinth and bed, separate dark scene, keyboard and touch return checked')
land('Ascent');press('KeyW',29)
assert.match(els.action.textContent,/Leap/)
press('Space',36)
assert.match(els.action.textContent,/Drop/)
press('Space',48)
for(const key of ['Niche','Ascent']){
 land(key);press('KeyW',48)
 assert.match(els.action.textContent,/Climb/,key)
 press('Space')
 assert.match(els.action.textContent,/Drop/,key)
 press('KeyW',112);press('KeyD',9);press('KeyS',13)
 for(let i=0;i<25;i++)tick()
 assert.match(els.action.textContent,/Drop/,key)
 window.onkeydown({code:'KeyW'})
 for(let j=0;j<1300&&!/Descend/.test(els.action.textContent);j++)tick()
 window.onkeyup({code:'KeyW'})
 assert.match(els.action.textContent,/Descend/,key+' '+els.action.textContent)
 press('Space',60)
 assert.match(els.action.textContent,/Drop/,key)
 press('Space')
}
press('KeyC')
assert.ok(els.action.hidden)
press('KeyC')
console.log('walk, messages, dialogue memory, both ascents, descents and lens switch checked')
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(prog))
