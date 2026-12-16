// Suspended woven sheets in the high courts, and the clipped cypresses
// of the orchard. Both respond to the same travelling front in the wind.
import {Surface,blend} from './natural.js'

import {nest} from './nest.js'
import {roost} from './seabirds.js'
const {PI,abs,cos,sin,pow,max,min,sqrt}=Math
function cloth(detail){
 const g=new Surface()
 g.grid(detail?54:20,detail?42:14,(u,v)=>{
    const x=u-.5
    const scallop=.085*max(0,1-4*abs(abs(x)-.25))*v**6
    return [[10.8*x,-38*(v+scallop),0],[1,1,1],[52+u,v]]
 })
 const mesh=g.geometry()
 mesh.computeBoundingBox()
 mesh.boundingBox.expandByScalar(5.7)
 mesh.computeBoundingSphere()
 mesh.boundingSphere.radius+=5.7
 return mesh
}
function cypress(detail){
 const g=new Surface()
 // Start at the exposed roots. The trunk and the leafy sprays share
 // the same lean and wind coordinate. Both levels of detail keep the
 // same branch origins so an arrival never reshuffles the tree.
 const shaded=[.019,.087,.065],sunlit=[.327,.52,.156]
 const lean=y=>.29*sin(y*.24)*y/20+.29*y/20
 g.grid(detail?28:14,detail?20:9,(u,v)=>{
    const a=u*PI*2,y=18*v
    const rib=cos(7*a+.32*y)+.73*sin(5*a-.43*y)
    const flare=(.88+.34*sin(6*a+.3*y))*max(0,1-y*.5)**2
    const r=(.46+flare+.05*rib)*(1-.89*v)
    const bark=.72+rib*.14
    return [[lean(y)+r*sin(a),y,r*cos(a)],[.178*bark,.124*bark,.106*bark],[58+u,v]]
 },true)
 // A central column of shaded foliage. Branch tips break its outline.
 const crown=y=>pow(max(.002,1-y),.69)*(.78+.41*sin(PI*y**.5))
 g.grid(detail?32:21,detail?18:9,(u,t)=>{
    const a=u*2*PI,y=2.72+17.58*t
    const edge=1+.15*sin(a*5+y)+.09*cos(7*a-y*3.1)
    const r=1.18*crown(t)*edge*min(1,.23+t*9)
    return [[lean(y)+r*sin(a),y,r*cos(a)],shaded,[61+u,y/21]]
 },true)
 for(let j=-26;j<158;j++){
    const y=max(0,j/158),a=2.39996*j+.19*sin(13.27*j)
    const envelope=crown(y)
    const radius=(1.68+.25*cos(j*34)+.17*sin(3*a))*envelope
    const base=(j<0?2.18:2.39)+16.99*y+.24*cos(5.071*j)
    const height=(j<0?.44+1.09*(1+j/26):2.68+.68*cos(j*8.71))*(1-.35*y*y)
    const offset=.078*sin(j*51.1)
    const light=.86+.14*sin(j*8.35)
    function shoot(angle,u,t,rise,spread){
       const c=cos(angle),s=sin(angle)
       const h=base+height*t+rise
       const d=radius*(.21+.78*sin(t*1.86))+spread
       return [lean(h)+s*d+u*c,h,c*d-u*s]
    }
    // A layered fan of sprays turns up at the outer end of each
    // bough. Alternate left and right, giving the tips air between them.
    const sprays=detail?14:4
    for(let k=0;k<sprays;k++){
       const side=k%2?1:-1
       const t=.16+.72*(k+.31*sin(a*7+k))/(sprays-1)
       const angle=a+side*(.09+.23*sin(k*2.73+j))*(1-t)
       const dx=side*(.31+.24*sin(k*34.1+j))*(1-.77*t)*envelope
       const length=(.9+.38*cos(j*7.32-k*4.4))*(1-.42*y*y)
       const width=(detail?.245:.51)*envelope*(.92+.27*sin(k+j*21))
       const d=envelope*(.46+.2*sin(k*9.34+j*.67))
       const green=.23+.17*t+.13*y+offset
       g.grid(detail?5:3,2,(u,v)=>{
          const x=u*2-1,curve=sin(PI*v*.97)
          const edge=(1-.99*v)*(.88+.34*sin(k+v*14.41))
          const breadth=width*x*edge
          const rise=length*v+.13*curve*(1-x*x)
          const spread=d*(v+.31*curve)+width*(.48-.63*x*x)*edge
          const tip=shoot(angle,breadth+dx*v,t,rise+.072*sin(k+v*9.61)*x,spread)
          const depth=(.29+.61*v+.1*curve)*(1-.27*x*x)
          const tint=blend(shaded,sunlit,light*(green+.29*depth)*depth)
          return [tip,tint,[61+u,tip[1]/21]]
       })
    }
 }
 const mesh=g.geometry()
 mesh.computeBoundingBox()
 mesh.boundingBox.expandByScalar(1.4)
 mesh.computeBoundingSphere()
 mesh.boundingSphere.radius+=1.4
 return mesh
}
const panels=[cloth(false),cloth(true)],trees=[cypress(false),cypress(true)]
export function orchard(h,{put,box,round,dy,close,full,piers,M}){
 for(const p of piers){
    if(!p.tree)continue
    const {x,z}=p,phase=h.seed%83+x+z
    const height=.91+.18*cos(phase)
    round(x,.49,z,2.37,.98,0x685643)
    round(x,.92,z,2.53,.18,0xdaae53)
    put(trees[+close],M.botany,x,dy+.26,z,1.16,height,1.16,0xffffff,phase)
    if(full){
       // A nest balanced in the fork on the sunny side of the tree.
       let seed=917
       const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
       const bx=x+2.61
       round(bx,5,z,.62,.17,0x815842)
       box(x+1.36,4.91,z,2.81,.19,.3,0x654636)
       put(nest(rand,true),M.botany,bx,dy+5.08,z,1.08,1.13,1.08,0xffffff,phase)
       put(roost('gull'),M.bird,bx,dy+5.46,z,.79,.79,.79,0xffffff,1.57+.4*sin(phase))
    }
 }
}
export function sails(h,{box,put,dy,round,close,M},u,v){
 if(abs(u)>1||abs(v)>1)return
 // Two long lintels spring from the corner piers. The tie rods are
 // suspended from them, keeping the diagonal procession clear.
 if(!u&&!v){
    for(const s of [-1,1]){
       box(108*s,62,0,1.63,1.48,216,0x624637)
       for(const zz of [13,35,61])box(0,61,s*zz,217,1.21,2.01,0x634032)
    }
 }
 for(const s of [-1,1]){
    const x=s*13
    for(const f of [-1,1]){
       const z=f*13,q=(h.seed+f+3*s)&3,top=46+2*q
       // The hem clears the road even at maximum billow.
       const c=[0x727272,0x414141,0xececec,0xbdbdbd][q]
       put(panels[+close],M.botany,x,dy+top,z,1,.95+.041*s,1,c,.11*f)
       box(x,top+.06,z,13,.23,.32,0xf8c65c,.11*f)
       for(const sign of [-1,1]){
          const tx=x+sign*6.11,tz=z-sign*.68*f
          round(tx,(top+61)*.5,tz,.132,61-top,0x604031)
          round(tx,top+.18,tz,.32,.66,0xd9a134)
       }
    }
 }
}
// Parametric displacement, differentiated in material coordinates.
// The small high-frequency flutes ride on a much slower billow. The
// sewn edge stays fixed, including under a change of wind direction.
export const sailWind=`
float procession(vec2 at,float moment){
 return .6*sin(moment*.69+dot(at,vec2(.052,-.018)))+.4*sin(moment*.37+dot(at,vec2(.032,.072)));
}
vec3 sailPoint(vec2 uv,vec2 anchor,float time){
 float x=uv.x-.5,v=uv.y;
 float pulse=procession(anchor,time-v*1.41);
 float a=23.6*x+v*4.1-.69*time+.54*pulse;
 float fold=.56*sin(a)+.19*sin(a*1.94+v*5.68);
 float swell=sin(5.8*v+.11*anchor.y-time*1.34+1.78*x);
 float billow=v*(.91+2.21*pulse+1.27*swell);
 float lift=.062*billow*billow+.13*v*(1.+cos(1.73*a));
 return vec3(v*(.69*pulse+.22*swell)-.54*x*v, lift, billow+fold*smoothstep(.0,.24,v));
}`
export const sailVertex=`
 if(uv.x>=52.&&uv.x<54.){
    vec2 q=uv-vec2(52.,0.);
    vec2 anchor=(modelMatrix*instanceMatrix[3]).xz;
    vec3 d=sailPoint(q,anchor,time);
    vec3 du=vec3(.0216,0.,0.)+sailPoint(q+vec2(.002,0.),anchor,time)-d;
    vec3 dv=vec3(0.,-.076,0.)+sailPoint(q+vec2(0.,.002),anchor,time)-d;
    p+=d;
    sourceNormal=normalize(cross(du,dv));
 }else if(uv.x>=58.){
    vec2 at=(modelMatrix*instanceMatrix[3]).xz;
    float t=uv.y;
    float bend=procession(at,time-t*.64);
    p.x+=t*t*(.91*bend+.052*sin(time*4.7+p.z*1.7+t*51.));
    p.z+=t*.21*sin(time*1.8+p.y*.37);
    sourceNormal.y-=.084*bend*sourceNormal.x*t;
 }else`
