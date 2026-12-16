// Follow sustained frame cadence. One shader compile or a return from a
// hidden tab should never cost the next room its fine engraved lines.
export const fullPixels=2500000
const minimum=970000
export function cadence(){
 let count=0,total=0,clear=0,settle=.55,recovery=12,sinceRaise=Infinity
 return function sample(dt,limit,pixels){
    if(dt<=0||dt>.5)return limit
    sinceRaise+=dt
    if(settle>0){settle-=dt;return limit}
    total+=Math.min(.04,dt)
    count++
    if(total<1.2)return limit
    const interval=total/count
    clear=interval<.0176?clear+total:0
    count=total=0
    if(interval>.0205&&pixels>minimum+10000){
       // Start from the actual buffer, even when the display is
       // smaller than the current cap. Keep both dimensions in step.
       const ratio=Math.max(.64,Math.min(.86,.0185/interval))
       settle=.45
       // A failed attempt to raise resolution should not repeatedly
       // alternate between two pixel sizes in a stationary view.
       recovery=sinceRaise<5?Math.min(60,recovery*2):12
       return Math.max(minimum,Math.round(pixels*ratio))
    }
    if(clear>=recovery&&limit<fullPixels){
       clear=0;settle=.45;sinceRaise=0
       return Math.min(fullPixels,Math.round(limit*1.16))
    }
    return limit
 }
}

// Opt in with ?perf=1. Measure inside the existing animation callback.
// No additional render loop, GPU readbacks, storage or network requests.
export function frameMeter(renderer,canvas){
 const panel=document.createElement('div')
 panel.style.cssText='position:fixed;top:14%;left:12px;z-index:20;padding:7px 10px;border-radius:4px;background:#10171de6;color:#fff;white-space:pre;font:12px/1.5 monospace;pointer-events:none'
 document.body.append(panel)
 renderer.info.autoReset=false
 let start=0,cpu=0,span=0
 const intervals=[]
 return {
    begin(){
       renderer.info.reset()
       start=performance.now()
    },
    end(dt){
       if(dt<=0||dt>500){intervals.length=0;cpu=span=0;return}
       intervals.push(dt)
       span+=dt
       cpu+=performance.now()-start
       const n=intervals.length
       if(span<1500)return
       intervals.sort((a,b)=>a-b)
       const slow=intervals[Math.ceil(.95*n)-1]
       const {calls,triangles}=renderer.info.render
       panel.textContent=[
          (1000*n/span).toFixed(1)+' fps   p95 '+slow.toFixed(1)+' ms',
          'JS '+(cpu/n).toFixed(1)+' ms   '+canvas.width+' × '+canvas.height,
          calls+' draws   '+(triangles/1e6).toFixed(2)+'M triangles'
       ].join('\n')
       intervals.length=0;cpu=span=0
    }
 }
}
