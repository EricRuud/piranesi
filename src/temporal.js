// Accumulate the final view, including the fine engraved lines and the
// surface of the sea. Keep the history in two ordinary RGBA8 targets so
// this also works without floating-point colour attachments.
import * as T from '../vendor/three.module.min.js'

// Centred pairs. The sum of each two-frame exposure is on the pixel
// centre. Short cycles suit cameras which move a long way between frames.
export const samples=[
 [-.375,-.125],[.375,.125],[.125,-.375],[-.125,.375],
 [.375,-.125],[-.375,.125],[-.125,-.375],[.125,.375]
]

const vertexShader=`
 varying vec2 uv0;
 void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}
`
export const resolveGLSL=`
 varying vec2 uv0;
 uniform highp sampler2D present,history,depthTex;
 uniform mat4 previousClip;
 uniform vec2 reciprocal;
 uniform float memory;
 // Depth in alpha has a constant *relative* tolerance from a cuff to
 // the far side of the court. Reserve zero for the clear background.
 float encode(float z){
    return clamp(.34+log2(max(.0625,z))*.081,.01,1.);
 }
 vec3 splitTone(vec3 c){
    return vec3(.25*c.r+.5*c.g+.25*c.b,c.r-c.b,c.g-.5*(c.r+c.b));
 }
 vec3 joinTone(vec3 v){
    float rb=v.x-.5*v.z;
    return vec3(rb+.5*v.y,v.x+.5*v.z,rb-.5*v.y);
 }
 // A five-tap approximation to Catmull-Rom. Collapse the two positive
 // weights on each axis into one bilinear tap. Repeated pans would
 // otherwise diffuse a carving a little further with every frame.
 vec3 reconstruct(vec2 uv,vec2 px){
    vec2 p=uv/px-.5,f=fract(p),one=1.-f;
    vec2 left=-.5*f*one*one,right=-.5*one*f*f;
    vec2 mid=1.-left-right;
    vec2 base=(floor(p)+.5)*px;
    vec2 q=base+px*f*(.5+f*(2.-1.5*f))/mid;
    vec3 sum=texture2D(history,q).rgb*(mid.x*mid.y);
    sum+=texture2D(history,vec2(base.x-px.x,q.y)).rgb*(left.x*mid.y);
    sum+=texture2D(history,vec2(base.x+2.*px.x,q.y)).rgb*(right.x*mid.y);
    sum+=texture2D(history,vec2(q.x,base.y-px.y)).rgb*(mid.x*left.y);
    sum+=texture2D(history,vec2(q.x,base.y+2.*px.y)).rgb*(mid.x*right.y);
    return sum/(1.-(left.x+right.x)*(left.y+right.y));
 }
 void main(){
    vec2 uv=uv0;
    vec4 now=texture2D(present,uv);
    float ndc=texture2D(depthTex,uv).r*2.-1.;
    float depth=1./(reciprocal.x*ndc+reciprocal.y);
    float code=ndc>=1.?0.:encode(depth);
    gl_FragColor=vec4(now.rgb,code);
    if(memory<=0.)return;
    // The matrix maps unjittered clip positions. Jitter only affects
    // the new observation. Including it here would undo the sampling.
    vec4 back=previousClip*vec4(uv*2.-1.,ndc,1.);
    if(back.w<=.0)return;
    vec2 old=.5+.5*back.xy/back.w;
    vec2 pixel=1./vec2(textureSize(present,0));
    if(any(lessThan(old,pixel*.5))||any(greaterThan(old,1.-pixel*.5)))return;
    float past=texture2D(history,old).a;
    float expected=code==0.?0.:encode(depth*back.w);
    float gap=abs(expected-past);
    // Across a depth boundary the four-tap depth may describe neither
    // surface. Confirm against the nearest actual sample before rejecting.
    if(gap>.0039)gap=min(gap,abs(expected-texelFetch(history,ivec2(old/pixel),0).a));
    float confidence=1.-smoothstep(.004,.017,gap);
    if(confidence<=0.)return;
    // Compute a variance box in a luminance / opponent-colour basis.
    // Contract the history along one ray to avoid false colours around
    // a white statue against sky. Protect isolated glints in the centre.
    vec3 centre=splitTone(now.rgb);
    vec3 sum=centre,second=centre*centre,lo=centre,hi=centre;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
       if(i==0&&j==0)continue;
       vec3 tap=splitTone(texture2D(present,uv+vec2(i,j)*pixel).rgb);
       lo=min(lo,tap);hi=max(hi,tap);
       sum+=tap;second+=tap*tap;
    }
    vec3 mean=sum/9.;
    vec3 sigma=sqrt(max(vec3(0.),second/9.-mean*mean));
    vec3 bound=1.32*sigma+vec3(.009,.012,.012);
    lo=min(centre,max(lo,mean-bound));
    hi=max(centre,min(hi,mean+bound));
    vec3 mid=.5*(lo+hi),extent=.5*(hi-lo)+.004;
    vec3 delta=splitTone(reconstruct(old,pixel))-mid;
    vec3 limit=abs(delta)/extent;
    float peak=max(1.,max(limit.x,max(limit.y,limit.z)));
    vec3 stable=mid+delta/peak;
    float speed=length((old-uv)/pixel);
    // Moving water and rain have no reliable opaque surface velocity.
    // Also shorten the exposure on a fast turn or a changing silhouette.
    float weight=memory*confidence*mix(.34,1.,now.a);
    weight*=1.-.72*smoothstep(7.,42.,speed);
    weight*=1.-.62*smoothstep(1.2,4.,peak);
    gl_FragColor.rgb=mix(now.rgb,joinTone(stable),weight);
 }
`
export const displayGLSL=`
 varying vec2 uv0;
 uniform sampler2D resolved;
 void main(){
   vec2 px=1./vec2(textureSize(resolved,0));
   vec3 c=texture2D(resolved,uv0).rgb;
   vec3 axis=texture2D(resolved,uv0+vec2(px.x,0.)).rgb+texture2D(resolved,uv0-vec2(px.x,0.)).rgb
            +texture2D(resolved,uv0+vec2(0.,px.y)).rgb+texture2D(resolved,uv0-vec2(0.,px.y)).rgb;
   // Give a soft plane back a fraction of the contrast lost to repeated
   // bilinear reconstruction. Bound the gain on ink, railings and sky.
   gl_FragColor=vec4(c+clamp((c-.25*axis)*.29,vec3(-.027),vec3(.027)),1.);
 }
`

