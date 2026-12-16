// A single marble humpback, turned slightly at the tail. The chine and
// ventral furrows are part of the carving, including its silhouette. The
// two sightlines are from the processional walk and the eye gallery.
import {Surface,profile,blend} from './natural.js'
import * as T from '../vendor/three.module.min.js'
const {cos,sin,abs,max,min,PI,exp,pow}=Math
const tau=2*PI,ivory=[.91,.885,.782],slate=[.265,.329,.417]
const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
// Longitudinal section: station, half beam, crown, draught, centre, sweep.
const spine=[
 [-47,.74,.92,.7,36,-7],[-43,2,1.7,2.1,35.5,-6.1],
 [-37,2.46,2.97,3.14,34,-4.5],[-30,3.13,4.21,3.6,31,-2.09],
 [-22,4.51,6.35,5,28.36,-.8],[-10,7.76,8.24,7.6,26.44,0],
 [3,9.18,9.7,9.36,26.25,0],[14,9.7,9.51,9.89,26.77,0],
 [20,9.59,8.3,9.51,27.22,0],[26,9.05,6.3,8.51,27.86,0],
 [34,7.2,4.69,6.12,28.96,0],[39,4.84,3.41,4.38,29.6,0],
 [42,2.04,1.71,2.43,30.08,0],[42.83,.03,.05,.05,30.39,0]
]
function flank(a,z){
 const [w,top,depth,y,x]=profile(spine,z)
 const height=cos(a),side=sin(a)
 const chin=ease((z+14)/23)*ease((42-z)/8)*ease((-height-.08)/.34)
 const folds=pow(.5+.5*cos(82*a+1.7*height*sin(z*.12)),4)
 const mouth=ease((z-18)/4.1)*ease((42.81-z)*1.84)
 const groove=mouth*exp(-(((height-.19+.55*((42-z)/22))/.036)**2))
 const shape=1-.028*folds*chin-.071*groove
 const colour=blend(ivory,slate,min(1,.23*ease(height+.3)+.69*chin*folds+.95*groove))
 return [[x+w*side*shape,y+(height>0?top:depth)*height*shape,z],colour]
}
function sculpture(detail){
 const g=new Surface()
 const L=detail?142:62
 g.grid(detail?176:67,L*2,(u,v)=>flank(u*tau,-47+89.83*v),true,true)
 // Each lobe curves back independently. Taper the trailing edge down
 // to a fine scallop and separate the two halves at the central notch.
 for(const s of [-1,1]){
    g.grid(detail?78:36,16,(u,t)=>{
       const a=tau*u,f=.5+.5*cos(a)
       const reach=23*t,tip=pow(1-t,.61)
       const leading=-39.95-13.81*t**1.77
       const width=(6.89+6.25*sin(PI*t)**.66)*tip+.035
       const z=leading-width*f+.21*sin(95*t)*f*f
       const y=35.8+(4.7+s*2.49)*t**1.6+.94*sin(a)*(1.06-t)+.77*sin(t*PI)
       return [[-5.71+s*reach,y,z],blend(ivory,slate,.17+.25*max(0,sin(a)))]
    },true)
    // Long scalloped pectorals. The leading tubercles grow progressively
    // smaller towards the end of each blade.
    g.grid(detail?99:36,16,(u,t)=>{
       const a=tau*u,f=.5+.5*cos(a)
       const chord=(7.13+2.21*sin(PI*t)**2)*(1-t**2)**.56+.055
       const bump=(1-t)*.64*sin(53*t)*f*f
       const y=22.56-7*sin(1.43*t)+s*(4.22*t**2-.46)+1.17*sin(a)*(1.03-t)
       const z=11.81-15.4*t**1.36+chord*(f-.5)+bump
       return [[s*(6.95+24.44*t),y,z],blend(ivory,slate,.21+.19*sin(a))]
    },true)
    // Lower jaw beads and the two diminishing rows on top of the muzzle.
    for(let j=0;j<(detail?13:6);j++){
       const r=j/(detail?13:6),z=23.1+r*18.9
       for(const angle of [.72,1.14,1.55+.34*(1-r)]){
          const [p]=flank(s*(angle+.039*cos(73*j)),z)
          const radius=(.29+.12*sin(j*9+angle))*(1-.43*r)
          g.oval(p,[radius,radius,radius*1.1],ivory,detail?9:5)
       }
    }
 }
 // Recurved dorsal fin with a broad root merged into the spine.
 g.grid(23,16,(u,t)=>{
    const q=tau*u
    return [[-.51+sin(q)*1.05*(1-t*.98),33.16+4.36*t,-14-4.2*t+cos(q)*(5.9*(1-t)**2+.14)],ivory]
 },true)
 return g.geometry()
}
const dies=[],gem=new T.SphereGeometry(1,28,16)
export function leviathan({figure,put,round,dy,M,close}){
 const detail=+close
 dies[detail]??=sculpture(close)
 figure(dies[detail],0,0,0,1,0,0xffffff)
 for(const sign of [-1,1]){
    // Clear glass, a polished bezel and a small catchlight, level with
    // the gallery. The two eyes can be reached from either spiral.
    const eye=(x,y,z,a,b,c,colour)=>put(gem,M.stone,sign*x,dy+y,z,a,b,c,colour)
    eye(9.36,26.73,20.8,.65,1.14,1.94,0x66482b)
    eye(9.81,26.73,20.8,.53,.92,1.3,0xf3b642)
    put(gem,M.glass,sign*10.06,dy+26.73,20.8,.47,.83,1.12,0xffffff)
    for(const z of [-14,14]){
       // Bronze standards stand under the load, clear of both roads.
       const x=sign*5.6,cap=z>0?20.2:23.9
       round(x,cap/2,z,1.06,cap,0x376162)
       round(x,1.21,z,1.86,2.42,0x173c55)
       round(x,2.39,z,1.98,.29,0xdd9b2f)
       round(x,cap-1.68,z,1.94,1.69,0xdd9b2f)
    }
 }
}

