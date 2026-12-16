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
const refraction=`vec3(${slopes.map(x=>x.toFixed(8)).join(',')})`
const placement=`
// Rebase in complete court and deck periods, exactly as for the paving.
vec3 prismOffset(vec3 p){
 vec2 road=vec2(mod(p.x+528.+168.,336.)-168.,p.z+288.);
 road-=abs(road.x)>abs(road.y)?vec2(sign(road.x)*48.,0.):vec2(0.,sign(road.y)*48.);
 return vec3(road.x,mod(p.y-84.+56.,132.)-56.,road.y);
}
`

export const prismLight=`
${placement}
vec3 splitSun(vec3 p,vec3 beam){
 if(p.y<82.||p.x> -425.||abs(p.z+288.)>68.||sun.y<.8)return vec3(0.);
 vec3 delta=prismOffset(p);
 if(delta.y< -2.||delta.y>20.||dot(delta.xz,delta.xz)>289.)return vec3(0.);
 float along=dot(delta,sun);
 float lengthToGlass=${depth.toFixed(7)}-along;
 if(lengthToGlass<=0.)return vec3(0.);
 float radial=length(delta-sun*along);
 vec3 r=abs(vec3(${radius})-lengthToGlass*${refraction});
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

// Length of a view ray inside the three cones of light. Integrate the
// thin shells analytically so the sides cannot fall between march steps.
export const prismAir=`
${placement}
vec3 signedMinimum(vec3 v){
 return mix(vec3(-1.),vec3(1.),step(vec3(0.),v))*max(abs(v),vec3(.000001));
}
vec3 insideCone(vec3 radial,vec3 rate,vec3 intercept,vec3 slope,vec2 segment){
 // Solve |radial + t rate|² <= (intercept + t slope)² on the
 // positive half of the cone. Keep the smaller root at grazing angles.
 vec3 a=signedMinimum(dot(rate,rate)-slope*slope);
 vec3 b=dot(radial,rate)-intercept*slope;
 vec3 c=dot(radial,radial)-intercept*intercept;
 vec3 disc=b*b-a*c;
 vec3 q=signedMinimum(-b-sign(signedMinimum(b))*sqrt(max(vec3(0.),disc)));
 vec3 x=q/a,y=c/q;
 vec3 apex=-intercept/signedMinimum(slope);
 vec3 positive=step(vec3(0.),slope);
 vec3 lo=mix(vec3(segment.x),max(vec3(segment.x),apex),positive);
 vec3 hi=mix(min(vec3(segment.y),apex),vec3(segment.y),positive);
 vec3 between=max(vec3(0.),min(hi,max(x,y))-max(lo,min(x,y)))*step(vec3(0.),disc);
 return mix(max(vec3(0.),hi-lo-between),between,step(vec3(0.),a));
}
vec3 prismDust(vec3 air,vec3 ray,float reach){
 if(eye.x> -425.||eye.y<56.||sun.y<.8||byHeight<.5||lantern<.5)return air;
 vec3 p=prismOffset(eye);
 vec3 rel=p-sun*${(depth/2).toFixed(7)};
 float d2=dot(rel,rel);
 if(d2>1024.)return air;
 float centre=-dot(rel,ray);
 float disc=centre*centre-d2+169.;
 if(disc<=0.)return air;
 float chord=sqrt(disc);
 float lo=max(0.,centre-chord),hi=min(reach,centre+chord);
 float along=dot(p,sun),v=dot(ray,sun),toLens=${depth.toFixed(7)}-along;
 // Clip to the illuminated side of the wheel and the upper side of
 // the pavement, even when looking up through an opening below.
 if(ray.y<0.)hi=min(hi,p.y/max(.00001,-ray.y));
 else lo=max(lo,-p.y/max(.00001,ray.y));
 if(v>0.)hi=min(hi,toLens/v);
 else lo=max(lo,-toLens/max(.00001,-v));
 if(hi<=lo)return air;
 vec3 u=p-along*sun,w=ray-v*sun;
 vec3 r=${radius}-toLens*${refraction},dr=v*${refraction};
 vec2 range=vec2(lo,hi);
 vec3 path=insideCone(u,w,r+${halfWidth},dr,range)-insideCone(u,w,r-${halfWidth},dr,range)
          +insideCone(u,w,-r+${halfWidth},-dr,range)-insideCone(u,w,-r-${halfWidth},-dr,range);
 if(max(path.r,max(path.g,path.b))<.0001)return air;
 float density=.064+.116*pow(max(0.,v),6.);
 density*=cloudSun(eye-p)*(1.-.91*overcast)*(1.-smoothstep(361.,1024.,d2));
 return air+(1.-air)*(1.-exp(-max(vec3(0.),path)*density));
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
