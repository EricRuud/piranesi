// A tiny bank of synthesized contacts. Each impact excites broad, lossy
// resonances. Every take has its own attack, heel/toe delay and decay.
export function contactSample(rate,kind,take){
 let seed=17378+take*5930+kind.length*581
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const palm=kind==='grip',wet=kind==='wade'||kind==='swim',swim=kind==='swim'
 const out=new Float32Array(Math.ceil(rate*(kind==='plunge'?1.16:.53)))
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
 if(kind==='plunge'){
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
 }else if(!swim){
   layer(0,.009,tail,pitch*(palm?186:91),palm?98:62,palm?.009:.016)
   layer(.007,.011,.049,173*pitch,105,palm?.005:.007)
   layer(roll,.016,.057,322*pitch,277,palm?.002:.003)
   if(!palm&&!wet)layer(roll+.017,.014,.044,603*pitch,517,.0015*random())
 }
 if(wet){
   layer(0,.021,.096,370*pitch,274,.012)
   layer(.012,.022,.079,1081*pitch,1061,.0042)
   for(let i=0;i<5;i++)layer(.024+.153*random(),.004,.019,765+1807*random(),252,.00094*random())
 }
 for(let j=0;j<rate*.035;j++)out[out.length-1-j]*=j/(rate*.035)
 return out
}
