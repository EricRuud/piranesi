import {span} from './atlas.js'
import {western,reach} from './reaches.js'
import {highRoad} from './district.js'
import {rise} from './vertical.js'
const {min,max,hypot,abs,round}=Math
const key='the-house.provisions.v1'
const capacity={food:5,oil:240,line:3,energy:100,wrack:3}
export function refuge(h,p){
 const x=p.x-h.x*span,z=p.z-h.z*span
 if(h.kind==='bed')return hypot(x+9,z-16)<4.6&&p.y<1
 const west=western(h.x,h.z)&&reach(h.x,h.z,h.storey)
 const corner=west?abs(west.u)===3&&abs(west.v)===3&&west.main:
    abs(h.x+5)===2&&abs(h.z+5)===2&&highRoad(h.storey)
 return corner&&
   abs(p.y-h.storey*rise)<.32&&hypot(x-10,z-21.65)<3.21
}
export function provisions(storage){
 const stock={...capacity,food:2,wrack:0}
 let float
 let enabled=false,lit=false,spent=0,lastCast=0,cast=0,dry=0,anchor=null,message='',notice=0
 try{
    storage??=globalThis.window?.localStorage
    const old=JSON.parse(storage?.getItem(key)||'{}')
    for(const k in stock)if(Number.isFinite(old[k])){
       const amount=min(capacity[k],max(0,old[k]))
       stock[k]=k==='oil'||k==='energy'?amount:Math.floor(amount)
    }
 }catch{}
 function save(){
    try{storage?.setItem(key,JSON.stringify(stock))}catch{}
    spent=0
 }
 function say(text){message=text;notice=5;return text}
 function cancel(){anchor=null;cast=0;notice=0}
 function lamp(on=!lit){
    lit=on&&(!enabled||stock.oil>0)
    if(on&&!lit)return say('The lamp is dry. Find a refuge.')
    return say(lit?'I lit the lamp.':'I put the lamp out.')
 }
 function act(action,h,walker,w){
    const p=walker.foot
    if(action==='mode'){
       enabled=!enabled;cancel()
       if(enabled&&!stock.oil)lit=false
       save()
       return say(enabled?'I shall keep an account of my provisions.':'Free exploration. My supplies are put away.')
    }
    if(action==='lamp')return lamp()
    if(!enabled||!walker.active)return say('Go on foot to use your supplies.')
    const wet=w.height>-8&&p.y<=w.height+.19&&p.y>=w.height-2.35
    const steady=!walker.jump&&!walker.stairs&&!walker.grip&&!walker.mantle&&!walker.slide
    if(action==='meal'){
       if(!stock.food)return say('The bag is empty. Try fishing or gather seaweed.')
       if(stock.energy>96)return say('I am quite full.')
       stock.food--;stock.energy=min(100,stock.energy+47)
       say('I ate a small meal and rested.')
    }else if(action==='cast'){
       if(!wet||!steady)return say('Wade in or tread water near the surface.')
       if(stock.food>=capacity.food)return say('The bag is full.')
       if(lastCast>0)return say('Let the shoal settle a little longer.')
       if(anchor)return say('Gather up the tied line first.')
       float={x:p.x,z:p.z,angle:(walker.heading||0)-.19}
       cast=5
       return say('The line is out. Keep still for five seconds.')
    }else if(action==='gather'){
       if(!wet||!steady||w.sea||h.kind==='lake')return say('Look for wrack in the shallows of the sea.')
       if(dry>0)return say('The next bundle needs time to wash in.')
       if(stock.wrack>=3)return say('I cannot carry another bundle.')
       stock.wrack++;dry=22
       say('A bundle of salt weed to eat or braid into cord.')
    }else if(action==='braid'){
       if(stock.line>=capacity.line)return say('All the coils are sound.')
       if(stock.wrack<2)return say('Two bundles will make a line.')
       stock.wrack-=2;stock.line++;say('I plaited a fresh length of line.')
    }else if(action==='eat'){
       if(!stock.wrack||stock.energy>96)return say(stock.wrack?'I am quite full.':'There is no wrack in the bag.')
       stock.wrack--;stock.energy=min(100,stock.energy+23);say('The weed tasted of salt.')
    }else if(action==='belay'){
       if(cast>0)return say('Wait until the float is in.')
       if(anchor){anchor=null;return say('I gathered up the line.')}
       if(!steady||walker.swim||h.kind!=='lantern')return say('Stand on a dry landing in the spiral courts.')
       if(!stock.line)return say('Braid a coil or return to a refuge.')
       anchor={x:p.x,y:p.y,z:p.z,bay:h.x,row:h.z}
       return say('The line is tied. Stay within eight metres.')
    }else if(action==='rest'){
       if(!steady||!refuge(h,p)||walker.swim)return say('Rest by the sleeping bag or a carved sun in a corner court.')
       Object.assign(stock,capacity,{wrack:stock.wrack})
       cancel();say('I have eaten. My lamp and bag are full.')
    }
    save()
    return message
 }
 function tick(dt,h,walker,w){
    if(!enabled||dt<=0||!walker.active)return
    const p=walker.foot
    spent+=dt;notice-=dt;lastCast-=dt;dry-=dt
    const before=stock.energy
    stock.energy=max(0,before-dt*(.067+.031*walker.speed+(walker.grip||walker.swim?.12:0)))
    if(before>15&&stock.energy<=15)say('I need to eat before I can hurry again.')
    if(lit){
       stock.oil=max(0,stock.oil-dt)
       if(!stock.oil){lit=false;say('The lamp went out.');save()}
    }
    if(cast>0){
       cast-=dt
       if(walker.speed>.6||walker.jump||abs(p.y-w.height)>2.35){
          cast=0;say('The fish slipped away.')
       }else if(cast<=0){
          stock.food=min(5,stock.food+1);lastCast=18;save();say('I caught a silver fish.')
       }
    }
    if(anchor){
       if(h.x!==anchor.bay||h.z!==anchor.row||hypot(anchor.x-p.x,anchor.z-p.z)>8||p.y>anchor.y+1||walker.swim){
          anchor=null;say('I gathered up the line.')
       }else if(walker.jump&&walker.velocity<0&&p.y<anchor.y-2.24&&walker.reel(anchor)){
          anchor=null;stock.line--;save();say('The line held.')
       }
    }
    if(spent>=5)save()
 }
 function inventory(){
    return ['Strength '+round(stock.energy)+'%',stock.food+' meals',stock.wrack+' wrack',
       Math.ceil(stock.oil)+' s oil',stock.line+' coils'].join(' · ')
 }
 return {stock,tick,act,lamp,cancel,save,inventory,get fishing(){return cast>0},get float(){return float},get remaining(){return max(0,cast)},get anchor(){return anchor},get enabled(){return enabled},
    get lit(){return lit},get canRun(){return !enabled||stock.energy>15},
    get caption(){return notice>0?message:anchor?'Line secured':inventory()}}
}