// The pupil is behind a second, curved surface. A small offset through
// that surface gives parallax to the iris while the reflected sky moves
// with the observer. Match the sky dome's meridian and cloud drift.
export function glass(uniforms){
 return new T.ShaderMaterial({uniforms,
    vertexShader:`
    varying vec3 world,normalAt,local;
    void main(){
       mat4 m=modelMatrix*instanceMatrix;
       world=(m*vec4(position,1.)).xyz;
       vec3 lengths=vec3(dot(m[0].xyz,m[0].xyz),dot(m[1].xyz,m[1].xyz),dot(m[2].xyz,m[2].xyz));
       normalAt=normalize(mat3(m)*(normal/lengths));local=position;
       gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
    fragmentShader:`
    uniform sampler2D sky;
    uniform vec3 sun;
    uniform float time,overcast;
    varying vec3 world,normalAt,local;
    void main(){
       vec3 n=normalize(normalAt),v=normalize(world-cameraPosition);
       vec3 r=reflect(v,n),d=refract(v,n,.676);
       vec2 uv=vec2(.685+(atan(r.z,r.x)+.55)/6.283185+time*.00045,.48+asin(clamp(r.y,-1.,1.))*.39);
       vec2 dx=dFdx(uv),dy=dFdy(uv);
       dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
       vec3 air=textureGrad(sky,uv,dx,dy).rgb;
       air=mix(vec3(.12,.28,.42),air,smoothstep(-.2,.34,r.y));
       air=mix(air,vec3(.65,.79,.85),overcast*.55);
       vec2 iris=local.zy+.21*d.zy;
       float radius=length(iris);
       float a=atan(iris.y,iris.x+1.e-7);
       float blur=length(fwidth(iris));
       float visible=1.-smoothstep(.009,.037,blur/max(radius,.001));
       float veins=.5+visible*(.24*cos(81.*a+8.*radius)+.26*sin(106.*a+cos(6.*radius)));
       vec3 vault=mix(vec3(.067,.169,.296),vec3(.43,.79,1.),smoothstep(-.69,.72,d.y+.2*veins));
       vec3 colour=vault*(.241+.73*veins);
       colour*=.24+.81*smoothstep(.39,.52,radius)*(1.-smoothstep(.79,.95,radius));
       vec3 radii=vec3(length(local.zy+.21*refract(v,n,.686).zy),radius,length(local.zy+.21*refract(v,n,.657).zy));
       colour+=.704*(1.-smoothstep(vec3(.008),vec3(.029+blur),abs(radii-.464)));
       float fresnel=.09+.89*pow(1.-clamp(-dot(n,v),0.,1.),4.);
       colour=mix(colour,air,fresnel+.21*smoothstep(.01,.16,r.y)*(1.-fresnel));
       colour+=.38*pow(max(0.,dot(r,sun)),17.)+1.7*pow(max(0.,dot(r,sun)),312.);
       gl_FragColor=vec4(colour,0.);
    }`})
}
