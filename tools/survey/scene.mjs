import {provisions} from '../../src/provisions.js'
import {cascade} from '../../src/cistern.js'
import {waterAt} from '../../src/river.js'
import {inView} from '../../src/frame.js'
import {aqueduct} from '../../src/aqueduct.js'
import {localTide} from '../../src/atlas.js'
import {rise,vertical} from '../../src/vertical.js'
import {breakwater} from '../../src/breakwater.js'
import {traversal} from '../../src/traversal.js'
import {size as basinSize} from '../../src/basin.js'
import {weather} from '../../src/vapour.js'
import {eveningAxis} from '../../src/rose.js'
import {resolveGLSL,displayGLSL,maximumHistory} from '../../src/temporal.js'
import {focus} from '../../src/walk.js'
import {outsidePass} from '../../src/sea.js'
// Serialize the actual Three.js geometry and shaders for a noninteractive render.
import fs from 'node:fs'
import {join} from 'node:path'
import {views} from './views.mjs'
const dir=process.env.SURVEY_TMP
const [viewName,...args]=process.argv.slice(2)
if(!dir)throw Error('Use tools/survey/capture.mjs')

const root='file://'+process.cwd()+'/'
const [T,{loadStone,replacements},{uniforms:U,setupLight,lightField},{world},{sea,needsReflection},{atlas,tide,hall},{life}]=await Promise.all(['vendor/three.module.min','src/load','src/light','src/house','src/sea','src/atlas','src/life'].map(a=>import(root+a+'.js')))
global.window={assets:{}}
if(process.env.SURVEY_EVENING==='1')U.sun.value.copy(eveningAxis)
global.ProgressEvent=class{}
for(let a of fs.readdirSync('assets',{recursive:true}))if(/gz$|glb$/.test(a)&&!a.includes("leaves"))window.assets[a]='data:application/octet-stream;base64,'+fs.readFileSync('assets/'+a).toString('base64')
if(process.env.HOUSE_CASTS)window.assets['travellers.gz']='data:application/gzip;base64,'+fs.readFileSync(process.env.HOUSE_CASTS).toString('base64')
T.TextureLoader.prototype.loadAsync=async url=>new T.Texture()
await loadStone()
await replacements()
const aspect=process.env.SURVEY_HEIGHT?Number(process.env.SURVEY_WIDTH||1152)/Number(process.env.SURVEY_HEIGHT):16/9
const scene=new T.Scene(),cam=new T.PerspectiveCamera(aspect<1?78:67,aspect,.065,245)
await setupLight(scene)
const space=world(scene)
const wallSpray=breakwater(scene),river=aqueduct(scene),falls=cascade(scene)
const file=fs.openSync(join(dir,'mesh.dat'),'w');let off=0
function write(a){const ret=[off,a.byteLength];off+=a.byteLength;fs.writeSync(file,a);return ret}
// A shot recycles a single Three scene and buffer pool. Only matrices and
// material state need to change on each exposure.
const matrices=new WeakMap()
function attribute(attr,count=attr?.count){
 if(!attr)return null
 const record=matrices.get(attr)
 if(record?.version===attr.version&&record.count===count)return record.buffer
 const buffer=write(attr.array.subarray(0,count*attr.itemSize))
 matrices.set(attr,{version:attr.version,count,buffer})
 return buffer
}
const shots=viewName==='sequence'?JSON.parse(fs.readFileSync(join(dir,'queue.json'))):[{args:views[viewName]||args.map(Number),file:process.env.SURVEY_OUT}]
global.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
const common={geoms:{},mats:{},frames:[],temporal:{resolveGLSL,displayGLSL,maximumHistory}}
const l=life(scene)
const cast=process.env.SURVEY_CAST
const kit=provisions({})
let expeditionMode,path,follow
let actor,visitor
if(cast){
 const {faces,traveller}=await import('../../src/travellers.js')
 const heads=await faces()
 if(process.env.SURVEY_PLAY){
   const {expedition}=await import('../../src/expedition.js')
   expeditionMode=expedition(scene,heads,space,kit)
   path=traversal(expeditionMode)
   cam.fov=aspect<1?65:52;cam.updateProjectionMatrix()
 }else{
 actor=traveller(scene,heads[0])
 visitor=traveller(scene,heads[1],true)
 }
}
let lastRoom=null,lastHatch
for(const capture of shots){
 const [n=0,x=-1.25,y=2.25,z=16,pitch=.105,yaw=0,phase=73,t=7.8]=capture.args
 // A live take can cross into an unnumbered hall and back again.
 let h=capture.resume&&capture.input?.live?lastRoom:Array.isArray(n)?hall(...n):atlas[n]
 let w=tide(phase,h.kind),entered=false
 function enter(room){
   h=room;entered=true
   space.enter(h);lastHatch=!!capture.args[8];l.enter(h,lastHatch);lastRoom=h
 }
 if(lastRoom!==h||lastHatch!==!!capture.args[8])enter(h)
 cam.position.set(x+h.x*48,y,z+h.z*48)
 if(vertical(h))w=localTide(phase,h,cam.position)
 cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld()
 space.adjust(cam.position,focus[process.env.SURVEY_STOP],t,phase)
 if(expeditionMode){
    const [opts]=capture.cast||JSON.parse(cast)
    if(!capture.resume){
       path.reset()
       kit.cancel()
       follow={yaw,pitch,phase}
       // Live inputs begin where the game would actually place the feet,
       // including a flooded landing. Staged poses can use any altitude.
       expeditionMode.start(h,x,z,yaw,y,capture.input?.live?phase:undefined)
       Object.assign(expeditionMode,opts)
       if(capture.supply){
          const local=waterAt(phase,h,expeditionMode.foot)
          if(!kit.enabled)kit.act('mode',h,expeditionMode,local)
          kit.act(capture.supply,h,expeditionMode,local)
       }
       if(opts?.topic){
          const {exchange,delivery}=await import(root+'src/voices.js')
          expeditionMode.reply=delivery(exchange(opts.topic,expeditionMode.visited).line,opts.begin??0)
       }
       if(!capture.input?.live)expeditionMode.foot.y=y
    }
    if(capture.input){
       const {action,seconds,forward=0,right=0,sprint=false,grapple=false,catching=false,dive=false,surface=false,turn=0,tilt=0,live=false}=capture.input
       if(action){
          if(live&&action==='centre')path.centre(follow.yaw,follow.pitch)
          else if(live)path.act(follow.yaw,follow.pitch,action===true?'press':action)
          else expeditionMode.action(yaw)
       }
       const n=Math.max(1,Math.ceil(60*seconds))
       const elapsed=(phase-follow.phase+180)%180
       for(let i=1;i<=n;i++){
          const time=t-seconds*(1-i/n)
          const input={yaw,forward,right,sprint,grapple,catching,dive,surface,phase,time,collision:space.collide,change:enter}
          if(live){
             follow.yaw+=turn*seconds/n*1.94
             follow.pitch=Math.min(1.07,Math.max(-1.12,follow.pitch+tilt*seconds/n*1.24))
             const clock=(phase+180-(elapsed<=seconds+.001?elapsed:0)*(1-i/n))%180
             space.waterway(expeditionMode.foot,clock)
             const step=path.move(seconds/n,{...input,...follow,phase:clock,look:turn||tilt})
             w=step.water
             if(kit.enabled)kit.tick(seconds/n,h,expeditionMode,waterAt(clock,h,expeditionMode.foot))
             follow={yaw:step.yaw,pitch:step.pitch,phase}
             // The camera and limb transitions use their previous pose.
             // Advance both between photographs, even on a long approach.
             if(i<n)expeditionMode.pose(time,cam,step.yaw,step.pitch,space.clip,clock)
          }else expeditionMode.tick(seconds/n,input)
          if(expeditionMode.impact)console.log('contact',JSON.stringify({time,...expeditionMode.impact}))
       }
    }
    const view=capture.input?.live?follow:{yaw,pitch}
    expeditionMode.pose(t,cam,view.yaw,view.pitch,space.clip,phase,capture.portrait)
    if(capture.input?.live)space.adjust(cam.position,undefined,t,phase)
    if(capture.camera){
       const [cx,cy,cz,pt,rot]=capture.camera
       cam.position.set(cx+h.x*48,cy,cz+h.z*48)
       cam.rotation.set(pt,rot,0,'YXZ')
    }
    cam.updateMatrixWorld()
 }else if(cast){
   const [a,b]=capture.cast||JSON.parse(cast)
   for(const [obj,m] of [[actor,a],[visitor,b]]){
     obj.root.visible=!!m
     if(m){
       obj.root.position.set(h.x*48+m.x,m.y,h.z*48+m.z)
       obj.root.rotation.y=m.a
       obj.pose({time:t,...m})
     }
   }
 }
 const air=weather(h,t,!!capture.args[9]||process.env.SURVEY_WINTER==='1',capture.input?.live?expeditionMode.foot:cam.position)
 space.season(air.cold)
 const refreshShadow=l.update(t,w,air.cold,phase,air)||entered
 scene.updateMatrixWorld()
 let data={lantern:+vertical(h),reflect:needsReflection(cam,w,h),field:lightField(h),time:t,phase,surge:w.surge,mist:Math.max(0,Math.min(1,(cam.position.y-16)/14)),meshes:[],refreshShadow,file:capture.file,eye:cam.position.toArray(),projection:cam.projectionMatrix.elements,view:cam.matrixWorldInverse.elements.slice(),sun:U.sun.value.toArray(),height:w.height,night:h.kind==='moon'?1:0,...air,lake:h.kind==='lake'?1:0}
 space.waterway(capture.input?.live?expeditionMode.foot:cam.position,phase)
 const waterField=space.flood(phase)
 wallSpray.update(waterField,w.height)
 river.update(h,phase,t,waterField)
 falls.update(h,phase,t,waterField)
 data.pools=[...river.pools,falls.pool].map(v=>v.toArray())
 const pool=waterAt(phase,h,cam.position)
 data.poolDepth=pool.sea?Math.max(0,pool.height-cam.position.y):0
 if(waterField){
    data.flow=write(waterField.pixels())
    data.bounds=[...waterField.envelope]
    data.reflect=needsReflection(cam,w,h,waterField)
    if(waterField.link){
       data.arch=[...waterField.link]
       data.farFlow=write(waterField.far.pixels())
    }
    common.basinSize=basinSize
 }
 const c=new T.Vector3(48*h.x,8+h.storey*rise,48*h.z)
 const limits=data.bounds?new T.Vector4().fromArray(data.bounds):null
 inView(scene,c,cam,U,limits,offset=>{
 if(offset){
    c.sub(offset)
    if(data.canopy){data.canopy[0]-=offset.x;data.canopy[1]-=offset.y}
    scene.updateMatrixWorld()
    data.eye=cam.position.toArray()
    data.view=cam.matrixWorldInverse.elements.slice()
    if(limits)data.bounds=limits.toArray()
 }
 if(cast)data.coat=U.coat.value.map(q=>q.toArray())
 if(cast)data.thighs=U.thighs.value.map(q=>q.toArray())
 if(cast)data.sleeves=U.sleeves.value.map(q=>q.toArray())
 if(expeditionMode){
   data.walker=U.walker.value.toArray()
   data.squint=U.squint.value
   data.reading=U.reading.value
   data.expression=U.expression.value.toArray()
   data.plunge=U.plunge.value.toArray()
   data.ripples=U.ripples.value.map(v=>v.toArray())
 }
 let mirror=cam.clone();mirror.position.y=2*w.height-cam.position.y;mirror.rotation.set(-cam.rotation.x,cam.rotation.y,0,'YXZ');mirror.updateMatrixWorld()
 data.mirror=mirror.matrixWorldInverse.elements;data.mirrorEye=mirror.position.toArray()
 const light=new T.OrthographicCamera(-40,40,40,-40,.1,170)
 light.position.copy(c).addScaledVector(U.sun.value,85)
 light.lookAt(c);light.updateMatrixWorld()
 data.light=light.projectionMatrix.clone().multiply(light.matrixWorldInverse).elements
 // Apply the same bounding sphere tests as Three's WebGLRenderer. Match
 // each exposure independently, including the mirrored camera below the sea.
 const passes=[light,mirror,cam].map(c=>new T.Frustum().setFromProjectionMatrix(
    c.projectionMatrix.clone().multiply(c.matrixWorldInverse)))
 const counts=[0,0,0],tris=[0,0,0]
 const fixed=new Set()
 l.visible(false);scene.traverseVisible(m=>fixed.add(m.id));l.visible(true)
 scene.traverseVisible(m=>{
  if(!m.isMesh||m.isSprite)return
  const g=m.geometry,mat=m.material
  let mask=0
  for(let j=0;j<3;j++){
    if(j===0&&(!m.layers.test(light.layers)||!fixed.has(m.id)||m.parent===wallSpray.root||m.parent===river.root||m.parent===falls.root))continue
    if(j!==0&&outsidePass(m,passes[j],j===1?w.height:null))continue
    if(m.frustumCulled&&!passes[j].intersectsObject(m))continue
    mask|=1<<j
    counts[j]++
    tris[j]+=((g.index?.count||g.attributes.position.count)/3)*(m.count||1)
  }
  if(!mask)return
  if(!common.geoms[g.id]){
  const p=g.attributes.position,N=g.attributes.normal,uv=g.attributes.uv,col=g.attributes.color
  const inter=new Float32Array(p.count*11)
  for(let i=0;i<p.count;i++)inter.set([p.getX(i),p.getY(i),p.getZ(i),N.getX(i),N.getY(i),N.getZ(i),uv?.getX(i)||0,uv?.getY(i)||0,col?.getX(i)??1,col?.getY(i)??1,col?.getZ(i)??1],i*11)
  common.geoms[g.id]=[write(inter),write(g.index?new Uint32Array(g.index.array):Uint32Array.from({length:p.count},(_,i)=>i))]
  }
  let key=mat.id+':'+!!m.instanceMatrix
  common.mats[key]=[mat.vertexShader,mat.fragmentShader,Object.keys(mat.defines||{}),!!m.instanceMatrix,mat.side]
  data.meshes.push([g.id,key,m.matrixWorld.elements.slice(),attribute(m.instanceMatrix,m.count),attribute(m.instanceColor,m.count),mask])
 })
 if(!common.sea){
  const r={setRenderTarget(){},render(s){if(s!==scene)common.sea=s.children[0].material.fragmentShader}}
  sea(r,scene,cam).draw(w)
 }
 if(process.env.SURVEY_PROFILE)console.log(capture.file,'draw calls',counts,'triangles',tris)
 common.frames.push(data)
 })
}
fs.closeSync(file)
fs.writeFileSync(join(dir,'shot.json'),JSON.stringify(common))
