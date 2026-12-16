// A wheel cut from clear flint, in the first open bay on each road.
// Light enters the flat face at normal incidence. The bevel on the
// other face bends it inwards. At the pavement the rays have crossed
// the axis and are spreading out again into a second, spectral wheel.
import * as T from '../vendor/three.module.min.js'
import {solarAxis} from './rose.js'

const height=17.6,radius=3.12,halfWidth=.29,angle=.404
const depth=height/solarAxis.y
const centre=solarAxis.clone().multiplyScalar(depth)
const tilt=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(
   new T.Vector3(0,0,1),solarAxis),'YXZ')
const rim=new T.TorusGeometry(1,.016,6,80)
const pin=new T.SphereGeometry(1,10,6)
// LatheGeometry revolves a profile about Y. Rotate the axis onto Z.
// The thick edge of this annulus is on the inside.
const wedge=new T.LatheGeometry([
 [radius-halfWidth,0],[radius-halfWidth,-.19-2*halfWidth*Math.tan(angle)],
 [radius+halfWidth,-.19],[radius+halfWidth,0],[radius-halfWidth,0]
].map(p=>new T.Vector2(...p)),96).rotateX(Math.PI/2)
const frame=0x646464
export function hangPrism({put,M,dy,round,box,close},eastWest){
 const {x,y,z}=centre
 const place=(g,material,r)=>put(g,material,x,y+dy,z,r,r,r,frame,tilt.y,tilt.x,tilt.z)
 place(wedge,M.prism,1)
 for(const r of [radius-halfWidth-.05,radius+halfWidth+.05])place(rim,M.stone,r)
 // Two hairline stays run up to a crosspiece high above the path.
 for(const s of [-1,1]){
    const p=new T.Vector3(s*(radius+halfWidth+.05),0,0).applyEuler(tilt).add(centre)
    round(p.x,(p.y+60)/2,p.z,.049,60-p.y,frame)
    box(p.x,60,p.z,eastWest?.14:217,.16,eastWest?217:.14,frame)
    if(close)put(pin,M.stone,p.x,p.y+dy,p.z,.225,.225,.225,0xfafafa)
 }
}
const indices=[1.603,1.624,1.657]
export const slopes=indices.map(n=>Math.tan(Math.asin(n*Math.sin(angle))-angle))

export const prismLight=`
vec3 splitSun(vec3 p,vec3 beam){
 if(p.y<82.||p.x> -425.||abs(p.z+288.)>68.||sun.y<.8)return vec3(0.);
 // Origin changes are whole multiples of the 336 m court and 132 m
 // deck periods. Retain the same lens across rebases and room changes.
 vec2 road=vec2(mod(p.x+528.+168.,336.)-168.,p.z+288.);
 road-=abs(road.x)>abs(road.y)?vec2(sign(road.x)*48.,0.):vec2(0.,sign(road.y)*48.);
 float y=mod(p.y-82.,132.)-2.;
 if(y>20.||dot(road,road)>289.)return vec3(0.);
 vec3 delta=vec3(road.x,y,road.y);
 float along=dot(delta,sun);
 float lengthToGlass=${depth.toFixed(7)}-along;
 if(lengthToGlass<=0.)return vec3(0.);
 float radial=length(delta-sun*along);
 vec3 r=abs(vec3(${radius})-lengthToGlass*vec3(${slopes.map(x=>x.toFixed(8)).join(',')}));
 // Integrate a finite solar disc over the width of the facet.
 vec3 distanceToArc=abs(r-radial);
 float penumbra=.027+.0058*lengthToGlass;
 vec3 caustic=1.-smoothstep(vec3(${halfWidth}-penumbra),vec3(${halfWidth}+penumbra),distanceToArc);
 vec3 core=exp(-distanceToArc*distanceToArc*33.);
 vec3 flux=(caustic*.53+core*.68)*min(vec3(2.2),vec3(${radius})/max(vec3(.1),r));
 // The undeflected annulus is in partial shadow.
 float shadow=.94*(1.-smoothstep(.24,.43,abs(radial-${radius})));
 return beam*(flux-shadow);
}
`

export function prism(uniforms){
 return new T.ShaderMaterial({uniforms,side:T.DoubleSide,
   vertexShader:`
    varying vec3 ray;
    varying vec2 local;
    void main(){
       vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
       ray=p.xyz*mat3(viewMatrix);
       local=position.xy;
       gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    varying vec3 ray;
    varying vec2 local;
    uniform vec3 sun;
    uniform float overcast;
    void main(){
       vec3 n=normalize(cross(dFdx(ray),dFdy(ray)));
       vec3 v=normalize(ray),r=reflect(v,n);
       vec3 inside=vec3(refract(v,n,1./1.603).y,refract(v,n,1./1.624).y,refract(v,n,1./1.657).y);
       vec3 aperture=smoothstep(vec3(-.013),vec3(.021),inside);
       vec3 through=mix(vec3(.131,.316,.478),vec3(.63,.812,.913),aperture);
       float shine=pow(max(0.,dot(r,sun)),44.);
       float fresnel=pow(1.-abs(dot(n,v)),4.);
       float edge=abs(length(local)-${radius});
       float fillet=smoothstep(.21,.288,edge);
       vec3 sky=mix(vec3(.18,.49,.77),vec3(1.),.5+.5*r.y);
       float facet=.5+.5*cos(24.*atan(local.y,local.x));
       vec3 col=mix(through,sky,.19+.49*fresnel)*(.58+.37*facet)+shine+.24*fillet;
       gl_FragColor=vec4(col*(1.-.37*overcast),0.);
    }`})
}
