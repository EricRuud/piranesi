// Exercise scheduling and real generated samples in the offline bundle.
// No device is opened and this does not simulate the final room acoustics.
import assert from 'node:assert/strict'

export function listen(clock){
 const starts=[]
 let enabled=false
 function parameter(){
    const check=value=>assert.ok(Number.isFinite(value))
    return {setTargetAtTime:check,linearRampToValueAtTime:check,exponentialRampToValueAtTime:check,setValueAtTime:check}
 }
 function node(){
    return {
       gain:parameter(),frequency:parameter(),pan:parameter(),Q:parameter(),playbackRate:parameter(),
       connect(dest){assert.ok(dest);return dest},
       start(at){
          if(this.loop||!this.buffer)return
          assert.ok(enabled&&at>=clock())
          assert.ok(this.buffer.getChannelData(0).every(Number.isFinite))
          starts.push({at,duration:this.buffer.duration})
       },
       stop(){},setPeriodicWave(){}
    }
 }
 global.AudioContext=class {
    destination=node()
    sampleRate=48000
    get currentTime(){return clock()}
    get state(){return enabled?'running':'suspended'}
    resume(){enabled=true}
    suspend(){enabled=false}
    createGain=node
    createOscillator=node
    createConvolver=node
    createBufferSource=node
    createStereoPanner=node
    createBiquadFilter=node
    createPeriodicWave(){}
    createBuffer(n,length,rate){
       const data=Array.from({length:n},()=>new Float32Array(length))
       return {duration:length/rate,getChannelData:i=>data[i]}
    }
 }
 return starts
}
