import {span,middleGauge} from './atlas.js'
import {pipes,breath} from './organ.js'
import {bearing} from './resonance.js'
const x=-25*span,z=-6*span
const {hypot,sin}=Math
export function sounding(eye,yaw,phase){
 if(hypot(eye.x-x,eye.y-10,eye.z-z+16)>114)return []
 const tide=middleGauge(phase),notes=[]
 for(const pipe of pipes){
    const power=breath(pipe,tide)
    if(power<.012)continue
    const pos=bearing(eye,yaw,x+pipe.x,10,z+pipe.z,90)
    const level=power*pos.level
    if(level>.004)notes.push({pipe,power,level,pan:pos.pan})
 }
 return notes
}
// A flute on the flood, a darker stopped rank on the ebb. Keep just
// the currently speaking notes alive. Their attacks follow the air
// pressure even if the walker arrives in the middle of a chord.
export function windChest(ctx,master,echo){
 const tones=new Map(),waves=new Map()
 function open(pipe,t){
    const voice=ctx.createOscillator(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
    if(!waves.has(pipe.side)){
       const partials=pipe.side<0?[0,1,.35,.23,.096,.04,.026,.015]:[0,1,.068,.42,.028,.164,.01,.048]
       waves.set(pipe.side,ctx.createPeriodicWave(new Float32Array(partials.length),Float32Array.from(partials)))
    }
    voice.setPeriodicWave(waves.get(pipe.side))
    voice.frequency.value=pipe.hz
    gain.gain.value=0
    voice.connect(gain).connect(pan).connect(master)
    pan.connect(echo)
    voice.start(t)
    return {voice,gain,pan}
 }
 return (eye,yaw,phase,under)=>{
    const notes=sounding(eye,yaw,phase)
    if(!tones.size&&!notes.length)return
    const t=ctx.currentTime
    for(const {pipe,level,pan,power} of notes){
       if(!tones.has(pipe))tones.set(pipe,open(pipe,t))
       const g=tones.get(pipe)
       g.voice.detune.setTargetAtTime(-7+10*power+1.9*sin(t*4.7+pipe.j),t,.066)
       g.gain.gain.setTargetAtTime(level*(under?.048:.095),t,.115)
       g.pan.pan.setTargetAtTime(pan,t,.08)
    }
    for(const [pipe,g] of tones)if(!notes.some(n=>n.pipe===pipe)){
       g.gain.gain.setTargetAtTime(0,t,.097)
       g.voice.stop(t+.82)
       tones.delete(pipe)
    }
 }
}
