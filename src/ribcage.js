// Below the orchard, an articulated arcade. Each pair of ribs springs
// from its own vertebra. The tips stop short of the processional road.
import * as T from '../vendor/three.module.min.js'
import {Surface,profile} from './natural.js'
const {PI,sin,cos,abs,max,pow}=Math,tau=2*PI
const ivory=[.89,.87,.79],edge=[.67,.64,.51]
const cache=[]
export function bones(close){
 const detail=+close
 if(cache[detail])return cache[detail]
 const g=new Surface(),n=close?12:7
 // A swept, flattened oval with widened head and tapering, rounded tip.
 function carve(rows,point,wide,flat,colour=ivory){
    const path=new T.CatmullRomCurve3(point.map(v=>new T.Vector3(...v)),false,'centripetal')
    const {normals,binormals}=path.computeFrenetFrames(rows,false)
    g.grid(rows,n,(u,t)=>{
       const k=Math.round(t*rows),a=tau*u
       const [w]=profile([[0,.055],[.025,1.38],[.12,1.03],[.41,1.19],[.82,.72],[.96,.83],[1,.04]],t)
       const h=w*(.96+.04*sin(7*t+a*3))
       const v=path.getPointAt(t).addScaledVector(normals[k],wide*h*cos(a)).addScaledVector(binormals[k],flat*h*sin(a))
       return [v.toArray(),colour]
    },true)
 }
 for(let j=0;j<23;j++){
    const t=j/22,f=sin(1.03*PI*(.11+.82*t)),r=.55+.56*f
    const z=9.6-1.42*j,x=-1.31*t*t,y=10.26+1.24*f+1.34*t*t
    g.oval([x,y,z],[r,r*.93,.65],ivory,n)
    carve(9,[[x,y+.35*r,z+.14],[x,y+1.6*r,z-.23],[x,y+2.41*r,z-.6]],.31*r,.5*r,edge)
    for(const s of [-1,1]){
       carve(8,[[x+s*.35*r,y,z],[x+s*1.47*r,y+.43,z],[x+s*2.3*r,y+.41,z-.36]],.31*r,.27*r)
       if(j>=15)continue
       const w=(6.02+1.71*f)*(1-.22*t),end=j>10?1.34+(j-10)*1.31:.41+.72*cos(.51*j)**2
       const bend=-.74-2.2*t-.21*cos(j*7)
       carve(close?29:13,[[x+s*1.17*r,y+.32,z],[x+s*w*.67,y-.51,z-.07],
          [x+s*w*.96,y-2.6,z-.48],[x+s*w,(y+end)*.5,z+bend*.66],
          [x+s*w*.79,end+1.42,z+bend],[x+s*w*.49,end,z+bend*1.31]],.28,.43)
    }
 }
 // Occiput, open orbit, paired jaws. The long rostrum reaches over
 // the approach. The negative space between the jaws is visible below.
 g.oval([0,10.38,11.63],[3.18,2.4,2.85],ivory,n*2)
 for(const s of [-1,1]){
    const c=close?28:14
    carve(c,[[s*.8,11.87,10],[s*3.3,11.49,11.5],[s*4.54,10.76,12.6],[s*3.14,10.46,14.28],
       [s*1.6,10.3,17],[s*.14,9.33,22.64]],.74,.55)
    carve(c,[[s*2.64,10.19,11],[s*4.78,8.34,11.92],[s*4.29,7.13,14.42],[s*2.68,7.26,19.3],
       [s*.11,8.12,22.41]],.47,.75)
    carve(c,[[s*4.42,10.8,12.1],[s*4.78,10.46,13.04],[s*4.81,9.29,12.76],[s*4.39,9.02,11.82],[s*4,10.8,11]],.25,.34)
    carve(c,[[s*1.78,10.72,11.9],[s*2.18,9.8,14.22],[s*.16,9.5,20.63]],.64,.59)
    // The paired flippers trail beside the rib vault. Four fingers
    // with diminishing joints make a fan behind the flattened wrist.
    carve(c,[[s*5.1,9.6,7.29],[s*7.79,7,6.41],[s*9.82,5.18,4.76]],.67,.59)
    for(const q of [0,1])carve(12,[[s*9.67,5.22,4.9],[s*(10.97+q),4.7,3.49+q],
          [s*(12.46+.72*q),4.13,2.07+.6*q]],.36,.43)
    for(let j=0;j<4;j++)for(let k=0;k<7-j;k++){
       const a=.37+.21*j,r=.83-.035*k
       g.oval([s*(12.64+r*k*sin(a)+.29*j),4.13-.37*k,2.04+.26*j-r*k*cos(a)],
          [.21,.29,.35],ivory,8,-.46)
    }
 }
 const die=g.geometry()
 die.computeBoundingBox()
 return cache[detail]=die
}
// A separate pair of fins and forked caudal lobes share the travelling
// wave down each body. Sew the light organs into the ventral stripe.
function fish(){
 const g=new Surface(),white=[1,1,1]
 g.grid(10,7,(u,t)=>{
    const a=tau*u,w=.037+.19*sin(PI*t**1.52)**.77
    return [[.59*w*sin(a),w*cos(a),t*1.2-.59],white,[u,t]]
 },true)
 for(const s of [-1,1]){
    g.grid(4,2,(u,v)=>[[0,s*.24*v,-.5-v*(.42-.12*u)-.16*u],white,[2,u]])
    g.grid(3,2,(u,v)=>[[s*(.08+.15*v),-.034+v*.075,.23-.44*v-.21*u*(1.-v)],white,[2,u]])
 }
 return g.geometry()
}
let lantern
export function ossuary(h,{figure,put,dy,M,close}){
 figure(bones(close),0,0,0,1,0,0xfff5d5)
 lantern??=fish()
 // The shoal moves in the vertex stage and extends well beyond this
 // small die. Supply a conservative local bound to Three's culler.
 let state=h.seed
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 for(let j=0;j<132;j++){
    const k=.36+.44*rand()
    put(lantern,M.lanternfish,0,dy,0,k,k,k,j%11?0x4bebe0:0xffbc49)
 }
}
export const shoalPath=`
 vec3 swarm(float t){
    return vec3(2.42*sin(t*2.),4.13+1.32*sin(3.*t+.1),15.8*cos(t));
 }
`
export function lanternfish(uniforms){
 return new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`
    varying vec2 st;
    varying vec3 dye;
    uniform float time;
    ${shoalPath}
    void main(){
       float id=float(gl_InstanceID);
       float t=.224*time+.036*id+.073*cos(id*13.);
       vec3 p=swarm(t),v=normalize(swarm(t+.001)-p);
       vec3 right=normalize(cross(vec3(0.,1.,0.),v)),up=cross(v,right);
       vec3 q=position;
       q.x+=.197*sin(10.*time+q.z*4.1+id)*pow(max(0.,.52-q.z),1.8);
       p+=mat3(right,up,v)*q*instanceMatrix[0][0];
       p+=vec3(1.61*cos(id*1.72),1.3*sin(id*12.5),.78*sin(39.*id));
       p+=instanceMatrix[3].xyz;
       dye=instanceColor;st=uv;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
 fragmentShader:`
    varying vec2 st;
    varying vec3 dye;
    uniform float mirror;
    void main(){
       if(mirror>.5)discard;
       float band=1.-smoothstep(.012,.056,abs(abs(st.x-.5)-.21));
       float glint=pow(.5+.5*cos(37.7*st.y),3.);
       float line=(.54+glint)*band;
       vec3 light=dye*(.052+.26*st.y+line);
       if(st.x>1.5)light=.25*dye;
       gl_FragColor=vec4(light,3./255.);
    }`})
}
