import {cataract} from './cataract.js'
import * as T from '../vendor/three.module.min.js'
import {lakes,riverX} from './district.js'
import {rise} from './vertical.js'
import {span,tide} from './atlas.js'
import {reservoir,transit,fallTime} from './river.js'
import {uniforms,materials} from './light.js'
const {max,min,sqrt,sin,cos,abs,atan2,hypot}=Math
// The deep blue sheet is divided along the flow. The speed of the streaks
// follows the same travel time as the pressure pulse in the river table.
function surface(){
 return new T.ShaderMaterial({uniforms,side:T.DoubleSide,
   vertexShader:`
   varying vec3 P,N;
   void main(){
      mat4 m=modelMatrix*instanceMatrix;
      P=(m*vec4(position,1.)).xyz;
      N=normalize(mat3(m)*normal);
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
   fragmentShader:`
   varying vec3 P,N;
   uniform highp sampler3D swell;
   uniform float time,mirror,level;
   uniform vec4 ripples[5];
   void main(){
      if(mirror>.5&&P.y<level)discard;
      vec3 eye=normalize(cameraPosition-P);
      float slope=1.-abs(N.y);
      vec2 q=vec2(P.x,P.z-P.y*slope);
      vec3 a=texture(swell,vec3(q*vec2(.21,.083)-vec2(0.,.47*time),time*.18)).rgb-.5;
      vec3 b=texture(swell,vec3(q*vec2(.71,.19)-vec2(.04,.79)*time,time*.25)).rgb-.5;
      float ring=0.;
      for(int i=0;i<5;i++){
         float age=time-ripples[i].z;
         float r=distance(P.xz,ripples[i].xy);
         ring+=ripples[i].w*exp(-6.*abs(r-age*2.)-r)*sin(r*13.-age*17.);
      }
      vec3 n=normalize(N+vec3(a.y+.53*b.y,.1*ring,a.z+.5*b.z));
      float rim=pow(1.-abs(dot(eye,n)),3.);
      float sun=pow(max(0.,dot(n,normalize(eye+vec3(.46,.9,-.33)))),25.);
      float white=smoothstep(.24,.42,a.r+.46*b.r+.23*slope+.35*ring);
      float bright=.19+.21*N.y+.086*sin(.7*P.z+P.x*.21)+a.r;
      vec3 blue=mix(vec3(.018,.19,.31),vec3(.13,.54,.57),bright);
      blue+=vec3(.61,.78,.88)*rim+.52*sun;
      gl_FragColor=vec4(mix(blue,vec3(.94,.98,1.),white),0.);
   }`})
}
export function aqueduct(scene){
 const root=new T.Group(),holder=new T.Object3D()
 const water=new T.InstancedMesh(new T.BoxGeometry(),surface(),180)
 const stream=cataract(uniforms,80)
 const foam=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),materials.spray,1320)
 for(let i=0;i<foam.count;i++)foam.setColorAt(i,new T.Color(.91,.97,1))
 root.add(water,foam,stream.mesh);root.visible=false
 water.frustumCulled=foam.frustumCulled=false
 root.position.x=-7*span+riverX
 scene.add(root)
 const pools=lakes.map(()=>new T.Vector4(0,0,-1,0))
 let previous
 function place(mesh,x,y,z,w,d,l,a=0){
    holder.position.set(x,y,z);holder.rotation.x=a
    holder.scale.set(w,d,l);holder.updateMatrix()
    mesh.setMatrixAt(mesh.count++,holder.matrix)
 }
 function update(h,t,clock,field){
    root.visible=h?.kind==='lantern'&&h.x<=-5&&h.x>=-10&&h.storey>=-6&&h.storey<=12
    if(!root.visible){
       previous=undefined
       for(const cell of pools)cell.z=-1
       return
    }
    const dt=t-previous
    previous=t
    water.count=foam.count=stream.mesh.count=0
    const sea=tide(t).height
    for(const [i,l] of lakes.entries()){
       const pool=reservoir(i,t),z=l.z*span,y=l.n*rise+l.lip
       const pressure=i?min(1,sqrt(reservoir(i-1,t).landing*.34)):min(1,.41+pool.flow*.27)
       pools[i].set(root.position.x,z-9,pool.height,pressure)
       if(i===0&&pool.height<65.1){
          // The spring wells up from the north wall of the first pool.
          const source=.32+.43*pressure
          const drop=65.1-pool.height
          for(let k=0;k<8;k++){
             const a=k/8,b=(k+1)/8
             stream.span(0,z-16.67+.76*a,65.1-drop*a*a,z-16.67+.76*b,65.1-drop*b*b,
                source*(1-.21*a),source*(1-.21*b),.38*a,.38/8)
          }
       }
       const below=i===2?sea:max(sea,reservoir(i+1,t).height)
       if(below>=y)continue
       for(let j=0;j<16;j++){
          const v=reservoir(i,t-transit*j/16).flow
          if(v<.008)continue
          const head=min(.91,.26*v**.67)
          place(water,0,y+head*.49,z-1+37*(j+.5)/16,2.96,head,37/16+.034)
       }
       // Draw ballistic sections in equal time. The sheet accelerates
       // and narrows until it meets the changing surface below.
       const end=z+40.3
       let lastZ=z+36,lastY=0,lastWidth=0
       for(let j=0;j<=22;j++){
          const u=j/22,v=reservoir(i,t-fallTime*u).spill
          const initial=y+.13*min(3,v)
          const row=initial-(initial-below)*u*u
          const at=z+36+4.3*u
          const width=(2.98-.91*sqrt(u))*min(1,sqrt(v))
          if(j&&max(width,lastWidth)>.054)
             stream.span(0,lastZ,lastY,at,row,lastWidth,width,(j-1)*fallTime/22,fallTime/22)
          lastZ=at;lastY=row;lastWidth=width
       }
       const power=min(1,sqrt(pool.landing*.34))
       if(power<.045)continue
       // Fast, fine threads shed from both outer edges, then slower
       // aerated drops arch back out of the impact ring.
       for(let j=0;j<212;j++){
          const a=(clock/fallTime+.618034*j)%1,r=.012+.024*power*(1-a*.54)
          const side=j%2?1:-1
          const spread=(.47+.09*sin(j*67))*power*(2.98-.91*sqrt(a))
          place(foam,side*(spread+a*.51*sin(j*113)),y-(y-below)*a*a,z+36+a*(4.3+.8*cos(j*13)),r,r*(1+4.4*a),r)
       }
       for(let j=0;j<196;j++){
          const p=(clock*(.81+.17*sin(j))+.617*j)%1
          const w=power*(.013+.066*(1-p)),a=j*2.399
          place(foam,(1.23+2.2*p)*sin(a),below+power*p*(1-p)*(1.3+6.77*abs(cos(j))),end+2.71*p*cos(a),w,w*1.67,w)
       }
       if(i===2&&h.x===-7&&h.z===-3&&field?.ready&&dt>0&&dt<.15)
         field.disturb(root.position.x,end,dt*power*1.6,0,dt*power)
    }
    stream.finish()
    water.visible=water.count>0;foam.visible=foam.count>0
    water.instanceMatrix.needsUpdate=foam.instanceMatrix.needsUpdate=true
 }
 return {root,update,pools}
}
