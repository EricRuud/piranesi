import * as T from '../vendor/three.module.min.js'
import {stem} from './botany.js'
import {Surface,blend,profile,clamp} from './natural.js'
import {materials as M} from './light.js'
const {sin,cos,PI}=Math
const pearl=[1.,.976,.896],ash=[.682,.693,.718],slate=[.201,.221,.243]
const black=[.071,.074,.092],eye=[.012,.014,.018],rose=[.866,.489,.372]
const cache=new Map()
function lathe(g,rows,color,along=20,around=16,mark=-1){
 const start=rows[0][0],end=rows[rows.length-1][0]
 g.grid(along,around,(u,t)=>{
   const z=start+(end-start)*t,a=2*PI*u
   const [width,height,cy]=profile(rows,z)
   const tint=typeof color==='function'?color(cos(a),sin(a),z):color
   return [[width*cos(a),cy+height*sin(a),z],tint,[mark,t]]
 },true)
}
// Curved, waisted vanes with an incised midrib and narrow, tapered tips.
function vane(g,root,tip,bow,width,axis,rgb,outer=false,mark=0){
 const dx=tip[0]-root[0],dz=tip[2]-root[2],length=Math.hypot(dx,dz)||1
 g.grid(outer?8:5,4,(u,t)=>{
   const p=blend(root,tip,t),r=sin(PI*t),k=u*2-1
   const breadth=width*(.31*(1-t)+.77*Math.pow(Math.max(0,r),.51)+.042)
   const x=k*breadth
   const camber=breadth*(.12-.172*k*k+.14*(1.-Math.abs(k)))
   for(let j=0;j<3;j++)p[j]+=(bow[j]||0)*r
   if(axis===1){
     p[0]+=x*dz/length;p[2]-=x*dx/length;p[1]+=camber
   }else{
     p[0]+=axis*camber;p[1]+=x
   }
   let c=blend(rgb,rgb.map(x=>x*.55),.83*k*k+.13*(1.-t))
   if(mark===3&&t>.78)c=pearl
   return [p,c,[u+mark*2,t]]
 },false,axis!==1)
}
function build(kind){
 const dark=kind==='rook',gull=kind==='gull',large=!dark&&!gull
 const feathers=dark?[.138,.15,.182]:pearl,back=dark?[.109,.116,.168]:gull?ash:slate
 const tip=dark?[.075,.079,.115]:black,mark=dark?0:gull?3:kind==='stars'?1:2
 const body=new Surface(),head=new Surface(),folded=new Surface(),feet=new Surface()
 lathe(body,[
    [-.428,.003,.004,.044],[-.34,.079,.058,.028],[-.21,.127,.118,.011],
    [-.078,.163,.148,.0],[.038,.173,.167,.004],[.171,.149,.168,.025],
    [.248,.114,.146,.07],[.306,.095,.126,.127],[.36,.092,.091,.184],[.417,.007,.008,.211]
 ],(x,y,z)=>blend(feathers,back,clamp((y-.49)*2.83)*clamp((.24-z)*4.3)),large?42:27,large?38:20,-10)
 for(let j=-6;j<=6;j++){
   const f=j/6
   vane(body,[.048*f,.069,-.138],[.174*f,.041,-.555+Math.abs(f)*.054],
    [0,-.007,0],.029,1,large?blend(pearl,ash,Math.abs(f)):feathers)
 }
 // Neck turns about a point behind the skull; the beak has two mandibles.
 lathe(head,[[-.163,.007,.009,-.072],[-.113,.063,.068,-.043],[-.085,.086,.095,-.019],[-.026,.098,.102,.009],
    [.041,.089,.094,.009],[.091,.066,.058,.004],[.132,.021,.032,-.006],[.141,.003,.003,-.012]],
    (x,y,z)=>blend(feathers,large?slate:back,.74*clamp((.173-Math.abs(y-.177))*6.)*clamp((z+.092)*20)),36,large?60:32,-9)
 const beak=dark?[.411,.406,.378]:gull?[1.,.683,.21]:[1.,.697,.523]
 const length=large?.331:dark?.276:.259
 lathe(head,dark?[[.073,.051,.031,-.009],[.126,.041,.029,-.004],[.199,.027,.021,-.003],
  [.24,.016,.014,-.011],[length,.002,.003,-.023]]:[[.073,.061,.023,-.007],[.129,.046,.027,-.001],[length-.056,.027,.025,-.002],
  [length-.031,.029,.031,-.005],[length-.01,.019,.026,-.024],[length,.002,.003,-.049]],beak,18,12)
 lathe(head,dark?[[.071,.047,.019,-.039],[.113,.039,.016,-.04],[.2,.023,.011,-.035],
  [.265,.003,.002,-.024]]:[[.071,.051,.019,-.037],[.12,.047,.017,-.038],[length-.07,.027,.017,-.039],
  [length-.028,.022,.013,-.043],[length-.018,.003,.002,-.04]],dark?black:blend(beak,rose,.43),13,12)
 lathe(head,dark?[[.077,.051,.004,-.026],[.125,.039,.004,-.028],[.221,.019,.003,-.025],[.264,.002,.002,-.024]]:
   [[.077,.052,.008,-.024],[.128,.045,.009,-.024],[length-.066,.027,.008,-.027],[length-.032,.021,.008,-.03]],
   [.206,.119,.087],10,11)
 if(large){
   head.oval([0,.022,.151],[.022,.013,.052],beak,11)
   head.oval([0,.022,.201],[.013,.007,.005],slate,10)
 }
 for(const s of [-1,1]){
   // The dark pencil from the bill to the eye is a narrow crescent,
   // broken at the orbital ring by the feathered cheek.
   if(large){
     stem(head,[[s*.061,.019,-.096],[s*.087,.026,-.033],[s*.091,.031,.026],[s*.075,.021,.073],[s*.054,.012,.101]],.006,.002,slate,black,8,16)
     stem(head,[[s*.022,.014,.125],[s*.027,.017,.18],[s*.017,.013,.267],[s*.017,.014,.282]],.002,.0008,rose,slate,6,10)
   }
   head.oval([s*.083,.028,.034],[.012,.016,.017],dark?slate:[.19,.125,.081],17)
   head.oval([s*.09,.028,.036],[.007,.012,.013],eye,16)
   head.oval([s*.096,.033,.04],[.0017,.0023,.0023],[1.4,1.5,1.6],8)
   head.oval([s*.048,-.024,.117],[.002,.003,.035],slate,8)
   const col=dark?slate:rose
   feet.oval([s*.067,-.177,-.016],[.016,.103,.016],col,12,.207)
   feet.oval([s*.067,-.246,-.027],[.018,.023,.025],col,10)
   feet.oval([s*.067,-.277,-.006],[.011,.045,.014],col,9,-.58)
   if(!dark)feet.grid(5,8,(u,v)=>{
     const t=u*2-1
     return [[s*.068+.065*t*v,-.294+.004*cos(PI*t*2)*v,.006+v*(.123-.028*Math.abs(t))],col,[-1,v]]
   })
   for(let j=-1;j<=1;j++){
     feet.grid(3,6,(u,v)=>{
       const a=u*2*PI
       return [[s*.068+j*v*.064+.007*cos(a),-.305+.008*sin(a),.006+v*(.134-.028*Math.abs(j))],col,[-1,v]]
     },true)
   }
   if(dark){
     stem(feet,[[s*.068,-.291,.016],[s*.074,-.302,-.026],[s*.079,-.304,-.061]],.009,.003,slate,black,6,6)
     // Pale, bare skin at the base of the bill. The hackles at the nape
     // overlap the breast when the bird bends to feed.
     head.oval([s*.052,-.014,.082],[.021,.044,.037],[.357,.349,.324],14)
     for(let j=0;j<10;j++){
       const z=.074-.012*j
       vane(head,[s*.07,-.034,z],[s*.077,-.137+.042*sin(.32*j),z-.08],[s*.014,-.018,0],.015,2*s,feathers,true)
     }
   }
   // The folded wing follows the back and flanks, with the longest primaries
   // crossing behind the tail. Separate from the open, articulated wing.
   folded.grid(36,22,(u,v)=>{
     const a=2*PI*u,z=-.51+v*.712
     const w=Math.pow(Math.max(.001,sin(PI*v)),.68)
     const x=.038+.131*Math.pow(Math.max(.001,sin(PI*v*.858)),.90)+.032*w*cos(a)
     return [[s*x,.025+.028*v+.106*w*sin(a),z],blend(tip,back,v),[large?8+mark:-1,v]]
   },true,s<0)
   for(let j=0;j<12;j++){
     const t=j/11
     vane(folded,[s*(.077+.049*t),.099-.12*t,.185-.089*t],
       [s*(.054+.111*t),.089-.116*t,-.502+.287*t],
       [s*(.099-.054*t),.033-.018*t,.023],.031,s>0?2:-2,blend(tip,back,t),true,large?mark+4:mark)
   }
   if(large){
     // Overlapping coverts flow from the shoulder towards the primaries.
     for(let row=0;row<5;row++)for(let i=0;i<12;i++){
       const t=i/11
       const z=.201-.054*row+.006*sin(12*t+row)-.108*(t-.5)**2
       const y=.126-.142*t-.005*row
       const x=.116+.035*sin(PI*t)+.007*row
       vane(folded,[s*x,y,z],[s*(x+.011),y-.031,z-.169+.046*t],
         [s*(.035+.009*sin(t*3)),.01,.012],.0156,2*s,
         blend(ash,tip,.368+.478*t+.087*sin(17*i+row)),true,mark+4)
     }
   }else{
     // In a resting gull the overlapping coverts are smoke grey and
     // give way to dark primaries. A rook has a blue sheen at the edges.
     for(let row=0;row<4;row++)for(let i=0;i<8;i++){
       const t=i/7
       const z=.152-.074*row-.089*t
       const y=.119-.117*t-.007*row
       const x=.141+.025*sin(PI*t)+.006*row
       const hue=dark?blend(tip,[.235,.268,.326],.31+.09*row):blend(ash,slate,.071+.103*row)
       vane(folded,[s*x,y,z],[s*(x+.018),y-.029,z-.172+.016*sin(21*t)],
         [s*(.024+.008*sin(t*3)),.011,.01],.0139,2*s,
         blend(hue,tip,.063+.047*cos(12*i+row)),true)
     }
   }
 }
 function wing(side,distal){
   const g=new Surface(),elbow=large?.712:.574,outer=large?1.01:.669
   const skin=distal?[
     [0,.036,.118,.047,.083],[.25,.026,.102,.021,.085],
     [.59,.018,.086,-.031,.055],[.83,.009,.061,-.127,.032],[1,.001,.003,-.203,.01]
   ]:[
     [0,.075,.183,-.016,.041],[.29,.059,.161,-.018,.064],
     [.56,.045,.142,-.003,.068],[1,.036,.118,.047,.083]
   ]
   g.grid(17,12,(u,t)=>{
     const [ry,rz,z,y]=profile(skin,t)
     const a=2*PI*u
     const pigment=sin(a)<-.15&&!dark?feathers:back
     const x=side*(distal?outer:elbow)*t
     return [[x,y+ry*sin(a),z+rz*cos(a)],pigment,[large&&!distal?14+mark:-1,t]]
   },true,side<0)
   const n=distal?12:15
   for(let j=0;j<n;j++){
     const t=(j+.4)/n
     const [,rz,z,y]=profile(skin,t)
     const x=side*t*(distal?outer:elbow)
     const tipX=distal?x+side*(.083+.176*t):x+side*t*.089
     const trailing=distal?-.211-.178*t+.062*t*t:-.279+.089*t-.027*sin(t*PI)
     const shade=distal&&t>.43?tip:back
     vane(g,[x,y+.008,z],[tipX,y-.05-.031*t,trailing],[0,.018,-.011],distal?.062:.045,1,shade,true,large?(distal?0:mark):distal?mark:0)
     vane(g,[x,y+.02,z+rz*.49],[x+side*.061,y-.012,z-rz*1.47],[0,.022,0],.052,1,back,false,large&&!distal?mark:0)
   }
   return g.geometry()
 }
 const neck=new Surface()
 if(large)neck.oval([0,.082,0],[.088,.153,.093],pearl,24)
 return {body:body.geometry(),head:head.geometry(),folded:folded.geometry(),feet:feet.geometry(),neck:large&&neck.geometry(),
  arm:[wing(-1,false),wing(1,false)],hand:[wing(-1,true),wing(1,true)],elbow:large?.712:.574}
}
export function seabird(kind){
 if(!cache.has(kind))cache.set(kind,build(kind))
 const geo=cache.get(kind),group=new T.Group(),torso=new T.Group()
 group.add(torso)
 function mesh(g,parent=torso){
   const m=new T.Mesh(g,M.bird);parent.add(m);return m
 }
 mesh(geo.body)
 const head=mesh(geo.head),folded=mesh(geo.folded),feet=mesh(geo.feet,group)
 const neck=geo.neck&&mesh(geo.neck)
 head.position.set(0,.219,.339)
 const wings=geo.arm.map((g,i)=>{
    const arm=mesh(g),hand=mesh(geo.hand[i],arm)
    hand.position.x=(i?1:-1)*geo.elbow
    return {arm,hand}
 })
 group.pose=(t,id,resting,greeting=false,feeding=false)=>{
   // Pivot over the fixed legs. At full reach the tip of the rook's
   // bill meets the pavement, then the tail settles as the head rises.
   const moment=t+.27*sin(t*1.03+id*2.7)+.14*cos(2.2*t+id)
   const dip=feeding?Math.pow(.5+.5*cos(moment*(2.64+.17*sin(id))+id*1.3),8):0
   torso.rotation.x=.554*dip
   torso.position.y=-.025*dip
   const lift=greeting?greeting.lift:0
   group.lift=lift
   // Folded coverts tuck against the body as the leading edge rises.
   const tuck=clamp((lift-.179)*1.41)
   folded.scale.set(1.-.484*tuck,1.-.446*tuck,1.-.483*tuck)
   folded.visible=resting&&tuck<1;feet.visible=resting
   // Flapping bouts alternate with glides. A gull drives more quickly
   // than an albatross, and the wrist folds back on the recovery stroke.
   const slow=.74*sin(.49*t+2.87*id)+.45*cos(1.69*t+id)
   const pulse=sin(t*(.96+.121*cos(id))+id*3.7)+slow
   const u=clamp((pulse+(kind==='rook'?.61:.23))*1.63)
   const effort=u*u*(3-2*u)
   const phase=t*(kind==='gull'?13.71:kind==='rook'?17.34:7.52)+id*.87+1.13*slow
   const a=phase-.276*sin(phase)
   torso.position.y-=resting?0:.029*effort*sin(a-.68)
   torso.rotation.x+=resting?0:.028*effort*cos(a-.32)
   for(let i=0;i<2;i++){
     const {arm,hand}=wings[i],s=i?1:-1
     arm.visible=!resting||lift>.026
     if(resting){
       if(arm.visible){
          arm.scale.set(lift,Math.min(1,lift*3.7),Math.min(1,lift*3.7))
          arm.rotation.set(.018,s*(1.21-1.02*lift),s*(.03+.562*lift),'YXZ')
          hand.rotation.set(.048,s*.135,s*(-.036-.24*lift))
       }
       continue
     }
     arm.scale.setScalar(1)
     arm.rotation.x=.051*effort*cos(a)
     arm.rotation.y=s*(.033+.094*effort*cos(a-.28))
     arm.rotation.z=s*(.113+.052*sin(t+id)+.664*sin(a)*effort+s*.069*group.rotation.z)
     hand.rotation.z=s*(-.14+effort*(.47*sin(a-1.16)-.13))
     hand.rotation.y=s*(.077+effort*.116*(.5+.5*cos(a)))
     hand.rotation.x=.067*effort*cos(a+.5)
   }
   head.position.y=.219+lift*.066
   head.position.z=.339-lift*.047
   if(resting){
     head.rotation.y=(.368*Math.tanh(6.2*sin(moment*.76+id*2.87))+.167*Math.tanh(3.7*sin(t*1.61+id)))*(1.-.83*dip)
     head.rotation.x=(.14+.1*sin(t*1.27+id)-.27*Math.pow(.5+.5*cos(t*.61+id*1.1),13)-1.13*lift)*(1.-dip)+.844*dip
     if(greeting){
       const {turn,tap,sing}=greeting
       head.position.y+=.038*turn+.028*sing
       head.position.z+=.034*tap-.015*turn
       head.rotation.x=head.rotation.x*(1.-turn)+turn*(-.063-.119*tap-1.173*sing)
       head.rotation.y*=1.-turn
     }
   }else{
     head.rotation.y=.074*sin(t+id);head.rotation.x=.11+.068*cos(t*.7)
   }
   if(neck){
     neck.visible=!!greeting&&greeting.turn>.001
     neck.position.set(0,.119,.304)
     neck.rotation.x=.145-.267*lift
     neck.scale.set(1.-.063*lift,.293+.617*(greeting?.turn||0)+.083*lift,1.)
   }
 }
 return group
}

