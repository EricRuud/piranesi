import * as T from '../vendor/three.module.min.js'

// No sky plane or floor. Look through layers of diluted ink suspended
// at different distances. A slow current bends the wisps in three axes.
const fragmentShader=`
 uniform highp sampler3D veins;
 uniform float clock,aspect,fade;
 uniform vec3 eye;
 uniform mat3 bearing;
 varying vec2 screen;
 vec3 ink(vec3 p){
   vec3 f=fract(p);
   vec3 q=floor(p)+f*f*(3.-2.*f);
   return texture(veins,(q+.5)/32.).rgb-.5;
 }
 void main(){
   vec3 ray=bearing*normalize(vec3(screen*vec2(aspect,1.),-1.6));
   float density=0.;
   float t=clock*.023;
   for(int i=0;i<10;i++){
      float z=float(i)*.1;
      vec3 p=eye+ray*(1.1+z*(1.8+3.8*z));
      p.y+=.28*p.x;
      vec3 curl=ink(.56*p+vec3(t,-.4*t,1.2));
      p+=.91*curl;
      vec3 fold=ink(1.31*p+vec3(2.,t,.3*t));
      vec3 lace=ink(3.75*p+.79*fold+vec3(0.,0.,t));
      float field=curl.y+.42*fold.x+.13*lace.y;
      float vein=1.-smoothstep(.0,.21,abs(field+.045));
      float edge=1.-smoothstep(.0,.052,abs(field+.045));
      float milk=(.06+.46*vein+.23*edge)*smoothstep(-.32,.35,curl.x+.47*fold.z);
      density+=milk*(1.-.62*z);
   }
   float luminance=1.-exp(-.39*density);
   vec3 tone=mix(vec3(.014,.018,.026),vec3(.82,.87,.88),luminance);
   tone*=1.-.24*smoothstep(.3,1.6,length(screen));
   // Static sub-pixel grain keeps the near-black gradients continuous.
   tone+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;
   float rise=fade+.25*sin(3.14159*fade)*min(1.,density);
   gl_FragColor=vec4(tone,smoothstep(0.,1.,rise));
 }
`

export function beyond(renderer){
 const bytes=new Uint8Array(32**3*4)
 let seed=105
 for(let i=0;i<bytes.length;i++){
    seed=seed*16807%2147483647
    bytes[i]=seed>>>23
 }
 const veins=new T.Data3DTexture(bytes,32,32,32)
 veins.wrapS=veins.wrapT=veins.wrapR=T.RepeatWrapping
 veins.minFilter=veins.magFilter=T.LinearFilter
 veins.needsUpdate=true
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={veins:{value:veins},clock:{value:0},aspect:{value:1},fade:{value:1},
    eye:{value:new T.Vector3()},bearing:{value:new T.Matrix3()}}
 const rotation=new T.Matrix4(),angles=new T.Euler(0,0,0,'YXZ')
 const layer=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,depthTest:false,fragmentShader,
    vertexShader:'varying vec2 screen;void main(){screen=position.xy;gl_Position=vec4(position.xy,0.,1.);}'
 }))
 layer.frustumCulled=false
 scene.add(layer)
 return function draw(view,aspect){
    const {time,yaw,pitch,position,fade}=view
    uniforms.clock.value=time
    uniforms.aspect.value=aspect
    uniforms.fade.value=fade
    uniforms.eye.value.copy(position)
    angles.set(pitch,yaw,0)
    uniforms.bearing.value.setFromMatrix4(rotation.makeRotationFromEuler(angles))
    const clear=renderer.autoClear
    try{
       renderer.autoClear=false
       renderer.setRenderTarget(null)
       renderer.render(scene,camera)
    }finally{renderer.autoClear=clear}
 }
}

export function drift(immediate=false){
 const position=new T.Vector3(),motion=new T.Vector3()
 const orientation=new T.Euler(0,0,0,'YXZ')
 const view={time:0,yaw:0,pitch:0,position,fade:immediate?1:0,look,advance}
 function look(x,y){
    view.yaw-=x
    view.pitch=T.MathUtils.clamp(view.pitch-y,-1.54,1.54)
 }
 function advance(dt,key){
    view.time+=dt
    view.fade=Math.min(1,view.fade+dt/2.8)
    const axis=(a,b)=>Number(key.has(a))-Number(key.has(b))
    look(dt*axis('ArrowRight','ArrowLeft'),dt*axis('ArrowDown','ArrowUp'))
    motion.set(axis('KeyD','KeyA'),0,axis('KeyS','KeyW')).normalize()
    motion.applyEuler(orientation.set(view.pitch,view.yaw,0))
    position.addScaledVector(motion,dt*.48)
    position.z-=dt*(.019+.67*(1-view.fade)**2)
    position.y-=dt*.009
 }
 return view
}
