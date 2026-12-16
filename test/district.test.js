import {test} from 'node:test'
import assert from 'node:assert/strict'
import {atlas,hall,address,cycle,span,tide} from '../src/atlas.js'
import {nave,district,highRoad,flight,flightPoint,stepHeight,wonders,wonder,lakes,riverX} from '../src/district.js'
import {rise,plan,stone,slabGap} from '../src/vertical.js'
import {reservoir,transit,fallTime,waterAt} from '../src/river.js'
import {notebook} from '../src/notebook.js'
import {survey} from '../src/sketchbook.js'
import {provisions,refuge} from '../src/provisions.js'

function memory(){
 const data=new Map()
 return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
}
test('sixteen outer stairs surround nine open bays clear of the named atlas',()=>{
 assert.ok(atlas.every(h=>!district(h.x,h.z)))
 const courts=new Set()
 let spirals=0
 for(let x=-7;x<=-3;x++)for(let z=-7;z<=-3;z++){
    const h=hall(x,z)
    courts.add(h.name)
    assert.equal(plan(h).spiral,!nave(x,z))
    if(plan(h).spiral)spirals++
 }
 assert.equal(courts.size,25)
 assert.equal(spirals,16)
 assert.equal(new Set(wonders.map(w=>w[3])).size,9)
 for(const [x,z,n,name,note] of wonders){
    const h=hall(x,z,n)
    assert.equal(h.name,name)
    assert.equal(wonder(h)[4],note)
    assert.ok(!wonder(hall(x,z,n+1000)))
 }
})
test('every zigzag has matching endpoints across the nave and a landing at each end',()=>{
 for(let n=-55;n<=55;n++){
    if(highRoad(n)||n>=8&&n<=11)continue
    const even=n%2===0,rows=[]
    for(let i=-6;i<=-4;i++)for(let j=-6;j<=-4;j++){
       const h=even?hall(j,i,n):hall(i,j,n)
       const b=plan(h).slabs.find(s=>s.width>48)
       if(b)rows.push({b,h})
    }
    assert.equal(rows.length,3)
    for(const {b,h} of rows){
       for(const side of [-1,1]){
          const x=side*b.c*(b.width-.03)/2,z=-side*b.s*(b.width-.03)/2
          const next=hall(h.x+(even?side:0),h.z+(even?0:side),n)
          assert.ok(plan(next).slabs.some(s=>slabGap(s,x+(h.x-next.x)*span,z+(h.z-next.z)*span)<.001),address(h))
       }
    }
 }
})
test('all six hundred suspended treads meet their shared landings',()=>{
 for(const x of [-4,-6])for(let n=7;n<12;n++){
    const h=hall(x,x,n),f=flight(h)
    for(let j=0;j<60;j++){
       const p=flightPoint(f,-.25-j/2)
       assert.ok(Math.abs(stepHeight(f,p.x)-p.y)<.101)
       assert.equal(stone(h,p.x,p.z,p.y).floor,stepHeight(f,p.x))
    }
    for(let j=0;j<=10;j++){
       const z=(x+5)*(8+.5*j)
       assert.equal(stone(h,f.dir*16.38,z,(n+1)*rise).floor,(n+1)*rise)
    }
 }
})
test('a pressure pulse crosses each sill, channel and fall in order and repeats smoothly',()=>{
 assert.equal(reservoir(0,14).flow,0)
 assert.ok(reservoir(0,90).flow>4)
 assert.equal(reservoir(2,120).flow,0)
 assert.ok(reservoir(2,138).flow>3)
 for(let j=0;j<3;j++)for(let k=-10;k<cycle*10;k++){
    const t=k/10,p=reservoir(j,t)
    assert.ok(Math.abs(p.flow-reservoir(j,t+transit).spill)<1e-8)
    assert.ok(Math.abs(p.flow-reservoir(j,t+transit+fallTime).landing)<1e-8)
    assert.ok(Math.abs(p.height-reservoir(j,t+cycle).height)<1e-8)
    assert.ok(Math.abs(p.height-reservoir(j,t+.1).height)<.15)
 }
})
test('the high pools have a local surface only inside their walls and above their bed',()=>{
 for(const [i,l] of lakes.entries()){
    const h=hall(-7,l.z,l.n),p={x:h.x*span+riverX,z:h.z*span-9,y:l.n*rise+1}
    assert.equal(waterAt(14,h,p).height,reservoir(i,14).height)
    for(const shift of [{y:p.y-2},{x:p.x+6.1},{z:p.z-8.1}]){
       assert.equal(waterAt(14,h,{...p,...shift}).height,tide(14).height)
    }
 }
})
test('the field book remembers actual crossings, discoveries and chalk in plan and section',()=>{
 const disk=memory(),notes=notebook(disk)
 const a=hall(-4,-5,7),b=hall(-5,-5,7),c=hall(-5,-5,8),d=hall(-5,-4,7)
 notes.visit(a);notes.visit(b,a);notes.visit(a,b);notes.visit(c,b);notes.visit(d)
 notes.mark(b,{x:1,y:84,z:0,yaw:0})
 const saved=notebook(disk),pages=saved.entries(),id=address(b)
 assert.equal(saved.sign(b).x,1)
 const flat=survey(pages,id),cut=survey(pages,id,true)
 assert.deepEqual(flat.get(address(a)).links,[id])
 assert.equal(flat.get(address(d)).links,undefined)
 assert.ok(flat.get(id).unique&&flat.get(id).note)
 assert.ok(flat.has(address(d))&&!cut.has(address(d)))
 assert.ok(!flat.has(address(c))&&cut.get(address(c)).v<cut.get(id).v)
 assert.deepEqual(cut.get(id).links,[address(c)])
})
test('only survival spends supplies and the next visit starts free with the same bag',()=>{
 const disk=memory(),bag=provisions(disk),sea={height:0},h=hall(-7,-3)
 const boots={foot:{x:h.x*span+10,y:0,z:h.z*span+21.65},active:true,speed:0,swim:false}
 const act=k=>bag.act(k,h,boots,sea),tick=t=>bag.tick(t,h,boots,sea)
 const initial={...bag.stock}
 bag.lamp();tick(600)
 assert.ok(!bag.enabled&&bag.lit)
 assert.deepEqual(bag.stock,initial)
 act('mode');tick(242)
 assert.ok(!bag.lit&&!bag.stock.oil)
 act('cast');boots.speed=1;tick(1)
 assert.ok(!bag.fishing&&bag.stock.food===2)
 boots.speed=0;act('cast');tick(5)
 assert.equal(bag.stock.food,3)
 act('gather');act('gather')
 assert.equal(bag.stock.wrack,1)
 tick(23);act('gather');bag.stock.line--;act('braid')
 assert.equal(bag.stock.wrack,0)
 assert.equal(bag.stock.line,3)
 tick(1200);assert.ok(!bag.canRun)
 act('meal');assert.ok(bag.canRun)
 const again=provisions(disk)
 assert.ok(!again.enabled)
 assert.deepEqual(again.stock,bag.stock)
 assert.ok(refuge(h,boots.foot))
 sea.height=-2;act('rest')
 assert.equal(bag.stock.energy,100)
 assert.equal(bag.stock.oil,240)
 assert.equal(bag.stock.food,5)
})
