// A fixed-rate shutter for the actual WebGL scene. Resolve the moving
// subframes together in linear light. Never sample across a camera cut.
import * as T from '../../vendor/three.module.min.js'
import {cuts,westDuration,westFrame} from '../../src/westward.js'
import {hall,span,localTide} from '../../src/atlas.js'
import {rise,vertical} from '../../src/vertical.js'
import {world} from '../../src/house.js'
import {life} from '../../src/life.js'
import {weather} from '../../src/vapour.js'
import {sea} from '../../src/sea.js'
import {setupLight,uniforms as U,lightField} from '../../src/light.js'
import {loadStone,replacements} from '../../src/load.js'
import {solarAxis,eveningAxis} from '../../src/rose.js'

// Permute the spatial samples across the shutter interval. Using the
// same order on every frame also keeps stationary contours stationary.
const offsets={
 1:[[0,0]],
 4:[[-3,-1],[3,1],[1,-3],[-1,3]],
 8:[[1,-3],[-5,5],[5,1],[-3,-5],[3,7],[-7,-1],[7,-7],[-1,3]]
}
export async function lens(width,fps,samples,shutter){
 const height=width*9/16,pattern=offsets[samples]
 if(!pattern||!Number.isInteger(height))throw Error('Invalid exposure')
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(67,16/9,.065,245)
 const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})
 renderer.setSize(width,height,false)
 renderer.debug.onShaderError=(gl,program,vs,fs)=>{
   throw Error(gl.getProgramInfoLog(program)+gl.getShaderInfoLog(vs)+gl.getShaderInfoLog(fs))
 }
 const gl=renderer.getContext()
 if(!gl.getExtension('EXT_color_buffer_float'))throw Error('The shutter needs a floating-point target')
 const [shadow]=await Promise.all([setupLight(scene),loadStone().then(replacements)])
 const space=world(scene),animals=life(scene),water=sea(renderer,scene,cam,space)
 water.resize(width,height,true)
 const plate=new T.WebGLRenderTarget(width,height,{depthBuffer:false})
 const sum=new T.WebGLRenderTarget(width,height,{depthBuffer:false,type:T.HalfFloatType})
 const view=new T.OrthographicCamera(-1,1,1,-1,0,1)
 function screen(tex,expression,add=false){
   const stage=new T.Scene()
   const material=new T.ShaderMaterial({
     uniforms:{picture:{value:tex}},depthWrite:false,depthTest:false,
     transparent:add,blending:add?T.AdditiveBlending:T.NoBlending,
     vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
     fragmentShader:'varying vec2 q;uniform sampler2D picture;void main(){vec3 c=texture2D(picture,q).rgb;gl_FragColor=vec4('+expression+',1.);}'
   })
   stage.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
   return stage
 }
 const add=screen(plate.texture,'pow(max(c,vec3(0.)),vec3(2.2))',true)
 const display=screen(sum.texture,'pow(c/'+samples+'.0,vec3(1./2.2))')
 let cut=-1,h
 async function expose(seconds,j){
   const {index,args,lamp,evening}=westFrame(seconds)
   const [room,x,y,z,pitch,yaw,phase,time]=args
   const dirty=cut!==index
   if(dirty){
     h=hall(...room)
     space.enter(h);animals.enter(h)
     U.sun.value.copy(evening?eveningAxis:solarAxis)
     U.field.value=lightField(h);U.lantern.value=+vertical(h)
     U.night.value=+(h.kind==='moon');U.lake.value=+(h.kind==='lake')
     cut=index
   }
   const p=cam.position.set(h.x*span+x,y,h.z*span+z)
   cam.rotation.set(pitch,yaw,0,'YXZ')
   const [dx,dy]=pattern[j]
   cam.setViewOffset(width,height,dx/(2*samples),dy/(2*samples),width,height)
   const air=weather(h,time,false,p),w=localTide(phase,h,p)
   for(const k of ['rain','damp','cold','bank','low','overcast'])U[k].value=air[k]
   if(air.canopy)U.canopy.value.fromArray(air.canopy)
   else U.canopy.value.set(0,0,0,0)
   U.mist.value=Math.max(0,Math.min(1,(p.y-16)/14))
   U.time.value=time;U.phase.value=phase;U.lamp.value=+lamp
   space.season(air.cold)
   space.adjust(p,undefined,time,phase)
   space.waterway(p,phase)
   const limit=performance.now()+30000
   while(space.flood(phase)?.ready===false){
      if(performance.now()>limit)throw Error('Tide did not settle')
      await new Promise(resolve=>setTimeout(resolve,8))
   }
   if(animals.update(time,w,air.cold,phase,air)||dirty){
     animals.visible(false)
     shadow(renderer,new T.Vector3(h.x*span,8+h.storey*rise,h.z*span))
     animals.visible(true)
   }
   water.draw(w,h,plate)
   renderer.setRenderTarget(sum)
   renderer.autoClear=j===0
   renderer.render(add,view)
   renderer.autoClear=true
 }
 async function take(i,k){
   const shot=cuts[i]
   for(let j=0;j<samples;j++){
      const tick=k+.5+shutter*((j+.5)/samples-.5)
      const t=fps?tick/fps:(shot.seconds-.01)*k/2
      if(t<0||t>=shot.seconds)throw Error('Exposure outside the shot')
      await expose(shot.at+t,j)
   }
   renderer.setRenderTarget(null)
   renderer.render(display,view)
   const data=renderer.domElement.toDataURL('image/jpeg',.97)
   if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR||!data.startsWith('data:image/jpeg;'))throw Error('Failed exposure')
   return data.split(',')[1]
 }
 return {take,cuts,westDuration}
}
