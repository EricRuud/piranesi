// Key releases and pointer releases belong to their own device. In
// particular, lifting a thumb from Sprint must not release either Shift.
export function controlsState(){
 const keys=new Set(),buttons=new Map(),shifted=new Set()
 const stick={x:0,y:0}
 let drag,thumb
 function has(code){
    if(keys.has(code)||code==='ShiftLeft'&&shifted.size)return true
    for(const button of buttons.values())if(button===code)return true
    return false
 }
 // A key chord can arrive with the modifier flag already set, without
 // a separate Shift keydown. Scope it to that movement key only.
 function add(code,shift){
    keys.add(code)
    if(shift&&/^Key[WASD]$/.test(code))shifted.add(code)
 }
 function lift(code){
    if(code==='ShiftLeft'||code==='ShiftRight')shifted.clear()
    shifted.delete(code)
    keys.delete(code)
 }
 function cancel(code){
    lift(code)
    for(const [id,button] of buttons)if(button===code)buttons.delete(id)
 }
 function centre(){
    if(thumb)thumb.knob.style.transform=''
    stick.x=stick.y=0
    thumb=null
 }
 function clear(){
    keys.clear();shifted.clear()
    buttons.clear()
    drag=null
    centre()
 }
 function finish(element,end){
    element.onpointerup=element.onpointercancel=element.onlostpointercapture=end
 }
 function look(canvas,start,move){
    canvas.onpointerdown=e=>{
       if(drag||!start())return
       canvas.setPointerCapture(e.pointerId)
       drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    }
    canvas.onpointermove=e=>{
       if(e.pointerId!==drag?.id||!drag)return
       const x=e.clientX-drag.x,y=e.clientY-drag.y
       if(x||y)move(x,y)
       drag.x=e.clientX;drag.y=e.clientY
    }
    finish(canvas,e=>{if(e.pointerId===drag?.id)drag=null})
 }
 function pad(element,start){
    element.onpointerdown=e=>{
       if(thumb)return
       start()
       element.setPointerCapture(e.pointerId)
       thumb={id:e.pointerId,knob:element.firstElementChild}
       element.onpointermove(e)
    }
    element.onpointermove=e=>{
       if(!thumb||e.pointerId!==thumb.id)return
       const r=element.getBoundingClientRect()
       const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
       const d=Math.hypot(x,y),range=Math.min(r.width,r.height)*.4
       // A small neutral area lets the thumb rest without slipping
       // off a ledge. Keep the full circle within the rim of the pad.
       const strength=d&&Math.min(1,Math.max(0,(d/range-.14)/.86))/d
       stick.x=x*strength;stick.y=y*strength
       const arm=range*.8
       thumb.knob.style.transform='translate('+stick.x*arm+'px,'+stick.y*arm+'px)'
    }
    finish(element,e=>{if(e.pointerId===thumb?.id)centre()})
 }
 function button(element,code,press){
    element.onpointerdown=e=>{
       element.setPointerCapture(e.pointerId)
       buttons.set(e.pointerId,code)
       press()
    }
    finish(element,e=>{
       if(buttons.get(e.pointerId)===code)buttons.delete(e.pointerId)
    })
 }
 return {has,add,lift,cancel,clear,stick,look,pad,button}
}
