import {loadPanels} from './arcade.js'
import * as T from '../vendor/three.module.min.js'
function url(name){return window.assets?.[name]||'assets/'+name}
export async function image(name){
  const tex=await new T.TextureLoader().loadAsync(url(name+'.jpg'))
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=4
  return tex
}
async function unpack(name,size){
  const response=await fetch(url(name+'.gz'))
  if(!response.ok)throw Error('Could not load '+name)
  const bytes=new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  if(bytes.length!==size)throw Error('Invalid texture size '+name)
  return bytes
}
export async function surfaceMap(name,width,height){
  const tex=new T.DataTexture(await unpack(name,width*height*4),width,height)
  tex.magFilter=T.LinearFilter
  tex.anisotropy=4
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.needsUpdate=true
  return tex
}
export async function volume(name,width,height,depth,channels=4){
  const bytes=await unpack(name,width*height*depth*channels)
  const tex=new T.Data3DTexture(bytes,width,height,depth)
  if(channels===2)tex.format=T.RGFormat
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
export const models={}
export async function loadStone(){
  await Promise.all('trampled centaur digging pruning flowerchild mice waves angel bull aurochs giant hive faun ape sage king gardener dish trumpet elephant horse colt fox squirrel ship cymbals family companions shoulder wonder outstretched player rival loose relic rest worn folded monkey'.split(' ').map(async name=>{
    const response=await fetch(url(name+'.gz'))
    const buffer=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    let offset=0
    function parse(){
      const view=new DataView(buffer)
      let n=view.getUint32(offset,true),m=view.getUint32(offset+4,true)
      offset+=8
      const geom=new T.BufferGeometry(),positions=new Float32Array(n*3),normals=new Int8Array(n*3),colors=new Uint8Array(n*3)
      for(let i=0;i<n*3;i++,offset+=2)positions[i]=view.getInt16(offset,true)*.0001
      for(let i=0;i<n;i++,offset+=4)for(let j=0;j<3;j++){
        normals[i*3+j]=view.getInt8(offset+j)
        colors[i*3+j]=view.getUint8(offset+3)
      }
      geom.setAttribute('position',new T.BufferAttribute(positions,3))
      geom.setAttribute('normal',new T.BufferAttribute(normals,3,true))
      geom.setAttribute('color',new T.BufferAttribute(colors,3,true))
      const size=n<65536?2:4
      geom.setIndex(new T.BufferAttribute(new (size===2?Uint16Array:Uint32Array)(buffer.slice(offset,offset+m*size)),1))
      offset+=m*size
      return geom
    }
    models[name]=[parse(),parse()]
  }))
  await loadPanels()
  guardians()
}

// Optional Blender handoff. A GLB replaces the close mesh, retaining the cheap distance mesh.
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js'
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js'
export async function replacements(){
  const loader=new GLTFLoader()
  for(const name of Object.keys(models)){
    const key='overrides/'+name+'.glb'
    if(window.assets?!window.assets[key]:name!=='angel')continue
    const {scene}=await loader.loadAsync(url(key))
    scene.updateMatrixWorld(true)
    const bounds=new T.Box3().setFromObject(scene)
    const ref=models[name][0];ref.computeBoundingBox()
    const scale=ref.boundingBox.max.y/(bounds.max.y-bounds.min.y)
    const center=bounds.getCenter(new T.Vector3())
    const pieces=[]
    scene.traverse(m=>{
      if(!m.isMesh)return
      let g=m.geometry.clone().applyMatrix4(m.matrixWorld)
      if(!m.userData.houseOrigin)g.translate(-center.x,-bounds.min.y,-center.z).scale(scale,scale,scale)
      if(!g.attributes.normal)g.computeVertexNormals()
      const baked=g.attributes.color
      const color=new Uint8Array(g.attributes.position.count*3)
      if(baked){
        for(let i=0;i<baked.count;i++)color.fill(Math.round(baked.getX(i)*255),3*i,3*i+3)
      }else color.fill(255)
      for(const a in g.attributes)if(!['position','normal'].includes(a))g.deleteAttribute(a)
      g.setAttribute('color',new T.BufferAttribute(color,3,true))
      pieces.push(g)
    })
    if(pieces.length)models[name][0]=pieces.length===1?pieces[0]:mergeGeometries(pieces.map(g=>g.index?g.toNonIndexed():g))
  }
}

// Two underlying poses, each with four different horn profiles, gestures and
// head angles. The same deformation applies to both levels of detail.
function variant(g,turn,lift,reach,reflect){
  const shape=g.clone()
  const p=shape.attributes.position,n=shape.attributes.normal
  const ramp=(v,a,b)=>T.MathUtils.smoothstep(v,a,b)
  const face=reflect?-1:1
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const horn=ramp(Math.abs(x),.211,.5)*ramp(y,1.79,1.88)
    const a=turn*ramp(y,1.48,1.79)*(1.-ramp(Math.abs(x),.545,.61))
    const c=Math.cos(a),s=Math.sin(a)
    const arm=ramp(Math.abs(x),.29,.7)*ramp(y,1.,1.53)
    const dz=z+reach*horn+.48*turn*arm
    const dx=x*(1.+lift*.34*horn)
    p.setXYZ(i,face*(c*dx+s*dz),y+lift*horn-reach*arm*.46,c*dz-s*dx)
    const nx=n.getX(i),nz=n.getZ(i)
    n.setXYZ(i,face*(c*nx+s*nz),n.getY(i),c*nz-s*nx)
  }
  if(reflect){
    const t=shape.index.array
    for(let i=0;i<t.length;i+=3){let a=t[i];t[i]=t[i+1];t[i+1]=a}
  }
  return shape
}
function guardians(){
  for(let [i,spec] of [
    [0,.143,-.086,false],[-.29,-.061,.113,true],[.287,.256,-.056,true],[-.16,.063,.15,false],
    [.148,-.082,.081,false],[.23,.195,-.081,true],[-.11,.094,.026,true],[-.282,.21,-.13,false]
  ].entries())models['watch'+i]=models[i%2?'aurochs':'bull'].map(g=>variant(g,...spec))
  models.twin=models.giant.map(g=>variant(g,0,0,0,true))
}
