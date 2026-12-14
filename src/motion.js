// Contact space is measured in metres relative to the player's origin,
// before bearing and world translation. Each elbow or knee moves in the
// plane defined by its socket, end target and preferred bend direction.
import * as T from '../vendor/three.module.min.js'
import {corbelFace,projection} from './springing.js'
const {sin,cos,PI,min,max,sqrt,floor}=Math
const tau=2*PI
export function ease(x){x=min(1,max(0,x));return x*x*(3-2*x)}
// Catching stone interrupts the stride at an arbitrary point in its
// cycle. Carry the last rendered pose into the new action. The root and
// camera stay on their physical paths and each joint keeps its bone length.
export function changePose(body){
 const joints=[body.hip,body.chest,body.neck]
 for(const {arm,fore,thigh,shin,foot} of body.sides)joints.push(arm,fore,thigh,shin,foot)
 const angles=joints.map(()=>new T.Quaternion()),shift=new T.Vector3()
 let last,action,start,duration
 function reset(){last=start=-Infinity;action=null;duration=0}
 reset()
 function begin(t,next){
    if(last>t||t-last>.2)reset()
    if(next!==action&&Number.isFinite(last)){
       for(let i=0;i<joints.length;i++)angles[i].copy(joints[i].quaternion)
       shift.copy(body.hip.position)
       start=last
       duration=next?.stride?.plant?.099:next?.stride?.bound?.113:next?.scramble?.139:next?.height?.202:.132
    }
    last=t;action=next
 }
 function apply(){
    if(last-start>=duration)return
    const mix=1-ease((last-start)/duration)
    for(let i=0;i<joints.length;i++)joints[i].quaternion.slerp(angles[i],mix)
    body.hip.position.lerp(shift,mix)
 }
 return {begin,apply,reset}
}
// Long waves at a world point, in metres. Matches bore() in sea.js.
// Sample under the upper chest so the head clears the approaching crest.
export function boreHeight(x,z,phase,surge){
 if(surge<=.01)return 0
 const west=sin((x-3.9*phase+1.2*sin(.47*z))*.72)
 const north=sin((z-6.4*phase+sin(.33*x))*.58)
 const packet=sin(.37*x-.29*z-1.19*phase)+.57*cos(.53*z+.78*phase)
 let peak=(west+(north-west)*ease((phase-107)/5))*(.85+.145*packet)
 peak+=.15*sin(.46*x+.71*z+2.76*phase+packet)
 const chop=sin(x*1.82+z*.61-phase*5.4)
 return surge*(.165+.235*ease((phase-108)/7))*(peak+.41*peak*peak+.14*chop)
}
const down=new T.Vector3(0,-1,0),along=new T.Vector3(),bend=new T.Vector3()
const upper=new T.Vector3(),lower=new T.Vector3(),rotation=new T.Quaternion()
const outward=new T.Vector3(),open=new T.Quaternion(),reach=new T.Quaternion()
const dest=new T.Vector3(),axis=new T.Vector3(),inverse=new T.Quaternion()
function solve(first,second,goal,pole,b,mix,side=0,climbing=false,dome=false){
 const a=-second.position.y
 along.copy(goal).sub(first.position)
 const distance=max(Math.abs(a-b)+.001,min(a+b-.0005,along.length()))
 along.normalize()
 bend.copy(pole).addScaledVector(along,-pole.dot(along)).normalize()
 const projection=(a*a-b*b+distance*distance)/(2*distance)
 upper.copy(along).multiplyScalar(projection).addScaledVector(bend,sqrt(max(0,a*a-projection*projection)))
 lower.copy(along).multiplyScalar(distance).sub(upper).normalize()
 upper.normalize()
 if(side){
   // A recovering elbow passes overhead, opposite the resting arm.
   // Approach it via the outside of the shoulder, where a small change
   // in the stroke cannot flip the blend to the other side of the body.
   if(climbing)outward.set(side*.55,-.33,dome?.12:.77).normalize()
   else outward.set(side,0,0)
   open.setFromUnitVectors(down,outward)
   rotation.setFromUnitVectors(outward,upper).multiply(open)
   reach.slerpQuaternions(open,rotation,mix)
   first.quaternion.slerp(open,mix).slerp(reach,mix)
 }else{
   rotation.setFromUnitVectors(down,upper)
   first.quaternion.slerp(rotation,mix)
 }
 lower.applyQuaternion(rotation.invert())
 second.quaternion.slerp(rotation.setFromUnitVectors(down,lower),mix)
}

