import * as T from '../vendor/three.module.min.js'
import {pipes,breath} from './organ.js'
import {middleGauge} from './atlas.js'
const {sin,cos}=Math
const gold=0xf6b238,silver=0xfbf2cc,patina=0x276365,black=0x232020
const body=new T.LatheGeometry([[1,0],[1,.95],[1.22,.99],[1.22,1],[1,1],[.879,.953],[.879,.81],[0,.81]].map(p=>new T.Vector2(...p)),32)
const lip=new T.CylinderGeometry(1.08,.91,1,24)
const hinge=new T.BoxGeometry()
const bead=new T.SphereGeometry(1,16,12)
// Build each hollow resonator once, down to the level of the gratings.
// A short brass tongue rises out of its wind chest as the sea moves.
export function organCase({layer,dy,M,box,round,put,close}){
 const root=new T.Group(),pose=new T.Object3D()
 const keys=new T.InstancedMesh(hinge,M.stone,pipes.length)
 root.position.y=dy
 root.add(keys);layer.add(root)
 for(const [i,p] of pipes.entries()){
    const {x,z,r,bore,top,lip:sill,j}=p
    const colour=j%2?patina:silver
    round(x,-1.18,z,r*.79,21.64,patina)
    round(x,9.5,z,r*1.19,2,black)
    put(body,M.stone,x,dy+10.5,z,r,bore,r,colour)
    for(const y of [sill,8.5,10.47,top-.34])put(lip,M.stone,x,dy+y,z,r*1.22,.31,r*1.22,gold)
    box(x,9.4,z+r*1.1,1.33*r,1.42,.31,black)
    box(x,9.03,z+r*1.29,1.24*r,.73,.13,silver)
    // A shorter rank of slender stopped flutes between the open pipes.
    if(j){
       const near=pipes[i-1]
       const mx=(near.x+x)/2,mz=(near.z+z)/2
       for(let k=-1;k<=1;k++){
          const l=bore*(k?.41:.59)
          const u=mx+k*.39,d=mz+1.04
          round(u,11.2+l*.5,d,.175,l,silver)
          round(u,11.26+l,d,.207,.25,gold)
          round(u,11.54+l,d,.088,.39,patina)
       }
    }
    box(x,11.16,z,2.16,.44,2.94,patina)
    box(x,11.49,z,2.16,.21,3.12,gold)
    if(close){
       // The shorter lip on the back catches the edge of the skylight.
       for(const a of [-.79,.79])round(x+sin(a)*r,10.5+.453*bore,z+cos(a)*r,.051,.906*bore,gold)
       for(let k=1;k<4;k++)round(x,10.5+bore*.226*k,z,r*1.071,.126,gold)
       for(const f of [-1,1])put(bead,M.stone,x+f*.73*r,dy+10.02,z+r*1.2,.146,.146,.146,gold)
       box(x,sill+.25,z+r*.79,r,.45,.052,black)
    }
    keys.setColorAt(i,new T.Color().setHex(gold,T.LinearSRGBColorSpace))
 }
 // All keys lie within this fixed volume at either extreme.
 keys.boundingSphere=new T.Sphere(new T.Vector3(0,10,-16),25)
 keys.boundingBox=new T.Box3(new T.Vector3(-24,8,-20),new T.Vector3(24,12,-11))
 root.userData.wind=(_,phase)=>{
    const gauge=middleGauge(phase)
    for(const [i,p] of pipes.entries()){
       const t=.13+1.31*breath(p,gauge)
       pose.rotation.x=-t
       pose.scale.set(p.r*1.38,1.34,.134)
       pose.position.set(p.x,10.14-.67*cos(t),p.z+p.r*1.49+.67*sin(t))
       pose.updateMatrix()
       keys.setMatrixAt(i,pose.matrix)
    }
    keys.instanceMatrix.needsUpdate=true
 }
 root.userData.wind(0,0)
}