function pass(geometry,fragmentShader,uniforms){
 const scene=new T.Scene()
 scene.add(new T.Mesh(geometry,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
    depthWrite:false,depthTest:false})))
 return scene
}
export function temporal(renderer,depth,camera){
 const buffer=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const frame=buffer()
 let read=buffer(),write=buffer()
 const geometry=new T.PlaneGeometry(2,2)
 const previousClip=new T.Matrix4(),reciprocal=new T.Vector2()
 const history={value:null},resolved={value:null},memory={value:0}
 const accumulate=pass(geometry,resolveGLSL,{
    present:{value:frame.texture},depthTex:{value:depth},previousClip:{value:previousClip},
    history,reciprocal:{value:reciprocal},memory})
 const display=pass(geometry,displayGLSL,{resolved})
 const prior=new T.Matrix4(),clip=new T.Matrix4(),inverse=new T.Matrix4()
 const projection=new T.Matrix4(),rotation=new T.Quaternion(),position=new T.Vector3()
 let age=0,lastFov,lastTime,lastPhase,lastStyle
 function reset(){age=0}
 function resize(w,h){
    reset()
    for(const b of [frame,read,write])b.setSize(w,h)
 }
 function expose(cam,U,draw){
    cam.updateMatrixWorld()
    const time=U.time.value,phase=U.phase.value,style=U.byHeight.value*4+U.engraved.value
    if(age&&(cam.fov!==lastFov||position.distanceToSquared(cam.position)>4||
       rotation.angleTo(cam.quaternion)>.24||time<lastTime||time-lastTime>.15||
       Math.abs(phase-lastPhase)>.3||lastStyle!==style))reset()
    projection.copy(cam.projectionMatrix)
    inverse.copy(cam.projectionMatrixInverse)
    clip.multiplyMatrices(projection,cam.matrixWorldInverse)
    // Compose in JS double precision before uploading. Two nearly equal
    // large world coordinates never have to be subtracted in the shader.
    previousClip.copy(clip).invert().premultiply(prior)
    reciprocal.set(inverse.elements[11],inverse.elements[15])
    const [x,y]=samples[age%samples.length]
    cam.projectionMatrix.elements[8]+=2*x/frame.width
    cam.projectionMatrix.elements[9]+=2*y/frame.height
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    try{
       draw(frame)
       history.value=read.texture
       memory.value=Math.min(.81,age/(age+1))
       renderer.setRenderTarget(write);renderer.render(accumulate,camera)
       resolved.value=write.texture
       renderer.setRenderTarget(null);renderer.render(display,camera)
       const next=read;read=write;write=next
       prior.copy(clip);position.copy(cam.position);rotation.copy(cam.quaternion)
       lastTime=time;lastPhase=phase;lastStyle=style;lastFov=cam.fov
       age++
    }finally{
       cam.projectionMatrix.copy(projection)
       cam.projectionMatrixInverse.copy(inverse)
       renderer.setRenderTarget(null)
    }
 }
 return {resize,expose,reset}
}