// A folded, resting pose for the silent flock. Cache it once for each species,
// then reuse it on the cornices and the nearer marble heads.
const foldedCache=new Map(),summits=new WeakMap()
export function roost(kind){
 if(foldedCache.has(kind))return foldedCache.get(kind)
 const bird=seabird(kind)
 bird.pose(5.12,4,true)
 bird.updateMatrixWorld()
 const pos=[],rgb=[],st=[],faces=[]
 bird.traverseVisible(m=>{
    if(!m.isMesh)return
    const {position,color,uv}=m.geometry.attributes
    const base=pos.length/3
    for(const j of m.geometry.index.array)faces.push(j+base)
    const p=new T.Vector3()
    for(let j=0;j<position.count;j++){
       p.fromBufferAttribute(position,j).applyMatrix4(m.matrixWorld)
       pos.push(p.x,p.y+.301,p.z)
       rgb.push(color.getX(j),color.getY(j),color.getZ(j))
       st.push(uv.getX(j),uv.getY(j))
    }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
 g.setIndex(faces);g.computeVertexNormals()
 foldedCache.set(kind,g)
 return g
}
function peaks(mesh){
 if(summits.has(mesh))return summits.get(mesh)
 const pos=mesh.attributes.position
 const anchors=[null,null,null]
 for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    if(y<1.28||Math.abs(z)>.186||Math.abs(x)>.271)continue
    const zone=Math.abs(x)<.124?0:x<0?1:2
    if(zone&&Math.abs(x)<.178)continue
    if(!anchors[zone]||y>anchors[zone][1])anchors[zone]=[x,y,z]
 }
 summits.set(mesh,anchors)
 return anchors
}
export function perchedFlock(put,mesh,x,y,z,size,a){
 for(const [i,q] of peaks(mesh).entries()){
    if(!q||i&&size<3)continue
    const [u,v,w]=q
    const dx=.5*size*(u*cos(a)+w*sin(a)),dz=.5*size*(w*cos(a)-u*sin(a))
    const t=x*35+y*179+z*987+1.62*i
    const species=cos(t)>.16?'rook':'gull'
    const h=.506+.11*sin(83*t)
    put(roost(species),M.bird,x+dx,y+v*size*.5-.009,z+dz,h,h,h,0xffffff,a+1.396*sin(24*t))
 }
}

// A paired greeting. The bills meet over the nest, followed by the upward
// call. The second bird follows a fraction of a beat after the first.
export const cycleOfCalls=21.6
export const billTaps=[15.81,15.883,16.003,16.174,17.848,17.94,18.04]
export function greetingAt(t,id){
 const phase=t%cycleOfCalls
 const pulse=(at,width)=>Math.exp(-(((phase-at)/width)**2))
 const bow=clamp((phase-14.1)/1.51)*clamp((19.62-phase)/1.38)
 const turn=bow*bow*(3-2*bow)
 const sing=pulse(17.019+.132*id,.418)
 let tap=0
 for(const at of billTaps)tap=Math.max(tap,pulse(at,.044))
 return {turn,tap,sing,lift:pulse(17.109+.192*id,.793)*(id?.93:1)}
}

// Rounded down, darkening primaries, and the first hooked bill. The short
// barbs are geometry, so the feather edge catches the low sun on every side.
export function fledgling(rand){
 const body=new Surface(),head=new Surface()
 const buff=[.794,.756,.683],flax=[.622,.601,.554],smoke=[.398,.388,.374]
 const ivory=[.998,.975,.916],bill=[.208,.188,.177]
 function down(g,centre,size,shade,count,len){
    const [cx,cy,cz]=centre,[w,h,d]=size
    const start=g.pos.length/3
    g.oval(centre,size,(a,y)=>blend(shade,ivory,.19+.33*y),36)
    for(let j=0;j<count;j++){
       const a=2*PI*rand(),y=rand()*2-1,r=Math.sqrt(1-y*y)
       const x=sin(a)*r,z=cos(a)*r
       const p=[cx+w*x*.984,cy+h*y*.984,cz+d*z*.984]
       const l=len*(.62+.51*rand())
       const spread=l*(.027+.094*rand())
       const c=blend(shade,ivory,.381+.196*rand()+.136*y)
       const offset=[x*.37,.46*y-.51,z*.43-.439]
       const bow=[x*.29,.285*y,z*.308]
       g.grid(3,2,(u,v)=>{
          const dist=l*sin(v*PI)
          const e=(u-.5)*2.*spread*(1.06-v)
          const q=[p[0]+v*l*offset[0]+dist*bow[0]+e*cos(a),
             p[1]+v*l*offset[1]+dist*bow[1]+.064*l*(1.-Math.abs(u-.5)*2.),
             p[2]+v*l*offset[2]+dist*bow[2]-e*sin(a)]
          return [q,blend(c,flax,.051*(1.-v)),[-11,v]]
       })
    }
    // Soft down takes most of its normal from the underlying breast.
    // Individual filaments contribute only a little variation.
    g.fuzz??=[]
    g.fuzz.push([start,g.pos.length/3,centre,size])
 }
 down(body,[0,.528,-.061],[.21,.181,.245],buff,4880,.048)
 down(body,[0,.603,.062],[.163,.157,.159],buff,1439,.046)
 for(const side of [-1,1]){
   down(body,[.156*side,.544,-.09],[.079,.096,.186],smoke,441,.041)
   for(let j=0;j<8;j++){
      const f=j/7
      vane(body,[.176*side,.636-.134*f,-.013],[.141*side,.537-.082*f,-.276+.081*f],
       [.089*side,.021,0],.023,side*2,blend(smoke,flax,f))
   }
 }
 down(head,[0,0,0],[.121,.121,.126],flax,5016,.027)
 down(head,[0,-.054,.032],[.113,.076,.104],buff,1054,.023)
 for(const s of [-1,1]){
   head.oval([s*.089,.003,.076],[.025,.023,.024],smoke,19)
   head.oval([s*.093,.004,.079],[.019,.019,.021],[.103,.074,.061],21)
   head.oval([s*.099,.004,.085],[.014,.016,.016],eye,16)
   head.oval([s*.107,.014,.094],[.0036,.0036,.0036],[1.5,1.45,1.34],10)
   head.oval([s*.038,-.008,.139],[.003,.005,.017],black,10)
 }
 lathe(head,[[.066,.067,.035,-.004],[.119,.045,.031,-.004],[.171,.034,.025,-.005],
    [.206,.027,.027,-.012],[.224,.019,.022,-.029],[.23,.001,.002,-.051]],bill,21,21)
 lathe(head,[[.062,.058,.021,-.037],[.121,.046,.016,-.043],
    [.181,.029,.012,-.042],[.212,.006,.004,-.042]],smoke)
 lathe(head,[[.067,.058,.009,-.025],[.148,.039,.006,-.029],[.205,.017,.005,-.036]],eye)
 head.oval([0,.023,.136],[.019,.012,.043],smoke,12)
 head.oval([0,.024,.174],[.013,.006,.007],eye,10)
 const g=new T.Group()
 function soft(surface){
   const geo=surface.geometry(),p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv
   const normal=new T.Vector3(),base=new T.Vector3()
   for(const [start,end,[x,y,z],[w,h,d]] of surface.fuzz)for(let k=start;k<end;k++){
      base.set((p.getX(k)-x)/(w*w),(p.getY(k)-y)/(h*h),(p.getZ(k)-z)/(d*d)).normalize()
      normal.fromBufferAttribute(n,k)
      if(normal.dot(base)<0)normal.negate()
      normal.lerp(base,.944).normalize()
      n.setXYZ(k,normal.x,normal.y,normal.z)
      uv.setX(k,-11)
   }
   return new T.Mesh(geo,M.bird)
 }
 const chest=soft(body)
 const skull=soft(head)
 g.add(chest,skull)
 g.update=t=>{
    const nod=.5+.5*cos(t*.78)
    const nap=nod**8
    const breath=.006*cos(t*3.47)
    chest.scale.y=1.+breath
    skull.position.set(.016*sin(t*1.44),.765+breath-.078*nap,.109+.071*nap)
    skull.rotation.set(.074+.12*sin(t*1.173)+.55*nap,
       .527*sin(t*1.429)+.24*cos(t*.996)-.46*nap,.11*cos(t*1.43),'YXZ')
 }
 return g
}
