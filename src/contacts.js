// A tiny bank of synthesized contacts. Each impact excites broad, lossy
// resonances. Every take has its own attack, heel/toe delay and decay.
export function contactSample(rate,kind,take){
 let seed=17378+take*5930+kind.length*581
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const palm=kind==='grip',wet=kind==='wade'||kind==='swim',swim=kind==='swim'
 const out=new Float32Array(Math.ceil(rate*(kind==='plunge'?1.16:kind==='breaker'?1.31:.53)))
 function layer(start,attack,tail,center,bandwidth,level){
   const a=Math.exp(-Math.PI*bandwidth/rate)
   const b=2*a*Math.cos(2*Math.PI*center/rate)
   let x=0,y=0,energy=0
   const first=Math.round(start*rate)
   const data=new Float32Array(Math.min(out.length-first,Math.ceil(rate*tail*10)))
   const rise=Math.exp(-1/(rate*attack)),decay=Math.exp(-1/(rate*tail))
   let ramp=1,ring=1
   for(let j=0;j<data.length;j++){
     const v=random()*2-1+b*x-a*a*y
     y=x;x=v
     data[j]=(1-ramp)*ring*v
     ramp*=rise;ring*=decay
     energy+=data[j]*data[j]
   }
   const gain=level*Math.sqrt(.1*rate/Math.max(energy,.000001))
   for(let j=0;j<data.length;j++)out[first+j]+=gain*data[j]
 }
 const pitch=.84+.27*random(),tail=.061+.041*random(),roll=.043+.044*random()
 if(kind==='breaker'){
   // Pressure against the ribs, a breaking sheet over the ears, then
   // the softer, delayed hiss of the surface being uncovered again.
   layer(0,.022,.201,pitch*74,74,.026)
   layer(.028,.046,.148,pitch*194,144,.019)
   layer(.031,.031,.114,pitch*1022,977,.012)
   layer(.11,.088,.221,pitch*319,244,.018)
   layer(.32,.118,.216,pitch*1653,1681,.007)
   for(let i=0;i<21;i++){
      const t=.14+random()*.529,f=(419+1518*random()**2)*(.77+t)
      layer(t,.004,.029+random()*.021,f,.28*f,.0023*random())
   }
 }else if(kind==='plunge'){
   // Deep initial displacement, then the collapse of the cavity.
   // Smaller bubbles trail off after the body is back at the surface.
   layer(0,.005,.125,pitch*84,79,.031)
   layer(.011,.015,.16,pitch*214,152,.022)
   layer(.029,.019,.138,pitch*1362,1531,.012)
   layer(.09,.032,.209,pitch*452,359,.014)
   for(let i=0;i<38;i++){
     const t=.065+.76*random()**1.6
     const f=(396+2160*random()**2)*(.69+t)
     layer(t,.002+.007*random(),.011+.027*random(),f,.14*f,.0036*(1-t)*random())
   }
 }else if(kind==='catch'){
   // The fingers find purchase, then the second palm and the
   // weight of the body settle against a broad, hollow stone.
   layer(0,.004,.041,pitch*435,322,.0085)
   layer(.003,.009,.088,pitch*219,151,.014)
   layer(.009,.008,.052,pitch*1090,751,.0042)
   layer(roll*.77,.014,.104,pitch*106,66,.021)
   layer(roll,.011,.084,pitch*311,218,.0065)
 }else if(kind==='scrape'){
   layer(0,.012,.063,pitch*328,265,.0091)
   layer(.011,.015,.057,pitch*787,636,.0062)
   for(let i=0;i<8;i++){
      layer(.003+.074*random(),.003,.014,pitch*(760+1030*random()),534,.0015*random())
   }
 }else if(!swim){
   layer(0,.009,tail,pitch*(palm?213:91),palm?152:62,palm?.0125:.016)
   layer(.007,.011,.049,173*pitch,105,palm?.005:.007)
   layer(roll,.016,.057,322*pitch,277,palm?.002:.003)
   if(palm)layer(.016,.009,.049,588*pitch,502,.0033)
   if(!palm&&!wet)layer(roll+.017,.014,.044,603*pitch,517,.0015*random())
 }
 if(wet){
   if(swim){
      // A cupped palm displaces water before the trailing bubbles.
      layer(.004,.016,.127,136*pitch,115,.011)
      layer(roll,.011,.066,648*pitch,265,.0053)
   }
   layer(0,.021,.096,370*pitch,274,.012)
   layer(.012,.022,.079,1081*pitch,1061,.0042)
   for(let i=0;i<5;i++)layer(.024+.153*random(),.004,.019,765+1807*random(),252,.00094*random())
 }
 for(let j=0;j<rate*.035;j++)out[out.length-1-j]*=j/(rate*.035)
 return out
}

// Keep contact timing in audio seconds, independent of the frame rate.
export function contactVoice(){
 let rest=0,hand=0,sameHand=0,stroke=0
 return function voice(t,{water,s,grip,swimming,plunge,sound,breaker}){
   const kind=sound||(breaker?'breaker':plunge?'plunge':grip?'grip':swimming?'swim':water?'wade':'walk')
   // At a sprint two hands can land within a tenth of a second.
   // Give the first catch room to die away, then bring out the
   // opposite hand. A fixed interval alone favours one side.
   if(kind==='grip'){
      if(t<rest||hand===s&&t<sameHand)return
      hand=s;sameHand=t+.415
   }else if(kind==='scrape'&&t<rest)return
   if(kind==='swim'&&t<stroke)return
   if(kind==='breaker')stroke=t+.46
   else if(kind==='swim'||plunge)stroke=t+.19
   rest=t+(kind==='catch'?.182:kind==='grip'?.142:.06)
   return kind
 }
}
