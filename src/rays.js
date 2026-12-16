// A shoal of seven rays circles the meridian stones. The tapered
// chord and the thickness of the body share a single closed section.
import * as T from '../vendor/three.module.min.js'
import {Surface,profile,blend} from './natural.js'
const {PI,sin,cos,abs,pow}=Math,tau=2*PI
// half span, leading edge, trailing edge, half thickness, camber
const shape=[
 [0,1.66,-2.16,.54,.04],[.46,1.73,-1.98,.48,.07],
 [.87,1.8,-1.44,.39,.08],[1.22,1.62,-.94,.27,.09],
 [1.74,1.37,-.83,.199,.138],[2.61,.8,-.98,.14,.138],
 [3.86,-.18,-1.25,.074,.11],[4.79,-1.08,-1.47,.033,.09],
 [5.17,-1.54,-1.56,.006,.04]
]
const dark=[.018,.039,.063],silver=[.38,.53,.55],lip=[.92,.98,.85],night=[.003,.009,.012]
let die
export function ray(){
 if(die)return die
 const g=new Surface()
 g.grid(84,32,(u,v)=>{
    const x=(v-.5)*10.34,a=u*tau
    const [front,back,h,lift]=profile(shape,abs(x))
    const chord=.5+.5*cos(a),z=back+(front-back)*chord
    const y=h*sin(a)*(.71+.5*chord)+lift*sin(PI*chord)
    const tip=abs(x)/5.17
    const edge=pow(abs(cos(a)),16)
    const belly=sin(a)<0
    let colour=belly?blend(silver,dark,tip**3*.86):blend(dark,silver,.3*chord*tip)
    if(belly&&abs(x)<.81&&z>-.5&&z<1.46)colour=blend(colour,lip,.4)
    return [[x,y,z],blend(colour,lip,edge*.71),[u,v]]
 },true)
 for(const s of [-1,1]){
    // Cephalic lobes roll inwards from each corner of the mouth.
    g.grid(24,10,(u,v)=>{
       const a=tau*u,roll=v*v
       const w=.074+.19*(1-v)
       const x=s*(.81+.146*sin(v*PI)-.33*roll+w*cos(a))
       const y=.037-.29*v+.17*roll+.115*sin(a)*(1-.69*v)
       return [[x,y,1.42+1.32*v+.18*sin(a)*roll],cos(a)<0?lip:dark,[2,v]]
    },true)
    g.oval([s*.932,.12,1.51],[.182,.16,.225],dark,15)
    g.oval([s*1.042,.146,1.613],[.087,.088,.086],[.92,.5,.064],14)
    g.oval([s*1.106,.144,1.64],[.033,.06,.041],night,10)
    for(let j=0;j<5;j++)g.oval([s*(.78-.047*j),-.249-.013*j,1.11-.215*j],
       [.23,.038,.036],night,10)
 }
 g.oval([0,-.017,1.683],[.684,.151,.046],night,24)
 // Dorsal fin, then a long whip trailing the body wave.
 g.grid(12,10,(u,v)=>{
    const a=u*tau
    return [[.123*(1-.94*v)*sin(a),.216+.698*v,-1.69-.54*v+.42*(1-v)*cos(a)],dark,[2,v]]
 },true)
 g.grid(26,8,(u,v)=>{
    const a=u*tau,r=.013+.16*(1-v)**3
    return [[r*sin(a),r*cos(a),-1.74-5.13*v],blend(dark,silver,v),[2,v]]
 },true)
 die=g.geometry()
 return die
}
// Preserve span along the fin by integrating the changing angle of the
// rays in the wing. The trailing edge lags behind the leading edge.
export const circuit=`
 vec3 rayCourse(float a,float id){
    return vec3((10.1+1.2*cos(id))*sin(a),
       9.+1.82*sin(2.*a+id)+.78*sin(id*3.7),
       (10.1+1.2*sin(id))*cos(a));
 }
`
export function raySkin(uniforms){
 return new T.ShaderMaterial({uniforms,vertexColors:true,side:T.DoubleSide,
 vertexShader:`
 varying vec3 local,dye,relative;
 varying float path,stroke;
 uniform float time;
 uniform vec4 walker;
 ${circuit}
 void main(){
    float id=float(gl_InstanceID);
    float a=time*.184+id*.8975979;
    vec3 p=rayCourse(a,id),f=normalize(rayCourse(a+.003,id)-rayCourse(a-.003,id));
    vec3 r=normalize(cross(vec3(0.,1.,0.),f)),up=cross(f,r);
    vec3 q=position;
    float beat=time*(1.61+.17*sin(id))+id*5.;
    float width=max(abs(q.x)-1.07,0.);
    vec2 hinge=vec2(0.);
    for(int j=0;j<7;j++){
       float span=width*(float(j)+.5)/7.;
       float angle=.09+.66*sin(beat-.51*span+.49*q.z)+.056*span;
       hinge+=vec2(cos(angle),sin(angle))*(width/7.);
    }
    q.x+=sign(q.x)*(hinge.x-width);
    q.y+=hinge.y+.094*sin(beat);
    float tail=max(-q.z-2.,0.);
    q.x+=.16*tail*sin(beat-.91*tail);
    q.y-=.16*tail*cos(.39*tail+beat*.7);
    float bank=-.27+.11*cos(a*2.+id);
    vec3 body=mat3(r*cos(bank)+up*sin(bank),up*cos(bank)-r*sin(bank),f)*q;
    // The school gives way above the swimmer, then settles back onto
    // the same circuit. Use the true world centre for the encounter.
    vec3 away=(modelMatrix*vec4(instanceMatrix[3].xyz+p,1.)).xyz-walker.xyz;
    if(walker.w>=0.)p.y+=4.4*(1.-smoothstep(1.,6.7,length(away)));
    vec4 view=modelViewMatrix*vec4(p+instanceMatrix[3].xyz+body*instanceMatrix[0][0],1.);
    gl_Position=projectionMatrix*view;
    relative=view.xyz;local=position;dye=color;path=id;stroke=beat;
 }`,
 fragmentShader:`
 varying vec3 local,dye,relative;
 varying float path,stroke;
 uniform float mirror,lamp;
 void main(){
    if(mirror>.5)discard;
    vec3 n=normalize(cross(dFdx(relative),dFdy(relative)));
    float grazing=1.-abs(dot(n,normalize(relative)));
    float light=.31+.36*lamp+.16*n.y;
    vec3 skin=dye*vec3(.49,.93,1.)*light;
    vec2 q=vec2(abs(local.x),local.z)*3.6;
    vec2 c=floor(q),u=fract(q);
    float seed=fract(43.15*sin(dot(c,vec2(61.3,17.9))+path));
    vec2 centre=.5+.213*vec2(sin(seed*84.),cos(seed*173.));
    float dist=length(u-centre);
    float w=max(fwidth(dist),.029);
    float r=.048+.13*seed;
    float dotMask=(1.-smoothstep(r-w,r+w,dist))*smoothstep(.25,.72,seed);
    float glint=dotMask+.16*exp(-dist*8.)+pow(grazing,3.)*.42;
    float beat=1.09+.38*sin(stroke-.97*abs(local.x)+.81*local.z);
    vec3 hue=mix(vec3(.047,.8,1.),vec3(.97,.52,.16),step(5.5,path));
    gl_FragColor=vec4(skin+hue*glint*beat,3./255.);
 }`})
}
export function constellation({put,M,dy,round,figure},models){
 const form=ray()
 for(let j=0;j<7;j++){
    const k=j===0?1.23:j===6?.51:.71+.14*cos(j*2.064)
    put(form,M.ray,0,dy,0,k,k,k,0xffffff)
 }
 for(let j=0;j<12;j++){
    const a=(j+.5)*PI/6,x=18*sin(a),z=18*cos(a)
    round(x,1,z,1.37,2,0x285960)
    round(x,2,z,1.55,.3,0xd59e47)
    figure(models.angel[1],x,2.15,z,3.14,a+PI)
 }
}
