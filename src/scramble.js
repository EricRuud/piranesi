import {ease} from './motion.js'
const {max,min,sin,PI}=Math

// A step transfers the weight from one sole to the other. A gap calls
// for a running bound. Only the higher faces need a two-handed pull.
export function planStride(m,terrain,p,travel){
 const step=m.scramble,rise=m.end.y-m.start.y
 const profile=[]
 const summit=terrain?.summit(p,step,0,profile)??-Infinity
 const lift=max(rise,summit-m.start.y)
 const plant=lift<=.69&&travel<=1.02
 const bound=step.cross?!step.mount:!plant&&lift<=1.31&&step.lip>.59
 const pull=!plant&&!bound
 const finish=1-(m.settle??.055)
 if(bound)m.duration=max(.64+.115*lift,m.duration)
 const s={travel,rise,lift,plant,bound,pull,finish,start:.025,at:0,up:0}
 m.effort=+pull
 if(bound){
    // Use the walker's gravity for the airborne part of the stride.
    // Cap excess hang time on a long move over a crumbling edge.
    if(step.cross)m.duration=step.drop?.801:step.bend?max(1.094,travel*.31):max(.92,travel*.268)
    s.flight=.79*m.duration
    s.arc=min(3.46,max(lift+.31,7.25*s.flight*s.flight))
 }
 // Move towards a distant face before swinging the legs over its lip.
 // The first projecting stone, even in a narrow cleft, limits that reach.
 s.run=pull?max(0,(step.lip-.44)/travel):0
 for(const {at,height} of profile){
    if(height<=m.start.y)continue
    const edge=max(0,at-.02/travel)
    if(pull){s.run=min(s.run,edge);continue}
    // Invert the vertical path at each rising edge. Delay the start of
    // the stride just enough to clear every tread without snapping up.
    const h=height-m.start.y
    const a=lift+(s.arc||0)
    const pass=plant?.09+.52*inverse(h/lift):.075+.79*2*h/(a+Math.sqrt(max(0,a*a-4*s.arc*h)))
    const u=inverse(edge)
    s.start=max(s.start,(pass-u*finish)/(1-u))
 }
 // When a tall edge sits against the toe there is very little room
 // left after lifting the knee. Allow enough time for the weight shift.
 if(plant)m.duration=max(m.duration,1.5*travel/(5.6*(finish-s.start)))
 return s
}

function inverse(x){
 return .5-sin(Math.asin(1-2*max(0,min(1,x)))/3)
}

export function transfer(s,t){
 const {lift,rise,run,finish}=s
 s.at=s.pull?run*ease((t-.012)/.48)+(1-run)*ease((t-.5)/(finish-.5))
             :ease((t-s.start)/(finish-s.start))
 if(s.bound){
   const u=max(0,min(1,(t-.075)/.79))
   s.up=lift*u+s.arc*u*(1-u)
   s.air=ease(t/.23)*(1-ease((t-.66)/.26))
   s.velocity=(lift+s.arc*(1-2*u))/s.flight
 }else if(s.plant){
   s.up=lift*ease((t-.09)/.52)+.041*sin(PI*t)
 }else{
   s.up=lift*ease(t/.56)+.112*sin(PI*t)
 }
 s.up+=(rise-lift)*ease((t-finish)/(1-finish))
 return s.at
}
