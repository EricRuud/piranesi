const {cos,imul,hypot,abs,round,min,max}=Math
export const arcEnd=1.304
export function canopy(i,base){
 if(base<7||i<6)return
 if(i===6&&base===7)return {radius:46,rise:37,hue:0,figures:true}
 let k=imul(i+15,83492791)^imul(base,19349663)
 k=imul(k^(k>>>16),0x45d9f3b)
 if((k&3)!==2)return
 return {radius:37+((k>>>6)%17),rise:24+((k>>>16)%16),hue:(k>>>20)%4,figures:false}
}

// A neighbouring dome cannot overlap the same jacket of rain. Pack
// centre X, equator height and the two semi-axes for the nearest one.
// The Z axis of the great road is constant, even at distant origins.
export function roofAt(p){
 const i=round((-p.x-528)/336),base=7+11*Math.floor((p.y-59)/132)
 const dome=canopy(i,base)
 if(dome)return [-528-i*336,12*base+27,dome.radius,dome.rise]
 return [0,0,0,0]
}
const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
export function exposed(p,roof=roofAt(p)){
 const {x,y,z}=p
 const height=4.86-((y-74)%132+132)%132+10
 if(height>0&&height<18){
    const u=x+.21*height,v=z+288-.071*height
    const side=abs(u+528-336*round((u+528)/336))
    if(u< -369&&abs(side-144)<15&&abs(v)<5)return 0
 }
 const [cx,cy,r,h]=roof
 if(!r)return 1
 const a=(x-cx)/r,b=(y-cy)/h,c=(z+288)/r
 const dx=.21/r,dy=1/h,dz=-.071/r
 const A=dx*dx+dy*dy+dz*dz,B=a*dx+b*dy+c*dz
 const det=B*B-A*(a*a+b*b+c*c-1)
 if(det<=0)return 1
 const t=(Math.sqrt(det)-B)/A
 if(t<0||b+t*dy<0)return 1
 return ease(.5+(cos(arcEnd)-hypot(a+t*dx,c+t*dz))*r*.5)
}

// Trace backwards along a falling drop. The far root of the ellipsoid
// is the roof above its head. Leave the circular opening unobstructed.
export const shelterGLSL=`
uniform vec4 canopy;
float rainReach(vec3 p,vec2 drift){
 float above=14.86-mod(p.y-74.,132.);
 if(above>0.&&above<18.){
    vec2 q=p.xz+drift*above;
    float side=abs(mod(q.x+696.,336.)-168.);
    if(q.x< -369.&&abs(side-144.)<15.&&abs(q.y+288.)<5.)return 0.;
 }
 if(canopy.z<=0.)return 1.;
 vec3 axes=canopy.zwz;
 vec3 point=(p-vec3(canopy.xy,-288.))/axes;
 vec3 d=vec3(drift.x,1.,drift.y)/axes;
 float a=dot(d,d),b=dot(d,point);
 float det=b*b-a*(dot(point,point)-1.);
 if(det<=0.)return 1.;
 float t=(sqrt(det)-b)/a;
 vec3 meet=point+d*t;
 if(t<0.||meet.y<0.)return 1.;
 return smoothstep(-1.,1.,(cos(${arcEnd})-length(meet.xz))*canopy.z);
}
`
