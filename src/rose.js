// A single inclined rose faces the sun. Its leading and its projection
// onto the court use the same two coordinates in the plane of the glass.
import * as T from '../vendor/three.module.min.js'
const {sin,cos,PI}=Math
const tau=2*PI
export const solarAxis=new T.Vector3(.51,1,-.38).normalize()
// The low light comes down the western processional road. The glazing
// stays put when the sun moves.
export const eveningAxis=new T.Vector3(-1,.161,-.203).normalize()
const frame=solarAxis
const right=new T.Vector3(.38,0,.51).normalize()
const up=frame.clone().cross(right)
const axes=new T.Matrix4().makeBasis(right,up,frame)
const tilt=new T.Euler().setFromRotationMatrix(axes,'YXZ')
const centre=frame.clone().multiplyScalar(31/frame.y)
const stone=0xfaf2dc,ink=0x21364a,gold=0xc58e3d
const rim=new T.TorusGeometry(1,.024,8,120),came=new T.TorusGeometry(1,.014,7,120)
const disk=new T.CircleGeometry(26,160)
const nail=new T.SphereGeometry(1,12,8),rod=new T.CylinderGeometry(1,1,1,12)
const ring=(a,r,d=0)=>centre.clone().addScaledVector(right,r*cos(a)).addScaledVector(up,r*sin(a)).addScaledVector(frame,d)
export function roseWindow({dy,M,put,round,figure},models){
 function mount(g,mat,p,w,h,d,c,angle){
    put(g,mat,p.x,p.y+dy,p.z,w,h,d,c,angle.y,angle.x,angle.z)
 }
 function bar(a,b,r,c){
    const direction=b.clone().sub(a),length=direction.length()
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize())
    mount(rod,M.stone,a.clone().lerp(b,.5),r,length,r,c,new T.Euler().setFromQuaternion(q,'YXZ'))
 }
 mount(disk,M.rose,centre,1,1,1,stone,tilt)
 for(const [r,c] of [[26,ink],[26.95,stone],[27.77,gold],[5.26,ink],[18.5,ink]]){
    mount(r>20?rim:came,M.stone,centre,r,r,r,c,tilt)
 }
 for(let i=0;i<16;i++){
    const a=i*tau/16
    const b=ring(a,26),p=ring(a,27.1)
    bar(ring(a,5.16,-.06),b,.17,ink)
    const hub=ring(a+PI/16,21.97)
    mount(rim,M.stone,hub,3.26,3.26,3.26,gold,tilt)
    mount(nail,M.stone,p,1.06,1.06,1.06,gold,tilt)
    if(i%2===0){
       // Load from the brass rim is carried back to an elevated hub.
       bar(p,new T.Vector3(0,88,0),.12,ink)
       for(let k=0;k<3;k++){
          const d=ring(a,26.54)
          d.y-=1.6+1.37*k
          mount(nail,M.stone,d,.48,.84,.48,k===2?gold:ink,tilt)
       }
    }
 }
 round(0,91.2,0,.56,9.6,ink)
 round(0,87.9,0,2.38,1.58,gold)
 for(let i=0;i<8;i++){
    const a=(i+.5)*PI/4,x=18*sin(a),z=18*cos(a)
    round(x,1.02,z,1.33,2.04,ink)
    round(x,2.12,z,1.47,.21,gold)
    figure(models[i%2?'angel':'trumpet'][1],x,2.23,z,5.12,PI+a)
 }
}
const vector=v=>'vec3('+v.toArray().map(n=>n.toFixed(9)).join(',')+')'
export const pane=`
const vec3 roseAnchor=vec3(-1536.,84.,-288.);
const vec3 roseRight=${vector(right)},roseUp=${vector(up)},roseAxis=${vector(frame)};
const vec3 roseCentre=${vector(centre)};
vec2 onGlass(vec3 v){return vec2(dot(v,roseRight),dot(v,roseUp));}
// The two distances are to the lead and to the nearest cut on a facet.
// There is no pigment. The same master curve is evaluated on both sides
// of the pane, in the dust, and on surfaces hit by transmitted light.
vec2 roseCut(vec2 q){
 float r=length(q),a=atan(q.y,q.x+1.e-7);
 float t=mod(a,.39269908)-.19634954;
 vec2 v=vec2(cos(t),sin(t))*r;
 float seam=min(abs(r-5.26),min(abs(r-18.5),abs(r-26.)));
 float lens;
 if(r<5.26){
    float petal=r-3.43-1.05*cos(a*8.);
    seam=min(seam,min(abs(petal),abs(r-1.92)));
    if(r>1.92)seam=min(seam,.5*abs(cos(4.*a)));
    lens=r<1.92?r-1.31:petal+.45;
 }else{
    seam=min(seam,r*(.19634954-abs(t)));
    if(r<18.5){
       float lancet=length(vec2((v.x-12.32)*.276,abs(v.y)+.61))-2.41;
       seam=min(seam,min(abs(abs(lancet)-.25)*1.62,.62*abs(sin(v.x*1.83))));
       lens=lancet+.71;
    }else{
       vec2 disk=v-vec2(21.97,0.);
       float iris=length(disk);
       float petals=iris-1.67-.67*cos(5.*atan(disk.y,disk.x+1.e-6));
       seam=min(seam,min(abs(iris-3.26),min(abs(petals),abs(iris-.85))));
       lens=iris<.85?iris-.61:petals+.34;
    }
 }
 return vec2(seam,lens);
}
// A pair of opposed wedges cancels the mean deflection. Evaluate
// Snell's law for long, middle and short wavelengths at a steep exit.
// The angular spread becomes a separation in metres on the receiving
// plane. A bevel lights a sliver at the leading edge of each caustic.
vec3 dispersion(){
 const float s=.568;
 vec3 inside=vec3(1.603,1.624,1.657)*s;
 vec3 slope=inside*inversesqrt(1.-inside*inside);
 return (slope-slope.g)/(1.+slope*slope.g);
}
float cutLight(vec2 uv,float blur){
 vec2 cut=roseCut(uv);
 float lead=smoothstep(.104-blur,.104+blur,cut.x);
 float focus=1.-smoothstep(.06,.22+blur,abs(cut.y));
 float edge=1.-smoothstep(.18,.35+blur,cut.x);
 return lead*(.45+(1.36*focus+.66*edge)/(.93+blur*4.));
}
vec3 throughRose(vec2 p,float height,float blur){
 vec3 spread=dispersion()*height*.48;
 // Radial cuts on the central lens, circumferential cuts in the lights.
 vec2 radial=p/max(.01,length(p));
 vec2 direction=mix(radial,vec2(-radial.y,radial.x),smoothstep(4.3,6.4,length(p)));
 return vec3(cutLight(p+spread.x*direction,blur),cutLight(p,blur),cutLight(p+spread.z*direction,blur));
}
`
export const transmitted=`
 if(abs(P.x-roseAnchor.x)<52.&&abs(P.z-roseAnchor.z)<52.&&P.y>57.&&P.y<135.&&dot(sun,roseAxis)>.97){
    vec3 delta=P-roseAnchor;
    float height=dot(roseCentre-delta,roseAxis);
    vec2 uvRose=onGlass(delta);
    float radius=length(uvRose);
    if(height>0.&&radius<26.4){
       float coverage=1.-smoothstep(25.8,26.4,radius);
       vec3 caustic=throughRose(uvRose,height,.036+height*.0027);
       float lightThrough=(.12+.88*d)*(.69+.31*cloudSun(P))*(1.-.91*overcast)*(.084+.916*lit);
       vec3 indirectOnly=marble-albedo*sunbeam;
       vec3 pattern=max(vec3(0.),indirectOnly)*.56+albedo*caustic*1.43*lightThrough;
       marble=mix(marble,pattern,coverage);
    }
 }
`
export function rose(uniforms){
 return new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`
    varying vec2 localPane;
    varying vec3 toPane;
    void main(){
       localPane=position.xy;
       vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
       toPane=p.xyz*mat3(viewMatrix);
       gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`
    ${pane}
    uniform float overcast,time;
    uniform vec3 sun;
    varying vec2 localPane;
    varying vec3 toPane;
    void main(){
       vec2 p=localPane;
       vec2 cut=roseCut(p);
       float blur=max(.019,.46*length(fwidth(p)));
       float lead=smoothstep(.106-blur,.106+blur,cut.x);
       vec3 ray=normalize(toPane);
       vec2 eye=onGlass(ray);
       float side=dot(ray,roseAxis);
       float fresnel=pow(1.-abs(side),4.);
       float bevel=1.-smoothstep(.19,.54,cut.x);
       vec2 dir=p/max(.01,length(p));
       float groove=sin(1.74*cut.y)+.43*sin(4.*p.x+3.2*p.y);
       vec3 normal=normalize(roseAxis+.31*(roseRight*dir.x+roseUp*dir.y)*(groove+.86*bevel));
       vec3 reflected=reflect(ray,normal);
       vec3 refracted=refract(ray,side<0.?normal:-normal,.616);
       vec3 field=mix(vec3(.209,.435,.619),vec3(.966,.984,1.),
          smoothstep(-.61,.67,refracted.y+.27*groove));
       vec3 sky=mix(vec3(.07,.208,.437),vec3(.79,.943,1.),smoothstep(-.44,.58,reflected.y));
       field=mix(field,sky,.27+.48*fresnel);
       // Through the thick perimeter, the facet seen in one wavelength
       // slips behind the neighbouring facet as the observer crosses it.
       float arc=cut.y+.57*groove+dot(eye,dir)*1.83;
       vec3 band=vec3(arc)+dispersion()*(4.2+1.3*abs(side));
       vec3 flash=exp(-band*band*14.);
       float glint=pow(max(0.,dot(reflected,sun)),39.);
       vec3 colour=field*(.61+.14*groove+.21*bevel)+flash*.81+glint;
       colour=mix(vec3(.067),colour,lead)*(1.-.31*overcast);
       float haze=smoothstep(68.,204.,length(toPane));
       gl_FragColor=vec4(mix(colour,vec3(.64,.818,.93),haze),0.);
    }`})
}
// Bound the march to a finite shaft between the glass and the floor.
// Intersect its cylinder analytically first. Both the caster depth and
// the coloured light are constant along a solar ray.
export const roseLight=`
${pane}
vec3 lanternAir(vec3 air,vec3 ray,float reach,float jitter){
 vec3 origin=eye-roseAnchor;
 if(dot(sun,roseAxis)<.97||dot(origin,origin)>12100.||byHeight<.5||eye.y<66.)return air;
 vec2 p=onGlass(origin),v=onGlass(ray);
 float a=dot(v,v),b=dot(p,v),c=dot(p,p)-676.;
 float discriminant=b*b-a*c;
 if(discriminant<0.)return air;
 float root=sqrt(max(0.,discriminant));
 float start=a<.00001?0.:max(0.,(-b-root)/a);
 float stop=a<.00001?reach:min(reach,(-b+root)/a);
 if(a<.00001&&c>0.)return air;
 float top=dot(roseCentre-origin,sun);
 float slope=dot(ray,sun);
 if(slope>.00001)stop=min(stop,top/slope);
 else if(slope<-.00001)start=max(start,top/slope);
 if(ray.y<-.001)stop=min(stop,(origin.y+7.)/-ray.y);
 if(stop<=start)return air;
 float stepSize=(stop-start)/12.;
 vec3 light=vec3(0.);
 for(int j=0;j<12;j++){
    float d=start+(float(j)+jitter)*stepSize;
    vec3 local=origin+ray*d;
    vec3 sc=(lightMatrix*vec4(local+roseAnchor,1.)).xyz*.5+.5;
    vec2 edge=abs(sc.xy-.5);
    float visible=mix(step(sc.z-.00023,texture2D(shade,sc.xy).r),.74,smoothstep(.44,.50,max(edge.x,edge.y)));
    if(visible<.01)continue;
    float dust=textureLod(swell,vec3(local.xz,local.y+.16*time)*.068,0.).r;
    light+=throughRose(p+v*d,top-slope*d,.24)*visible*(.72+dust*.63)*exp(-.021*d);
 }
 float facing=pow(max(0.,slope),6.);
 float near=1.-smoothstep(62.,108.,length(origin));
 float strength=near*stepSize*(.0038+.008*facing)*(1.-.74*overcast);
 return air+light*strength*(1.-air);
}
`
