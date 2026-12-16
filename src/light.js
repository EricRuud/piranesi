import {enamelGLSL} from './cupola.js'
import {inlayGLSL} from './emblems.js'
import {raySkin} from './rays.js'
import {solarAxis,rose,pane,transmitted} from './rose.js'
import {prism,prismLight} from './prism.js'
import {lanternfish} from './ribcage.js'
import {inFrame} from './frame.js'
import {glass} from './leviathan.js'
import {rainMaterial} from './squall.js'
import {medusa} from './medusa.js'
import {sailWind,sailVertex,sailLight} from './sails.js'
import {sampleCount} from './brine.js'
import {floodGLSL} from './basin.js'
import {burin,elevation} from './etching.js'
import {atlas,span} from './atlas.js'
import {order,orders} from './galleries.js'
import {moonlight} from './moon.js'
import {vapour,sunlight} from './vapour.js'
import * as T from '../vendor/three.module.min.js'
import {image,volume,surfaceMap} from './load.js'
export const uniforms={
  canopy:{value:new T.Vector4(0,0,0,0)},rain:{value:0},damp:{value:0},lamp:{value:0},poolDepth:{value:0},engraved:{value:1},byHeight:{value:1},squint:{value:0},
  basinBounds:{value:new T.Vector4(0,0,0,0)},basinMap:{value:null},
  archLink:{value:new T.Vector4(0,0,0,0)},farBasin:{value:null},
  plunge:{value:new T.Vector4(0,0,-10,0)},
  ripples:{value:Array.from({length:5},()=>new T.Vector4(0,0,-10,0))},
  coat:{value:Array.from({length:sampleCount},()=>new T.Vector4(0,0,0,0))},
  thighs:{value:Array.from({length:4},()=>new T.Quaternion())},
  sleeves:{value:Array.from({length:8},()=>new T.Quaternion())},
  walker:{value:new T.Vector4(0,0,0,-1)},reading:{value:0},expression:{value:new T.Vector2()},cold:{value:0},
  sun:{value:solarAxis.clone()}, shade:{value:null},lightMatrix:{value:new T.Matrix4()},
  lantern:{value:0},bank:{value:0},low:{value:0},field:{value:0},level:{value:0},mirror:{value:0},time:{value:0},phase:{value:0},overcast:{value:0},mist:{value:0},night:{value:0},lake:{value:0}
}
export const materials={}
export function lightField(h){
  const custom=orders.indexOf(order(h))
  if(custom!==-1)return 6+custom
  return ({tides:0,ruin:3,lake:4,moon:5})[h.kind]??(h.name.includes('Vestibule')?2:1)
}
const vertex=`
#ifdef BOTANY
${sailWind}
#endif
#ifdef KELP
${floodGLSL}
#endif
varying vec3 platePoint;
varying vec3 P,N,tint,fromEye;
varying vec2 st;
#ifdef BIRD
varying vec3 featherPosition;
#endif
uniform float time,level,lake;
#ifdef TRAVELLER
uniform vec2 expression;
uniform float reading,squint;
uniform vec4 sleeves[8],thighs[4];
vec3 jointTurn(vec3 p,vec4 q){
 return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);
}
vec4 easeJoint(vec4 q,float f){
 return normalize(mix(vec4(0.,0.,0.,1.),q.w<0.?-q:q,f));
}
#endif
#ifdef BOTANY
uniform highp sampler3D swell;
#endif
void main(){
 vec3 p=position;
 vec3 sourceNormal=normal;
 #ifdef TRAVELLER
 if(uv.x>=12.){
   // The two seam weights are shared between thigh joints and pelvis.
   int base=uv.x>=14.?2:0;
   vec2 w=vec2(uv.x-12.-float(base),uv.y);
   vec3 hip=vec3(base==0?.086:.101,0.,0.);
   vec4 a=thighs[base],b=thighs[base+1];
   float fixedPart=1.-w.x-w.y;
   p=p*fixedPart+(jointTurn(p+hip,a)-hip)*w.x+(jointTurn(p-hip,b)+hip)*w.y;
   sourceNormal=normal*fixedPart+jointTurn(normal,a)*w.x+jointTurn(normal,b)*w.y;
 }else if(uv.x>=2.){
   int side=2*int(floor((uv.x-1.5)*.5));
   vec4 bend=easeJoint(sleeves[side+1],1.-smoothstep(-.39,-.235,p.y));
   vec4 shoulder=easeJoint(sleeves[side]*vec4(-1.,-1.,-1.,1.),smoothstep(-.096,.055,p.y));
   vec3 hinge=vec3(0.,-.308,0.);
   p=jointTurn(hinge+jointTurn(p-hinge,bend),shoulder);
   sourceNormal=jointTurn(jointTurn(normal,bend),shoulder);
 }
 if(uv.x< -2.5&&uv.x> -4.5){
   // Sweep the upper lid down over the eye. Both lids, the lash line
   // and the cornea close together. Leave the spectacles stationary.
   if(uv.x< -3.5){
     // The beard moves with the chin. Keep the moustache on the upper lip.
     float jaw=4.*fract(uv.y);
     float corner=1.-smoothstep(.008,.03,abs(p.x));
     float lips=corner*(1.-smoothstep(.003,.011,abs(p.y-.036)))*smoothstep(.078,.091,p.z);
     p.y+=.0013*lips*(1.-jaw)*expression.x;
     p.x*=1.-.075*lips*expression.x;
     p.y-=.0084*jaw*expression.x;
     p.z-=.0017*jaw*expression.x;
     float brow=(1.-smoothstep(.004,.013,abs(p.y-.122)))*smoothstep(.064,.081,p.z);
     p.y+=brow*expression.y*mix(.0011,.0041,smoothstep(-.023,.023,p.x));
   }
   float clock=time+uv.x*1.71;
   float beat=clock+.28*sin(.88*clock)+.16*sin(1.97*clock);
   float blink=abs(mod(beat,4.39)-2.18);
   float lid=1.-smoothstep(.018,.126,blink);
   if(uv.x> -3.5)lid=max(lid,squint);
   // Rotate both globes about their own centres. Small eye movements
   // precede a glance down at the case and settle between blinks.
   if(uv.y>.5&&uv.y<1.5){
     float focus=uv.x< -3.5?reading:0.;
     float glance=.048*tanh(8.*sin(.94*clock+.45*sin(2.1*clock)));
     vec2 turn=vec2(glance+.012*sin(4.76*clock)-.054*focus,
                    .018*tanh(7.*sin(1.71*clock))-.174*focus);
     vec3 pivot=vec3(sign(p.x)*.0301,.1049,.066);
     vec3 delta=p-pivot;
     delta.xy+=turn*delta.z;
     delta.z-=dot(turn,delta.xy);
     p=pivot+delta;
     sourceNormal.xy+=turn*normal.z;
     sourceNormal.z-=dot(turn,sourceNormal.xy);
   }
   float across=abs(abs(p.x)-.0302);
   float socket=(1.-smoothstep(.011,.019,across))*smoothstep(.044,.061,p.z);
   float close=clamp(p.y-.0999,0.,.0105)*(1.-smoothstep(.110,.119,p.y));
   p.y-=close*socket*lid;
   p.z+=.0018*socket*lid*(1.-smoothstep(.003,.011,abs(p.y-.104)));
 }
 #endif
 #if defined(BIRD) && defined(USE_INSTANCING)
 // Only the starling mesh uses -6. Folded rooks and gulls are also
 // instanced and carry separate feather shading tags at -9 and -10.
 if(uv.x== -6.){
    // A shoulder stroke and a delayed fold at the wrist. The wing
    // surface and its primaries share both articulated bends.
    float size=length(instanceMatrix[0].xyz);
    float seed=size*413.8;
    float phase=(27.4-3.47*size)*time+seed+.67*sin(time*2.51+.77*seed);
    float beat=smoothstep(-.58,.19,sin(time*2.21+seed)+.44*cos(3.9*time-1.55*seed));
    // The drive takes less time than recovery, followed by a short glide.
    phase-=.244*sin(phase);
    float a=.113+(.055+.849*beat)*sin(phase);
    float b=(.066+.492*beat)*sin(phase-1.23)-.22;
    float s=sign(p.x);
    vec2 q=vec2(abs(p.x),p.y);
    vec2 norm=vec2(s*normal.x,normal.y);
    if(q.x>.128){
       mat2 wrist=mat2(cos(b),sin(b),-sin(b),cos(b));
       vec2 pivot=vec2(.128,.043);
       q=pivot+wrist*(q-pivot);
       norm=wrist*norm;
    }
    mat2 shoulder=mat2(cos(a),sin(a),-sin(a),cos(a));
    vec2 root=vec2(.019,.026);
    p.xy=(root+shoulder*(q-root))*vec2(s,1.);
    sourceNormal.xy=shoulder*norm*vec2(s,1.);
 }
 #endif
 #ifdef FISH
 float phaseShift=dot(instanceMatrix[3].xyz,vec3(.17,.92,.22));
 float tail=smoothstep(.0,.715,.318-p.z);
 float angle=8.2*time+8.13*p.z+phaseShift;
 p.x+=.092*sin(angle)*tail*tail;
 sourceNormal.z-=sourceNormal.x*(.754*cos(angle)*tail-.32*sin(angle))*tail;
 #endif
 #ifdef BOTANY
 ${sailVertex}
 if(uv.x<-44.){
    // The moving surface is sampled in world space below.
 }else if(uv.x<-40.){
    float seed=instanceMatrix[3].x;
    float roll=sin(time*7.+seed*12.7)*.009;
    p.y+=roll*uv.y*uv.y;
 }else if(uv.x<-36.){
   float v=uv.y;
   float wind=1.-smoothstep(-8.,-7.44,level);
   float gust=sin(time*3.21-.98*position.x+.63*position.z);
   float a=time*(1.4+4.3*wind)-v*8.29+position.z*1.21-.8*position.x;
   float wave=.16*sin(a)+.041*sin(2.17*a+.86*position.z);
   p.y=max(.003,p.y+v*((1.-wind)*.18+.113*gust+wave*wind));
   p.z+=v*(.077*cos(a)+.113*gust);
   p.x-=v*v*(.095+.051*gust);
   sourceNormal.x+=sourceNormal.y*v*(.693*cos(a)+.16*cos(2.17*a))*wind;
 }else if(uv.x<-33.){
   // A southerly wind carries the falling flakes round the columns.
   float k=dot(position,vec3(1.79,6.717,3.1));
   float age=time*(1.+.18*sin(k));
   p.y=mod(p.y-.97*age,44.);
   p.x+=1.31*sin(.735*age+.418*position.z)+.47*cos(k+age*1.73);
   p.z+=.31*sin(1.84*age+k)-1.37*age+1.75*sin(.63*time+.47*p.x);
   p.xz=mod(p.xz+24.,48.)-24.;
   vec2 flake=vec2(uv.x+34.,uv.y);
   float distanceToEye=distance(cameraPosition,(modelMatrix*vec4(p,1.)).xyz);
   p+=transpose(mat3(viewMatrix))*vec3(flake.x,flake.y,0.)*smoothstep(.13,2.14,distanceToEye);
   sourceNormal=vec3(0.,1.,0.);
 }else if(uv.x<-29.){
   // Static snow caps and pendent ice.
 }else if(uv.x<-19.){
   if(uv.x<-20.5){
     float side=uv.x<-21.5?-1.:1.;
     float k=dot(instanceMatrix[3].xz,vec2(9.11,4.86));
     float feel=side*time*1.71+.52*sin(time*3.+k)+k+uv.y;
     p.x+=side*.053*uv.y*uv.y*cos(feel);
     p.y+=.039*uv.y*uv.y*sin(feel*.75);
   }
 }else if(uv.x<-15.){
   p.y+=.008*cos(12.*position.x+time*3.27)+.006*sin(position.z*14.-time*4.);
 }else if(uv.x<-12.){
   float seed=uv.y*113.06;
   float life=(uv.x>-13.5?.49:.19)*(.71+.37*sin(seed*5.13));
   float f=fract(time/life+seed);
   p.y+=4.905*life*life*f*(1.-f);
   p.xz+=vec2(cos(3.1*seed),sin(3.1*seed))*(life*f*.48);
 }else if(uv.x<-10.){
   float jet=floor(uv.y*.5);
   float travel=uv.y-2.*jet;
   float k=(travel*(jet<13.?1.742:.998)-time)*8.7+jet*2.4;
   p.xz+=travel*(.014*vec2(cos(2.3*k),sin(1.3*k))+.009*vec2(sin(k),cos(3.*k)));
 }
 if(lake>.5){
    float f=dot(instanceMatrix[3].xz,vec2(.44,-.617));
    p.y+=.008*sin(.94*time+f);
 }
 #endif
 #ifdef KELP
 float u=uv.y;
 float anchor=(modelMatrix*instanceMatrix[3]).y;
 float reach=length(instanceMatrix[1].xyz);
 vec4 stream=flood((modelMatrix*instanceMatrix[3]).xz);
 float wet=clamp((level+stream.r-anchor+.2)/reach,0.,1.);
 float a=dot(instanceMatrix[3].xz,vec2(.73,1.037));
 // Move an entire tuft with the travelling current. Flexible tips trail
 // behind the stipe. Local turbulence is mostly confined to the edges.
 float lag=time-u*(.28+.39*min(2.,reach));
 float eddy=sin(.483*lag+.39*a)+.56*cos(.947*lag-.6*a);
 float lift=smoothstep(-.82,.76,eddy);
 float flex=u*u*(.057+wet*(.32+.43*lift));
 float flutter=sin(lag*(4.21+.57*sin(a*7.))-u*7.8+5.6*a);
 float sway=sin(1.63*lag+a+eddy)+.39*cos(3.14*lag+.37*a)+.17*u*flutter;
 p.x+=flex*sway*.53;
 p.z+=flex*(.37*cos(lag+u*2.+a*.7)+.18*flutter);
 p.y-=u*u*(.071+.41*(1.-wet)+.11*wet*sway*sway);
 sourceNormal.y-=.39*flex*sway*sourceNormal.x;
 #endif
 mat4 m=modelMatrix;
 #ifdef USE_INSTANCING
 m=m*instanceMatrix;
 #endif
 // Three composes modelViewMatrix in double precision. Apply the
 // instance in the bay's frame before projecting into camera space.
 vec4 bayPoint=vec4(p,1.);
 #ifdef USE_INSTANCING
 bayPoint=instanceMatrix*bayPoint;
 #endif
 vec4 viewPoint=modelViewMatrix*bayPoint;
 vec3 original=(modelMatrix*bayPoint).xyz;
 P=original;
 #ifdef KELP
 // Let each blade tip trail downstream while its root stays in
 // the original joint. Shorten vertically as the current bends it.
 vec2 drag=stream.gb/(.69+length(stream.gb));
 float dragWeight=wet*u*u*min(2.4,reach);
 P.xz+=min(1.73,reach)*flex*vec2(.27*sway,.19*eddy+.128*sin(a+1.49*lag));
 P.xz+=.82*drag*dragWeight;
 P.y-=.39*dot(drag,drag)*dragWeight;
 #endif
 #ifdef BOTANY
 if(uv.x<-44.){
   vec3 coord=vec3(P.xz,time)/9.6+vec3(.5/128.,.5/128.,.5/96.);
   vec3 w=textureLod(swell,coord,0.).rgb-.5;
   P.y+=.12972*w.r;
   sourceNormal.xz-=.44*w.gb*sourceNormal.y;
 }else if(uv.x<-40.&&instanceMatrix[3].x>0.){
   float seed=instanceMatrix[3].x;
   float f=fract((time-2.41*(seed-15.81))/23.);
   float tumble=abs(sin(f*38.4+seed*3.21));
   float size=smoothstep(.0,.034,f)*(1.-smoothstep(.43,.55,f));
   P=instanceMatrix[3].xyz+size*(P-instanceMatrix[3].xyz);
   P.x-=28.1*f+.21*sin(f*31.);
   P.z-=2.37*sin(6.25*f)+.131*cos(seed+37.*f);
   P.y+=(.174*tumble*tumble+.016)*size-.244*(1.-size);
 }
 #endif
 #ifdef KELP
 // At the extraordinary ebb the tallest blades lose their buoyancy.
 // Their roots stay in the joints of the pavement.
 if(anchor< -7.9 && level< -3.){
   float h=max(0.,P.y+8.);
   float fallen=smoothstep(-.4,.63,P.y-level)*smoothstep(0.,.27,h);
   float fold=fallen*(1.-smoothstep(-7.96,-3.,level));
   P.y-=h*fold*(.942+.028*cos(a+u*4.2));
   P.xz+=vec2(.76,.24*sin(a))*h*fold;
 }
 #endif
 // Inverse transpose for independently scaled column, plant and animal axes.
 mat3 basis=mat3(m);
 vec3 norm2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
 platePoint=position*sqrt(norm2);
 N=normalize(basis*(sourceNormal/max(norm2,vec3(.0000001))));
 st=uv;
 #ifdef BIRD
 featherPosition=position;
 #endif
 tint=vec3(1.);
 #ifdef USE_INSTANCING_COLOR
 tint=instanceColor;
 #endif
 #if defined(STATUE) || defined(FISH) || defined(BIRD) || defined(BOTANY) || defined(TRAVELLER)
 tint*=color;
 #endif
 // World-space flow and buoyancy come after the rigid transform.
 viewPoint.xyz+=mat3(viewMatrix)*(P-original);
 fromEye=viewPoint.xyz*mat3(viewMatrix);
 gl_Position=projectionMatrix*viewPoint;
}`
const atmos=moonlight+`
uniform float time,overcast,night,mist,lake,mirror,level,cold;
${elevation}
uniform vec4 walker;
#ifdef TRAVELLER
uniform vec4 coat[${sampleCount}];
#endif
uniform vec3 sun;
#if defined(PAVEMENT) || defined(STONE) || defined(STATUE)
${pane}
#endif
vec3 haze(vec3 ray){
 vec3 halo=mix(vec3(.98,.992,1.),vec3(1.,.755,.526),1.-smoothstep(.14,.39,sun.y));
 return mix(mix(mix(vec3(.72,.81,.823),vec3(.228,.331,.352),.87*lake),halo,pow(max(0.,dot(ray,sun)),4.)),vec3(.138,.196,.263),night);
}`
// Broken reflections from high windows. Anchor each pool to its actual
// slab so it doesn't travel with the player or repeat in the next hall.
const pools=[
 ['bed',-9.09,15.98,2.36,1.81,.418],
 ['rooks',.13,-.4,3.34,2.39,.447],
 ['alcove',-16.41,-20.74,3.83,1.37,.81],
 ['child',-15,-20,1.39,1.41,.77],
 ['meeting',9,0,2.56,1.99,.361],
 ['catalogue',-9,0,1.82,1.77,.38],
 ['water',-.49,1.34,2.31,2.5,.44]
].map(([kind,x,z,w,d,power])=>{
  const h=atlas.find(h=>h.kind===kind)
  const pos=[h.x*span+x,h.z*span+z].map(v=>v.toFixed(3))
  return `{
    vec2 spot=P.xz-vec2(${pos});
    if(max(abs(spot.x),abs(spot.y))<8.){
       vec2 delta=(spot+vec2(.29,-.19)*(P.y-1.))/vec2(${w},${d});
       float mask=1.-smoothstep(.096,1.55,dot(delta,delta)+.35*(stone.g-.61));
       float incidence=.29+.71*max(0.,dot(n,normalize(vec3(-.38,.81,.34))));
       color+=albedo*solarWhite()*mask*${power}*incidence*(1.-smoothstep(4.,8.,P.y));
    }
  }`
}).join('\n')
const fragment=atmos+sunlight+floodGLSL+inlayGLSL+enamelGLSL+`
#if defined(STONE) || defined(PAVEMENT) || defined(STATUE) || defined(RELIEF) || defined(BOTANY) || defined(TRAVELLER)
${prismLight}
#endif
varying vec2 st;
${burin}
varying vec3 P,N,tint,fromEye;
#ifdef BIRD
varying vec3 featherPosition;
#endif
uniform sampler2D marble, relief,shade,wear;
uniform highp sampler3D swell,shimmer;
uniform float phase;
uniform highp sampler3D irradiance;
uniform float field;
#if defined(STONE) || defined(PAVEMENT) || defined(RELIEF)
// The light between the south-east Minotaurs. Trace a perspective
// continuation of the corner, visible briefly from the diagonal. The
// marble itself stays where it was when the visitor steps up to it.
vec3 betweenGuardians(vec3 stone,vec3 ray){
 const float s=.70710678;
 vec2 along=vec2(s,s),across=vec2(s,-s);
 float distanceIn=dot(vec2(21.)-cameraPosition.xz,along);
 float side=dot(cameraPosition.xz,across);
 float depth=dot(P.xz-vec2(21.),along);
 float axis=dot(ray.xz,along);
 float faith=smoothstep(4.7,10.,distanceIn)*(1.-smoothstep(18.,26.,distanceIn));
 faith*=(1.-smoothstep(.86,4.1,abs(side)))*(1.-smoothstep(2.22,4.27,abs(cameraPosition.y)));
 faith*=smoothstep(-1.5,.46,depth)*(1.-smoothstep(1.12,3.6,level));
 if(axis<.74||faith<=.001)return stone;
 vec2 slope=vec2(dot(ray.xz,across),ray.y)/axis;
 vec2 q=vec2(side,cameraPosition.y)+distanceIn*slope;
 float rim=length(vec2(q.x,max(0.,q.y-2.48)));
 float mask=(1.-smoothstep(1.36,2.19,rim))*smoothstep(-.41,.27,q.y);
 if(mask<=.001)return stone;
 vec2 end=q+29.*slope;
 float reach=length((end-vec2(.18,1.94))*vec2(1.,.84));
 float bloom=exp(-.246*reach*reach);
 vec3 veil=vec3(.052,.067,.077)+vec3(.698,.707,.682)*bloom;
 // Receding ribs and intermittent pools of light. The floor returns
 // a faint, stretched image of the distant lights.
 for(int i=5;i>=1;i--){
    float d=float(i)*4.8;
    vec2 pt=q+slope*d;
    float r=length(vec2(pt.x,max(0.,pt.y-2.34)));
    float edge=exp(-72.*(r-1.48)*(r-1.48));
    float facing=smoothstep(-.28,.18,pt.y);
    float fog=.045+.007*d;
    veil=mix(veil,vec3(.81,.928,.977)*fog,.89*smoothstep(1.42,1.65,r)*facing);
    veil+=vec3(.067,.071,.078)*edge*facing;
    veil+=vec3(.069,.075,.074)*exp(-35.*pt.y*pt.y-1.07*r*r);
 }
 for(int i=0;i<5;i++){
    float k=float(i);
    float t=time*(.43+.037*k)+4.48*k;
    vec2 a=end-vec2(1.11*sin(t),1.41+.46*cos(k*16.7)+.083*sin(t*2.3));
    vec3 hue=mix(vec3(.93,.938,.97),vec3(1.,.59,.258),step(.58,sin(k*2.71)));
    float glare=1./(1.+dot(a,a)*98.);
    a.y=(a.y+3.12)*.16;
    glare+=.108/(1.+dot(a,a)*6.);
    veil+=hue*glare*(.928+.38*sin(t*3.41));
 }
 return mix(stone,veil,faith*mask*(.927+.062*cos(time*.89)));
}
#endif
float cosineLobe(vec4 sh,vec3 n){
 float a=sh.a*(2./3.);
 return max(.17*a,a+dot(sh.xyz-vec3(128./255.),n));
}
#if defined(PAVEMENT) || defined(STONE)
// Integral of a periodic groove centred on each integer. Evaluate the
// primitive on either side of the pixel, even if it covers many joints.
// Never differentiate a wrapped UV or the staggered part of a header.
vec2 grooves(vec2 p,vec2 footprint,vec2 radius){
 vec2 a=p+radius-.5*footprint,b=a+footprint;
 vec2 area=2.*radius*(floor(b)-floor(a))
         +min(fract(b),2.*radius)-min(fract(a),2.*radius);
 return clamp(area/footprint,0.,1.);
}
#endif
vec2 indirect(vec3 p,vec3 n){
 vec2 xz=mod(p.xz+24.,48.);
 vec3 cell=clamp((vec3(xz,p.y+8.)+.54*n.xzy)/48.,.5/64.,63.5/64.);
 vec3 uv=(cell+vec3(0.,mod(field,2.)+2.*floor(field/6.),floor(mod(field,6.)*.5)))/vec3(2.,4.,3.);
 return vec2(cosineLobe(texture(irradiance,uv),n),
   cosineLobe(texture(irradiance,uv+vec3(.5,0.,0.)),n));
}
uniform mat4 lightMatrix;
float shadow(vec3 n,float openSky){
 // Beyond the shadow map, approximate exposure from the baked sky
 // visibility. Keep the arches and their recessed sides in shadow.
 float shelter=mix(.045,.56,smoothstep(.084,.43,openSky));
 vec3 sc=(lightMatrix*vec4(P+n*.027,1.)).xyz*.5+.5;
 vec2 edge=abs(sc.xy-.5);
 float f=smoothstep(.4,.498,max(edge.x,edge.y));
 if(f>=1.)return shelter;
 // Weight taps about the actual projected contact, not the nearest texel.
 // Integrating a quadratic B-spline avoids stairsteps on small silhouettes.
 vec2 size=vec2(textureSize(shade,0));
 vec2 texel=sc.xy*size;
 vec2 o=floor(texel),delta=texel-o;
 vec2 a=.5*(1.-delta)*(1.-delta),c=.5*delta*delta;
 vec2 b=1.-a-c;
 vec3 wx=vec3(a.x,b.x,c.x),wy=vec3(a.y,b.y,c.y);
 float cover=0.;
 float slope=1.-max(0.,dot(n,sun));
 float z=sc.z-(.000127+.000166*slope);
 for(int i=0;i<3;i++)for(int j=0;j<3;j++){
   vec2 uv=(o+vec2(float(i),float(j))-.5)/size;
   cover+=wx[i]*wy[j]*step(z,texture2D(shade,uv).r);
 }
 return mix(cover,shelter,f);
}
void main(){
 // Sample on the fluid side of the face. This also lights the
 // portions between the astronomical tide and a travelling crest.
 vec4 surgeCell=vec4(0.);
 if(abs(P.y-level)<max(basinBounds.z,basinBounds.w)+14.)
    surgeCell=flood(P.xz+.165*N.xz);
 float waterline=level+surgeCell.r;
 float daylight=sunlightAtHeight(P);
 if(mirror>.5&&P.y<waterline-.04)discard;
 vec3 ray=fromEye;
 float dist=length(ray);
 ray/=dist;
 vec3 n=normalize(N);
 #ifdef SPRAY
 // Small silver strokes, with gaps where the water is almost clear.
 // Leave the rim of each drop bright even in shadow.
 if(st.x>=4.){
    float u=st.x-4.,v=st.y;
    vec2 q=vec2(.248*u,.189*v)+vec2(tint.r*9.27,tint.b*.054);
    vec2 tuft=texture2D(marble,q).gr;
    float cell=texture2D(wear,q*2.41+tuft*.072).r;
    float froth=smoothstep(.25,.79,.47*tuft.x+.53*cell+.23*v);
    float bound=(1.-smoothstep(.27,.96,abs(2.*u-1.)))*smoothstep(.024,.22,v);
    bound*=1.-smoothstep(.73,1.,v+.37*(tuft.y-.5));
    float veil=bound*tint.b*smoothstep(.35,1.44,dist)*(.64+.76*froth);
    float grain=fract(dot(floor(gl_FragCoord.xy),vec2(.543,.236)));
    if(grain>=veil)discard;
    float scatter=.82+.14*tuft.y+.12*abs(dot(n,sun));
    vec3 tintSea=mix(vec3(.209,.537,.602),vec3(.983,1.,1.),froth);
    gl_FragColor=vec4(tintSea*scatter*(1.-night*.76),0.);
    return;
 }
 if(st.x>=2.){
    // A perforated sheet curls out from the stone. Fade at the
    // sides, opening holes along the thinning upper edge.
    float u=st.x-2.,v=st.y;
    vec2 p=vec2(u*.53,v*.246)+vec2(tint.r*7.31,tint.b*.215);
    vec2 cells=texture2D(marble,p).rg;
    float filaments=texture2D(wear,p*1.14+cells*.037).r;
    float edge=1.-smoothstep(.67,1.,abs(2.*u-1.));
    float density=.48+.67*cells.x+.54*filaments-.83*v;
    density*=edge*smoothstep(.0,.21,tint.b)*smoothstep(.29,1.17,dist);
    if(fract(dot(floor(gl_FragCoord.xy),vec2(.543,.236)))>density)discard;
    float light=.63+.32*cells.y+.23*filaments;
    vec3 fan=mix(vec3(.298,.529,.615),vec3(.975,1.,.99),.46+.46*v+.18*tint.g);
    gl_FragColor=vec4(fan*light*(1.-night*.73),0.);
    return;
 }
 float rimLight=1.-abs(dot(n,ray));
 float sparkle=pow(max(0.,dot(n,normalize(sun-ray))),7.);
 float gloss=.42*rimLight+.37*max(.0,dot(n,sun))+.64*sparkle;
 float alpha=clamp(.49+.66*gloss,.0,1.)*smoothstep(.32,1.14,dist);
 if(fract(dot(floor(gl_FragCoord.xy),vec2(.543,.236)))>alpha)discard;
 vec3 bead=mix(tint*vec3(.482,.656,.72),vec3(1.),min(1.,gloss+.27));
 gl_FragColor=vec4(bead*(1.-night*.68),0.);
 return;
 #endif
 #ifdef TRAVELLER
 // A short boom can pass through a raised elbow before reaching the
 // head. Thin the ink in screen space so overlapping folds and back
 // faces leave the same gaps, without sorting translucent garments.
 if(mirror<.5&&walker.w>=0.&&dist<1.66){
    vec3 arm=cameraPosition-walker.xyz;
    arm.y=max(0.,arm.y-1.82);
    float nearBody=smoothstep(.72,1.31,length(arm));
    float cover=min(smoothstep(.15,.64,dist),max(nearBody,smoothstep(1.26,1.66,dist)));
    vec2 pixel=floor(gl_FragCoord.xy);
    float stipple=fract(dot(pixel,vec2(.118,.423))+.118*sin(.37*pixel.x+.53*pixel.y));
    if(cover<=stipple)discard;
 }
 #endif
 #ifdef BOTANY
 // The leaf lies on the meniscus. A planar mirror of its underside
 // would project a second leaf beyond the rippling edge.
 if(st.x<-44.&&mirror>.5)discard;
 if(st.x<-29.&&st.x>-36.&&P.y<level-.033)discard;
 if(st.x<-33.&&st.x>-36.){
    vec2 flakes=vec2(st.x+34.,st.y)/max(.001,tint.b);
    if(dot(flakes,flakes)>.246)discard;
    float sparkle=.5+.5*cos(dot(P,vec3(4.,7.,5.))+time*3.);
    float intensity=mix(.763,1.,sparkle);
    gl_FragColor=vec4(vec3(.873,.941,1.)*intensity,.5);
    return;
 }
 #endif
 #if defined(KELP) || defined(FISH) || defined(BIRD) || defined(BOTANY) || defined(TRAVELLER) || defined(STATUE)
 #ifdef BIRD
 if(!gl_FrontFacing&&st.x> -10.5)n=-n;
 #else
 if(!gl_FrontFacing)n=-n;
 #endif
 #endif
 vec3 wt=pow(abs(n),vec3(6.));
 wt/=max(.001,wt.x+wt.y+wt.z);
 // Blend three projected samples in colour space. Interpolating their
 // coordinates first would pull the grain round curved flutes and capitals.
 vec3 stone=wt.x*texture2D(marble,P.zy*.165).rgb+
            wt.y*texture2D(marble,P.xz*.165).rgb+
            wt.z*texture2D(marble,P.xy*.165).rgb;
 #ifdef STATUE
 stone=wt.x*texture2D(marble,P.zy*.24).rgb+wt.y*texture2D(marble,P.xz*.24).rgb+wt.z*texture2D(marble,P.xy*.24).rgb;
 stone=mix(stone,vec3(.81),.57);
 #endif
 #if defined(STONE) || defined(STATUE)
 // A pixel covering several normal directions receives a broader,
 // weaker reflection. Measure the footprint before any divergent work.
 vec3 slopeX=dFdx(n),slopeY=dFdy(n);
 float normalVariance=min(.36,.21*(dot(slopeX,slopeX)+dot(slopeY,slopeY)));
 #endif
 vec3 albedo=tint;
 #ifdef STATUE
 albedo=pow(max(vec3(.055),albedo),vec3(.74))*1.06;
 #endif
 #ifdef BIRD
 if(st.x< -8.5){
    // Anisotropic strands curl around the face and breast. Keep them
    // attached to the local coordinate system while the bird banks.
    vec3 q=featherPosition;
    float down=st.x< -10.5?1.:0.;
    vec2 uv=vec2(abs(q.x)+q.y*.74-q.z*.43,q.z+.137*q.x+.5*q.y);
    float drift=texture2D(marble,uv*4.).r-.675;
    uv.x+=.006*drift;
    vec2 thin=texture2D(marble,uv*vec2(67.,9.)).rg-.696;
    float pattern=texture2D(marble,(uv+.11*q.y)*vec2(18.,36.)).g-.654;
    float variation=(.083*drift+.243*thin.x+.172*pattern)*(1.-smoothstep(3.,8.,dist));
    float side=smoothstep(.038,.138,abs(q.x));
    float grey=st.x== -10.?side*(1.-smoothstep(-.1,.197,q.z)):.0;
    albedo*=vec3(1.)+variation*(1.+down*.44)-vec3(.16,.14,.112)*grey;
    n=normalize(n+vec3(thin-.01,pattern)*(.146+.084*down));
 }else if(st.x< -7.){
    vec3 q=featherPosition*vec3(169.,101.,122.);
    vec2 uv=q.xy+q.z*vec2(.37,.92);
    float fibres=texture2D(marble,uv*.38).g;
    float grain=texture2D(marble,vec2(uv.x*.31,uv.y)*1.118).r;
    albedo*=.681+.312*fibres+.152*grain;
 }
 if(st.x>=0.){
   float x=fract(st.x);
   float barb=sin(112.*st.y+14.*abs(x-.5));
   albedo*=.942+.058*barb;
   albedo+=vec3(.11)*exp(-pow(abs(x-.5)*26.,2.));
   bool folded=st.x>8.99&&st.x<=13.01;
   bool open=(st.x>1.99&&st.x<5.01)||st.x>14.99;
   if(folded||open){
     bool stars=folded?abs(st.x-9.)<.01||(st.x>9.99&&st.x<11.1):st.x<3.5||abs(st.x-15.)<.01;
     vec2 plate=folded?vec2(featherPosition.z+.141,featherPosition.y-.043)*vec2(10.4,14.8):
       vec2(abs(featherPosition.x)-.441,featherPosition.z+.049)*vec2(6.21,7.2);
     float a=atan(plate.y,plate.x);
     float star=1.-smoothstep(.0,.081,length(plate)-(.384+.538*pow(.5+.5*cos(5.*a-.31),1.94)));
     vec2 cell=plate*vec2(2.44,3.27);
     vec2 seed=floor(cell);
     float wobble=fract(sin(dot(seed,vec2(71.19,12.63)))*1333.);
     vec2 drop=fract(cell)-.5+vec2(.31,.184)*(wobble-.5);
     float rain=(1.-smoothstep(.072,.124,length(drop*vec2(.39,1.))))*smoothstep(.07,.31,wobble);
     albedo=mix(albedo,vec3(.94,.917,.859),stars?star*.98:rain*.88);
   }
 }
 #elif defined(TRAVELLER)
 if(st.x> -2.){
    vec2 threads=vec2(204.,132.)*st;
    vec2 fade=1.-smoothstep(vec2(.14),vec2(1.7),fwidth(threads));
    float nap=texture2D(marble,st*1.23).g;
    albedo*=.813+.264*nap+.047*dot(fade,sin(threads*3.14));
 }
 #elif defined(FISH)
 if(st.x>=0.&&st.x<1.01){
    float t=st.x;
    float scale=sin(t*256.+cos(st.y*41.))*sin(st.y*42.+sin(t*135.));
    float line=exp(-pow(abs(st.y-.154)*36.,2.));
    float stripes=sin(96.*t+.95*sin(st.y*11.));
    albedo*=1.+.13*scale+.21*line-.19*smoothstep(.26,.87,st.y)*stripes;
    albedo+=vec3(.134,.143,.127)*line;
 }else if(st.x>=2.)albedo*=.87+.13*cos(119.*st.x);
 #elif defined(RELIEF)
 vec3 plate=texture2D(relief,st).rgb;
 vec2 tangent=clamp((plate.xy-.5)*1.996,-1.,1.);
 vec3 axis=vec3(n.z,0.,-n.x);
 n=normalize(n*sqrt(max(.036,1.-dot(tangent,tangent)))+axis*tangent.x+vec3(0.,tangent.y,0.));
 albedo*=.965*(.055+1.04*plate.z)*(.776+.329*stone);
 #elif defined(KELP)
 float tissue=texture2D(marble,st*vec2(.14,.52)+P.zx*.14).g;
 float rib=1.-smoothstep(.013,.063,abs(st.x-.5));
 float stripe=cos(st.x*69.+sin(st.y*27.+P.y))*.036;
 float tip=smoothstep(.25,.86,st.y);
 albedo*=clamp(.51+tissue*.57+stripe+.36*rib,.36,1.4);
 albedo*=mix(vec3(.49,.48,.46),vec3(1.07,1.03,.89),tip);
 if(st.x>1.)albedo*=vec3(1.61,1.34,.94);
 #elif defined(BOTANY)
 if(st.x>=0.&&st.x<=1.){
   float angle=st.x*19.;
   float vein=1.-smoothstep(.012,.057,abs(fract(angle)-.5));
   float branch=cos(75.*st.y+10.*abs(fract(angle)-.5));
   albedo*=.74+.39*vein+.06*branch+.26*stone.r;
 }else if(st.x>1.){
   float pleat=.031*cos(45.*st.x+2.*st.y);
   albedo*=.85+.19*stone.r+pleat;
 }
 #elif defined(PLAIN)
 albedo*=.98;
 #else
 float grain=dot(wt,vec3(texture2D(marble,P.zy*.053).g,
       texture2D(marble,P.xz*.053).g,texture2D(marble,P.xy*.053).g));
 albedo*=clamp((stone-.65)*1.18+.84+(grain-.72)*.32,.34,1.16);
 float patina=smoothstep(.64,.91,grain+.22*sin(P.y*2.9)+stone.g*.12);
 albedo*=1.-.47*patina*(1.-smoothstep(-.3,1.2,P.y));
 #ifdef PAVEMENT
 if(dist<2.94&&abs(n.y)>.85){
   // Fine mineral grain becomes visible when kneeling by a tide pool.
   float grime=texture2D(marble,P.xz*2.91).r-.653;
   float pores=texture2D(marble,P.zx*6.274).g-.697;
   albedo*=1.+(.513*grime+.264*pores)*(1.-smoothstep(.14,2.94,dist));
 }
 if(st.x>7.9)albedo=inlay(2.*(st-vec2(8.5,.5)),tint,stone);
 vec2 tile=P.xz/vec2(2.,1.5);
 vec2 area=max(fwidth(tile),vec2(.014));
 vec2 seam=grooves(tile,area,vec2(.0075));
 albedo*=1.-.36*(seam.x+seam.y-seam.x*seam.y);
 vec2 centreTile=floor(tile);
 vec2 neighbour=sign(fract(tile)-.5);
 vec2 gap=.5-abs(fract(tile)-.5);
 vec2 weight=max(vec2(0.),.5-gap/area);
 vec2 pattern=vec2(71.,23.);
 float start=dot(centreTile,pattern);
 vec2 turn=pattern*neighbour;
 float tiles=mix(mix(cos(start),cos(start+turn.x),weight.x),
         mix(cos(start+turn.y),cos(start+turn.x+turn.y),weight.x),weight.y);
 albedo*=.91+.09*tiles*(1.-smoothstep(.32,1.08,max(area.x,area.y)));
 #endif
 #endif
 #if defined(STONE) || defined(PAVEMENT) || defined(RELIEF) || defined(STATUE)
 // Split stone and traces of salt below an old high-water line. Texture
 // coordinates are metric so a fallen block and a standing one have
 // fractures of the same size. G stores light on the lips of the cuts.
 vec3 block=platePoint;
 vec2 surface=wt.x>wt.z?P.zy:P.xy;
 if(wt.y>.54)surface=P.xz;
 vec4 decay=texture2D(wear,surface*.125);
 float fracture=decay.r;
 float scour=decay.g-.5;
 float mineral=decay.b;
 float broken=decay.a-.5;
 float gutter=smoothstep(.386,.961,mineral+broken*.42);
 float salt=1.-smoothstep(.4,3.98,P.y+broken+.38*stone.g);
 float erosion=(.26+.56*salt+.33*gutter)*(1.-smoothstep(9.,38.,dist));
 #ifdef STATUE
 erosion*=.24;
 #endif
 #ifdef STONE
 // Mortar beds with staggered headers. Only broad dressed faces get
 // courses. The profiles of the small mouldings are left intact.
 float wall=1.-smoothstep(.018,.11,abs(n.y));
 float dressed=smoothstep(.94,.999,max(abs(n.x),abs(n.z)));
 float broad=smoothstep(.72,1.2,max(abs(block.x),abs(block.z)));
 vec2 blockSize=vec2(1.943,.812);
 vec2 bricks=(surface+vec2(.048,.025)*broken)/blockSize;
 vec2 width=max(vec2(.019),fwidth(surface))/blockSize;
 bricks.x+=floor(bricks.y)*.432;
 vec2 core=grooves(bricks,width,vec2(.0125+.011*mineral)/blockSize);
 vec2 lip=grooves(bricks,width,vec2(.025+.0085*gutter)/blockSize);
 float cut=core.x+core.y-core.x*core.y;
 float bevel=max(0.,lip.x+lip.y-lip.x*lip.y-cut);
 albedo*=1.+(.157*bevel-.433*cut)*wall*dressed*broad;
 #endif
 albedo*=max(.16,1.+erosion*(.65*scour-.69*fracture+.24*broken-.235*gutter));
 albedo*=1.-.22*salt*gutter;
 // Instance RGB also carries motifs and part IDs. Read them first,
 // then retain only reflectance, baked cavities, veins and weathering.
 float valueStone=max(0.,dot(albedo,vec3(.257,.655,.088)));
 #ifdef STATUE
 albedo=vec3(valueStone);
 #else
 // Cleaner cuts high up, dark graphite in the deep inlays. Retain the
 // value range used by the graver below the first open gallery.
 float cutStone=.049+.955*pow(valueStone,.84);
 albedo=vec3(mix(valueStone,cutStone,daylight));
 #endif
 #ifdef STONE
 if(st.x>119.99&&st.x<121.01)albedo=firmament(st,tint,stone.r);
 #endif
 #endif
 float d=max(dot(n,sun),0.);
 float ao=.8+.2*smoothstep(0.,3.,P.y);
 vec3 ambient=mix(vec3(.185,.209,.212),vec3(.532,.62,.68),.49+.48*n.y)*ao;
 // The two fields contain sky and sunlight bounced off stone respectively.
 vec2 light=indirect(P,n);
 float lit=shadow(n,light.x);
 float directStrength=cloudSun(P)*(1.-.77*overcast)*(1.-.31*smoothstep(16.,31.,P.y));
 vec3 skyFill=vec3(.865,1.18,1.42)*min(.412,light.x*1.17);
 vec3 reflectedSun=solarWhite()*min(.32,light.y*1.36)*directStrength;
 vec3 fill=skyFill+reflectedSun;
 fill=mix(fill,ambient,.29+.61*night);
 fill+=vec3(.027,.048,.056);
 vec3 color=albedo*(fill+solarWhite()*d*lit*directStrength);
 if(lake>.5&&P.y<32.)color+=albedo*.824*solarWhite()*lancets(P)*lit*d*cloudSun(P);
 #if defined(STONE) || defined(STATUE) || defined(PAVEMENT)
 // A wet ridge holds the last light when the recess behind it vanishes.
 if(bank>.01&&P.y>28.&&dist<17.){
    vec2 path=P.xz*3.3+.084*vec2(sin(P.y*4.5),cos(P.y*5.));
    vec3 beads=texture(swell,vec3(path/9.6,(P.y+.89*time)*.146)).rgb;
    float run=smoothstep(.59,.76,beads.r)*bank*(1.-abs(n.y));
    float rim=pow(1.-clamp(abs(dot(ray,n)),0.,1.),3.);
    color+=vec3(.71,.836,.913)*bank*(.038+.144*rim+.45*run);
 }
 #endif
 float wet=waterline-P.y;
 if(wet>-.14&&wet<13.&&level>-8.){
   // Back-project a refracted sun ray onto the moving interface.
   vec3 beam=refract(-sun,vec3(0.,1.,0.),.75188);
   vec2 focus=P.xz+beam.xz/beam.y*max(0.,wet)+.21*n.xz;
   // Follow the same currents as the surface. A compressed packet
   // crowds the caustics, then the patch spreads out in the wake.
   vec4 lens=flood(focus);
   focus+=beam.xz/beam.y*(lens.r-surgeCell.r)-.27*lens.gb;
   vec3 phaseUV=vec3(focus/9.6,time*(1.-.57*lake)/9.6);
   float caustic=texture(swell,phaseUV).a*1.92;
   caustic=caustic*caustic*(1.+.31*length(lens.gb))*(1.-.69*lens.a);
   float strength=(.23+.77*lit)*(.65+.35*d)*directStrength*(1.-night)*exp(-abs(wet)*.22);
   strength*=smoothstep(-.14,.15,wet)*(1.-.6*lake);
   color+=albedo*vec3(.139,.317,.282)*(caustic-.44)*strength;
 }
 if(wet<.1&&level>-8.){
   float soaked=exp(-abs(wet)*1.67);
   #if defined(STATUE) || defined(STONE) || defined(RELIEF) || defined(PAVEMENT)
   if(surgeCell.a>.01&&wet>-1.73){
     // Run-up around the point of impact. A moving comb of thin
     // highlights falls back with the draining film.
     float wall=1.-abs(n.y);
     vec3 film=textureLod(swell,vec3(P.xz*1.56,(P.y+phase*2.19)*.87),0.).rgb;
     float spray=surgeCell.a*wall*smoothstep(-1.72,.04,wet+.74*film.r);
     soaked=max(soaked,spray);
     float rib=pow(smoothstep(.38,.74,film.r+.19*film.g),3.);
     color=mix(color,vec3(.471,.674,.683)*(.48+.52*lit),.53*spray);
     color+=vec3(.69,.843,.87)*rib*spray*(.53+.68*lit);
   }
   // The high-water mark lingers after the sea withdraws. Channels of
   // water gather below it and descend in the direction of gravity.
   if(phase>121.&&P.y<17.47&&lake<.5&&level>-.52){
     float ebb=smoothstep(121.,124.,phase)*smoothstep(-.52,1.6,level);
     ebb*=1.-smoothstep(16.58,17.46,P.y+.23*stone.r);
     vec2 flow=P.xz*3.7+vec2(.05,-.12)*(P.y+time*.71);
     vec3 run=texture(swell,vec3(flow,(P.y+time*2.6)*.91)/9.6).rgb;
     float rivulet=smoothstep(.49,.81,run.r+.12*run.b)*(1.-abs(n.y));
     soaked=max(soaked,ebb*(.51+.43*rivulet));
     float glint=pow(max(0.,dot(normalize(n+vec3(run.g-.5,0.,run.b-.5)*.47),normalize(sun-ray))),39.);
     color+=vec3(.86,.934,.96)*rivulet*ebb*(.064+.71*glint)*(.24+.76*lit);
   }
   if(wet<0.&&wet>-15.&&night<.5&&dist<37.){
     // Project the reflected sunlight vertically up the wall. Reject rays
     // whose footprint on the water is shaded by a gallery or solid paving.
     float h=-wet;
     vec2 reach=P.xz+h*sun.xz/sun.y;
     vec4 bounce=flood(reach);
     reach+=(surgeCell.r-bounce.r)*sun.xz/sun.y-.24*bounce.gb;
     vec3 sc=(lightMatrix*vec4(reach.x,level+bounce.r,reach.y,1.)).xyz*.5+.5;
     float access=smoothstep(-.004,.001,texture2D(shade,sc.xy).r-sc.z);
     float facing=max(0.,dot(n,sun*vec3(1.,-1.,1.)));
     vec2 rad=texture(shimmer,vec3(reach,time*(1.-.57*lake))/9.6+vec3(.5/128.,.5/128.,.5/96.)).rg;
     rad*=rad*4.298;
     float caustic=mix(rad.x,rad.y,smoothstep(.74,2.86,h));
     float strength=smoothstep(.0,.25,h)*(1.-smoothstep(1.8,15.,h))*(1.-smoothstep(19.,37.,dist));
     strength*=cloudSun(vec3(reach.x,level+bounce.r,reach.y))*(1.-.77*overcast)*(.12+.88*access)*(.14+.86*facing);
     color+=albedo*vec3(.186,.267,.258)*strength*caustic;
   }
   #endif
   color*=1.-.185*soaked;
   color+=solarWhite()*pow(max(0.,dot(n,normalize(sun-ray))),84.)*lit*soaked;
 }
 color*=1.-.24*overcast;
 #ifdef KELP
 float lightThrough=max(0.,dot(-n,sun));
 float glaze=pow(max(0.,dot(n,normalize(sun-ray))),48.);
 color+=albedo*(.15+(.55+.51*lit)*lightThrough)*directStrength;
 color+=vec3(.31,.36,.19)*glaze*(.41+.54*lit);
 #endif
 #ifdef BIRD
 float shine=pow(max(0.,dot(n,normalize(sun-ray))),49.);
 color+=albedo*(.109+.18*max(dot(-n,sun),0.));
 color=mix(color,color/(.67+color*.53),.54);
 color+=vec3(.058,.065,.073)*pow(max(0.,1.-abs(dot(n,ray))),3.);
 color+=vec3(.104,.097,.092)*shine;
 if(st.x< -8.5){
    float down=st.x< -10.5?1.:0.;
    float velvet=pow(1.-min(1.,abs(dot(n,ray))),2.);
    float bounce=.26+.74*max(0.,dot(n,normalize(vec3(-.64,.42,.52))));
    color+=albedo*(vec3(.074,.082,.113)*velvet*(1.+down)+vec3(.059,.081,.091)*bounce);
 }else if(st.x< -7.){
    color+=albedo*(.321+.143*max(0.,dot(n,normalize(vec3(.21,.972,.39)))));
    color+=vec3(.093,.089,.075)*pow(max(0.,1.-abs(dot(n,ray))),3.);
 }
 if(albedo.b<.261&&albedo.b>.04){
    float gloss=pow(max(0.,dot(n,normalize(vec3(-.47,.786,.17)-ray))),13.);
    float velvet=pow(1.-min(1.,abs(dot(n,ray))),2.);
    color+=vec3(.082,.107,.158)*gloss+vec3(.061,.082,.09)*velvet;
    color+=albedo*(.21+.19*max(0.,n.y));
 }
 // A pale breast against a dark sea needs a half-tone beneath the
 // white shoulder. Preserve the turn of the neck in the ink print.
 if(engraved>.5&&mirror<.5&&daylight<1.){
    float value=dot(color,vec3(.257,.655,.088));
    float turn=.82+.32*max(0.,dot(n,normalize(vec3(-.48,.76,.45))));
    color*=mix(turn/(.86+1.61*value),1.,daylight);
 }
 #endif
 #ifdef FISH
 float rim=pow(1.-min(abs(dot(n,ray)),1.),2.);
 float sheen=pow(max(0.,dot(n,normalize(vec3(.31,.81,.24)-ray))),24.);
 color+=albedo*(.34+rim*.23)+vec3(.36,.52,.56)*sheen;
 #endif
 #ifdef BOTANY
 if(st.x<-44.){
    float gloss=pow(max(0.,dot(n,normalize(vec3(.748,.823,-.21)-ray))),31.);
    float mottling=texture2D(marble,st*vec2(.71,1.22)).g;
    color=albedo*(.571+.193*n.y+.212*mottling)+vec3(.21,.28,.261)*gloss;
 }else if(st.x<-40.){
    vec3 bounced=reflect(ray,n);
    float glint=pow(max(0.,bounced.y),5.);
    float rim=pow(1.-min(1.,abs(dot(n,ray))),3.);
    color+=vec3(.617,.649,.691)*(.38*glint+.21*rim)+.183*albedo;
    if(!gl_FrontFacing)color+=vec3(.366,.351,.344);
 }else if(st.x<-36.){
    float e=abs(st.x+37.5)*2.;
    float rib=1.-smoothstep(.012,.152,e);
    float grain=texture2D(marble,vec2(st.x*1.67,st.y*3.71)+P.zx*.441).g;
    float crinkles=texture2D(marble,vec2(st.x*.94,st.y*9.71)+P.zx*.79).r;
    float variation=.183+.73*grain+.28*crinkles+.284*pow(e,4.)+.221*rib;
    float rim=pow(1.-min(1.,abs(dot(n,ray))),2.);
    float glaze=pow(max(0.,dot(n,normalize(vec3(.52,.26,-.76)-ray))),33.);
    color=(color+albedo*(.329+.26*rim))*variation;
    color+=vec3(.42,.519,.59)*glaze+vec3(.187,.154,.059)*rim;
 }else if(st.x<-31.5){
    // Approximate the alternating light and shade of the arcade in the
    // glassy surface. A narrow reflected line travels over each ridge.
    float frost=texture2D(marble,(P.xz+P.y*vec2(.34,.17))*4.91).g-.57;
    vec3 ice=normalize(n+frost*vec3(.11,.19,-.13));
    float rim=pow(1.-min(1.,abs(dot(ice,ray))),3.);
    vec3 bounce=reflect(ray,ice);
    vec3 inner=refract(ray,ice,.763);
    float opening=cos(5.*atan(bounce.x,bounce.z)+1.8*bounce.y);
    float glint=smoothstep(.62,.98,opening);
    float bands=smoothstep(.49,.99,cos(inner.x*19.+inner.z*14.+6.34*inner.y));
    // Blend fine stripes to their mean across subpixel icicles.
    float sharp=1.-smoothstep(.08,.92,length(fwidth(bounce)));
    glint=mix(.218,glint,sharp);
    bands=mix(.261,bands,sharp);
    float tip=smoothstep(.61,.99,st.y);
    float light=.246+.21*lit+.187*bands+.43*rim+.21*tip+.19*frost;
    color=mix(vec3(.156,.236,.25),vec3(.86,.909,.91),light);
    color+=vec3(.48,.49,.5)*glint*(.31+.69*smoothstep(-.62,.19,bounce.y));
    color+=vec3(.92,.827,.611)*pow(max(0.,dot(sun,bounce)),23.);
    color+=vec3(.104,.115,.11)*smoothstep(.194,.62,bounce.y);
 }else if(st.x<-29.){
    float facing=.5+.5*n.y;
    vec3 powder=vec3(.637,.648,.664)*(.524+.28*facing+.18*lit);
    color=albedo*(powder+.128*facing+.24*lit*d);
    color*=.928+.133*texture2D(marble,P.xz*1.41+P.y*.62).r;
 }else if(st.x<-19.){
    float ridge=.032*cos(94.*st.y);
    float chitin=texture2D(marble,(P.xz+P.y*vec2(.71,-.52))*3.11).g;
    vec3 glaze=normalize(sun-ray);
    float rim=pow(max(0.,1.-abs(dot(n,ray))),2.);
    float light=pow(max(0.,dot(n,glaze)),39.);
    vec3 fillDir=normalize(vec3(-.24,.94,.042)-ray);
    float cool=pow(max(0.,dot(n,fillDir)),33.);
    color*=.51+ridge+.42*chitin;
    color+=albedo*(.101+.13*max(0.,n.y));
    color+=vec3(.38,.541,.69)*(.14*rim+.33*cool)+vec3(.84,.794,.657)*light*(.135+.34*lit);
    color+=vec3(.39,.297,.182)*(1.-smoothstep(.239,.372,chitin))*max(n.y,.09);
    if(st.x<-20.5)color+=vec3(.221,.168,.072)*pow(.5+.5*cos(132.*st.y),3.);
 }else if(st.x<-15.){
    vec2 local=mod(P.xz+24.,48.)-24.;
    vec3 detail=texture(swell,vec3(local*.471,time*.148)).rgb-.5;
    vec2 gradient=vec2(0.);
    float bubbles=0.;
    for(int j=0;j<3;j++){
      vec2 hit=j==0?vec2(.044,2.599):j==1?vec2(-2.077,2.004):vec2(2.122,1.793);
      if(P.y>3.){
        if(j>0)break;
        hit=vec2(-.491,1.35);
      }
      vec2 d=local-hit;
      float waves=length(d);
      float front=waves*27.-time*15.9+1.4*float(j)+1.24*detail.r;
      gradient+=.112*cos(front)*exp(-1.79*waves)*normalize(d+.0001);
      bubbles+=1.-smoothstep(.064,.46,waves+.24*detail.g+.114*sin(front));
    }
    vec3 normal=normalize(vec3(detail.g*.27+gradient.x,1.,detail.b*.27+gradient.y));
    vec3 refl=reflect(ray,normal);
    float f=pow(1.-abs(dot(normal,ray)),4.);
    float glint=pow(max(0.,dot(refl,sun)),151.);
    float ripple=.19+.79*abs(sin(6.*atan(refl.x,refl.z)+refl.y*1.44));
    color=vec3(.037,.174,.16)*(.74+.8*lit+.27*detail.r)
          +vec3(.76,.931,.938)*((.101+.94*f)*ripple+glint*1.42);
    color=mix(color,vec3(.892,.946,.949),clamp(bubbles*(.92+.27*detail.b),0.,1.));
 }else if(st.x<-12.){
    color=mix(color,vec3(.801,.921,.923),.49+.22*lit);
 }else if(st.x<-10.){
    float jet=floor(st.y*.5);
    float flight=(st.y-2.*jet)*(jet<13.?1.742:.998)-time;
    float a=(st.x+11.)*16.5347;
    float twist=jet*2.4+.41*sin(9.3*flight+jet)+.23*sin(17.7*flight);
    float froth=sin(16.7*flight+cos(3.*a)+twist)+sin(31.*flight+cos(2.*a)+jet);
    float light=.34+.4*pow(1.-abs(dot(n,ray)),2.)+.099*froth;
    color=mix(vec3(.058,.206,.208),vec3(.927,.994,1.),light)*(.73+.6*lit);
    color+=vec3(.69,.81,.815)*pow(max(0.,dot(n,normalize(sun-ray))),34.);
    if(engraved>1.5){
       // Pale streaming reserves separated by long, tapering dark slits.
       float gap=sin(3.*a+twist)+.47*sin(7.*a-.37*twist+jet);
       float gapInk=smoothstep(.54,1.04,gap-.19*froth);
       float flash=smoothstep(.22,1.27,.46*froth+sin(a+twist));
       float value=.535+.118*froth+.32*flash-.447*gapInk+.139*lit;
       color=vec3(clamp(value,.031,1.14));
    }
 }else if(st.x<-7.){
    // Scuffed calfskin and the broken reflections on gilt edges.
    vec2 p=P.xy+P.z*vec2(-.73,.62);
    vec3 pores=texture2D(marble,p*3.94).rgb;
    float stain=texture2D(marble,p*1.52).r;
    float burnish=smoothstep(.52,.88,pores.g);
    vec3 lightDir=normalize(vec3(-.69,.87,.51));
    float side=max(0.,dot(n,lightDir));
    float sheen=pow(max(0.,dot(n,normalize(lightDir-ray))),16.);
    float gold=smoothstep(.51,.63,albedo.g);
    color+=albedo*(.179+.226*side+.11*gold);
    color*=.71+.29*stain+.263*pores.r;
    color+=vec3(.17,.129,.083)*(.38+burnish)*sheen+
      vec3(.148,.118,.093)*smoothstep(.76,.92,stain)*burnish;
    color+=vec3(.54,.47,.27)*gold*(sheen+.14*burnish);
    color=mix(color,vec3(dot(color,vec3(.3,.59,.11))),.135);
 }else if(st.x<-4.){
    vec2 weft=st*vec2(1362.,1729.);
    vec2 fade=1.-smoothstep(vec2(.4),vec2(3.),fwidth(weft));
    color*=.92+dot(.103*fade,sin(weft*3.14))+.23*(stone.r-.5);
 }else if(st.x<-2.){
    float r=pow(1.-min(1.,abs(dot(n,ray))),2.);
    vec3 glaze=normalize(sun-ray);
    float gleam=pow(max(0.,dot(n,glaze)),49.);
    float rib=sin(st.y*147.+3.*st.x+sin(27.*st.y));
    color*=.92+.122*rib;
    color+=vec3(.49,.73,1.)*(.123*r+.487*gleam*(.32+.68*lit));
    color+=vec3(.23,.13,.093)*pow(max(.0,st.y),21.);
 }
 float translucent=pow(max(0.,1.-abs(dot(n,ray))),2.);
 bool lily=lake>.5;
 if(st.x>-29.)color+=albedo*(lily?.29:.124)*(1.+translucent+.68*max(-dot(n,sun),0.));
 if(lily){
    float dew=pow(max(dot(n,normalize(sun-ray)),0.),34.);
    color+=vec3(.19,.22,.183)*dew;
 }
 #endif
 #ifdef TRAVELLER
 float brass=smoothstep(.521,.632,tint.g)*smoothstep(.83,.91,tint.r)*(1.-smoothstep(.259,.33,tint.b));
 float edge=pow(1.-min(1.,abs(dot(n,ray))),3.);
 float worn=pow(max(0.,dot(n,normalize(vec3(-.32,.81,.42)-ray))),23.);
 color=mix(color,vec3(dot(color,vec3(.3,.59,.11))),.18);
 color+=albedo*(.237+.147*n.y)+vec3(.185,.213,.21)*edge;
 color+=vec3(.91,.692,.296)*brass*(.16+.76*worn)+.066*worn;
 if(engraved>.5&&mirror<.5){
    // Thin transparent washes over the engraved ground. Use a broad
    // skylight and reflected light from below, with narrow glints on
    // hair and shell. Keep the reflected scene in the ordinary light pass.
    vec3 weights=vec3(.257,.655,.088);
    float value=dot(tint,weights);
    float luma=dot(color,weights);
    vec3 key=normalize(vec3(-.65,.97,.24)-.24*ray);
    float diffuse=smoothstep(-.75,.97,dot(key,n));
    float soft=pow(max(0.,dot(n,normalize(key-ray))),19.);
    float window=pow(max(0.,dot(n,normalize(vec3(.51,.77,-.22)-ray*.38))),3.1);
    float relief=pow(1.-min(1.,abs(dot(n,ray))),1.9);
    float sky=.16+.162*luma/(.27+luma);
    float tooth=texture2D(marble,platePoint.xy*4.7+platePoint.z*.81).g-.5;
    vec3 base=sqrt(tint);
    vec3 chroma=base-dot(base,weights);
    float tone;
    if(st.x< -6.5){
       // Interlaced shell, coral, pearls and the broken spectacles.
       tone=.032+value*(.68+.32*diffuse)+.29*soft+.18*worn+.095*edge;
       chroma*=.96;
    }else if(st.x< -4.5&&st.x> -5.5){
       tone=.028+.85*value+.068*diffuse+.14*soft+.051*edge+.078*tooth+.084*window;
       chroma*=.43;
    }else if(st.x> -4.5&&st.x< -2.5&&st.y>.5&&st.y<1.5){
       // Wet cornea and limbal ring. Retain the window reflection.
       tone=.034+pow(value,.76)*(.78+.39*diffuse)+.53*pow(soft,5.)+.065*window;
       chroma*=.53;
    }else if(st.x> -4.5&&st.x< -2.5&&st.y>1.5&&st.y<2.5){
       tone=.033+pow(value,.71)*(.57+.48*diffuse)+.117*soft+.048*window+.037*tooth;
       chroma*=.39;
    }else if(st.x< -2.){
       tone=.013+pow(value,.59)*(sky+.287+.564*diffuse+.091*d*lit);
       tone+=.115*soft+.044*relief+.042*tooth+.053*window;
       tone+=.018*edge;
       chroma*=.56*min(1.,tone*4.);
    }else{
       tone=.022+sqrt(value)*(.27+.41*diffuse+.095*d*lit)+.17*luma/(.47+luma);
       tone+=.046*tooth+.034*edge+.054*window;
       chroma*=.54;
    }
    color=mix(vec3(tone)+chroma,color,daylight);
 }
 // Skin the retained-water field onto the pose. Compact support keeps
 // a dripping hand from wetting the visitor across the room.
 float amount=0.,weight=.00008;
 for(int i=0;i<${sampleCount};i++){
   vec3 delta=P-coat[i].xyz;
   float k=max(0.,1.-5.2*dot(delta,delta));
   k*=k;k*=k;
   weight+=k;
   amount+=k*coat[i].w;
 }
 float damp=amount/weight;
 // Broken highlights on damp nap, ringlets and shell. The edge of the
 // wet patch follows the warp and weft instead of scrolling through it.
 if(damp>.008||P.y<waterline+.1){
    vec2 patchUV=vec2(platePoint.x+.76*platePoint.z,platePoint.y-.19*platePoint.z);
    vec2 fibres=texture2D(marble,patchUV*vec2(4.6,1.72)).gr;
    float fresh=smoothstep(-.096,.016,waterline-P.y+.066*(fibres.x-.5));
    float stain=smoothstep(.016,.89,damp+.22*(fibres.x-.48)*damp);
    float film=max(stain,fresh);
    float cloth=step(-2.,st.x);
    float shell=1.-step(-6.5,st.x);
    color*=1.-film*mix(vec3(.135,.121,.084),vec3(.364,.337,.288),cloth)*(1.-.72*shell);
    float glint=pow(max(0.,dot(n,normalize(vec3(-.31,.88,.37)-ray))),34.);
    float beads=smoothstep(.535,.74,fibres.y+.16*fibres.x);
    vec3 skyWet=vec3(.635,.847,1.)*(1.-.79*night);
    color+=skyWet*film*(.047*edge+glint*(.046+.205*beads+.147*shell)+.023*beads);
 }
 #endif
 #ifdef PLAIN
 color+=albedo*.088;
 #endif
 #if defined(STONE) || defined(PAVEMENT) || defined(STATUE) || defined(RELIEF)
 if(cold>.5&&P.y>waterline-.021){
    float wind=stone.r+texture2D(marble,P.zx*.943+P.y*.423).g-.994;
    float horizontal=.138*n.z-.088*n.x;
    float cover=smoothstep(.166,.68,n.y+horizontal+.36*wind);
    cover*=smoothstep(-.021,.27,P.y-waterline);
    #ifdef PAVEMENT
    float bank=.327+.44*smoothstep(.13,.62,wind+.178*cos(P.x*1.24+P.z*.76));
    cover*=bank;
    #endif
    float fleck=texture2D(marble,P.xz*3.+P.y*.124).r-.62;
    vec3 snow=vec3(.831,.941,1.)*(.537+.119*wind+.147*fleck+.287*d*lit+.188*fill);
    #ifdef STATUE
    snow*=.349+.651*clamp(albedo,.12,1.);
    #endif
    color=mix(color,snow,cover);
 }
 #endif
 if(cold>.5)color=color*vec3(.875,.965,1.057)+vec3(.015,.027,.046);
 if(night>.5){
    float moonFacing=max(0.,dot(n,moonDir));
    float aperture=(1.-smoothstep(.56,8.3,abs(P.z+.57)))*(1.-smoothstep(8.83,19.78,P.y));
    float rim=pow(max(0.,1.-abs(dot(ray,n))),3.);
    float moisture=.5+.5*clamp(1.-level+P.y,0.,1.);
    vec3 dark=vec3(.071,.113,.185)*albedo*(1.+.41*n.y);
    vec3 beam=vec3(.486,.571,.664)*moonFacing*(.111+.894*aperture);
    color=(dark+albedo*beam+vec3(.065,.084,.128)*rim*aperture)*moisture;
 }
 // Air in the main view is integrated up to the first visible surface
 // after the pencil pass. Reflected rays and moonlight have their own path.
 float fog=0.;
 if(night>.5||mirror>.5){
    float extinction=mix(.007,.016,night)+.007*overcast+.015*mist;
    fog=1.-exp(-pow(dist*extinction,1.64));
 }
 float depthAO=.76+.24*smoothstep(-.3,2.3,P.y);
 float perimeter=max(abs(mod(P.x+24.,48.)-24.),abs(mod(P.z+24.,48.)-24.));
 float inner=1.-.14*smoothstep(16.,23.,perimeter);
 color*=depthAO*inner;
 if(lake>.5){
   vec2 q=mod(P.xz+24.,48.)-24.;
   float pool=exp(-dot(q+vec2(6.,-4.),q+vec2(6.,-4.))*.008);
   #ifdef BOTANY
   color*=vec3(.93,.97,1.08)*(.89+.365*pool);
   #else
   color*=vec3(.795,.91,1.)*(.484+.52*pool);
   color+=pool*.23*solarWhite()*albedo*(.39+.61*d);
   #endif
 }
 if(P.y<-.2){
   float glow=exp(-abs(P.x-48.*floor(P.x/48.+.5))*.128);
   float a=P.x*.92+P.z*.7+P.y*.8;
   float raylet=.6+.22*sin(2.83*a+.5*time)+.18*sin(a*6.83-.41*time);
   float exposed=smoothstep(-8.95,-8.46,level)*(1.-smoothstep(-8.17,-6.18,level));
   color+=albedo*vec3(.18,.43,.39)*(.37+glow)*(.55+raylet)*(1.-night)*(1.-exposed);
   if(exposed>.001&&night<.5){
     vec2 local=mod(P.xz+24.,48.)-24.;
     // Low reflections across a cold floor just vacated by the sea.
     float shafts=.5+.5*cos(1.047*local.x+.47*local.y+.193*P.y+3.);
     float wash=smoothstep(.19,.86,shafts+.31*(stone.g-.59));
     wash*=1.-smoothstep(16.55,25.,length(local));
     wash*=1.-smoothstep(14.,26.,dist);
     vec3 source=normalize(vec3(.37,.29,-.87));
     float beam=.21+.79*max(0.,dot(n,source));
     vec3 shine=vec3(.127,.207,.29)+wash*beam*.948*solarWhite();
     color+=albedo*shine*exposed;
     #ifdef PAVEMENT
     float pool=smoothstep(.444,.69,stone.g+.069*cos(P.x+2.*P.z));
     float glint=pow(1.-min(1.,abs(dot(n,ray))),4.);
     color+=vec3(.538,.552,.571)*pool*glint*exposed*(.26+.74*wash);
     #endif
   }
 }
 #ifdef STATUE
 // A wash of cooler light reaches the watchers from the open court.
 if(field==2.&&overcast>.3){
   vec2 q=mod(P.xz+24.,48.)-24.;
   float lightFacing=max(dot(normalize(vec3(-q.x,16.,-q.y)),n),0.);
   color+=albedo*.297*lightFacing*(.47+.53*smoothstep(1.,9.,P.y));
 }
 color+=albedo*.12*pow(max(0.,1.-abs(dot(n,-ray))),2.)*(1.-night);
 color+=albedo*.22*max(0.,dot(n,normalize(vec3(.74,.65,-.26))))*smoothstep(12.,16.,P.y)*(1.-night);
 #endif
 #ifdef RELIEF
 // The upper bays reflect a narrow wash of daylight into the niches.
 vec3 rake=normalize(vec3(.42,.92,.37));
 float bounce=.028+.179*max(0.,dot(rake,n));
 color=color*.801+albedo*.946*bounce*(1.-night);
 #endif
 // Shafts reflected from openings in the upper gallery fall on the
 // corner groups. The beam widens and cools towards the foot of the stone.
 vec2 local=mod(P.xz+24.,48.)-24.;
 vec2 corner=abs(local);
 if(min(corner.x,corner.y)>10.&&P.y<14.&&night<.1){
   vec2 spot=corner-vec2(17.566,17.884)+vec2(.43,-.067)*(P.y-2.71);
   float pool=exp(-dot(spot,spot)*.112)*smoothstep(10.,13.,min(corner.x,corner.y));
   vec3 dir=normalize(vec3(-sign(local.x)*.41,.88,-sign(local.y)*.37));
   float soft=.21+.79*max(dot(dir,n),0.);
   color+=solarWhite()*pool*soft*albedo*.625*(1.-smoothstep(5.,14.,P.y));
   #ifdef STATUE
   // Some of the taller figures stand behind the shaft of sun. A much
   // wider second bounce from the paving catches their faces and wings.
   float veilLight=exp(-dot(corner-vec2(18.),corner-vec2(18.))*.059);
   color+=albedo*veilLight*(.047+.263*soft)*smoothstep(1.3,4.7,P.y)*(1.-smoothstep(8.,13.,P.y));
   #endif
 }
 color*=1.-.124*smoothstep(19.,32.,P.y);
 if(P.y>-.2&&P.y<8.){
    ${pools}
 }
 #if defined(STONE) || defined(PAVEMENT)
 // Sky filtering through the white stone beneath the great stair.
 if(abs(P.x+16.)<3.5&&abs(P.z-11.)<4.4&&P.y<4.2&&P.y>-.02){
    vec3 q=vec3(P.x+16.,P.y-.844,P.z-11.);
    float radius=length(vec2(q.x,max(0.,q.y)));
    float w=(1.-smoothstep(1.83,2.72,radius))*(1.-smoothstep(2.58,4.4,abs(q.z)));
    if(P.y>.02&&abs(q.x)>2.)w*=1.-.919*smoothstep(2.,2.061,abs(q.x));
    float transmission=.51+.22*sin(q.x*2.-q.y+q.z*.9)+.11*cos(q.z*4.+q.y*1.92)+.13*n.y;
    vec3 hue=mix(vec3(.652,.786,.847),.97*solarWhite(),smoothstep(-.9,.83,q.x+.36*q.z));
    float grain=.44+.61*stone.r+.19*stone.b;
    float fresnel=pow(1.-min(1.,abs(dot(n,ray))),2.);
    vec3 glow=hue*grain*transmission+vec3(.091,.108,.137)*fresnel;
    glow+=.242*solarWhite()*smoothstep(1.85,2.38,q.z)*(.54+.46*n.x);
    color+=w*glow*(.53+.47*smoothstep(.01,.85,P.y))*(.52+.48*smoothstep(-.1,.52,P.y-level));
 }
 #endif
 #if defined(STONE) || defined(STATUE) || defined(RELIEF) || defined(PAVEMENT)
 // Raking skylight from the opening over this bay. In shade the
 // contrast comes from the plane facing the opening. A cast shadow
 // removes the harder, directional sunlight without crushing the fill.
 if(engraved>.5&&daylight<1.&&mirror<.5&&night<.5&&P.y>waterline){
   vec2 bay=mod(P.xz+24.,48.)-24.;
   vec3 aperture=normalize(vec3(-bay.x,13.-.24*P.y,-bay.y)+sun*9.);
   float facing=dot(n,aperture);
   float bounce=smoothstep(-.48,.86,facing);
   float beam=lit*directStrength*smoothstep(.0,.72,d);
   float value=dot(color,vec3(.257,.655,.088));
   #ifdef STATUE
   // Compress the brightest marble into the range of the pencil.
   // Keep the difference between a sunlit brow and its turning plane.
   float form=(.78+.49*bounce+.35*beam)/(1.+1.44*value);
   #else
   // Keep a trace of the chisel marks on lit masonry.
   float form=(.68+.51*bounce+.27*beam)/(1.+.37*value);
   #endif
   // Above the lake the broken roof admits a broad, diffuse light.
   form=mix(form,1.16,lake*.75*smoothstep(25.,31.,P.y));
   color*=mix(1.,form,smoothstep(0.,1.,P.y-level));
 }
 // The upper arcades are open to blue sky. The high storeys lie beyond
 // the baked light volume, so model the cool vault and return from
 // the facing gallery separately from the moving direct shadow.
 if(daylight>0.){
   float skyward=.5+.5*n.y;
   float west=.5+.5*dot(n,vec3(-.79,.24,.56));
   float beam=d*lit*(.64+.36*cloudSun(P))*(1.-.71*overcast);
   vec3 vault=mix(vec3(.152,.179,.222),vec3(.542,.597,.721),skyward);
   vault*=1.-.32*dusk()-.22*overcast;
   vec3 bounce=vec3(.169,.175,.186)*west;
   vec3 sunbeam=solarWhite()*beam*1.032;
   vec3 marble=albedo*(vault+bounce+sunbeam);
   #ifdef STATUE
   // Cross-light the turning plane, preserving the cavity values baked
   // into a curl or an eyelid. Only the sunward rim transmits sunlight.
   float chalk=.064+1.014*valueStone;
   float rim=pow(1.-min(1.,abs(dot(n,ray))),3.);
   float face=max(dot(n,normalize(vec3(.84,.24,.48))),0.);
   float through=smoothstep(.0,.8,dot(ray,sun))*lit*(1.-overcast);
   marble=chalk*(.89*vault+.73*bounce+.92*sunbeam+vec3(.37*face));
   marble+=rim*(vec3(.12+.21*face)+.45*through*solarWhite());
   float lobe=1./(1.+42.*normalVariance);
   float glint=pow(max(0.,dot(n,normalize(sun-ray))),42.*lobe)*lobe;
   marble+=solarWhite()*.39*glint*beam;
   marble+=vec3(.071,.081,.094)*chalk*(1.-.71*overcast);
   #elif defined(STONE)
   // A polished return on mouldings distinguishes them from rough cuts
   // in the same stone. The old material index selects finish alone.
   float polish=smoothstep(.29,.41,tint.r-tint.b);
   float gloss=1./(1.+24.*normalVariance);
   float flash=pow(max(0.,dot(n,normalize(sun-ray))),24.*gloss)*lit*gloss;
   marble+=polish*(.28*(vault+bounce+sunbeam)+.47*flash*solarWhite());
   #endif
   #if defined(PAVEMENT) || defined(STONE) || defined(STATUE)
   ${transmitted}
   #endif
   color=mix(color,marble,daylight);
 }
 #endif
 #ifdef BOTANY
 ${sailLight}
 #endif
 #if defined(STONE) || defined(PAVEMENT) || defined(STATUE) || defined(RELIEF) || defined(BOTANY) || defined(TRAVELLER)
 if(daylight>0.){
    vec3 beam=albedo*d*lit*cloudSun(P)*(1.-.91*overcast);
    color+=splitSun(P,beam)*daylight;
 }
 #endif
 color=mix(color,haze(ray),fog);
 color+=solarWhite()*.147*pow(max(dot(ray,sun),0.),7.)*(1.-night)*smoothstep(2.,28.,dist);
 #if defined(STONE) || defined(PAVEMENT) || defined(RELIEF)
 if(P.y<5.54&&P.x>15.5&&P.z>15.5&&max(P.x,P.z)<23.99)
   color=betweenGuardians(color,ray);
 #endif
 // A narrow pool of skylight catches the cut treads. The far
 // turns disappear before the bottom even in rooms without seawater.
 if(level<=-8.&&P.y<.21){
    float r=length(mod(P.xz+24.,48.)-24.);
    float well=(1.-smoothstep(6.4,8.1,r))*smoothstep(-.21,.05,-P.y);
    float ledge=max(n.y,0.)*(1.-smoothstep(0.,9.,-P.y));
    float dim=1.-.986*smoothstep(1.,20.,-P.y);
    // The pupil opens as the observer descends. Close stone takes
    // reflected light, the bottom remains nearly black from the rim.
    float adapt=smoothstep(1.,12.,-cameraPosition.y)*(1.-smoothstep(2.,16.,dist));
    float sideLight=.16+.84*max(0.,dot(n,normalize(vec3(-.46,.81,.35))));
    float nearLight=adapt*(.094+.31*sideLight);
    vec3 shaft=(color+.241*ledge*albedo)*dim+nearLight*(.34+.66*albedo);
    #ifdef TRAVELLER
      shaft+=adapt*color*.53;
    #endif
    color=mix(color,shaft,well);
 }
 // Smooth the shoulder before the colour buffer clips to white.
 float knee=.71-.094*daylight;
 vec3 shoulder=max(color-knee,vec3(0.));
 float room=.316+.079*daylight;
 color=min(color,vec3(knee))+room*shoulder/(shoulder+room);
 float mark=daylight>=1.?0.:cutPlate(color,n,stone,fog);
 if(level<=-8.&&P.y<-.07)mark=mix(mark,.53,.66*smoothstep(1.,21.,-P.y));
 #ifdef BOTANY
 if(st.x< -10.&&st.x>= -19.){
    if(engraved<1.5)mark=0.;
    else if(st.x<-15.)mark=.5+.36*ruling(platePoint.z+.029*sin(18.*platePoint.x+time*3.1),.31,4.3,.13*sin(time*6.+P.x*5.));
    else if(st.x<-12.)mark=.38;
    else mark=.405+.19*ruling(st.x*11.+.029*sin(st.y*19.-time*13.),.18,3.89,0.);
    if(engraved>1.5){
       float lightness=clamp(dot(color,vec3(.257,.655,.088))+.42-mark,0.,1.);
       color=mix(vec3(.012,.113,.293),vec3(.982,.974,.918),lightness);
       mark=0.;
    }
 }
 #endif
 if(night>.5){
   float moonCos=max(dot(ray,moonDir),0.);
   float portal=1.-smoothstep(11.,23.96,cameraPosition.x+192.*48.);
   float outside=P.x+192.*48.-24.08;
   float beam=pow(moonCos,18.)*(.12+.88*smoothstep(0.,24.,dist));
   color+=vec3(.12,.196,.294)*beam;
   if(outside>0.){
     float depth=outside/max(.04,ray.x);
     float sill=P.y-ray.y*depth;
     float aperture=smoothstep(-.87,1.84,sill);
     color=mix(color,midnight(ray),portal*aperture);
     if(portal*aperture>.5)mark=0.;
   }
 }
 #ifdef TRAVELLER
 // Keep facial planes and small curls out of the stone contrast pass.
 // The unprinted sea uses 0, ordinary cuts start at .04.
 if(engraved>.5&&mirror<.5&&daylight<1.){
    color=clamp(color-vec3((st.x< -2.?.66:.54)*(mark-.5)*(1.-daylight)),.014,.996);
    mark=7./255.;
 }
 #endif
 #ifdef PAVEMENT
 if(damp>.001&&n.y>.96&&P.y>44.&&daylight>.99&&mirror<.5)mark=4./255.;
 #endif
 #ifdef STATUE
 if(daylight>=1.&&mirror<.5)mark=2./255.;
 #endif
 gl_FragColor=vec4(color,mark);
}`
export async function setupLight(scene){
  const [marble,relief,sky,luna,irradiance,swell,cloud,shimmer,drift,wear]=await Promise.all([...['marble','niches','sky','luna'].map(image),volume('irradiance',128,256,192),volume('swell',128,128,96),volume('cloud',128,128,64),volume('shimmer',128,128,96,2),volume('drift',128,128,96),surfaceMap('wear',1024,1024)])
  uniforms.wear={value:wear}
  cloud.wrapS=cloud.wrapT=T.RepeatWrapping
  swell.wrapR=swell.wrapS=swell.wrapT=T.RepeatWrapping
  shimmer.wrapR=shimmer.wrapS=shimmer.wrapT=T.RepeatWrapping
  drift.wrapR=drift.wrapS=drift.wrapT=T.RepeatWrapping
  uniforms.drift={value:drift}
  uniforms.shimmer={value:shimmer}
  Object.assign(uniforms,{luna:{value:luna},cloud:{value:cloud},swell:{value:swell},irradiance:{value:irradiance},marble:{value:marble},relief:{value:relief},sky:{value:sky}})
  for(const name of ['stone','spray','pavement','statue','relief','kelp','plain','fish','bird','traveller','botany']){
    materials[name]=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,defines:{[name.toUpperCase()]:1},vertexColors:['fish','statue','bird','traveller','botany'].includes(name),side:['spray','kelp','fish','bird','relief','botany','traveller','statue'].includes(name)?T.DoubleSide:T.FrontSide})
  }
  materials.ray=raySkin(uniforms)
  materials.medusa=medusa(uniforms)
  materials.lanternfish=lanternfish(uniforms)
  materials.rain=rainMaterial(uniforms)
  materials.glass=glass(uniforms)
  materials.rose=rose(uniforms)
  materials.prism=prism(uniforms)
  const dome=new T.Mesh(new T.SphereGeometry(180,48,32),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
    fragmentShader:atmos+sunlight+vapour+`
    varying vec3 dir;uniform sampler2D sky;
    void main(){
      vec3 r=normalize(dir);
      vec2 p=vec2(.685+(atan(r.z,r.x)+.55)/6.283185+time*.00045,.48+asin(r.y)*.39);
      // atan jumps from +pi to -pi. Keep the texture footprint continuous
      // at that meridian so the high clouds have no dotted seam.
      vec2 dx=dFdx(p),dy=dFdy(p);
      dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
      vec3 c=textureGrad(sky,p,dx,dy).rgb;
      c=mix(c,vec3(.286,.493,.676),smoothstep(.74,.978,r.y));
      c=mix(c,vec3(.644,.712,.776),overcast*.51);
      c*=1.-lake*.371;
      c=mix(haze(r),c,smoothstep(.04,.62,r.y));
      float high=sunlightAtHeight(cameraPosition)*(1.-.75*overcast);
      vec3 blue=mix(vec3(.292,.72,.986),vec3(.048,.238,.669),smoothstep(-.16,.82,r.y));
      float cloudWhite=smoothstep(.57,.94,c.r)*smoothstep(.13,.53,r.y);
      // Seen from the high bridges the clouds are also below the horizon.
      float below=1.-smoothstep(-.48,.14,r.y);
      vec3 bankLight=mix(vec3(.74,.91,1.),vec3(1.),.5+.5*sin(4.*r.x+3.*r.z));
      blue=mix(blue,bankLight,below);
      c=mix(c,mix(blue,vec3(1.),cloudWhite),.92*high);
      float elevation=smoothstep(-.07,.54,r.y);
      float alignment=max(dot(r,sun),0.);
      vec3 sunset=mix(vec3(.95,.62,.52),vec3(.215,.382,.695),elevation);
      sunset+=.38*cloudWhite*solarWhite();
      c=mix(c,sunset,dusk()*(1.-.61*overcast));
      c+=solarWhite()*(.55*pow(alignment,24.)+.47*pow(alignment,512.));
      c=mix(c,vec3(1.),smoothstep(.9998,.99991,alignment)*(1.-overcast));
      if(night>.5)c=midnight(r);
      if(mirror>.5)c=vapourAlong(c,cameraPosition,r,121.,.5);
      gl_FragColor=vec4(c,0.);
    }`
  }))
  // Shade the distant clouds only through the gaps between opaque masonry.
  dome.frustumCulled=false;dome.renderOrder=10;scene.add(dome)
  const light=new T.OrthographicCamera(-40,40,40,-40,.1,170)
  const target=new T.WebGLRenderTarget(2048,2048)
  target.depthTexture=new T.DepthTexture(2048,2048,T.UnsignedIntType)
  uniforms.shade.value=target.depthTexture
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide})
  return (renderer,centre)=>inFrame(scene,centre,offset=>{
    if(offset)centre=centre.clone().sub(offset)
    light.position.copy(centre).addScaledVector(uniforms.sun.value,85)
    light.lookAt(centre);light.updateMatrixWorld()
    uniforms.lightMatrix.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
    dome.visible=false
    scene.overrideMaterial=depth
    try{renderer.setRenderTarget(target);renderer.render(scene,light)}
    finally{
      scene.overrideMaterial=null;dome.visible=true
      renderer.setRenderTarget(null)
    }
  })
}