export const sailLight=`
 if(st.x>=52.&&st.x<54.){
    vec2 q=st-vec2(52.,0.);
    float margin=min(min(q.x,1.-q.x),3.5*min(q.y,1.-q.y));
    float aa=.55*length(fwidth(q*vec2(1.,3.51)));
    float hem=1.-smoothstep(.019-aa,.025+aa,margin);
    float braid=1.-smoothstep(.006-aa,.011+aa,abs(margin-.054));
    vec2 disc=(q-vec2(.5,.72))*vec2(1.,3.51);
    float r=length(disc),a=atan(disc.y,disc.x);
    float rose=abs(r-.258-.059*cos(12.*a));
    float stitch=1.-smoothstep(.005-aa,.013+aa,rose);
    stitch=max(stitch,1.-smoothstep(.004-aa,.012+aa,min(abs(r-.121),abs(r-.355))));
    vec3 fibre=mix(tint,vec3(.94),max(hem,max(braid,stitch)*min(1.,.014/max(.001,aa))));
    float light=abs(dot(n,sun));
    float sheen=pow(1.-abs(dot(n,ray)),3.);
    color=fibre*(.39+solarWhite()*(1.02*light+.13*lit))*(.89+.11*sin(67.*st.y));
    vec3 normalFace=faceforward(n,ray,n);
    vec3 blue=refract(ray,normalFace,.62);
    vec3 red=refract(ray,normalFace,.64);
    float sky=.5+.5*blue.y;
    color+=mix(vec3(.109,.271,.458),vec3(.57,.788,1.),sky)*(.19+.47*sheen);
    vec3 band=vec3(red.y,.5*(red.y+blue.y),blue.y);
    color+=solarWhite()*(.31*sheen+.21*pow(max(0.,dot(ray,sun)),4.));
    color+=.39*exp(-pow(abs(band+.12)*31.,vec3(2.)))*lit;
 }else if(st.x>=61.){
    // Sample the canopy in metres. Mipmaps suppress tiny needles at
    // a distance without changing the colour of the whole bough.
    vec3 q=platePoint;
    vec2 leaf=vec2(q.x+.674*q.z,.68*q.y-.26*q.z);
    float spray=texture2D(wear,leaf*.48).b;
    float tuft=texture2D(marble,leaf*vec2(1.89,.78)).g;
    float fibre=texture2D(marble,leaf*vec2(8.6,2.46)).r;
    float needles=1.19+.86*(tuft-.67)+.72*(fibre-.66)+.67*(spray-.36);
    float edge=pow(1.-min(1.,abs(dot(n,ray))),3.);
    float forward=pow(max(0.,dot(ray,sun)),4.);
    float transmission=max(0.,dot(-n,sun))*(.36+.64*forward);
    float backlight=(1.-.68*overcast)*cloudSun(P);
    vec3 diffuse=vec3(.59,.65,.74)*(.87+.26*n.y);
    vec3 beam=solarWhite()*backlight*(.28+.95*max(0.,dot(n,sun))+.88*transmission)*(.37+.63*lit);
    color=tint*needles*(diffuse+beam)+vec3(.084,.154,.092)*edge*(.32+lit);
 }else if(st.x>=58.){
    vec2 bark=vec2(platePoint.x+.63*platePoint.z,.13*platePoint.y);
    float groove=texture2D(wear,bark*.52).r;
    float grain=texture2D(marble,bark*.94).r;
    color=tint*(1.14+.65*grain-.78*groove)*(.74+.46*max(0.,dot(n,sun))*lit);
 }`
