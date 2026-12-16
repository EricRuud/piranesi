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
 // Stagger lobes in a phyllotactic sequence. The seed is fixed in object
 // space so the silhouette survives streaming in either direction.
 const leaf=[.015,.073,.041],lime=[.235,.41,.103]
 const whorls=detail?203:59
 for(let j=0;j<whorls;j++){
    const y=j/whorls,a=2.39996*j
    const envelope=(1-.76*y**1.51)*(.75+.23*sin(PI*(y**.45)))
    const radius=(1.68+.32*cos(j*34))*envelope
    const size=(detail?.62:.93)*envelope
    const height=(2.91+.83*cos(j*8.71))*(1-.38*y*y)
    g.grid(detail?7:5,detail?9:6,(u,v)=>{
       const q=u*2*PI
       const lobe=1+.21*cos(5*q+2*v)+.18*sin(q*3+15*v+a)
       const r=size*pow(sin(PI*(.002+.996*v)**.63),.84)*lobe
       const d=radius*(.29+.62*sin(v*1.91))
       const green=blend(leaf,lime,.1+.55*v*v+.21*y+.09*sin(j*8.35+3*q))
       return [[d*sin(a)+r*sin(q),1.7+17*y+v*height,d*cos(a)+r*cos(q)],green,[61+u,y+.12*v]]
    },true)
    if(detail)for(let k=0;k<7;k++){
       // Small pointed sprays catch the rim light along the windward edge.
       const angle=a+.32*sin(4.6*k+j),v=.35+.088*k
       const l=(.54+.21*cos(j*36+k*8))*envelope
       g.grid(2,3,(s,t)=>{
          const q=s*2*PI,d=radius*(.29+.62*sin(v*1.91))+l*(.29+t)
          const r=.19*envelope*(1-.995*t)
          return [[d*sin(angle)+r*sin(q),1.7+17*y+v*height+t*l*1.79,d*cos(angle)+r*cos(q)],
             blend(leaf,lime,.16+.29*v+.39*t),[61+s,y+.12*v]]
       },true)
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
    round(x,2.78,z,.61,4.25,0x654636)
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
 }else if(uv.x>=61.){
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
    float rim=pow(1.-abs(dot(n,ray)),3.);
    float twigs=sin(st.x*94.24+st.y*189.)*sin(st.x*31.416-st.y*1604.);
    float needles=mix(1.+.44*twigs,1.,smoothstep(.002,.008,fwidth(st.y)));
    color=tint*needles*(.61+.52*n.y+.94*max(0.,dot(n,sun))*lit);
    color+=vec3(.31,.4,.074)*rim*.24;
 }`