// A full cycle has reach, catch, pull, push and a high elbow recovery.
// In the chest frame +Y points ahead and +Z points towards the floor.
const stroke=new T.CatmullRomCurve3([
 [.242,.632,.066],[.195,.601,.175],[.128,.418,.417],[.095,.144,.498],
 [.146,-.164,.336],[.258,-.298,.072],[.409,-.004,.063],[.405,.263,.002],
 [.394,.457,-.113],[.288,.574,-.036]
].map(v=>new T.Vector3(...v)),true)
export function swimStroke(limb,phase,drive,weight){
 const {arm,fore,s}=limb
 const u=phase/tau
 stroke.getPoint(u-floor(u),dest)
 const scull=.5+.5*sin(phase)
 dest.x=s*((.494+.198*scull)*(1-drive)+drive*dest.x)
 dest.y=arm.position.y+(-.123-.057*cos(phase))*(1-drive)+drive*dest.y
 dest.z=(.139+.261*(1-scull))*(1-drive)+drive*dest.z
 axis.set(s*.85,-.37,-.57-.64*drive)
 solve(arm,fore,dest,axis,.329,weight,s)
}

// The half-metre string courses in expedition.rail are the actual targets.
// Each hand stays planted during the other hand's recovery. Reversing
// travel retraces the same trajectory without a special descent animation.
export function purchase(y,s,hand){
 const split=((s>0)===hand) ? .073 : .524
 const r=2*y-split+(hand?.235:.348)
 const course=floor(r),t=ease((r-course)/.438)
 return {height:.5*(course+t)+(hand?1.636:.227),lift:4*t*(1-t)}
}
// Traverse in staggered spans along a ledge. Local X points left,
// so a planted hand moves right relative to the body as lateral travel falls.
function traverse(v,s,rate){
 const span=.27,x=v/span+(s>0?.25:-.25)
 const t=x-floor(x),u=ease((t-.285)/.43)
 return {shift:span*(t-u),lift:4*u*(1-u)*ease(Math.abs(rate)),u,span}
}
// Radius halfway up a handhold on the fluted shaft. The mesh tapers
// from 1 to .84 over 15.3 metres, with shallow grooves between the ribs.
export function fluting(y){
 return 1.17*.98*(1-.16*min(1,max(0,(y+.1)/15.3)))
}
export function onStone(limb,hip,chest,scale,hold){
 const {y,top,distance,weight,v,mantle,curve,rail,corbel,course=y}=hold
 const {arm,fore,s,thigh,shin,foot}=limb
 // A pull-up uses one fixed pair of holds throughout the lift. Running
 // the half-metre climbing cycle here makes both feet pedal in the air.
 const hand=purchase(course,s,true),boot=purchase(course,s,false)
 const brace=ease(mantle/.24)
 hand.lift*=1-brace;boot.lift*=1-brace
 const fingers=traverse(v,s,rail?.rate||0),toe=traverse(v,-s,rail?.rate||0)
 if(rail){hand.lift=fingers.lift;boot.lift=toe.lift}
 const stone=rail?.palm?.(s*.264+fingers.shift,fingers.u,fingers.span)
 const high=rail?(stone?stone.height+.005:top-.006)+.04*hand.lift:top-.025-max(0,top-.025-hand.height)*(1-brace)
 const radius=fluting(y)
 const bendAt=(x,h)=>{
    if(corbel)return min(.41,corbelFace(h)-corbelFace(y+1.69))
    if(top>25&&!rail&&y>14.64)return (projection(y+.93)-projection(h))*ease((y-14.64)/.78)
    const level=fluting(h-1)
    return curve*(radius-sqrt(max(.001,level*level-x*x)))
 }
 // Transform a planted point through the inverse pose of the trunk.
 inverse.copy(hip.quaternion).multiply(chest.quaternion).invert()
 const x=stone?.x??s*(.264+.042*hand.lift)+fingers.shift
 dest.set(x,high-y,distance-.012+(stone?.depth??bendAt(x,high))-.118*hand.lift)
 dest.divideScalar(scale).sub(hip.position).applyQuaternion(inverse)
 // A reaching shoulder lifts with the upper arm, especially when a
 // course recedes from the one underfoot.
 arm.position.y+=weight*.067*ease((dest.distanceTo(arm.position)-.636)/.13)
 axis.set(s*.64,-1.36,-.21)
 solve(arm,fore,dest,axis,.398,weight,s,true,hold.dome)
 inverse.copy(hip.quaternion).invert()
 const plant=rail?.open?ease((mantle-(s>0?.42:.58))/.18):s>0?ease((mantle-.26)/.23):ease((mantle-.51)/.18)
 // On a bare edge the legs hang free below the stone. Let one
 // knee fold and the trailing heel swing as the hands move along it.
 const hang=rail?.open
 const sway=hang?.071*sin(v*5.31)*rail.rate:0
 const base=hang?top-(s>0?1.58:1.834)+s*sway:rail?top-1.35+.064*boot.lift:boot.height
 const tuck=hang?ease((mantle-(s>0?.023:.18))/(s>0?.353:.36)):s>0?ease((mantle-.056)/.413):ease((mantle-.19)/.466)
 const crown=hang?.192-.077*ease((mantle-.583)/.1):.109
 const ankle=max(y+.085,base+(top+crown-base)*tuck+.51*tuck*(1-tuck))
 const undercut=top>25&&!rail?ease((y-13.73)/.86)*ease((16.25-y)/.72):0
 const shoe=s*(.164+.072*boot.lift)+toe.shift*.68
 // Under the projecting stone there is no vertical face to step on.
 // Brace one leg inward, let the other swing, then catch the next lip.
 const drop=s>0?.322:.118
 const trail=hang?(s>0?.292:.455)*(1-tuck)+.241*tuck*(1-plant):0
 const depth=distance-.214-trail+bendAt(shoe,ankle-.074)-.079*boot.lift+.37*plant
 dest.set(shoe,ankle-y+(drop-ankle+y)*undercut,depth+undercut*(s>0?.26:-.27))
 dest.divideScalar(scale).sub(hip.position).applyQuaternion(inverse)
 axis.set(s*.93,.05,.98)
 solve(thigh,shin,dest,axis,.427,weight)
 inverse.copy(hip.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert()
 rotation.setFromAxisAngle(pitchAxis,.043+.223*boot.lift+trail*1.18)
 foot.quaternion.slerp(inverse.multiply(rotation),weight)
}

// Stance moves the ankle backwards at the same speed as the pavement.
// At a run the stance shortens and both shoes can leave the ground.
// A Hermite return matches the contact speed at lift-off and landing.
export function stepTarget(phase,run){
 const cycle=phase/tau-.25
 const f=cycle-floor(cycle),stance=.5-.205*run
 const travel=tau/(3.29-1.27*run)
 const span=travel*stance
 const u=min(1,f/stance),v=max(0,(f-stance)/(1-stance))
 const swing=sin(PI*v)**2
 const roll=.57*ease((u-.67)/.33)*(1-ease(v/.89))-.19*(1-ease(u/.205)+ease((v-.74)/.26))
 const z=span*(.5-u+ease(v))-travel*(1-stance)*v*(1-v)*(1-2*v)
 const y=.103*cos(roll)+max(.221*sin(roll),-.089*sin(roll))+(.121+run*.215)*swing
 return {z,y,roll}
}
const pitchAxis=new T.Vector3(1,0,0)
// Find the lowest ankle that clears each stone under the length
// of the shoe. A toe may be on a higher block than its heel.
function onTread(ground,roll){
 const {x,y,z,dx,dz,tread,gradient}=ground
 dest.z*=ground.span
 const across=x+dest.x*dz,along=z-dest.x*dx
 const lift=max(0,dest.y-.103*cos(roll)-max(.221*sin(roll),-.089*sin(roll)))
 const pitch=max(-.68,min(.65,.45*roll-.75*Math.atan(gradient)))
 const a=sin(pitch),b=cos(pitch)
 // While airborne follow the envelope of the upper corners. Making
 // the lifted foot follow every riser gives it several kicks per swing.
 const swing=ease(lift/.09)
 let ankle=-Infinity,ridge=-Infinity
 for(let i=0;i<=5;i++){
    const shoe=-.087+.061*i
    const depth=dest.z+b*shoe-.102*a
    const width=ground.edge*(i===0||i===5?.037:.063)
    const u=across+depth*dx+width*dz,v=along+depth*dz-width*dx
    const sole=shoe*a+.103*b-y
    ankle=max(ankle,tread(u,v)+sole)
    if(swing)ridge=max(ridge,ground.ramp(u,v)+sole)
 }
 dest.y=ankle+lift
 if(swing)dest.y+=swing*max(0,ridge-ankle)
 return pitch
}
export function strideLeg(limb,hip,scale,phase,run,weight,move=1,jump=0,leading=-1,flight=0,stepUp,t,ground,fall=0,rock=0){
 const {thigh,shin,foot,s}=limb
 const step=stepTarget(phase,run)
 const stride=move*(1-jump),still=(1-move)*(1-jump)
 // Swing the leading knee up and let the other leg trail, then
 // extend the front shoe to receive the weight on the way down.
 const front=s===leading
 const tuck=1-flight*flight
 const z=front?.19+.147*move+.084*tuck-.104*flight:-.155-.267*move-.134*flight
 const y=front?.195+.21*tuck+.034*flight:.237+.135*tuck-.052*flight
 let roll=step.roll*stride+jump*(front?.19+.38*flight:.67+.183*flight)
 const spread=.142*still+(.124-.047*run)*stride+.148*jump
 inverse.copy(hip.quaternion).invert()
 let plant=(1-jump)*(1-ease(move))
 if(stepUp){
   // Raise the leading shoe before it crosses the riser. Hold its
   // position in the hall while the trailing heel rolls up and follows.
   const {at,travel,up,lift,rise,finish}=stepUp
   const u=front?ease((t-.028)/.428):ease((t-.36)/.608)
   const high=front?ease(t/.31):ease((t-.28)/.43)
   const over=4*u*(1-u)
   plant=1-over
   roll=front?-.21*over:.58*ease(t/.32)*(1-ease((t-.46)/.38))
   const heel=.103*cos(roll)+max(.221*sin(roll),-.089*sin(roll))
   const floor=lift*high+(rise-lift)*ease((t-finish)/(1-finish))
   dest.set(s*(.142+.03*over),floor-up+heel+.13*over,(u-at)*travel+.021*s)
 }else dest.set(s*spread,.103*still+step.y*stride+y*jump,.021*s*still+step.z*stride+z*jump)
 if(fall){
   dest.x+=s*(.093*fall+.036*rock)
   dest.z-=front?.121*fall+.126*rock:.089*fall-.123*rock
   dest.y+=front?.123*fall+.114*rock:.062*fall-.076*rock
   roll+=front?.34*fall+.211*rock:.16*fall-.14*rock
 }
 if(ground?.tread)roll=onTread(ground,roll)
 else if(ground&&plant>0){
   const {dx,dz,sole}=ground
   const x=ground.x+dest.x*dz+dest.z*dx,z=ground.z-dest.x*dx+dest.z*dz
   const level=ground.y+dest.y-.103
   const heel=sole(x-.075*dx,z-.075*dz,level)
   const toe=sole(x+.19*dx,z+.19*dz,level)
   const pitch=max(-.66,min(.66,Math.atan2(heel-toe,.265)))
   dest.y+=plant*(max(-.155,min(.196,heel+(toe-heel)*.283-level))+.106*(1/cos(pitch)-1))
   roll+=plant*pitch
 }
 dest.divideScalar(scale).sub(hip.position).applyQuaternion(inverse)
 axis.set(.068*s,.017,1)
 solve(thigh,shin,dest,axis,.427,weight)
 inverse.copy(hip.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert()
 rotation.setFromAxisAngle(pitchAxis,roll)
 foot.quaternion.slerp(inverse.multiply(rotation),weight)
}
