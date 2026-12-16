import {arcEnd as end} from './rainroof.js'
import {Surface} from './natural.js'
import * as T from '../vendor/three.module.min.js'
const {PI,cos,sin,acos}=Math
const gold=0xe3a443,pearl=0xfff8f0,ink=0x213755
const tau=2*PI
const ring=new T.TorusGeometry(1,.018,8,128)
const crown=new T.ConeGeometry(1,1,12)
const masks=[0x102e94,0x106960,0x5b1b3d,0x292151]
// Both faces of the shell, including the return inside the oculus.
// Keep the inner UV unwrapped across the seam for the carved coffers.
function drum(detail){
 const roof=new Surface(),w=detail?192:72,h=detail?48:16
 for(const inside of [false,true]){
    roof.grid(h,w,(u,v)=>{
       const a=u*tau,b=v*end,q=inside?1:1.027
       const r=cos(b)*q
       return [[r*sin(a),q*sin(b),r*cos(a)],[1,1,1],inside?[120+u,v]:[u,v]]
    },false,inside)
 }
 // Rolled gilt ribs run from the cornice to the open eye.
 const ribs=new Surface()
 const count=detail?24:8
 for(let j=0;j<count;j++){
    const a=tau*j/count
    ribs.grid(h,6,(u,v)=>{
       const b=v*end,r=.007+.004*cos(3*b)
       const d=cos(b)*(1+r*cos(tau*u)),t=r*sin(tau*u)
       return [[d*sin(a)+t*cos(a),sin(b)*(1+r*cos(tau*u)),d*cos(a)-t*sin(a)],[1,1,1]]
    },true)
 }
 return [roof.geometry(),ribs.geometry()]
}
const forms=[drum(false),drum(true)]
export function cupola({put,dy,M,round,arch,figure,close},models,spec,cap){
 const {radius:r,rise:h,hue,figures}=spec
 const y=27,top=y+h*sin(end),rim=r*cos(end)
 const [roof,ribs]=forms[+close]
 put(roof,M.stone,0,dy+y,0,r,h,r,masks[hue])
 put(ribs,M.stone,0,dy+y,0,r,h,r,gold)
 function circle(alt,d,c){put(ring,M.stone,0,dy+alt,0,d,d,d,c,0,PI/2)}
 circle(y,r,gold);circle(y+1.2,r*1.016,pearl);circle(y+2.58,r*1.01,gold)
 for(let j=0;j<=3;j++)circle(top+.37*j,rim*(1+j*.021),j%2?ink:gold)
 if(close)for(let j=0;j<48;j++){
    const a=j*tau/48,l=j%3?.91:2.59
    put(crown,M.stone,(rim-.09)*sin(a),dy+top-l/2,(rim-.09)*cos(a),.35,l,.35,gold,0,PI)
 }
 const width=r*sin(PI/8),mid=r*cos(PI/8)
 for(let j=0;j<8;j++){
    const a=j*PI/4,b=a+PI/8,x=r*sin(a),z=r*cos(a),spring=y-width
    arch(mid*sin(b),spring,mid*cos(b),width-.94,1.51,2.21,b,pearl)
    if(close)arch(mid*sin(b),spring,mid*cos(b),width-1.14,.37,2.69,b,gold)
    round(x,(spring+y)/2,z,1.57,y-spring,ink)
    for(const v of [spring,spring+.85,y])round(x,v,z,2.2,.76,gold)
    put(crown,M.stone,x,dy+spring-2.07,z,1.83,3.66,1.83,pearl,0,PI)
    // The four diagonal ties hang from the long stone ribs. Keep the
    // road open under the pointed pendants, even at the widest span.
    if(j%2){
       const theta=acos(r/(Math.SQRT2*108))
       const reach=31+64*sin(theta)+(cap>100?21*(theta/(PI*.5-.064))**4:0)-y
       round(x,y+reach*.5,z,.32,reach,gold)
       if(close)for(let k=1;k<=6;k++)round(x,y+k*reach/7,z,.69,1.13,ink)
    }else if(figures)figure(models.angel[1],x,y+.23,z,5.67,a+PI)
 }
}

export const enamelGLSL=`
#ifdef STONE
vec3 firmament(vec2 coord,vec3 key,float grain){
 vec2 tile=vec2((coord.x-120.)*24.,coord.y*8.);
 vec2 p=fract(tile)-.5;
 float k=dot(floor(tile),vec2(17.,43.));
 vec2 aa=fwidth(tile);
 float footprint=max(aa.x,aa.y);
 float w=clamp(.52*footprint,.001,.12);
 float r=length(p),q=atan(p.x,p.y+.00001);
 vec2 edge=abs(p);
 float d=max(edge.x,edge.y);
 float bed=.186+dot(key,vec3(.12,.21,.14));
 float sky=bed*(.71+.41*grain+.13*cos(k)+.48*coord.y);
 // Cut cubes of quartz catch small highlights. Integrate them
 // away at the far edge of the dome.
 vec2 cut=tile*29.;
 float gleam=sin(dot(floor(cut),vec2(34.1,67.7)));
 float glitter=1.-smoothstep(.004,.018,w);
 sky+=glitter*(.014+.118*max(0.,gleam-.45))*grain;
 float leaf=.857*(.77+.27*grain+.16*cos(3.*q));
 float chalk=1.24;
 float fret=min(abs(d-.422),abs(d-.489));
 float bead=abs(r-(.287+.036*cos(8.*q)));
 float glint=.73+.27*cos(time*1.39+k);
 float ray=.124+.153*pow(abs(cos(4.*q)),7.);
 float star=1.-smoothstep(ray-w,ray+w,r);
 float fillet=(1.-smoothstep(.012-w,.012+w,min(fret,bead)))*min(1.,.021/w);
 float corners=1.-smoothstep(.04-w,.04+w,length(edge-.327));
 float tileColour=mix(sky,leaf,max(fillet,corners));
 tileColour=mix(tileColour,mix(leaf,chalk*glint,1.-smoothstep(.06,.235,r)),star);
 float pearl=length(vec2(fract(24.*min(edge.x,edge.y))-.5,(d-.456)*24.));
 tileColour+=chalk*glitter*.63*(1.-smoothstep(.084,.35,pearl));
 float joint=min(abs(d-.376),abs(d-.46));
 tileColour*=.65+.35*smoothstep(.018-w,.018+w,joint);
 return vec3(mix(tileColour,.74*bed+.213,smoothstep(.11,.43,footprint)));
}
#endif
`
