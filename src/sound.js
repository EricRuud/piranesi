import {windChest} from './organ-sound.js'
import {resonator,bearing} from './resonance.js'
import {lakes,riverX} from './district.js'
import {rise} from './vertical.js'
import {reservoir,waterAt} from './river.js'
import {cistern} from './cistern.js'
import {arrivalFront,frontAt} from './breaker.js'
import {contactSample,contactVoice} from './contacts.js'
import {cycleOfCalls,billTaps} from './seabirds.js'
import {perchedAt} from './sparrows.js'
import {span,sheltered} from './atlas.js'
import {secondsAt} from './almanac.js'
// Integrate the short-lived impact field rather than starting a new
// audio voice for every bead. A hard rebound off the nearest pier can
// dominate a distant, wider wall. The echo follows the whole hall.
export function rebound(flow,eye,yaw){
 let power=0,pan=0
 const rightX=Math.cos(yaw),rightZ=-Math.sin(yaw)
 flow?.impacts((x,y,z,nx,nz,energy,slip,age)=>{
    if(energy<.39||age>.48)return
    const dx=x-eye.x,dz=z-eye.z,dy=y-eye.y
    const distance2=dx*dx+dy*dy+dz*dz
    const pressure=(energy-.39)*(1-age/.48)
    const loudness=pressure*pressure/(13+distance2)
    power+=loudness
    pan+=loudness*(dx*rightX+dz*rightZ)/Math.sqrt(1+distance2)
 })
 return {amount:1-Math.exp(-.53*power),pan:pan/(.001+power)}
}
// Synthesise quiet, spatially separated flurries of water and a long stone echo.
// Everything is local. The audio context only exists after a click on Sound.
export function ambience(){
 const ctx=new AudioContext(),master=ctx.createGain(),echo=ctx.createConvolver()
 master.gain.value=.68
 const pressure=ctx.createBiquadFilter()
 pressure.type='lowpass'
 pressure.frequency.value=21000
 pressure.Q.value=-3
 master.connect(pressure).connect(ctx.destination)
 const impulse=ctx.createBuffer(2,ctx.sampleRate*3.7,ctx.sampleRate)
 for(let ch=0;ch<2;ch++){
   const samples=impulse.getChannelData(ch)
   for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*(1-i/samples.length)**4
 }
 echo.buffer=impulse
 const wet=ctx.createGain()
 wet.gain.value=.38;echo.connect(wet).connect(master)
 function air(type,pan){
   const buffer=ctx.createBuffer(1,ctx.sampleRate*9,ctx.sampleRate)
   const samples=buffer.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain(),stereo=ctx.createStereoPanner()
   stereo.pan.value=pan;src.buffer=buffer;src.loop=true
   filter.type=type;volume.gain.value=0
   src.connect(filter).connect(volume).connect(stereo).connect(master);src.start()
   return (freq,gain,bearing)=>{
     if(bearing!==undefined)stereo.pan.setTargetAtTime(bearing,ctx.currentTime,.23)
     filter.frequency.setTargetAtTime(freq,ctx.currentTime,.22)
     volume.gain.setTargetAtTime(gain,ctx.currentTime,.23)
   }
 }
 const organ=windChest(ctx,master,echo)
 const ring=resonator(ctx,master,echo,air('bandpass',0))
 const silk=air('bandpass',0),shower=air('highpass',.18)
 const foam=air('bandpass',0),boom=air('lowpass',-.16),surf=air('lowpass',.37),wind=air('bandpass',-.61)
 let next=2,lastTick=-1
 function drip(t){
   const tone=ctx.createOscillator(),envelope=ctx.createGain(),pan=ctx.createStereoPanner()
   const f=430+Math.random()*740
   tone.frequency.setValueAtTime(f,t);tone.frequency.exponentialRampToValueAtTime(f*1.46,t+.036)
   envelope.gain.setValueAtTime(.0001,t);envelope.gain.exponentialRampToValueAtTime(.018,t+.004)
   envelope.gain.exponentialRampToValueAtTime(.0001,t+.159)
   pan.pan.value=Math.random()*2-1
   tone.connect(envelope).connect(pan).connect(master);pan.connect(echo)
   tone.start(t);tone.stop(t+.18)
 }
 // The call uses a breathy harmonic series and a rising then falling pitch.
 // Bill impacts follow the same instants as the articulated head motions.
 const calls=[...billTaps,16.592,16.894]
 const voice=ctx.createPeriodicWave(new Float32Array(8),
   new Float32Array([0,1,.39,.38,.09,.21,.14,.034]))
 function soundAt(t,f,amplitude,pan,tap){
   const tone=ctx.createOscillator(),env=ctx.createGain(),pos=ctx.createStereoPanner()
   pos.pan.value=pan
   tone.setPeriodicWave(voice)
   const pitch=tone.frequency
   env.gain.setValueAtTime(.0001,t)
   if(tap){
     pitch.setValueAtTime(f,t)
     pitch.exponentialRampToValueAtTime(f*.49,t+.038)
     env.gain.exponentialRampToValueAtTime(amplitude,t+.001)
     env.gain.exponentialRampToValueAtTime(.0001,t+.046)
   }else{
     for(let j=0;j<=54;j++){
       const u=j/54
       const shape=.65+.414*Math.sin(u*Math.PI)**.74
       pitch.linearRampToValueAtTime(f*shape*(1.+.03*Math.sin(121*u)+.014*Math.cos(u*28)),t+u*.91)
     }
     env.gain.exponentialRampToValueAtTime(amplitude,t+.17)
     env.gain.linearRampToValueAtTime(amplitude*.86,t+.52)
     env.gain.exponentialRampToValueAtTime(.0001,t+.917)
   }
   tone.connect(env).connect(pos).connect(master)
   pos.connect(echo);tone.start(t);tone.stop(t+(tap?.055:.931))
 }
 // Short uneven trills from the actual perch. Leave long gaps for the sea.
 let nextBird=0,nextFlight=0
 function chirp(t,perch,h,eye,yaw,i,alarm=false){
    const x=h.x*span+perch.x-eye.x,z=h.z*span+perch.z-eye.z
    const distance=Math.hypot(x,perch.y-eye.y,z)
    if(distance>(alarm?28:15))return
    const level=(alarm?.029:.012)/(1.+.37*distance)
    const side=(x*Math.cos(yaw)-z*Math.sin(yaw))/(.28+distance)
    const pan=ctx.createStereoPanner()
    pan.pan.value=side
    pan.connect(master);pan.connect(echo)
    const length=.112+.024*Math.sin(i+1.)
    const f=2684+315*Math.cos(i*2.6)+97*Math.sin(14*t)
    const tone=ctx.createOscillator(),env=ctx.createGain()
    for(let k=0;k<=29;k++){
       const u=k/29
       const slope=.72+.433*Math.sin(Math.PI*u**.7)+.054*Math.sin(36*u)
       tone.frequency.linearRampToValueAtTime(f*slope,t+u*length)
    }
    env.gain.setValueAtTime(.00001,t)
    env.gain.exponentialRampToValueAtTime(level,t+.019)
    env.gain.linearRampToValueAtTime(level*.87,t+length*.63)
    env.gain.exponentialRampToValueAtTime(.00001,t+length)
    tone.connect(env).connect(pan);tone.start(t);tone.stop(t+length+.003)
 }
 let rustleTime=0
 function rustle(){
   if(ctx.state!=='running')return
   const t=ctx.currentTime,side=Math.random()-.5
   for(let i=0;i<3;i++){
     const at=t+.12*i+.03*Math.random()
     const src=ctx.createBufferSource(),env=ctx.createGain(),filter=ctx.createBiquadFilter(),pan=ctx.createStereoPanner()
     src.buffer=feather
     pan.pan.value=side
     filter.type='bandpass';filter.frequency.value=1040+Math.random()*1190;filter.Q.value=.57
     env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(.009/(1+i),at+.031);env.gain.exponentialRampToValueAtTime(.00001,at+.159)
     src.connect(filter).connect(env).connect(pan).connect(master);pan.connect(echo);src.start(at);src.stop(at+.17)
   }
   rustleTime=t+4+15*Math.random()
 }
 let previous=null
 function update(w,eye,h,clock,yaw,phase,weather={},flow,call){
   const kind=h.kind,y=eye.y
   const t=ctx.currentTime
   if(ctx.state!=='running'){previous=null;return}
   if(kind==='nest'&&y>w.height){
     const x=h.x*span-6-eye.x,z=h.z*span+13.3-eye.z
     const dist=Math.hypot(x,y-.53,z)
     if(previous!==null&&clock>previous&&clock-previous<.15&&dist<22){
       const side=(x*Math.cos(yaw)-z*Math.sin(yaw))/(.4+dist)
       const v=.061/(1.+dist*.32)
       for(const [j,beat] of calls.entries()){
         const time=beat+cycleOfCalls*Math.floor(clock/cycleOfCalls)
         if(previous<time&&clock>=time){
           if(j<billTaps.length)soundAt(t,1137+126*Math.sin(j),v*1.37,side,true)
           else soundAt(t,j===billTaps.length?487:544,v*.713,side,false)
         }
       }
     }
     previous=clock
   }else previous=null
   if(t-lastTick<.08)return
   lastTick=t
   ring(eye,yaw,clock)
   organ(eye,yaw,phase,y<w.height)
   shower(1800+370*Math.sin(clock*.9),.034*(weather.rain||0)*(.21+.79*(weather.exposure??1)),.21*Math.cos(clock*.51))
   const cloth=bearing(eye,yaw,-25*span,7*rise+18,-6*span,126)
   const flap=.5+.32*Math.sin(clock*1.34)+.18*Math.sin(clock*.69)
   silk(680+914*flap,.135*cloth.level*(.19+.81*flap*flap),cloth.pan)
   const local=flow?.sample(eye.x,eye.z)
   const surface=waterAt(phase,h,eye).height+(local?.rise||0)
   const below=w.height>-8&&y<surface,still=['moon','lake','coral'].includes(kind)
   if(call&&!below&&t>=nextFlight){
      for(let i=0;i<call.rank;i++)chirp(t+i*.165,call,h,eye,yaw,i,true)
      nextFlight=t+7-call.rank+Math.random()*2
   }
   const cloud=Math.max((weather.bank??0)*Math.max(0,Math.min(1,(y-20)/9)),weather.low??0)
   if((kind==='tides'||kind==='trumpet')&&!below&&t>=nextBird&&cloud<.61){
      const i=Math.floor(Math.random()*8),perch=perchedAt(phase,i,kind)
      if(perch){
         chirp(t,perch,h,eye,yaw,i)
         const other=(i+3)%8,reply=perchedAt(phase,other,kind)
         if(reply&&Math.random()<.61)chirp(t+.189+.33*Math.random(),reply,h,eye,yaw,other)
         nextBird=t+1.77+Math.random()*4.66
      }
   }
   if(kind==='lantern'&&!below&&y>24&&t>=nextBird){
      soundAt(t,517,.014/(1+.012*y),.57*Math.sin(clock*.73),false)
      nextBird=t+4.81+Math.random()*9
   }
   if(kind==='bed'&&!below&&t>=rustleTime&&cloud<.53)rustle()
   // Keep the great wash down in the flooded halls. Up among
   // the cornices only the wind and the lowest notes carry.
   const height=Math.max(0,y-surface-1.5)
   const distance=1/(1+.123*height)
   const exposed=!sheltered(kind)||kind==='bed'||kind==='meeting'
   const power=still?.14:sheltered(kind)&&w.height<0?.26:kind==='nest'?.47:.81
   const hush=below?.18:1-.71*cloud
   const pulse=.51+.27*Math.sin(1.4*t)+.16*Math.cos(1.95*t+.26)
   const front=arrivalFront(h,phase)
   const bounce=rebound(flow,eye,yaw)
   if(kind==='lantern'){
      if(w.currentZ){
         const stream=Math.abs(w.currentZ)/(1+.19*Math.abs(y-w.height))
         bounce.amount+=stream*.59
         bounce.pan=(bounce.pan+.44*stream*Math.sign(w.currentZ)*Math.sin(yaw))/(1+stream)
      }
      if(h.x<=-4)for(const [i,l] of lakes.entries()){
         const x=-7*span+riverX-eye.x,z=l.z*span+40.3-eye.z
         const dy=(i===2?w.height:l.n*rise-21)-y
         const d=Math.hypot(x,z,dy)
         const hiss=Math.sqrt(reservoir(i,phase).landing)*.91/(1+.081*d)
         bounce.pan=(bounce.pan+hiss*(x*Math.cos(yaw)-z*Math.sin(yaw))/(d+.1))/(1+hiss)
         bounce.amount+=hiss
      }
      const dx=-span+9-eye.x,dz=-3*span-8-eye.z
      const d=Math.hypot(dx,dz,y-1)
      const spill=cistern(phase).flow/(1+.16*d)
      bounce.amount+=spill
      bounce.pan=(bounce.pan+spill*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/(.1+d))/(1+spill)
   }
   foam(below?210:570+1420*bounce.amount,.082*power*bounce.amount*hush,.83*bounce.pan)
   const impact=local?local.air:frontAt(front,eye.x,eye.z,w.height).foam
   const side=local?(local.z*Math.sin(yaw)-local.x*Math.cos(yaw))/Math.max(.35,Math.hypot(local.x,local.z)):
       front[1]*Math.sin(yaw)-front[0]*Math.cos(yaw)
   // A low, intermittent blow through the northern doors becomes a
   // sustained roar. The pressure breaks, then returns on the ebb.
   const before=secondsAt(108)-secondsAt(phase)
   const warning=exposed&&kind!=='nest'&&kind!=='coral'&&kind!=='lake'?
      Math.max(0,Math.min(1,1-before/75,(before+14)/9)):0
   const thud=.22+.78*Math.pow(.5+.5*Math.cos(1.8*t),7)
   const retreat=exposed&&!still&&w.height>.25&&phase>122&&phase<139?Math.sin(Math.PI*(phase-122)/17):0
   const roar=.245+.78*warning*(thud+.54*warning)+.28*w.surge+.052*Math.cos(t)+.32*impact+.34*retreat
   boom(below?68:122+75*w.surge,(below?.53:1)*power*(.46+.54*distance)*roar,
      Math.max(-1,Math.min(1,-.16+.45*side*impact+.62*warning*Math.sin(yaw))))
   surf(370+550*pulse+1810*w.surge,power*(.18+.82*distance)*(.052+pulse*.108+.125*w.surge+.21*impact)*hush,.37+.46*side*impact)
   const gust=kind==='nest'?Math.min(1,Math.max(0,(-w.height-5)/3))*Math.min(1,Math.max(0,-y/6)):0
   // The rising westerly is audible just before the view opens.
   const clearing=kind==='lake'&&y>25?Math.exp(-(((clock%52-19)/3.8)**2)):0
   wind(488-167*cloud+133*Math.sin(t*.32)+gust*(143+86*Math.cos(t*1.7)),
      (.049+.037*Math.cos(t*.45)+.002*Math.min(85,Math.max(0,y))+.127*clearing+gust*(.112+.058*Math.sin(t*1.29)))*hush)
   if(t>next&&!below&&kind!=='coral'&&kind!=='moon'){
     drip(t);next=t+(1.8+Math.random()*7.6)*(1-.68*cloud)
   }
 }
 // Use the same contacts as the heel strike, handhold and wake.
 const feather=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.18),ctx.sampleRate)
 const noise=feather.getChannelData(0)
 for(let i=0;i<noise.length;i++)noise[i]=Math.random()*2-1
 const bank=new Map(),previousTake={}
 const choose=contactVoice()
 function step(hit,bearing=Math.PI){
   if(ctx.state!=='running')return
   const t=ctx.currentTime,kind=choose(t,hit)
   if(!kind)return
   const {s,force,plunge=0}=hit
   const last=previousTake[kind]??0
   const take=(last+1+Math.floor(Math.random()*9))%10
   previousTake[kind]=take
   const key=kind+take
   if(!bank.has(key)){
     const data=contactSample(ctx.sampleRate,kind,take)
     const buf=ctx.createBuffer(1,data.length,ctx.sampleRate)
     buf.getChannelData(0).set(data)
     bank.set(key,buf)
   }
   const pan=ctx.createStereoPanner()
   pan.pan.value=(kind==='swim'?.28:.145)*s*Math.cos(bearing)+.041*(Math.random()-.5)
   const src=ctx.createBufferSource(),env=ctx.createGain(),send=ctx.createGain()
   send.gain.value=kind==='breaker'?.62:.33+.31*plunge
   src.buffer=bank.get(key)
   src.playbackRate.value=.96+.091*Math.random()+s*.017+(plunge?.19-.31*plunge:0)
   const level=plunge?.33+1.04*plunge:kind==='catch'?.61+.59*force:kind==='grip'?force*1.48:kind==='scrape'?force*1.52:
      kind==='swim'?Math.min(1.46,.33+1.2*force)*Math.min(1,.34+2.41*force):Math.min(1.27,force)
   env.gain.value=level*(.78+.24*Math.random())
   src.connect(env).connect(pan).connect(master);pan.connect(send).connect(echo)
   src.start(t)
 }
 function distant(away,plunge=false){
    if(plunge)step({s:1,plunge:1,force:1},.34)
    pressure.frequency.setTargetAtTime(away?260:21000,ctx.currentTime,away?.15:.24)
    master.gain.setTargetAtTime(away?0:.68,ctx.currentTime,plunge?1.08:.27)
 }
 return {update,step,rustle,distant,enable:on=>on?ctx.resume():ctx.suspend()}
}
