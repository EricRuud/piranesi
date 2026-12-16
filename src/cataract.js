// Ballistic ribbons in equal flight-time sections. Store width and
// velocity at each end so a pressure change travels down the sheet.
// A single instanced strip spans all of the aqueducts in view.
import * as T from '../vendor/three.module.min.js'
const strip=new T.PlaneGeometry(1,1,36,2)
strip.rotateX(-Math.PI/2)
strip.translate(0,0,.5)
export function cataract(uniforms,count){
 const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`
    varying vec3 P;
    varying vec2 flow;
    varying float pressure;
    uniform float time;
    void main(){
       float u=position.x*2.;
       float v=position.z;
       float flight=instanceColor.z+v*instanceColor.y;
       float phase=flight-time;
       float width=mix(instanceMatrix[0].x,instanceColor.x,v);
       float curl=sin(9.47*phase+u*3.2)+.37*sin(14.9*phase-8.4*u);
       float lip=smoothstep(.0,.24,flight);
       vec3 p=instanceMatrix[3].xyz+instanceMatrix[2].xyz*v;
       p.x+=u*width*.5+lip*width*(.036*curl+.029*sin(phase*5.1));
       p.z+=lip*width*(.028*curl+.024*cos(17.*u+4.*phase));
       p.y+=lip*width*.024*cos(u*24.+4.*phase);
       P=(modelMatrix*vec4(p,1.)).xyz;
       flow=vec2(u,flight);
       pressure=width;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
 fragmentShader:`
    varying vec3 P;
    varying vec2 flow;
    varying float pressure;
    uniform highp sampler3D swell;
    uniform float time,mirror,level,overcast;
    uniform vec3 sun;
    void main(){
       if(mirror>.5&&P.y<level)discard;
       vec3 eye=normalize(cameraPosition-P);
       vec3 normal=normalize(cross(dFdx(P),dFdy(P)));
       float u=flow.x,t=flow.y-time;
       vec3 ribbons=texture(swell,vec3(u*.73,t*.57,time*.031)).rgb-.5;
       vec3 cells=texture(swell,vec3(2.24*u+.21*ribbons.r,t*.91,time*.12)).rgb-.5;
       float rough=smoothstep(0.,1.9,flow.y);
       float rib=.5+.5*sin((u+.11*ribbons.x+.038*cells.y)*66.+4.1*t);
       float lace=abs(u)+ribbons.r*.35+cells.r*.22+rough*.12*pow(rib,3.);
       float holes=rough*(.32+.44*abs(u))+.8*cells.r+.42*ribbons.r;
       if(lace>1.01||holes>1.05||pressure<.055)discard;
       normal=normalize(normal+.37*ribbons+.18*cells);
       float rim=pow(1.-min(1.,abs(dot(normal,eye))),2.8);
       float sunlit=pow(abs(dot(normal,normalize(eye+sun))),19.);
       float thread=smoothstep(.32,.79,.42+1.13*ribbons.r+.63*cells.g+.107*rib);
       float foam=clamp(.16+.65*thread+.19*rough+.41*smoothstep(.68,1.,lace),0.,1.);
       vec3 colour=mix(vec3(.064,.358,.406),vec3(.888,.982,.976),foam);
       colour*=.76+.24*abs(normal.y)-.19*overcast;
       colour+=.26*rim+.54*sunlit+.13*pow(rib,4.);
       gl_FragColor=vec4(colour,0.);
    }`})
 const mesh=new T.InstancedMesh(strip,material,count)
 mesh.frustumCulled=false
 mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(count*3),3)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.instanceColor.setUsage(T.DynamicDrawUsage)
 const mat=new T.Matrix4()
 function span(x,z,top,end,down,startWidth,endWidth,arrival,seconds){
    // The longitudinal basis follows the actual chord. Adjacent ends
    // share identical arrival times, positions and widths.
    mat.set(startWidth,0,0,x,0,1,down-top,top,0,0,end-z,z,0,0,0,1)
    mesh.setMatrixAt(mesh.count,mat)
    mesh.instanceColor.setXYZ(mesh.count++,endWidth,seconds,arrival)
 }
 function finish(){
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
    mesh.visible=mesh.count>0
 }
 return {mesh,span,finish}
}
