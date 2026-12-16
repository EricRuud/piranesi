// Keep gameplay, the atlas and every contact in double precision. Only the
// draw passes use a nearer copy of the coordinate system. Step by full
// districts and cloud cycles, retaining the sign and a generous margin
// around the sea, inhabited halls and the eastern edge of the great courts.
import * as T from '../vendor/three.module.min.js'
function translation(m,period){
 return Math.abs(m)<period*8?0:(Math.round(m/period)-4*Math.sign(m))*period
}
export function originAt(centre){
 return new T.Vector3(translation(centre.x,1008),translation(centre.y,1320),translation(centre.z,1008))
}
export function inFrame(scene,centre,render){
 if(Math.abs(centre.x)<8064&&Math.abs(centre.z)<8064&&Math.abs(centre.y)<10560)return render()
 const offset=originAt(centre)
 scene.position.sub(offset)
 try{return render(offset)}
 finally{
    scene.position.add(offset)
    // Joint lookups for the next step must see absolute coordinates again.
    scene.updateMatrixWorld()
 }
}
export function inView(scene,centre,cam,U,bounds,render){
 return inFrame(scene,centre,offset=>{
   if(!offset)return render()
   const eye=cam.position.clone(),saved=[]
   function shift(v,plane){
     saved.push([v,v.clone()])
     v.x-=offset.x
     if(plane)v.y-=offset.z
     else{v.y-=offset.y;v.z-=offset.z}
   }
   cam.position.sub(offset)
   cam.updateMatrixWorld()
   shift(U.walker.value,false)
   shift(U.plunge.value,true)
   for(const v of U.ripples.value)shift(v,true)
   if(bounds)shift(bounds,true)
   if(U.canopy?.value.z){
      const roof=U.canopy.value
      saved.push([roof,roof.clone()])
      roof.x-=offset.x;roof.y-=offset.y
   }
   // archLink is a displacement between bays, not an absolute point.
   try{return render(offset)}
   finally{
      cam.position.copy(eye)
      cam.updateMatrixWorld()
      for(const [v,original] of saved)v.copy(original)
   }
 })
}
