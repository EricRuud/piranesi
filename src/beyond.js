import * as T from '../vendor/three.module.min.js'

// No sky plane or floor. Look through layers of diluted ink suspended
// at different distances. A slow current bends the wisps in three axes.
const fragmentShader=`
 uniform highp sampler3D veins;
 uniform float clock;
 uniform sampler2D hall;
 uniform bool descending;
 uniform float clearance,overscan;
 uniform vec2 lens;
 uniform vec3 eye;
 uniform mat3 bearing;
 varying vec2 screen;
 vec3 ink(vec3 p){
   vec3 f=fract(p);
   vec3 q=floor(p)+f*f*(3.-2.*f);
   return texture(veins,(q+.5)/32.).rgb-.5;
 }
 // Look back up the shaft of water. The sea pass has already traced
 // each ray through the moving surface and into the current hall.
 vec3 shaft(vec3 ray,vec3 dark){
   float d=max(0.,clock-1.15);
   float sink=d*d*.57;
   vec3 eddy=ink(ray*3.6+vec3(.24*clock,-.53*clock,.16*clock));
   vec3 spray=ink(ray*12.+eddy+vec3(0.,-1.16*clock,.43*clock));
   // At first the lens sees the entire water pass. As the floor
   // gives way only rays passing through the throat reach daylight.
   float throat=1./(1.+.48*sink);
   float edge=length(ray.xz)+max(0.,-ray.y);
   float chop=(.39*eddy.x+.16*spray.z)*smoothstep(0.,1.2,d);
   float radius=throat*(1.+chop)+1.1*(1.-smoothstep(.0,1.5,d));
   float path=max(0.,edge-radius)/(.04+throat*.23);
   float distance=sink*(1.+edge*edge*1.4)+path*path;
   vec3 warped=ray;
   warped.xz+=smoothstep(.0,1.4,d)*(.09*eddy.xz+.032*spray.xy);
   warped.xz*=1.+.54*sink;
   vec3 q=warped*bearing;
   vec2 uv=.5-.5*q.xy/(min(-.01,q.z)*lens*overscan);
   // A rolling meniscus crosses the eye. Break up the focus as
   // pockets of air collapse, then let the view clear underwater.
   float film=exp(-4.*abs(clearance+.16*ray.y+.12*eddy.x));
   vec3 froth=ink(24.*ray+2.*spray-vec3(.0,clock*3.,.0));
   uv+=film*(.14*spray.xy+.055*froth.yz);
   float border=max(abs(uv.x-.5),abs(uv.y-.5));
   float spill=smoothstep(.34,.49,border)*smoothstep(1.,1.46,overscan);
   vec3 light=mix(texture2D(hall,uv,film*2.4).rgb,vec3(.055,.223,.259),spill);
   light+=vec3(.35,.51,.55)*film*smoothstep(-.2,.59,froth.x+spray.z+.24*eddy.y);
   // Light scattered in the column reaches farther than the image.
   float lightCone=max(0.,ray.y+.12*eddy.y);
   float beam=exp(-.54*path-.21*sink-1.7*edge);
   vec3 shafts=vec3(.17,.45,.52)*beam*lightCone*smoothstep(0.,2.,d);
   vec3 transmission=exp(-vec3(.43,.303,.292)*distance);
   return dark*(1.-transmission)+light*transmission+shafts;
 }
 void main(){
   vec3 ray=bearing*normalize(vec3(screen*lens,-1.));
   // Until the lens has cleared the surface, no ink is visible.
   if(descending&&clock<=1.15){
      gl_FragColor=vec4(shaft(ray,vec3(0.)),1.);
      return;
   }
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
   if(descending)tone=shaft(ray,tone);
   gl_FragColor=vec4(tone,1.);
 }
`

// A plume of entrained air rises past the falling eye. Retain only
// the ink pass once the last bubbles have gone.
function plume(uniforms){
 const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 const count=490,seeds=new Float32Array(count*4)
 let n=71
 for(let i=0;i<seeds.length;i++)seeds[i]=(n=n*16807%2147483647)/2147483647
 geometry.instanceCount=count
 geometry.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,
   vertexShader:`
   attribute vec4 seed;
   uniform mat3 bearing;
   uniform vec2 lens;
   uniform float clock,clearance;
   varying vec2 disc;
   varying float strength;
   void main(){
      float t=clock-.58;
      float size=pow(seed.w,4.);
      float a=seed.x*6.28318+.57*t;
      float spread=.23+seed.y*seed.y*2.4;
      vec3 p=vec3(spread*cos(a),-7.*seed.z,spread*sin(a)-1.);
      p.y+=t*(1.53+.62*seed.w)+.21*t*t;
      p.x+=.19*sin(t*3.6+seed.z*34.);
      p.z+=.42*t;
      vec3 q=p*bearing;
      float r=(.006+.043*size)*(1.+.14*sin(13.*t+a));
      vec2 local=position.xy;
      local.y*=.87+.13*sin(a+t*8.);
      disc=position.xy;
      strength=(1.-smoothstep(-.42,.04,clearance))*smoothstep(.07,.54,-q.z)*
         exp(-.09*length(p))*(1.-smoothstep(2.1,5.9,t));
      gl_Position=vec4((q.xy+r*local)/lens,0.,-q.z);
   }`,
   fragmentShader:`
   uniform vec2 pixels;
   uniform sampler2D hall;
   varying vec2 disc;
   varying float strength;
   void main(){
      float rr=dot(disc,disc);
      float width=max(.04,fwidth(rr));
      float rim=smoothstep(.24,.95,rr);
      float z=sqrt(max(.0,1.-rr));
      float glint=pow(max(0.,dot(vec3(disc,z),vec3(-.41,.66,.625))),19.);
      vec2 uv=gl_FragCoord.xy/pixels+.13*disc*z;
      vec3 glass=texture2D(hall,uv).rgb;
      vec3 c=glass*(.39+.6*z)+vec3(.64,.87,.93)*(.58*rim+glint);
      float coverage=1.-smoothstep(1.-width,1.+width,rr);
      gl_FragColor=vec4(c,coverage*strength*(.51+.45*rim+.32*glint));
   }`
 })
 const bubbles=new T.Mesh(geometry,material)
 bubbles.frustumCulled=false
 return bubbles
}

