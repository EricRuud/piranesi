// Numerical core shared by live playback and the seek worker. Keep
// this function self-contained so the offline file needs no imports
// inside the worker, which cannot see the document's import map.
export function shallow({width,size,dt,intervals,levels,eastOnly,confluence,highSill},checkpoint){
 const {sin,cos,exp,min,max,abs,floor}=Math
 const radius=width/2,dx=width/size,n=size*size
 const coord=i=>(i+.5)*dx-radius
 const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
 const field=()=>new Float32Array(n)
 const buffer=()=>({h:field(),x:field(),z:field(),air:field()})
 // Incoming head in metres above the astronomical tide, measured a few
 // metres upstream. The leading surge has a steeper nose than its tail.
 function pulse(d){
  const r=d<0?d*.88:d*.36
  return exp(-r*r)+ease(d/2.1)*exp(-max(d,0)*.145)*(.24+.17*cos(1.88*d))
 }
 function inlet(t,side,lateral){
  const q=lateral,west=side===0,east=side===1,north=side===2
  // In the meeting hall the swell from the south-west runs into the
  // northern wave. Water comes back across the sill after the crest.
  const power=west?1.19:east?.46:north?2.27:1.35
  const start=west?84:east?54:north?108.5:107.5
  const speed=west?5.84:east?4.54:north?8.65:6.45
  const d=(t-start)*speed+(radius-24)-dx*.5
  const shape=d+.33*sin(q*.82+.17*d)+.17*cos(q*1.58-.23*d)
  const teeth=1+.09*sin(1.43*q+.31*d)+.064*cos(3.17*q-.12*d)
  const train=west?ease((t-85)/5)*ease((112-t)/7):north?ease((t-109)/3)*ease((132-t)/9):0
  let head=power*pulse(shape)*teeth
  if(side===3)head+=1.82*pulse(shape-15*speed)
  if(east)head+=.225*ease(d/2)*ease((65-t)/6)
  if(train){
     const wave=(t-start)*speed
     head+=train*(west?.22:.39)*(sin(.75*wave+.53*sin(.44*q+t))+.37*sin(1.07*wave-.62*q)+.18*cos(1.75*wave+q))
  }
  return head*(1-ease((abs(q)-6.8)/5.5))
 }
 const edge=field()
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const d=min(i,j,size-i-1,size-j-1)
  edge[j*size+i]=1-.068*ease((5-d)/5)
 }
 const borders=Array.from({length:4},(_,s)=>Array.from({length:size},(_,i)=>s<2?i*size+(s?size-1:0):i+(s===3?n-size:0)))

 // Keep a short history of wall impacts for deterministic airborne
 // spray. A hashed maximum per slot bounds even a hall-wide collision.
 const strikes=checkpoint?.strikes||new Float32Array(48*64*7)
 const crests=checkpoint?.crests||new Float32Array(20*32*7)
 const solid=checkpoint?.solid||new Uint8Array(n)
 const pool=checkpoint?.pool||field()
 const sill=field(),banks=new Int32Array(n)
 let count=0
 let prev=checkpoint?.prev||buffer(),next=checkpoint?.next||buffer(),step=checkpoint?.step??-1
 function mask(height){
    solid.fill(0);sill.fill(0);count=0
    const y=max(.13,height)
    for(let k=0;k<intervals.length;k+=3){
       const p=intervals[k]
       if(y>=intervals[k+1]&&y<=intervals[k+2]){
          solid[p]=1;sill[p]=max(.001,intervals[k+2]-height)
          if(sill[p]<9||pool[p])banks[count++]=p
       }
    }
 }
 // Broad-crested weir flux across a submerged lip. An outgoing face
 // can spend at most one quarter of the available depth in a step.
 // Pool stores the depth on the stone, never its height above sea level.
 function spill(i,j,h,speed){
    const lip=max(sill[i],sill[j])
    const a=(solid[i]?pool[i]+sill[i]:h[i])-lip
    const b=(solid[j]?pool[j]+sill[j]:h[j])-lip
    if(a<=0&&b<=0)return 0
    const head=max(a,b)
    const flow=min(1.705*Math.sqrt(head),dx/(4*dt))
    return flow*(max(0,a)-max(0,b))/speed
 }
 function advance(t){
    mask(levels[step])
    // Staggered pressure waves on a prescribed, time-varying mean
    // depth. The gravity Courant number stays below 1/sqrt(2).
    // The face currents also advect momentum around obstructions.
    const speed=t<76?4.54:5.84+2.81*ease((t-105)/3)
    const k=speed*dt/dx,drag=1-dt*.086
    // The staggered flux is in metres of head. g/c converts it
    // back to the surface current for transport of entrained air.
    const flow=9.81/speed,drift=flow*dt/dx
    const bank=(step%48)*64*7
    const {h:a,x:u,z:v,air:old}=prev,{h:b,x:fx,z:fz,air}=next
    // A dropping tide may uncover the underside of a shelf. Only its
    // actual water volume falls back into the free surface. Resolve
    // this before reading either neighbour, independent of scan order.
    for(let i=0;i<n;i++)if(pool[i]&&!solid[i]){a[i]=pool[i];pool[i]=0}
    for(let i=0;i<n;i++){
       // Entrained air dissipates momentum, not volume. Damping
       // the local height alone creates water in the troughs.
       if(solid[i]){fx[i]=fz[i]=0;continue}
       const col=i%size
       let x=u[i],z=v[i]
       if(abs(x)+abs(z)>.025&&col>0&&col<size-1&&i>=size&&i<n-size){
           // Upwind transport on the two offset grids. Interpolate the
           // transverse current only from faces on the incoming side.
           // Limit its combined Courant number at the steepest front.
           const south=.5*(v[i]+v[i+1]),north=.5*(v[i-size]+v[i-size+1])
           const east=.5*(u[i]+u[i+size]),west=.5*(u[i-1]+u[i+size-1])
           const ax=abs(x),az=abs(z)
           const tx=max(0,north),bx=max(0,-south)
           const lz=max(0,west),rz=max(0,-east)
           const sx=ax+tx+bx,sz=az+lz+rz
           x+=min(drift*.65,.107/(.002+sx))*(ax*u[i+(x>0?-1:1)]+tx*u[i-size]+bx*u[i+size]-sx*x)
           z+=min(drift*.65,.107/(.002+sz))*(az*v[i+(z>0?-size:size)]+lz*v[i-1]+rz*v[i+1]-sz*z)
       }
       fx[i]=col<size-1&&!solid[i+1]?edge[i]*((drag-.058*dt*(old[i]+old[i+1]))*x+k*(a[i]-a[i+1])):0
       fz[i]=i<n-size&&!solid[i+size]?edge[i]*((drag-.058*dt*(old[i]+old[i+size]))*z+k*(a[i]-a[i+size])):0
    }
    // Use one shared face for both sides of the sill so the pool gains
    // precisely what the incident sheet loses, even on an oblique step.
    for(let j=0;j<count;j++){
       const i=banks[j],col=i%size
       if(col&&(!solid[i-1]||sill[i-1]>=9))fx[i-1]=spill(i-1,i,a,speed)
       if(col<size-1)fx[i]=spill(i,i+1,a,speed)
       if(i>=size&&(!solid[i-size]||sill[i-size]>=9))fz[i-size]=spill(i-size,i,a,speed)
       if(i<n-size)fz[i]=spill(i,i+size,a,speed)
    }
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
       const p=j*size+i
       const west=i?fx[p-1]:0,north=j?fz[p-size]:0
       const flowX=west-fx[p],flowZ=north-fz[p]
       // Closed faces carry no flux. A steep head travelling into a
       // wall piles up there, reflects, and aerates the return flow.
       const compression=k*(flowX+flowZ)
       if(solid[p]){
          const water=max(0,pool[p]+compression)
          // A millimetre film drains away through the joints.
          pool[p]=water<.0001?0:water*.998
          // Keep the remaining volume in a perched puddle, but don't
          // stretch a centimetre of water into a several-metre spike
          // connecting the capital to the receding surface below.
          b[p]=pool[p]+min(sill[p],pool[p]*18)
          air[p]=pool[p]?min(1,.941*old[p]+1.79*abs(compression)):0
          continue
       }
       const east=fx[p],south=fz[p]
       const velocity=abs(east+west)+abs(south+north)
       const inside=i>0&&i<size-1&&j>0&&j<size-1
       let impact=0
       if(inside&&(solid[p+1]||solid[p-1]||solid[p-size]||solid[p+size])){
          // Only momentum directed INTO a closed face is arrested.
          // Tangential water keeps sliding along the obstruction.
          const nx=solid[p+1]&&west>0?-1:solid[p-1]&&east<0?1:0
          const nz=solid[p+size]&&north>0?-1:solid[p-size]&&south<0?1:0
          const stop=-nx*(east+west)-nz*(north+south)
          impact=k*stop+max(0,compression)*.45
          if(stop>.057&&a[p]+levels[step]>.012){
             const power=flow*stop+max(0,compression)*1.43
             const r=(Math.imul(p,0x9e3779b9)+Math.imul(step,0x85ebca6b))>>>0
             const slot=bank+((r>>>25^r>>>15^r)&63)*7
             if(power>.23&&(strikes[slot]!==step||power>strikes[slot+4])){
                strikes[slot]=step;strikes[slot+1]=p
                strikes[slot+2]=nx;strikes[slot+3]=nz
                strikes[slot+4]=power
                strikes[slot+5]=levels[step]+a[p]+.62*compression
                strikes[slot+6]=.5*flow*((east+west)*nz-(south+north)*nx)
             }
          }
       }
       // The forward lip sheds water when it outruns support from the
       // sheet ahead. Look down the actual current, including reflections.
       // Flat, fast water and the lee face of a wave cannot launch spray.
       if(a[p]>.24&&velocity>.51&&inside&&impact===0){
          const x=east+west,z=south+north
          const d=abs(x)>abs(z)?(x>0?1:-1):(z>0?size:-size)
          const drop=a[p]-a[p+d]
          if(!solid[p+d]&&!solid[p-d]&&drop>dx*.235&&a[p-d]<a[p]+.47*drop){
             const energy=(drop/dx-.16)*a[p]*(.41+.081*velocity)
             if(energy>.102&&a[p]+levels[step]>.02){
                const key=Math.imul(p^(step*43),0x9e3779b9)
                const slot=((step%20)*32+((key>>>15^key>>>24^key)&31))*7
                if(crests[slot]!==step||energy>crests[slot+4]){
                   const velocityScale=speed/Math.sqrt(x*x+z*z)
                   crests[slot]=step;crests[slot+1]=p
                   crests[slot+2]=x*velocityScale;crests[slot+3]=z*velocityScale
                   crests[slot+4]=energy
                   crests[slot+5]=levels[step]+a[p]+.52*compression
                   crests[slot+6]=max(0,(levels[step]-levels[step-1])/dt)
                }
             }
          }
       }
       // Upwind donor cells transport foam, with zero transfer at a
       // closed face. Limit only the transported fraction at violent
       // impacts, where the white water is replenished locally.
       let bubbles=old[p]
       if(inside&&velocity>.002){
          const w=max(0,west),e=max(0,-east),n0=max(0,north),s=max(0,-south)
          const sum=w+e+n0+s
          const flux=w*old[p-1]+e*old[p+1]+n0*old[p-size]+s*old[p+size]
          bubbles+=min(drift,.87/max(.01,sum))*(flux-sum*bubbles)
       }
       const foam=max(0,compression-.116)*.46+max(0,velocity-2.1)*.012+impact*.69
       air[p]=min(1,bubbles*.965+foam)
       if(air[p]<.00005)air[p]=0
       // Filter sub-cell ringing without smearing a wave through stone.
       const mix=.027
       let level=a[p]+compression
       if(inside){
          level+=mix*((solid[p+1]?0:a[p+1]-a[p])+(solid[p-1]?0:a[p-1]-a[p])+
               (solid[p+size]?0:a[p+size]-a[p])+(solid[p-size]?0:a[p-size]-a[p]))
       }
       b[p]=edge[p]*level*(1-dt*.014)
    }
    // Expose wet shelves to buoyancy and spray only after solving
    // every face. The next step rebuilds the stone mask independently.
    for(let j=0;j<count;j++)if(pool[banks[j]]>max(.004,sill[banks[j]]/18))solid[banks[j]]=0
    // Prescribe incoming characteristics outside each doorway, absorbing
    // outgoing waves in the apron so they never wrap at an atlas seam.
    for(let s=0;s<(confluence?4:3);s++){
       if(highSill&&s<2)continue
       if(t<76?s!==1:s===1)continue
       if(s===2&&t<107)continue
       // The moonlit hall has only one open door. It receives the
       // returning tide through that door rather than its sealed walls.
       const face=eastOnly?1:s
       for(let i=0;i<size;i++){
          const p=borders[face][i]
          if(!solid[p]){
             const incident=inlet(t,s,coord(i))*(s===0?2.73:s===1?2.52:2.81)
             b[p]=eastOnly&&s===2?b[p]+incident:incident
          }
       }
    }
  }
 function reset(start){
    for(const state of [prev,next])for(const f of Object.values(state))f.fill(0)
    solid.fill(0);pool.fill(0);strikes.fill(0);crests.fill(0);step=start
  }
 function run(start,end){
   if(step<start||step>end)reset(start)
   while(step<end){
     const swap=prev;prev=next;next=swap
     advance(++step*dt)
   }
   return {prev,next,solid,step,strikes,crests,pool}
 }
 return run
}
