// A bell, eight pleated oral arms and trailing threads, all on one die.
// The rim contracts before the pulse reaches the ends of the arms.
import * as T from '../vendor/three.module.min.js'
import {Surface} from './natural.js'
const {sin,cos,PI,pow}=Math
function glass(){
 const g=new Surface()
 g.grid(11,36,(u,v)=>{
    const a=2*PI*u,b=v*1.84
    const r=sin(b)*(.92+.042*cos(8*a)*v*v)
    return [[r*sin(a),.81*cos(b)+v**5*.053*cos(16*a),r*cos(a)],[1,1,1],[u,v]]
 },true)
 for(let j=0;j<16;j++){
    const a=j*PI/8,f=j%2===0,r=f?.391:.87,len=f?1.61:2.76+.57*cos(a*4)
    g.grid(14,f?3:1,(u,v)=>{
       const width=(u-.5)*(f?.35:.035)*(1-.83*v)
       const q=a+.43*v+.089*sin(14*v+a)
       const radius=r*(1-.47*v)+.083*cos(13*v+a)*v
       return [[radius*sin(q)+width*cos(q),-.156-len*v+.057*f*sin(39*v+u*3),
           radius*cos(q)-width*sin(q)],[1,1,1],[2+u,v]]
    })
 }
 return g.geometry()
}
const jelly=glass()
export function bloom(h,put,material,dy,count){
 // These positions are stable across LOD changes. Each group gets its
 // own phase from the world position in the vertex shader.
 let state=h.seed
 const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 for(let i=0;i<count;i++){
    const a=i*2.3999,r=3.7+9.52*rnd()
    const size=.13+.68*pow(rnd(),3),y=i%4===0?2.18+4*rnd():3.1+12*rnd()
    const x=r*sin(a),z=r*cos(a)
    put(jelly,material,x,dy+y,z,size,size,size,i%6?0x41edec:0xf79350,a)
 }
}
export function medusa(uniforms){
 return new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`
 varying vec3 dye,world;
 varying vec2 st;
 varying float pulse;
 uniform float time;
 void main(){
    mat4 m=modelMatrix*instanceMatrix;
    vec3 origin=m[3].xyz,p=position;
    float seed=dot(origin,vec3(.482,.163,-.277));
    float beat=time*(1.89+.33*cos(seed))+seed;
    float arm=step(1.5,uv.x);
    float lag=arm*uv.y;
    float stroke=.5+.5*sin(beat-1.43*lag);
    float squeeze=pow(stroke,3.);
    p.xz*=1.-squeeze*(.34-.23*lag);
    p.y*=1.+squeeze*.21;
    p.xz+=arm*lag*lag*vec2(.32*sin(beat-5.*lag),.21*cos(beat-6.*lag));
    world=(m*vec4(p,1.)).xyz;
    world.xz+=vec2(1.52*sin(seed+.29*time),.81*cos(.37*time+seed*.76));
    world.y+=1.26*sin(time*.36+seed)-.19*cos(beat);
    st=uv;dye=instanceColor;pulse=stroke;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
 fragmentShader:`
 varying vec3 dye,world;
 varying vec2 st;
 varying float pulse;
 uniform float mirror,level;
 void main(){
    if(mirror>.5||world.y>level)discard;
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    float edge=pow(1.-abs(dot(n,normalize(cameraPosition-world))),2.);
    float ribs=pow(abs(cos(25.132741*st.x)),18.);
    float rim=smoothstep(.85,.995,st.y);
    float intensity=.18+.61*edge+.39*ribs+.43*rim;
    if(st.x>1.5)intensity=(.53+.24*cos(st.y*25.))*(1.-.61*st.y);
    gl_FragColor=vec4(dye*(.71+1.06*pulse)*intensity+.33*intensity*intensity,3./255.);
 }`})
}
// The water pass absorbs the glow along the ray. Look up the emission
// marker at the centre of a texel to avoid lighting both sides of an edge.
export const lucent=`
 if(abyss>0.&&exitDist>=distToScene){
    vec4 samplePlate=texelFetch(viewTex,ivec2(gl_FragCoord.xy),0);
    if(abs(samplePlate.a-3./255.)<.001)
       color=samplePlate.rgb*exp(-vec3(.063,.027,.022)*d)+vec3(.003,.019,.024);
    // Slowly falling marine snow seen in the cone of the lamp. Sample
    // in world space at three distances for parallax without screen drift.
    if(lamp>.5){
       float snow=0.;
       for(int j=0;j<3;j++){
          float depth=1.62+float(j)*2.71;
          vec3 point=(eye+r*depth)*1.74+time*vec3(.015,.083,.024);
          vec3 q=textureLod(swell,point*.12,0.).rgb;
          float fleck=smoothstep(.821,.997,q.r+.08*q.b);
          snow+=fleck*smoothstep(depth,depth+.19,d);
       }
       color+=vec3(.16,.32,.32)*snow*abyss*(1.-smoothstep(.07,.44,length(uv-.5)));
    }
 }`