const ease=T.MathUtils.smoothstep
const end=7.2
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
 const uniforms={veins:{value:veins},clock:{value:0},lens:{value:new T.Vector2()},
    pixels:{value:new T.Vector2()},hall:{value:null},descending:{value:false},
    overscan:{value:1},clearance:{value:0},eye:{value:new T.Vector3()},bearing:{value:new T.Matrix3()}}
 const rotation=new T.Matrix4()
 const layer=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,fragmentShader,
    vertexShader:'varying vec2 screen;void main(){screen=position.xy;gl_Position=vec4(position.xy,0.,1.);}'
 }))
 layer.frustumCulled=false
 const bubbles=plume(uniforms)
 scene.add(layer,bubbles)
 return function draw(view,cam){
    const {time,angles,position,target}=view
    uniforms.clock.value=time
    uniforms.descending.value=!!target
    uniforms.hall.value=target?.texture??null
    uniforms.overscan.value=view.overscan
    uniforms.clearance.value=view.clearance
    renderer.getDrawingBufferSize(uniforms.pixels.value)
    uniforms.lens.value.set(cam.aspect,1).multiplyScalar(view.lens)
    uniforms.eye.value.copy(position)
    uniforms.bearing.value.setFromMatrix4(rotation.makeRotationFromEuler(angles))
    bubbles.visible=!!target&&time<6.5
    renderer.setRenderTarget(null)
    renderer.render(scene,camera)
 }
}

// Start at the exact pose in which the ebb took the swimmer. The
// body goes first. Momentum carries the lens north until it pitches
// back. From then on depth grows faster than lateral travel.
export function drift(cam,foot){
 const origin=cam?.position.clone(),body=foot?.clone()
 const start=cam?.rotation.clone()
 const position=new T.Vector3(),motion=new T.Vector3()
 const angles=new T.Euler(0,0,0,'YXZ')
 const view={time:0,yaw:0,pitch:0,position,angles,lens:.625,overscan:1,clearance:0,look,advance,plunge,release,
    target:cam?new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}):null}
 function release(){
    view.target?.dispose()
    view.target=null
 }
 function look(x,y){
    view.yaw-=x
    view.pitch=T.MathUtils.clamp(view.pitch-y,-1.54,1.54)
 }
 function advance(dt,key){
    const t=view.time+=dt
    if(t>=end&&view.target)release()
    const axis=(a,b)=>Number(key.has(a))-Number(key.has(b))
    look(dt*axis('ArrowRight','ArrowLeft'),dt*axis('ArrowDown','ArrowUp'))
    const turn=cam?ease(t,.82,2.78):0
    const settle=cam?ease(t,4.3,9):1
    const pitch=cam?Math.max(-1.43,start.x-.33*ease(t,0,.71))*(1-turn)+1.49*turn*(1-settle):0
    const yaw=cam?start.y+.58*ease(t,.48,4.2):0
    const roll=cam?-.41*ease(t,.18,1.48)+.64*ease(t,1.48,4.1)-.23*ease(t,4.1,8):0
    angles.set(pitch+view.pitch,yaw+view.yaw,roll)
    motion.set(axis('KeyD','KeyA'),0,axis('KeyS','KeyW')).normalize()
    motion.applyEuler(angles)
    position.addScaledVector(motion,dt*.48)
    position.z-=dt*(.019+.67*(1-turn)*(1-settle))
    position.y-=dt*(.009+.62*turn*(1-settle))
    if(cam){
       const open=cam.aspect<1?1.28:1.05
       view.overscan=1+.77*ease(t,.72,2.6)
       view.lens=T.MathUtils.lerp(Math.tan(cam.fov*Math.PI/360),open,ease(t,.31,2.85))
       view.lens=T.MathUtils.lerp(view.lens,.625,settle)
    }
 }
 function plunge(level){
    const t=view.time
    const travel=9.4*(1-Math.exp(-.9*t))
    foot.copy(body)
    foot.z-=travel+1.32*ease(t,.25,1.65)
    foot.y-=3.63*ease(t,.03,1.83)
    cam.position.copy(origin)
    cam.position.z-=travel
    cam.position.x+=.59*ease(t,.29,1.65)
    cam.position.y=T.MathUtils.lerp(origin.y,level-3.24,ease(t,.24,1.99))
    cam.rotation.copy(angles)
 }
 return view
}
