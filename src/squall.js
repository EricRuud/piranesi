// A travelling band of rain between the high landings. Wind brings the
// leading edge first. The stone takes longer to dry than the air does.
import {shelterGLSL} from './rainroof.js'
import * as T from '../vendor/three.module.min.js'
const {min,max,abs,sin,cos}=Math
const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
export function squall(t,p){
 const x=p.x+528,z=p.z+288
 const west=ease((-p.x-371)/49)*ease((161-abs(z))/38)*ease((p.y-44)/32)
 if(!west)return {rain:0,damp:0}
 const pitch=.054*t+.0038*x+.0053*z+.0022*(p.y-84)
 const edge=s=>-cos(s)+.098*sin(3*s+.019*x)+.052*sin(.052*z+s*2)
 const rain=west*ease((edge(pitch)-.68)/.26)
 const damp=west*max(ease((edge(pitch)-.65)/.27),
    ease((edge(pitch-.37)-.6)/.24),.79*ease((edge(pitch-.82)-.41)/.46))
 return {rain,damp}
}
// The drops are small camera-facing ribbons oriented along the terminal
// velocity. Wrapping happens in world space. Walking forward always
// overtakes drops, even while the camera is looking over one shoulder.
export function rainMaterial(uniforms){
 return new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`
    ${shelterGLSL}
    uniform float time,rain;
    varying float shine;
    float rand(float x){return fract(sin(x*.873)*12713.593);}
    void main(){
       float id=float(gl_InstanceID);
       vec3 r=vec3(rand(id*3.),rand(id*3.+1.),rand(id*3.+2.));
       vec3 span=vec3(28.,26.,28.);
       vec3 v=vec3(-2.41,-9.-5.*r.z,.82);
       vec3 travel=v*time+vec3(.36*sin(time*.73+r.y),0.,.39*sin(1.1*time));
       vec3 offset=mod(r*span+travel-cameraPosition+.5*span,span)-.5*span;
       float d=length(offset);
       vec3 p=cameraPosition+offset;
       // One set of primary bridges every eleven storeys. The shaft
       // drains through the opening around each floor, away from the road.
       float y=mod(p.y-84.+10.,132.)-10.;
       float k=smoothstep(.02,.31,y)*rainReach(p,v.xz/v.y);
       k*=smoothstep(1.,2.3,d)*(1.-smoothstep(10.,14.,d));
       vec3 side=normalize(cross(v,offset));
       p+=position.x*side*(.003+.0011*d)*k*(1.+position.y)+position.y*v*(.012+.012*r.x)*k;
       shine=k*(.39+.26*r.z);
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    varying float shine;
    void main(){
       if(shine<.08)discard;
       gl_FragColor=vec4(vec3(.44,.57,.69)+vec3(.41,.38,.35)*shine,0.);
    }`})
}
export function shower(group,material){
 const capacity=6600
 const g=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,capacity)
 g.frustumCulled=false
 g.visible=false
 group.add(g)
 return amount=>{
    g.count=Math.floor(capacity*amount)
    g.visible=g.count>0
 }
}
// A thin film on horizontal paving stones, with rings anchored in stone
// coordinates. Ray march against the original depth, then walk back
// towards the first crossing. A failed or offscreen ray sees diffuse sky.
export const wetStone=shelterGLSL+`
vec2 rings(vec2 p,float clock){
 vec2 id=floor(p),q=fract(p)-.5;
 float seed=hash(id);
 q+=.21*vec2(seed-.5,hash(id+71.)-.5);
 float r=length(q),age=fract(seed*7.+clock);
 float a=(r-.32*age);
 float wave=sin(a*112.)*exp(-abs(a)*31.);
 return q*(wave*(1.-age)*smoothstep(.0,.091,age)/max(.01,r));
}
vec3 wetMarble(vec3 dry,vec3 p,vec3 ray,float range){
 float film=rainReach(p,vec2(.21,-.071))*damp*smoothstep(.18,.69,noise(.94*p.xz)+.18*noise(3.1*p.xz));
 if(film<.02)return dry;
 vec2 slope=rain*(rings(p.xz*1.65,time*1.81)+rings(p.xz*.89+.315,time*1.61));
 vec3 n=normalize(vec3(slope.x*.17,1.,slope.y*.17));
 vec3 v=reflect(ray,n);
 vec3 sky=mix(vec3(.39,.62,.84),vec3(.81,.88,.94),.32+.56*overcast);
 vec3 reflectedSky=sky;
 float prev=0.;
 for(int j=1;j<=13;j++){
    float d=.14+.163*float(j*j);
    vec3 h=p-eye+v*d;
    vec2 q=screenRay(h);
    if(any(greaterThan(abs(q-.5),vec2(.5))))break;
    float z=textureLod(depthTex,q,0.).r;
    float gap=length(h)-length(pos(q,z)-eye);
    if(gap>0.){
       float hi=d,lo=prev;
       for(int k=0;k<4;k++){
          float m=.5*(hi+lo);
          h=p-eye+v*m;q=screenRay(h);
          z=textureLod(depthTex,q,0.).r;
          if(length(h)>length(pos(q,z)-eye))hi=m;else lo=m;
       }
       h=p-eye+v*hi;q=screenRay(h);
       float dz=length(h)-length(pos(q,textureLod(depthTex,q,0.).r)-eye);
       float valid=(1.-smoothstep(.09,.61,abs(dz)))*(1.-smoothstep(.36,.5,max(abs(q.x-.5),abs(q.y-.5))));
       vec3 echo=textureLod(viewTex,q,1.32+min(2.,hi*.11)).rgb;
       reflectedSky=mix(sky,echo,valid);
       break;
    }
    prev=d;
 }
 float fresnel=.09+.84*pow(1.-clamp(-dot(n,ray),0.,1.),4.);
 vec3 lacquer=mix(dry*vec3(.64,.71,.74),reflectedSky,fresnel);
 return mix(dry,lacquer,film*(1.-smoothstep(20.,37.,range)));
}`
