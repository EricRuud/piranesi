import {cycleOfCalls,billTaps} from './seabirds.js'
import {perchedAt} from './sparrows.js'
import {span,sheltered} from './atlas.js'
// Synthesise quiet, spatially separated flurries of water and a long stone echo.
// Everything is local. The audio context only exists after a click on Sound.
export function ambience(){
 const ctx=new AudioContext(),master=ctx.createGain(),echo=ctx.createConvolver()
 master.gain.value=.68
 master.connect(ctx.destination)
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
   return (freq,gain)=>{
     filter.frequency.setTargetAtTime(freq,ctx.currentTime,.22)
     volume.gain.setTargetAtTime(gain,ctx.currentTime,.23)
   }
 }
 const boom=air('lowpass',-.16),surf=air('lowpass',.37),wind=air('bandpass',-.61)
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
 let nextBird=0
 function chirp(t,perch,h,eye,yaw,i){
    const x=h.x*span+perch.x-eye.x,z=h.z*span+perch.z-eye.z
    const distance=Math.hypot(x,perch.y-eye.y,z)
    if(distance>15)return
    const level=.012/(1.+.37*distance)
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
 let previous=null
 function update(w,eye,h,clock,yaw,phase){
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
   const below=y<w.height,still=['moon','lake','coral'].includes(kind)
   if((kind==='tides'||kind==='trumpet')&&!below&&t>=nextBird){
      const i=Math.floor(Math.random()*8),perch=perchedAt(phase,i,kind)
      if(perch){
         chirp(t,perch,h,eye,yaw,i)
         const other=(i+3)%8,reply=perchedAt(phase,other,kind)
         if(reply&&Math.random()<.61)chirp(t+.189+.33*Math.random(),reply,h,eye,yaw,other)
         nextBird=t+1.77+Math.random()*4.66
      }
   }
   const power=still?.14:sheltered(kind)?.26:kind==='nest'?.47:1
   const hush=below?.18:1
   const pulse=.51+.27*Math.sin(1.4*t)+.16*Math.cos(1.95*t+.26)
   boom(122+75*w.surge,power*(.245+.28*w.surge+.052*Math.cos(t)))
   surf(370+550*pulse+1810*w.surge,power*(.052+pulse*.108+.125*w.surge)*hush)
   const gust=kind==='nest'?Math.min(1,Math.max(0,(-w.height-5)/3))*Math.min(1,Math.max(0,-y/6)):0
   wind(488+133*Math.sin(t*.32)+gust*(143+86*Math.cos(t*1.7)),
      (.049+.037*Math.cos(t*.45)+.002*Math.max(0,y)+gust*(.112+.058*Math.sin(t*1.29)))*hush)
   if(t>next&&!below&&kind!=='coral'&&kind!=='moon'){
     drip(t);next=t+1.8+Math.random()*7.6
   }
 }
 // Use the same contacts as the heel strike, handhold and wake.
 const sample=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.36),ctx.sampleRate)
 const noise=sample.getChannelData(0)
 for(let j=0;j<noise.length;j++)noise[j]=Math.random()*2-1
 function step({water,s,force}){
   if(ctx.state!=='running')return
   const t=ctx.currentTime,pan=ctx.createStereoPanner()
   pan.pan.value=.16*s
   pan.connect(master);pan.connect(echo)
   for(let i=0;i<2;i++){
     const src=ctx.createBufferSource(),env=ctx.createGain(),f=ctx.createBiquadFilter()
     src.buffer=sample;src.playbackRate.value=.92+.16*Math.random()
     f.type='bandpass';f.Q.value=i?.86:1.87
     const start=t+i*(water?.018:.035)
     const peak=water?(i?2850:566):(i?1307:133)
     f.frequency.setValueAtTime(peak*(1+.092*s),start)
     f.frequency.exponentialRampToValueAtTime(peak*(water?.39:.62),start+.084)
     env.gain.setValueAtTime(.0001,start)
     env.gain.exponentialRampToValueAtTime((i?.047:.34)*force,start+.007)
     env.gain.exponentialRampToValueAtTime(.0001,start+(water?.273:.151))
     src.connect(f).connect(env).connect(pan);src.start(start);src.stop(start+.291)
   }
 }
 return {update,step,enable:on=>on?ctx.resume():ctx.suspend()}
}
