// The spinning dial and its drowned counterpart share a fundamental.
// The listener can find them in thick air by turning towards the sound.
import {motion,pin} from './grand.js'
import {span} from './atlas.js'
import {rise} from './vertical.js'
const {max,min,sqrt,sin,cos,PI,floor,abs}=Math
const modes=[[1,1],[2.004,.39],[2.39,.25],[3.016,.13],[4.17,.067],[5.61,.044]]
export function bearing(eye,yaw,x,y,z,reach){
 const a=x-eye.x,b=z-eye.z,c=y-eye.y
 const distance=sqrt(a*a+b*b+c*c)
 const falloff=max(0,1-distance/reach)
 return {pan:(a*cos(yaw)-b*sin(yaw))/sqrt(1+a*a+b*b+.4*c*c),
    level:falloff*falloff*(3-2*falloff)/(1+.018*distance)}
}
export const orbitRate=-.18
export function mechanism(eye,yaw,clock){
 // Listen at the nearest point of the taut wire. The sound of the
 // moving air remains at the weight, two hundred metres below the pin.
 if(abs(eye.x+39*span)<123){
    const bob=motion(clock),x=-39*span,z=-6*span
    const f=max(0,min(1,(pin-eye.y)/(pin-bob.y)))
    const loc=bearing(eye,yaw,x+f*bob.x,pin+f*(bob.y-pin),z+f*bob.z,123)
    if(!loc.level)return
    const wind=bearing(eye,yaw,x+bob.x,bob.y,z+bob.z,64)
    return {...loc,wind,speed:bob.speed,deep:false,clockwork:true,strike:bob.strike}
 }
 const deep=eye.y<0
 const x=-11*span,z=-6*span,y=(deep?-12:7)*rise+(deep?8:34)
 const loc=bearing(eye,yaw,x,y,z,deep?73:161)
 if(!loc.level)return
 // Twelve ticks per revolution of the innermost arm. The bell answers
 // the tide more slowly, with a longer attack and beating partials.
 const strike=deep?floor(clock/9.6):floor((abs(orbitRate)*clock-3*2.38)*6/PI)
 return {...loc,deep,strike}
}
export function resonator(ctx,master,echo,air){
 const gain=ctx.createGain(),pan=ctx.createStereoPanner()
 gain.gain.value=0
 gain.connect(pan).connect(master)
 pan.connect(echo)
 let lastStrike,deep,clockwork,lastTime=-Infinity
 return (eye,yaw,clock)=>{
    const sound=mechanism(eye,yaw,clock)
    const t=ctx.currentTime
    if(sound?.clockwork)air(220+710*sound.speed,.099*sound.wind.level*sound.speed**3,sound.wind.pan)
    else if(clockwork)air(220,0,0)
    if(!sound){
       if(lastStrike!==undefined)gain.gain.setTargetAtTime(0,t,.16)
       lastStrike=clockwork=undefined
       return
    }
    gain.gain.setTargetAtTime(sound.level,t,.14)
    pan.pan.setTargetAtTime(sound.pan,t,.072)
    // Do not invent a strike when the listener first enters the hall.
    if(sound.clockwork&&!clockwork){
       lastStrike=sound.strike;clockwork=true;deep=false
       return
    }
    if(sound.clockwork===clockwork&&sound.deep===deep&&sound.strike===lastStrike||t-lastTime<.64)return
    clockwork=sound.clockwork
    lastStrike=sound.strike;deep=sound.deep;lastTime=t
    const base=clockwork?(lastStrike%2?146.832:110):deep?73.416:293.664*[1,1.5,2,.75][(lastStrike%4+4)%4]
    for(const [j,[ratio,weight]] of modes.entries()){
       const o=ctx.createOscillator(),g=ctx.createGain()
       const length=(clockwork?6.2:deep?8.9:3.8)/(1+.32*j)
       o.frequency.value=ratio*base
       g.gain.setValueAtTime(.00001,t)
       g.gain.linearRampToValueAtTime(weight*(clockwork?.042:deep?.077:.027),t+(deep?.55:.009))
       g.gain.exponentialRampToValueAtTime(.00001,t+length)
       o.connect(g).connect(gain)
       o.start(t);o.stop(t+length+.02)
    }
 }
}
